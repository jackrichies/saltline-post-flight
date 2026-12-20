// SALTLINE POST main: game loop, particles, toasts, staged screenshot
// states (?shot=cover|cockpit|shear|debrief), and playtest hooks.
// 14 islands, 7 letter-rings, 9 ballast bags, 3 sorties, Runway 27.
import { INVENTORY, buildGroundDetail, mulberry32 } from './world-data.js';
import { dropBallast, newSortie, stepFlight } from './flight-model.js';
import { drawGroundBase, drawSky, drawTerrain } from './terrain-render.js';
import { drawCockpitFrame, drawMailPlane } from './aircraft-render.js';
import {
  drawBallastRail, drawCockpitGauges, drawDeltaChart, drawInstrumentCluster,
  drawLetterRack, drawMissionStrip, drawShearPanel, drawWarnings, panel, INK, TEAL,
} from './hud-instruments.js';
import { drawDebrief, drawPauseCard, drawSortieSelect, drawToast } from './screens.js';
import { Controls, hitRect } from './input-controls.js';
import { SaltlineAudio } from './audio-synth.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const detail = buildGroundDetail();
const audio = new SaltlineAudio();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let mode = 'menu'; // menu | flying | paused
let state = newSortie(2);
let cockpit = false;
let hoverSortie = 2;
let toast = null;
let dropButtonRect = null;
let sortieCards = [];
let elapsed = 0;
const particles = [];
const falling = []; // world-space bags / letters under way down
const rng = mulberry32(987654);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(480 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function startSortie(id) {
  state = newSortie(id);
  mode = 'flying';
  cockpit = false;
  falling.length = 0;
  particles.length = 0;
  showToast(`${state.sortie.name} — 7 LETTERS, THEN RUNWAY 27`, '#0e6b7a', 3.2);
}

function showToast(text, colour = '#ffb020', seconds = 2.6) {
  toast = { text, colour, until: elapsed + seconds };
}

function doDrop() {
  if (mode !== 'flying') return;
  audio.ensureStarted();
  if (dropBallast(state)) {
    falling.push({ kind: 'bag', x: state.x, z: state.z, altFt: state.altFt - 30, vy: -60, spin: rng() * 6 });
    audio.ballastDropped();
    showToast(`BALLAST DROPPED — ${state.bagsAboard}/9 LEFT · GONE FOR GOOD`, '#e8503a', 2.8);
  } else {
    showToast('LEDGER EMPTY — NO BAGS LEFT TO DROP', '#e03a2a', 2.2);
  }
}

const controls = new Controls(canvas, {
  onDrop: doDrop,
  onCockpit: () => { cockpit = !cockpit; },
  onPause: (key) => {
    if (key === 'escape' && (mode === 'paused' || state.phase !== 'flying')) { mode = 'menu'; return; }
    if (mode === 'flying') mode = 'paused';
    else if (mode === 'paused') mode = 'flying';
  },
  onRestart: () => { if (mode !== 'menu') startSortie(state.sortie.id); },
  onMute: () => { audio.ensureStarted(); showToast(audio.toggleMute() ? 'SOUND OFF [M]' : 'SOUND ON [M]', '#0e6b7a', 1.6); },
  onSortie: (id) => { audio.ensureStarted(); startSortie(id); },
  onConfirm: () => { if (mode === 'menu') { audio.ensureStarted(); startSortie(hoverSortie); } },
  onMouseMove: (x, y) => {
    if (mode === 'menu') {
      const card = sortieCards.find((c) => hitRect(c, x, y));
      if (card) hoverSortie = card.id;
    }
  },
  onClick: (x, y) => {
    audio.ensureStarted();
    if (mode === 'menu') {
      const card = sortieCards.find((c) => hitRect(c, x, y));
      if (card) startSortie(card.id);
      return;
    }
    if (mode === 'flying' && hitRect(dropButtonRect, x, y)) doDrop();
  },
});

function handleEvents() {
  for (const ev of state.events.splice(0)) {
    if (ev.kind === 'letter') {
      audio.letterDelivered();
      showToast(`✉ LETTER ${ev.ring}/7 → ${ev.to}  +${ev.points}`, '#2fae5f', 3);
      burst(640, 196, '#ffb020', 34);
      falling.push({ kind: 'letter', x: state.x, z: state.z, altFt: state.altFt - 24, vy: -34, spin: rng() * 6 });
    } else if (ev.kind === 'scrape') {
      audio.scrape();
      showToast(`RING ${ev.ring} RIM SCRAPE — HULL ${Math.round(state.hullPct)}%`, '#e03a2a', 2.6);
      burst(640, 250, '#e8503a', 20);
    } else if (ev.kind === 'terrain') {
      audio.scrape();
      showToast(`TREETOPS ON ${ev.island.toUpperCase()} ISLAND — HULL ${Math.round(state.hullPct)}%`, '#e03a2a', 2.6);
    } else if (ev.kind === 'stall') {
      audio.stallWarning();
    } else if (ev.kind === 'landed') {
      audio.landed();
      showToast(`TOUCHDOWN RUNWAY 27 — GRADE ${ev.grade}`, '#2fae5f', 3.4);
    } else if (ev.kind === 'crashed') {
      audio.crashed();
    }
  }
}

function burst(x, y, colour, n) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = 60 + rng() * 240;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.9, colour, r: 2 + rng() * 3 });
  }
}

function updateParticles(dt) {
  // Slipstream streaks off both wingtips, faster with speed.
  if (mode === 'flying' && state.phase === 'flying' && !cockpit) {
    for (const sx of [-1, 1]) {
      if (rng() < 0.75) {
        particles.push({
          x: 640 + sx * 262, y: 292 + rng() * 16,
          vx: sx * (60 + rng() * 70), vy: 150 + state.speedKt * 1.5,
          life: 0.55, colour: 'rgba(255,255,255,0.75)', r: 2.2, streak: true,
        });
      }
    }
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.streak ? 0 : 300) * dt; p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i];
    f.vy -= (f.kind === 'bag' ? 320 : 90) * dt;
    f.altFt += f.vy * dt;
    f.spin += dt * 3;
    if (f.altFt <= 0) {
      burst(640, 430, f.kind === 'bag' ? '#c9a86a' : '#fff3dc', 12);
      falling.splice(i, 1);
    }
  }
}

function drawFalling(project) {
  for (const f of falling) {
    const p = project(f.x, f.z, Math.max(0, f.altFt) / 3.28084);
    if (!p) continue;
    const s = Math.max(0.4, Math.min(1.6, p.scale * 9));
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(f.spin) * 0.5); ctx.scale(s, s);
    if (f.kind === 'bag') {
      ctx.fillStyle = '#c9a86a'; ctx.strokeStyle = '#8a6d38'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -16); ctx.lineTo(7, -16);
      ctx.quadraticCurveTo(17, -2, 15, 10); ctx.quadraticCurveTo(13, 20, 0, 20);
      ctx.quadraticCurveTo(-13, 20, -15, 10); ctx.quadraticCurveTo(-17, -2, -7, -16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a6d38'; ctx.fillRect(-8, -20, 16, 6);
    } else {
      ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#c33d2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(-17, -11, 34, 22); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-17, -11); ctx.lineTo(0, 3); ctx.lineTo(17, -11); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawShearStreaks(t) {
  if (!state.inShear) return;
  ctx.strokeStyle = 'rgba(124,92,246,0.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const seed = i * 173.3;
    const x = ((seed + t * 620) % 1500) - 110;
    const y = 90 + ((i * 67) % 300) + Math.sin(t * 6 + i) * 9;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 74, y - 13); ctx.stroke();
  }
}

function drawControlsHint() {
  panel(ctx, 10, 386, 146, 86, 'CONTROLS');
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '800 11.5px system-ui, sans-serif';
  const lines = ['ARROWS TURN/PITCH', 'W/S THROTTLE', 'B DROP · C COCKPIT', 'MOUSE STEERS · P PAUSE'];
  lines.forEach((line, i) => ctx.fillText(line, 20, 428 + i * 15));
  ctx.fillStyle = TEAL; ctx.font = '900 11px system-ui, sans-serif';
}

function render(t) {
  drawSky(ctx, state, t);
  drawGroundBase(ctx, state);
  const project = drawTerrain(ctx, state, detail, t);
  drawFalling(project);
  drawShearStreaks(t);
  if (cockpit && mode !== 'menu') {
    drawCockpitFrame(ctx, state, t);
  } else if (state.phase === 'debrief' || state.phase === 'crashed') {
    drawMailPlane(ctx, state, t, 268, 338, 0.8); // parked left of the ledger
  } else {
    drawMailPlane(ctx, state, t, 640, mode === 'menu' ? 348 : 322, mode === 'menu' ? 0.92 : 1);
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
    ctx.fillStyle = p.colour;
    if (p.streak) ctx.fillRect(p.x, p.y, 2.6, 10);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;

  if (mode === 'menu') {
    drawMissionStrip(ctx, state);
    sortieCards = drawSortieSelect(ctx, hoverSortie, t);
    return;
  }
  drawMissionStrip(ctx, state);
  dropButtonRect = drawBallastRail(ctx, state, t).dropButton;
  drawLetterRack(ctx, state);
  drawShearPanel(ctx, state, t);
  if (cockpit) {
    drawDeltaChart(ctx, state, 166, 292, 252, 180);
    drawCockpitGauges(ctx, state);
  } else {
    drawDeltaChart(ctx, state, 1124, 346, 146, 126);
    drawControlsHint();
    drawInstrumentCluster(ctx, state);
  }
  drawWarnings(ctx, state, t);
  drawToast(ctx, toast, t);
  if (state.phase === 'debrief' || state.phase === 'crashed') drawDebrief(ctx, state);
  if (mode === 'paused') drawPauseCard(ctx);
}

// Staged screenshot states: real game state, frozen clock, seeded particles.
function stageShot(name) {
  mode = 'flying';
  elapsed = 42;
  if (name === 'cover') {
    state = newSortie(2);
    Object.assign(state, {
      x: -110, z: 400, altFt: 852, headingDeg: 14, speedKt: 104, throttle: 0.78,
      pitch: 0.12, bank: 0.18, vyFpm: 320, fuelPct: 71, hullPct: 92,
      bagsAboard: 9, bagsDropped: 0, lettersDelivered: 3, nextRing: 3,
      score: 1240, t: 154, driftKt: 3.1,
    });
    falling.push({ kind: 'letter', x: -60, z: 1050, altFt: 430, vy: -40, spin: 1.2 });
    seedSlipstream();
  } else if (name === 'cockpit') {
    state = newSortie(2);
    Object.assign(state, {
      x: -700, z: 2050, altFt: 1010, headingDeg: 318, speedKt: 98, throttle: 0.74,
      pitch: 0.2, bank: -0.3, vyFpm: 480, fuelPct: 63, hullPct: 88,
      bagsAboard: 7, bagsDropped: 2, lettersDelivered: 4, nextRing: 4,
      score: 1715, t: 226, driftKt: 5.4,
    });
    cockpit = true;
  } else if (name === 'shear') {
    state = newSortie(2);
    Object.assign(state, {
      x: 1250, z: 430, altFt: 716, headingDeg: 96, speedKt: 88, throttle: 0.86,
      pitch: -0.08, bank: 0.62, vyFpm: -260, fuelPct: 58, hullPct: 83,
      bagsAboard: 6, bagsDropped: 3, lettersDelivered: 2, nextRing: 2,
      score: 860, t: 118, driftKt: 8.7, shearKt: 17.4,
    });
    state.inShear = { name: 'SHEAR B', strengthKt: 20 };
    falling.push({ kind: 'bag', x: 1750, z: 150, altFt: 520, vy: -180, spin: 2.1 });
    showToast('BALLAST DROPPED — 6/9 LEFT · GONE FOR GOOD', '#e8503a', 99);
    seedSlipstream();
  } else if (name === 'debrief') {
    state = newSortie(2);
    Object.assign(state, {
      phase: 'debrief', x: 1250, z: -3950, altFt: 150, headingDeg: 266,
      speedKt: 68, throttle: 0.22, pitch: -0.1, bank: 0.1, vyFpm: -180,
      fuelPct: 41, hullPct: 83, bagsAboard: 6, bagsDropped: 3,
      lettersDelivered: 7, nextRing: 7, score: 1986, t: 402, grade: 'A',
      ledger: [
        ['LETTERS THROUGH RINGS', 1246],
        ['LETTER BONUS 7/7', 280],
        ['CENTRELINE 12 M OFF', 136],
        ['GENTLE TOUCHDOWN', 140],
        ['BALLAST KEPT 6/9 · STEADY', 80],
        ['FUEL LEFT 41%', 66],
        ['HULL LEFT 83%', 116],
      ],
    });
    seedSlipstream();
  }
}

function seedSlipstream() {
  const seedRng = mulberry32(4242);
  for (let i = 0; i < 26; i++) {
    const sx = i % 2 === 0 ? -1 : 1;
    particles.push({
      x: 640 + sx * (252 + seedRng() * 84), y: 294 + seedRng() * 92,
      vx: sx * 80, vy: 200, life: 0.25 + seedRng() * 0.5,
      colour: 'rgba(255,255,255,0.55)', r: 2.2, streak: true,
    });
  }
}

if (shotName) stageShot(shotName);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) {
    elapsed += dt;
    if (mode === 'flying' && state.phase === 'flying') {
      stepFlight(state, controls.read(), dt);
      handleEvents();
    }
    updateParticles(dt);
    audio.setEngine(state.throttle, state.speedKt, mode === 'flying' && state.phase === 'flying');
  }
  render(elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks: the same state and model the player flies.
window.__saltline = {
  inventory: INVENTORY,
  controls,
  get state() { return state; },
  get mode() { return mode; },
  start: startSortie,
  drop: doDrop,
  step: (dt, input = {}) => { stepFlight(state, input, dt); handleEvents(); return state; },
  setCockpit: (v) => { cockpit = Boolean(v); },
};
