// Flight model: throttle/turn discipline, stall, fuel, hull, and the
// BALLAST LEDGER — 9 sandbags; a drop is permanent for the sortie.
// Dropping lowers stall speed and adds climb, but every bag gone adds
// crosswind drift and landing instability. No DOM here: Node tests fly it.
import { ISLANDS, LETTER_RINGS, SHEAR_ZONES, WORLD } from './world-data.js';
import { sortieById } from './missions.js';

export const BALLAST_TOTAL = 9;
const FT_PER_M = 3.28084;
const KT_TO_MS = 0.514444;

export function stallSpeedKt(bagsAboard) {
  // Heavy plane stalls fast; each dropped bag buys 2.2 kt of slow flight.
  return 40 + bagsAboard * 2.2; // 59.8 kt full, 40 kt empty
}
export function driftKtPerBag() { return 1.6; }
export function landingInstability(bagsAboard) {
  return (BALLAST_TOTAL - bagsAboard) / BALLAST_TOTAL; // 0 steady .. 1 feather
}

export function newSortie(sortieId) {
  const sortie = sortieById(sortieId);
  return {
    phase: 'flying', // flying | debrief | crashed
    sortie,
    t: 0,
    x: -2600, z: -4200, altFt: 620,
    headingDeg: 78, speedKt: 96, throttle: 0.72,
    pitch: 0, bank: 0, vyFpm: 0,
    fuelPct: sortie.fuelPct, hullPct: 100,
    bagsAboard: BALLAST_TOTAL, bagsDropped: 0,
    lettersDelivered: 0, nextRing: 0,
    score: 0, events: [],
    stalled: false, inShear: null, shearKt: 0, driftKt: 0,
    scrapeCooldown: 0, grade: null, ledger: [],
    mouseSteer: false,
  };
}

// The one irreversible act. Returns true only when a bag actually falls.
export function dropBallast(state) {
  if (state.phase !== 'flying' || state.bagsAboard <= 0) return false;
  state.bagsAboard -= 1;
  state.bagsDropped += 1;
  state.events.push({ kind: 'ballast', bagsLeft: state.bagsAboard, t: state.t });
  return true;
}

function angDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function ringTarget(state) {
  if (state.nextRing >= LETTER_RINGS.length) return null;
  const ring = LETTER_RINGS[state.nextRing];
  return { ...ring, altFt: Math.round(ring.altFt * state.sortie.ringAltScale) };
}

export function stepFlight(state, input, dt) {
  if (state.phase !== 'flying') return state;
  const s = state.sortie;
  state.t += dt;
  state.scrapeCooldown = Math.max(0, state.scrapeCooldown - dt);

  // Throttle: W/S or Shift/Ctrl; fuel burn grows with the square of demand.
  if (input.throttleUp) state.throttle = Math.min(1, state.throttle + dt * 0.55);
  if (input.throttleDown) state.throttle = Math.max(0, state.throttle - dt * 0.55);
  if (state.fuelPct <= 0) state.throttle = 0;
  state.fuelPct = Math.max(0, state.fuelPct - Math.pow(state.throttle, 1.7) * 0.62 * s.fuelBurn * dt);

  // Turn discipline: bank builds, heading follows bank, hard turns bleed speed.
  const turnInput = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.mouseBank ?? 0);
  state.bank += (Math.max(-1, Math.min(1, turnInput)) * 0.92 - state.bank) * Math.min(1, dt * 3.2);
  state.headingDeg = (state.headingDeg + state.bank * 26 * dt + 360) % 360;

  // Pitch: arrows / mouse; light planes answer faster and climb easier.
  const pitchInput = (input.up ? 1 : 0) - (input.down ? 1 : 0) + (input.mousePitch ?? 0);
  const agility = 1 + (BALLAST_TOTAL - state.bagsAboard) * 0.07;
  state.pitch += (Math.max(-1, Math.min(1, pitchInput)) - state.pitch) * Math.min(1, dt * 2.6 * agility);

  // Speed: thrust vs drag vs climb; stall when slow for the weight aboard.
  const stallKt = stallSpeedKt(state.bagsAboard);
  const thrust = state.throttle * 46;
  const drag = (state.speedKt - 52) * 0.16 + Math.abs(state.bank) * 7;
  state.speedKt += (thrust - drag - state.pitch * 17) * dt;
  state.speedKt = Math.max(24, Math.min(168, state.speedKt));
  const wasStalled = state.stalled;
  state.stalled = state.speedKt < stallKt;
  if (state.stalled && !wasStalled) state.events.push({ kind: 'stall', t: state.t });

  // Vertical: pitch and excess speed lift; stall drops the nose hard.
  const liftBonus = (BALLAST_TOTAL - state.bagsAboard) * 55; // fpm per bag gone
  let vy = state.pitch * 1150 + (state.speedKt - stallKt) * 9 + liftBonus - 160;
  if (state.stalled) vy = -1450;
  state.vyFpm += (vy - state.vyFpm) * Math.min(1, dt * 2.2);
  state.altFt += (state.vyFpm / 60) * dt;

  // Wind + ballast drift + shear shove: the ledger made physical.
  const windRad = ((s.windFromDeg + 180) * Math.PI) / 180;
  const headRad = (state.headingDeg * Math.PI) / 180;
  state.driftKt = s.windKt * Math.sin(windRad - headRad) * (0.35 + landingInstability(state.bagsAboard));
  state.inShear = null; state.shearKt = 0;
  for (const zone of SHEAR_ZONES) {
    const d = Math.hypot(state.x - zone.x, state.z - zone.z);
    if (d < zone.r && state.altFt < 1500) {
      state.inShear = zone;
      state.shearKt = zone.strengthKt * s.shearScale * (1 - d / zone.r);
      state.headingDeg = (state.headingDeg + Math.sin(state.t * 2.7) * state.shearKt * 0.14 * dt * 10 + 360) % 360;
      state.altFt += Math.cos(state.t * 3.9) * state.shearKt * 1.5 * dt;
    }
  }

  // Move over the delta.
  const vMs = state.speedKt * KT_TO_MS;
  const driftMs = state.driftKt * KT_TO_MS;
  state.x += (Math.sin(headRad) * vMs + Math.cos(headRad) * driftMs) * dt;
  state.z += (Math.cos(headRad) * vMs - Math.sin(headRad) * driftMs) * dt;
  const lim = WORLD.size / 2 + 600;
  state.x = Math.max(-lim, Math.min(lim, state.x));
  state.z = Math.max(-lim, Math.min(lim, state.z));
  state.altFt = Math.min(3200, state.altFt);

  checkRing(state);
  checkTerrain(state);
  if (state.altFt <= 0) touchDown(state);
  if (state.hullPct <= 0 && state.phase === 'flying') crash(state, 'HULL GONE — the delta keeps the mail.');
  return state;
}

function checkRing(state) {
  const ring = ringTarget(state);
  if (!ring) return;
  const dh = Math.hypot(state.x - ring.x, state.z - ring.z);
  const dvFt = Math.abs(state.altFt - ring.altFt);
  const through = dh < ring.r * 0.92 && dvFt < ring.r * FT_PER_M * 0.42;
  const rimScrape = !through && dh < ring.r * 1.28 && dvFt < ring.r * FT_PER_M * 0.55;
  if (through) {
    const centreBonus = Math.round(60 * (1 - dh / ring.r));
    const points = 150 + centreBonus;
    state.score += points;
    state.lettersDelivered += 1;
    state.nextRing += 1;
    state.events.push({ kind: 'letter', ring: ring.n, to: ring.to, points, t: state.t });
  } else if (rimScrape && state.scrapeCooldown <= 0) {
    state.hullPct = Math.max(0, state.hullPct - 9);
    state.scrapeCooldown = 1.6;
    state.events.push({ kind: 'scrape', ring: ring.n, t: state.t });
  }
}

function checkTerrain(state) {
  for (const isle of ISLANDS) {
    const d = Math.hypot(state.x - isle.x, state.z - isle.z);
    if (d < isle.r * 0.82 && state.altFt < isle.h && state.scrapeCooldown <= 0) {
      state.hullPct = Math.max(0, state.hullPct - 14);
      state.altFt = isle.h + 60;
      state.scrapeCooldown = 1.6;
      state.events.push({ kind: 'terrain', island: isle.name, t: state.t });
    }
  }
}

export function landingAssessment(state) {
  const rw = WORLD.runway;
  const along = Math.abs(state.x - rw.x); // runway runs east-west, heading 270
  const across = Math.abs(state.z - rw.z);
  const onStrip = along < rw.length / 2 && across < rw.width / 2 + 26;
  const headingOk = Math.abs(angDiff(state.headingDeg, rw.headingDeg)) < 38 ||
    Math.abs(angDiff(state.headingDeg, 90)) < 38;
  return { onStrip, headingOk, centreOffM: Math.round(across), alongM: Math.round(along) };
}

function touchDown(state) {
  state.altFt = 0;
  const land = landingAssessment(state);
  const sink = Math.abs(Math.min(0, state.vyFpm));
  const gentle = sink < 420 && state.speedKt < 92;
  if (!land.onStrip || !land.headingOk || sink > 1150 || state.speedKt > 132) {
    crash(state, !land.onStrip ? 'DOWN IN THE SALT — off Runway 27.'
      : sink > 1150 ? 'ARRIVED, NOT LANDED — sink rate broke her.'
      : 'TOO FAST / WRONG WAY on Runway 27.');
    return;
  }
  const wobble = landingInstability(state.bagsAboard);
  const centrePts = Math.max(0, 160 - land.centreOffM * 2);
  const gentlePts = gentle ? 140 : 60;
  const steadyPts = Math.round(120 * (1 - wobble));
  const fuelPts = Math.round(state.fuelPct * 1.6);
  const hullPts = Math.round(state.hullPct * 1.4);
  const letterPts = state.lettersDelivered * 40;
  state.ledger = [
    ['LETTERS THROUGH RINGS', state.score],
    [`LETTER BONUS ${state.lettersDelivered}/7`, letterPts],
    [`CENTRELINE ${land.centreOffM} M OFF`, centrePts],
    [gentle ? 'GENTLE TOUCHDOWN' : 'FIRM TOUCHDOWN', gentlePts],
    [`BALLAST KEPT ${state.bagsAboard}/9 · STEADY`, steadyPts],
    [`FUEL LEFT ${Math.round(state.fuelPct)}%`, fuelPts],
    [`HULL LEFT ${Math.round(state.hullPct)}%`, hullPts],
  ];
  state.score += letterPts + centrePts + gentlePts + steadyPts + fuelPts + hullPts;
  const ratio = state.score / state.sortie.parScore;
  state.grade = state.lettersDelivered === 7 && ratio >= 1.05 ? 'S'
    : ratio >= 0.92 ? 'A' : ratio >= 0.74 ? 'B' : ratio >= 0.55 ? 'C' : 'D';
  state.phase = 'debrief';
  state.events.push({ kind: 'landed', grade: state.grade, t: state.t });
}

function crash(state, why) {
  state.phase = 'crashed';
  state.grade = '—';
  state.crashWhy = why;
  state.ledger = [
    ['LETTERS THROUGH RINGS', state.score],
    [`LETTERS DELIVERED ${state.lettersDelivered}/7`, state.lettersDelivered * 40],
    [`BALLAST DROPPED ${state.bagsDropped}/9 · GONE FOR GOOD`, 0],
    [`HULL LEFT ${Math.max(0, Math.round(state.hullPct))}%`, 0],
  ];
  state.events.push({ kind: 'crashed', why, t: state.t });
}
