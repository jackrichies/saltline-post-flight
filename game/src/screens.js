// Screens: sortie select, pause card, and the debrief score ledger that
// closes every flight — grade, line-by-line points, ballast accounted for.
import { SORTIES } from './missions.js';
import { AMBER, CORAL, INK, PAPER, TEAL, panel } from './hud-instruments.js';

export function drawSortieSelect(ctx, hoverId, t) {
  ctx.fillStyle = 'rgba(6,42,52,0.42)'; ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8ea';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(4,40,48,0.55)'; ctx.shadowBlur = 14;
  ctx.fillText('✉ SALTLINE POST', 640, 86);
  ctx.shadowBlur = 0;
  ctx.font = '800 16.5px system-ui, sans-serif'; ctx.fillStyle = '#d9f4f2';
  ctx.fillText('14 islands · 7 letter-rings · 9 ballast bags · 3 sorties · Runway 27', 640, 114);
  ctx.font = '700 14px system-ui, sans-serif'; ctx.fillStyle = '#fff3dc';
  ctx.fillText('Every sandbag you drop is gone for the sortie: lighter and slower-stalling, but drifting harder at landing.', 640, 138);

  const cards = [];
  SORTIES.forEach((sortie, i) => {
    const x = 196 + i * 302, y = 162, w = 284, h = 196;
    const hover = hoverId === sortie.id;
    ctx.save();
    ctx.shadowColor = 'rgba(4,40,48,0.4)'; ctx.shadowBlur = hover ? 22 : 10; ctx.shadowOffsetY = 5;
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = hover ? CORAL : 'rgba(11,46,54,0.5)'; ctx.lineWidth = hover ? 3.4 : 1.8;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
    ctx.fillStyle = [TEAL, '#7c2fb3', '#c26a00'][i];
    ctx.beginPath(); ctx.roundRect(x, y, w, 44, 14); ctx.fill();
    ctx.fillRect(x, y + 30, w, 14);
    ctx.fillStyle = '#fff8ea'; ctx.font = '900 16.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(sortie.name, x + w / 2, y + 29);
    ctx.fillStyle = INK; ctx.font = '700 13.5px system-ui, sans-serif';
    wrapText(ctx, sortie.goal, x + w / 2, y + 70, w - 34, 18);
    ctx.font = '900 14.5px system-ui, sans-serif'; ctx.fillStyle = TEAL;
    ctx.fillText(`WIND ${sortie.windKt} KT · FUEL ${sortie.fuelPct}%`, x + w / 2, y + 128);
    ctx.fillText(`RINGS ×${sortie.ringAltScale.toFixed(2)} ALT · PAR ${sortie.parScore}`, x + w / 2, y + 150);
    ctx.fillStyle = CORAL; ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(`▶ FLY  [${sortie.id}]`, x + w / 2, y + 180);
    cards.push({ id: sortie.id, x, y, w, h });
  });

  ctx.fillStyle = '#fff8ea'; ctx.font = '800 14.5px system-ui, sans-serif';
  ctx.fillText('ARROWS / A D turn + pitch · W S throttle · B drop ballast · C cockpit · mouse steers · P pause · M mute', 640, 398);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#aee6ef';
  ctx.fillText('Fly the 7 rings in order, then land on Runway 27. Click a sortie or press 1 / 2 / 3.', 640, 424);
  return cards;
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, cx, yy); yy += lineH; line = word;
    } else line = trial;
  }
  if (line) ctx.fillText(line, cx, yy);
  return yy;
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = 'rgba(6,42,52,0.20)'; ctx.fillRect(0, 0, 1280, 480);
  const x = 458, y = 52, w = 500, h = 384;
  panel(ctx, x, y, w, h, null);
  ctx.fillStyle = state.phase === 'crashed' ? '#e03a2a' : TEAL;
  ctx.beginPath(); ctx.roundRect(x, y, w, 52, 10); ctx.fill();
  ctx.fillRect(x, y + 38, w, 14);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff8ea';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(state.phase === 'crashed' ? '✉ SORTIE LOST' : '✉ DELIVERY LEDGER — RUNWAY 27', x + w / 2, y + 35);
  if (state.crashWhy) {
    ctx.fillStyle = '#e03a2a'; ctx.font = '900 15.5px system-ui, sans-serif';
    ctx.fillText(state.crashWhy, x + w / 2, y + 78);
  }
  // Grade stamp, rotated like ink on the ledger page.
  ctx.save();
  ctx.translate(x + w - 86, y + 118); ctx.rotate(-0.16);
  ctx.strokeStyle = state.grade === 'S' || state.grade === 'A' ? '#2fae5f' : CORAL;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle; ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText(state.grade ?? '—', 0, 19);
  ctx.font = '900 10.5px system-ui, sans-serif';
  ctx.fillText('GRADE', 0, 34);
  ctx.restore();

  ctx.textAlign = 'left';
  let ly = y + (state.crashWhy ? 112 : 92);
  for (const [label, points] of state.ledger) {
    ctx.fillStyle = INK; ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(label, x + 34, ly);
    ctx.textAlign = 'right'; ctx.fillStyle = TEAL; ctx.font = '900 15.5px system-ui, sans-serif';
    ctx.fillText(points > 0 ? `+${points}` : '0', x + w - 128, ly);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(11,46,54,0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 34, ly + 7); ctx.lineTo(x + w - 128, ly + 7); ctx.stroke();
    ly += 30;
  }
  ctx.fillStyle = INK; ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText(`TOTAL  ${state.score.toLocaleString('en-US')}`, x + 34, ly + 14);
  ctx.font = '800 13.5px system-ui, sans-serif'; ctx.fillStyle = TEAL;
  ctx.fillText(`PAR ${state.sortie.parScore} · BALLAST ${state.bagsAboard}/9 KEPT · ${state.bagsDropped} GONE FOR GOOD`, x + 34, ly + 38);
  ctx.textAlign = 'center'; ctx.fillStyle = CORAL; ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('R  fly it again        1 / 2 / 3  change sortie        ESC  menu', x + w / 2, y + h - 22);
}

export function drawPauseCard(ctx) {
  ctx.fillStyle = 'rgba(6,42,52,0.45)'; ctx.fillRect(0, 0, 1280, 480);
  panel(ctx, 440, 140, 400, 200, 'PAUSED — SALTLINE POST');
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = '800 15.5px system-ui, sans-serif';
  const lines = [
    'ARROWS / A D turn + pitch · W S throttle',
    'B drop ballast (permanent) · C cockpit',
    'Mouse steers when moved · click DROP button',
    'P resume · R restart sortie · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 196 + i * 30));
  ctx.fillStyle = CORAL; ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('▶  P TO RESUME', 640, 322);
}

export function drawToast(ctx, toast, t) {
  if (!toast || t > toast.until) return;
  const alpha = Math.min(1, (toast.until - t) / 0.5);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = '900 17px system-ui, sans-serif';
  const w = ctx.measureText(toast.text).width + 44;
  ctx.fillStyle = 'rgba(255,251,238,0.96)';
  ctx.beginPath(); ctx.roundRect(640 - w / 2, 356, w, 36, 10); ctx.fill();
  ctx.strokeStyle = toast.colour ?? AMBER; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.fillText(toast.text, 640, 380);
  ctx.restore();
}
