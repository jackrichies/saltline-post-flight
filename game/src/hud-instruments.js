// HUD instruments: mission strip, BALLAST LEDGER rail, LETTER RACK,
// WIND SHEAR panel, lit ALT/SPEED/HEADING/FUEL/HULL cluster, delta chart,
// and the round cockpit gauges. Every number printed is live state.
import { ISLANDS, LETTER_RINGS, SHEAR_ZONES, WORLD } from './world-data.js';
import { BALLAST_TOTAL, landingInstability, ringTarget, stallSpeedKt } from './flight-model.js';

export const INK = '#0b2e36';
export const PAPER = 'rgba(255,251,238,0.94)';
export const CORAL = '#e8503a';
export const AMBER = '#ffb020';
export const TEAL = '#0e6b7a';

export function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,40,48,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = PAPER;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(11,46,54,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  if (title) {
    ctx.fillStyle = TEAL; ctx.fillRect(x, y, w, 24);
    ctx.fillStyle = '#fff8ea'; ctx.textAlign = 'center';
    let size = 13.5;
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    while (ctx.measureText(title).width > w - 12 && size > 9) {
      size -= 0.5; ctx.font = `900 ${size}px system-ui, sans-serif`;
    }
    ctx.fillText(title, x + w / 2, y + 17);
  }
}

function bar(ctx, x, y, w, h, frac, colour, warnBelow = 0.25) {
  ctx.fillStyle = 'rgba(11,46,54,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = frac < warnBelow ? '#e03a2a' : colour;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill(); }
}

export function drawMissionStrip(ctx, state) {
  ctx.fillStyle = 'rgba(7,48,58,0.92)'; ctx.fillRect(0, 0, 1280, 36);
  ctx.fillStyle = AMBER; ctx.fillRect(0, 36, 1280, 3);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff8ea';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText('✉ SALTLINE POST', 14, 25);
  ctx.font = '800 14.5px system-ui, sans-serif'; ctx.fillStyle = '#aee6ef';
  ctx.fillText(state.sortie.name, 232, 24);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff8ea'; ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText(`LETTERS ${state.lettersDelivered}/7`, 640, 24);
  ctx.textAlign = 'right';
  ctx.fillText(`SCORE ${state.score.toLocaleString('en-US')}`, 1010, 24);
  ctx.fillStyle = '#aee6ef'; ctx.font = '800 14.5px system-ui, sans-serif';
  const mm = String(Math.floor(state.t / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.t % 60)).padStart(2, '0');
  ctx.fillText(`⏱ ${mm}:${ss} · PAR ${state.sortie.parScore}`, 1266, 24);
}

export function drawBallastRail(ctx, state, t) {
  const x = 10, y = 48, w = 146, h = 330;
  panel(ctx, x, y, w, h, 'BALLAST LEDGER');
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`${state.bagsAboard}/9`, x + w / 2, y + 58);
  ctx.font = '800 11px system-ui, sans-serif'; ctx.fillStyle = TEAL;
  ctx.fillText('SANDBAGS ABOARD', x + w / 2, y + 74);
  // 9 bag slots: aboard = plump sack, dropped = struck-through ghost.
  for (let i = 0; i < BALLAST_TOTAL; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const bx = x + 16 + col * 42, by = y + 86 + row * 44;
    const aboard = i < state.bagsAboard;
    ctx.save(); ctx.translate(bx + 17, by + 18);
    ctx.fillStyle = aboard ? '#c9a86a' : 'rgba(160,150,130,0.25)';
    ctx.strokeStyle = aboard ? '#8a6d38' : 'rgba(120,110,90,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -16); ctx.lineTo(6, -16); ctx.quadraticCurveTo(15, -4, 14, 8);
    ctx.quadraticCurveTo(13, 18, 0, 18); ctx.quadraticCurveTo(-13, 18, -14, 8);
    ctx.quadraticCurveTo(-15, -4, -6, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = aboard ? '#8a6d38' : 'rgba(120,110,90,0.6)';
    ctx.fillRect(-7, -19, 14, 5);
    if (!aboard) {
      ctx.strokeStyle = '#e03a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-13, -14); ctx.lineTo(13, 16); ctx.stroke();
    }
    ctx.restore();
  }
  const stall = stallSpeedKt(state.bagsAboard);
  const drift = Math.abs(state.driftKt);
  ctx.fillStyle = INK; ctx.font = '800 12.5px system-ui, sans-serif';
  ctx.fillText(`STALL ${stall.toFixed(0)} KT`, x + w / 2, y + 240);
  ctx.fillStyle = drift > 6 ? '#e03a2a' : TEAL;
  ctx.fillText(`DRIFT ${drift.toFixed(1)} KT`, x + w / 2, y + 259);
  ctx.fillStyle = INK;
  ctx.fillText(`LANDING WOBBLE ${Math.round(landingInstability(state.bagsAboard) * 100)}%`, x + w / 2, y + 278);
  // DROP button (clickable; main.js hit-tests this rect).
  const pulse = state.bagsAboard > 0 ? 0.5 + Math.sin(t * 4) * 0.5 : 0;
  ctx.fillStyle = state.bagsAboard > 0 ? CORAL : 'rgba(150,140,125,0.6)';
  ctx.beginPath(); ctx.roundRect(x + 12, y + 288, w - 24, 34, 8); ctx.fill();
  ctx.strokeStyle = `rgba(255,176,32,${0.35 + pulse * 0.6})`; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x + 12, y + 288, w - 24, 34, 8); ctx.stroke();
  ctx.fillStyle = '#fff8ea'; ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(state.bagsAboard > 0 ? '▼ DROP  [B]' : 'LEDGER EMPTY', x + w / 2, y + 310);
  return { dropButton: { x: x + 12, y: y + 288, w: w - 24, h: 34 } };
}

export function drawLetterRack(ctx, state) {
  const x = 1124, y = 48, w = 146, h = 196;
  panel(ctx, x, y, w, h, 'LETTER RACK · 7');
  LETTER_RINGS.forEach((ring, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const ex = x + 12 + col * 33, ey = y + 36 + row * 34;
    const done = ring.n <= state.lettersDelivered;
    const next = ring.n === state.nextRing + 1;
    ctx.fillStyle = done ? '#cdeeda' : next ? '#ffe3b3' : '#fffdf4';
    ctx.strokeStyle = done ? '#2fae5f' : next ? '#ff8a1e' : '#b09a72';
    ctx.lineWidth = next ? 2.6 : 1.6;
    ctx.beginPath(); ctx.rect(ex, ey, 28, 20); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + 14, ey + 11); ctx.lineTo(ex + 28, ey); ctx.stroke();
    ctx.fillStyle = done ? '#2fae5f' : '#7a2d12';
    ctx.font = '900 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(ring.n), ex + 14, ey + 32);
  });
  const target = ringTarget(state);
  ctx.textAlign = 'center';
  if (target) {
    const dist = Math.hypot(state.x - target.x, state.z - target.z);
    const bearing = (Math.atan2(target.x - state.x, target.z - state.z) * 180) / Math.PI;
    let rel = ((bearing - state.headingDeg + 540) % 360) - 180;
    ctx.fillStyle = INK;
    let nextSize = 13;
    ctx.font = `900 ${nextSize}px system-ui, sans-serif`;
    while (ctx.measureText(`NEXT: ${target.to}`).width > w - 10 && nextSize > 9) {
      nextSize -= 0.5; ctx.font = `900 ${nextSize}px system-ui, sans-serif`;
    }
    ctx.fillText(`NEXT: ${target.to}`, x + w / 2, y + 122);
    ctx.font = '800 12.5px system-ui, sans-serif'; ctx.fillStyle = TEAL;
    ctx.fillText(`${(dist / 1000).toFixed(1)} KM · ${target.altFt} FT`, x + w / 2, y + 140);
    // Bearing arrow relative to nose.
    ctx.save(); ctx.translate(x + w / 2, y + 166); ctx.rotate((rel * Math.PI) / 180);
    ctx.fillStyle = '#ff8a1e';
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(8, 9); ctx.lineTo(0, 3); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = INK; ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(rel === 0 ? 'DEAD AHEAD' : `${Math.abs(Math.round(rel))}° ${rel > 0 ? 'RIGHT' : 'LEFT'}`, x + w / 2, y + 190);
  } else {
    ctx.fillStyle = '#2fae5f'; ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText('ALL 7 DELIVERED', x + w / 2, y + 128);
    ctx.fillStyle = INK; ctx.font = '800 12.5px system-ui, sans-serif';
    if (state.phase === 'debrief') {
      ctx.fillText('LANDED RUNWAY 27', x + w / 2, y + 150);
      ctx.fillStyle = TEAL;
      ctx.fillText(`GRADE ${state.grade} · ${state.score.toLocaleString('en-US')} PTS`, x + w / 2, y + 170);
    } else {
      ctx.fillText('LAND RUNWAY 27 →', x + w / 2, y + 150);
      const dist = Math.hypot(state.x - WORLD.runway.x, state.z - WORLD.runway.z);
      ctx.fillStyle = TEAL;
      ctx.fillText(`${(dist / 1000).toFixed(1)} KM TO STRIP`, x + w / 2, y + 170);
    }
  }
}

export function drawShearPanel(ctx, state, t) {
  const x = 1124, y = 252, w = 146, h = 86;
  panel(ctx, x, y, w, h, 'WIND SHEAR');
  const wind = state.sortie.windKt;
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = '900 20px system-ui, sans-serif';
  ctx.fillText(`${wind} KT`, x + 40, y + 52);
  ctx.font = '800 10.5px system-ui, sans-serif'; ctx.fillStyle = TEAL;
  ctx.fillText(`FROM ${state.sortie.windFromDeg}°`, x + 40, y + 68);
  // Shear meter: live kick inside a column.
  const frac = Math.min(1, state.shearKt / 24);
  bar(ctx, x + 14, y + 74, w - 28, 7, Math.max(0.04, frac), '#7c5cf6', 0);
  if (state.inShear) {
    ctx.fillStyle = (t % 0.7) < 0.45 ? '#e03a2a' : '#7c2fb3';
    ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.fillText(`${state.inShear.name}`, x + 106, y + 48);
    ctx.fillText(`+${state.shearKt.toFixed(0)} KT`, x + 106, y + 64);
  } else {
    ctx.fillStyle = TEAL; ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText('4 SHEAR', x + 106, y + 48);
    ctx.fillText('COLUMNS', x + 106, y + 64);
  }
}

export function drawInstrumentCluster(ctx, state) {
  const x = 300, y = 404, w = 680, h = 68;
  panel(ctx, x, y, w, h, null);
  const cells = [
    { label: 'ALTITUDE', value: `${Math.round(state.altFt)}`, unit: 'FT', colour: INK },
    { label: 'SPEED', value: `${Math.round(state.speedKt)}`, unit: 'KT', colour: state.stalled ? '#e03a2a' : INK },
    { label: 'HEADING', value: `${String(Math.round(state.headingDeg) % 360).padStart(3, '0')}°`, unit: '', colour: INK },
    { label: 'VERT', value: `${state.vyFpm >= 0 ? '+' : ''}${Math.round(state.vyFpm / 10) * 10}`, unit: 'FPM', colour: state.vyFpm < -700 ? '#e03a2a' : TEAL },
  ];
  cells.forEach((cell, i) => {
    const cx = x + 78 + i * 128;
    ctx.textAlign = 'center';
    ctx.fillStyle = TEAL; ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.fillText(cell.label, cx, y + 20);
    ctx.fillStyle = cell.colour; ctx.font = '900 31px system-ui, sans-serif';
    ctx.fillText(cell.value, cx - (cell.unit ? 12 : 0), y + 54);
    if (cell.unit) {
      ctx.font = '900 12px system-ui, sans-serif'; ctx.fillStyle = TEAL; ctx.textAlign = 'left';
      ctx.fillText(cell.unit, cx + 30, y + 54);
    }
    if (i < 3) { ctx.fillStyle = 'rgba(11,46,54,0.18)'; ctx.fillRect(x + 142 + i * 128, y + 12, 2, h - 24); }
  });
  // Fuel + hull + throttle stacked bars at the cluster's right end.
  const bx = x + 528, bw = 132;
  const rows = [
    ['FUEL', state.fuelPct / 100, '#e8a020', `${Math.round(state.fuelPct)}%`],
    ['HULL', state.hullPct / 100, '#2fae5f', `${Math.round(state.hullPct)}%`],
    ['THR', state.throttle, CORAL, `${Math.round(state.throttle * 100)}%`],
  ];
  rows.forEach(([label, frac, colour, text], i) => {
    const ry = y + 12 + i * 19;
    ctx.textAlign = 'left'; ctx.fillStyle = TEAL; ctx.font = '900 10.5px system-ui, sans-serif';
    ctx.fillText(label, bx, ry + 9);
    bar(ctx, bx + 34, ry, bw - 62, 10, frac, colour);
    ctx.fillStyle = INK; ctx.font = '900 11.5px system-ui, sans-serif';
    ctx.fillText(text, bx + bw - 24, ry + 9);
  });
}

export function drawDeltaChart(ctx, state, x, y, w, h, title = w > 200 ? 'DELTA CHART · 14 ISLES' : 'DELTA CHART · 14') {
  panel(ctx, x, y, w, h, title);
  const mapX = (wx) => x + 8 + ((wx + 6000) / 12000) * (w - 16);
  const mapY = (wz) => y + h - 8 - ((wz + 6000) / 12000) * (h - 40);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 4, y + 27, w - 8, h - 32, 6); ctx.clip();
  ctx.fillStyle = '#bde8e2'; ctx.fillRect(x, y + 24, w, h - 24);
  ctx.fillStyle = '#f7f0d2';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2 + 12, w * 0.46, h * 0.36, 0.2, 0, Math.PI * 2); ctx.fill();
  for (const zone of SHEAR_ZONES) {
    ctx.fillStyle = 'rgba(124,92,246,0.35)';
    ctx.beginPath(); ctx.arc(mapX(zone.x), mapY(zone.z), Math.max(4, (zone.r / 12000) * w), 0, Math.PI * 2); ctx.fill();
  }
  for (const isle of ISLANDS) {
    ctx.fillStyle = isle.tint;
    ctx.beginPath(); ctx.arc(mapX(isle.x), mapY(isle.z), Math.max(2.2, (isle.r / 12000) * w * 0.8), 0, Math.PI * 2); ctx.fill();
  }
  // Runway 27 strip.
  ctx.strokeStyle = '#3d4a4f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mapX(WORLD.runway.x - 750), mapY(WORLD.runway.z));
  ctx.lineTo(mapX(WORLD.runway.x + 750), mapY(WORLD.runway.z));
  ctx.stroke();
  ctx.fillStyle = '#3d4a4f'; ctx.font = '900 9.5px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('27', mapX(WORLD.runway.x + 780), mapY(WORLD.runway.z) + 3);
  LETTER_RINGS.forEach((ring) => {
    const done = ring.n <= state.lettersDelivered;
    const next = ring.n === state.nextRing + 1;
    ctx.strokeStyle = done ? '#2fae5f' : next ? '#ff8a1e' : 'rgba(200,120,40,0.6)';
    ctx.lineWidth = next ? 2.6 : 1.6;
    ctx.beginPath(); ctx.arc(mapX(ring.x), mapY(ring.z), next ? 6.5 : 4.6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = done ? '#2fae5f' : '#7a2d12';
    ctx.font = '900 8.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(ring.n), mapX(ring.x), mapY(ring.z) + 3);
  });
  // Own ship: coral arrow on heading.
  ctx.save();
  ctx.translate(mapX(state.x), mapY(state.z));
  ctx.rotate((state.headingDeg * Math.PI) / 180);
  ctx.fillStyle = CORAL; ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 2.6); ctx.lineTo(-5.5, 6); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function gauge(ctx, cx, cy, r, label, valueText, frac, colour, redFrom = null) {
  ctx.fillStyle = '#10262c';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8c9a0'; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = i % 5 === 0 ? r - 9 : r - 6;
    ctx.strokeStyle = redFrom !== null && i / 10 >= redFrom ? '#e03a2a' : '#f5ecd2';
    ctx.lineWidth = i % 5 === 0 ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 10), cy + Math.sin(na) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center'; ctx.fillStyle = '#aee6ef';
  ctx.font = '900 10px system-ui, sans-serif';
  ctx.fillText(label, cx, cy + r * 0.52);
  ctx.fillStyle = '#fff8ea'; ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText(valueText, cx, cy + r * 0.52 + 15);
}

export function drawCockpitGauges(ctx, state) {
  // Artificial horizon centre, ALT/SPEED/HEADING dials lit around it.
  const hx = 640, hy = 428, hr = 30;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-state.bank * 0.7);
  ctx.fillStyle = '#3fa8c8'; ctx.fillRect(-hr - 8, -hr - 8 + state.pitch * 22, (hr + 8) * 2, hr + 8);
  ctx.fillStyle = '#c9a86a'; ctx.fillRect(-hr - 8, state.pitch * 22, (hr + 8) * 2, hr + 8);
  ctx.fillStyle = '#fff8ea'; ctx.fillRect(-hr, state.pitch * 22 - 1.4, hr * 2, 2.8);
  ctx.restore();
  ctx.strokeStyle = '#d8c9a0'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 24, hy); ctx.lineTo(hx - 8, hy); ctx.lineTo(hx, hy + 6);
  ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 24, hy); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff8ea'; ctx.font = '900 9.5px system-ui, sans-serif';
  ctx.fillText('HORIZON', hx, hy + hr - 5);

  gauge(ctx, 486, 428, 32, 'ALT FT', `${Math.round(state.altFt)}`, state.altFt / 1600, '#7fe0a8');
  gauge(ctx, 562, 428, 32, 'SPEED KT', `${Math.round(state.speedKt)}`, state.speedKt / 170, '#ffb020', 0.88);
  gauge(ctx, 718, 428, 32, 'HEADING', `${String(Math.round(state.headingDeg) % 360).padStart(3, '0')}°`, (state.headingDeg % 360) / 360, '#aee6ef');
  gauge(ctx, 794, 428, 32, 'FUEL %', `${Math.round(state.fuelPct)}`, state.fuelPct / 100, '#e8a020');
  // Ballast + hull telltales as lit lamps.
  ctx.textAlign = 'left';
  const lamps = [
    [`BALLAST ${state.bagsAboard}/9`, state.bagsAboard > 0 ? '#7fe0a8' : '#e03a2a'],
    [`HULL ${Math.round(state.hullPct)}%`, state.hullPct > 35 ? '#7fe0a8' : '#e03a2a'],
    [state.stalled ? 'STALL!' : `STALL ${stallSpeedKt(state.bagsAboard).toFixed(0)} KT`, state.stalled ? '#e03a2a' : '#aee6ef'],
  ];
  lamps.forEach(([text, colour], i) => {
    const ly = 410 + i * 21;
    ctx.fillStyle = colour;
    ctx.beginPath(); ctx.arc(852, ly - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8ea'; ctx.font = '900 12.5px system-ui, sans-serif';
    ctx.fillText(text, 864, ly);
  });
}

export function drawWarnings(ctx, state, t) {
  const msgs = [];
  if (state.stalled) msgs.push(['⚠ STALL — NOSE DOWN / DROP BALLAST', '#e03a2a']);
  if (state.inShear) msgs.push([`⚠ ${state.inShear.name} — SHEAR +${state.shearKt.toFixed(0)} KT`, '#7c2fb3']);
  if (state.fuelPct < 18 && state.phase === 'flying') msgs.push([`⚠ FUEL ${Math.round(state.fuelPct)}% — RUNWAY 27 SOON`, '#c26a00']);
  if (state.hullPct < 40 && state.phase === 'flying') msgs.push([`⚠ HULL ${Math.round(state.hullPct)}% — FLY GENTLE`, '#e03a2a']);
  msgs.slice(0, 2).forEach(([text, colour], i) => {
    if ((t % 0.9) > 0.72) return; // blink
    ctx.font = '900 16px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 34;
    ctx.fillStyle = 'rgba(255,248,234,0.95)';
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 48 + i * 34, w, 28, 8); ctx.fill();
    ctx.strokeStyle = colour; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = colour; ctx.textAlign = 'center';
    ctx.fillText(text, 640, 68 + i * 34);
  });
}
