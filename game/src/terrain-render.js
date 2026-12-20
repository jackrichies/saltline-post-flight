// Terrain render: bright-noon pseudo-3D over the turquoise delta.
// Salt pans, braided river, 14 named islands, Runway 27, shear columns,
// and the 7 letter-rings — painter-sorted far to near from the chase camera.
import { ISLANDS, LETTER_RINGS, RIVER, RIVER_BRANCH, SHEAR_ZONES, WORLD } from './world-data.js';

export const VIEW = { w: 1280, h: 480, cx: 640, horizon: 172, focal: 640 };
const FT = 3.28084;

export function makeProjector(state) {
  const head = (state.headingDeg * Math.PI) / 180;
  const sinH = Math.sin(head), cosH = Math.cos(head);
  const camAltM = state.altFt / FT + 52;
  const horizonY = VIEW.horizon + state.pitch * 44;
  return function project(x, z, altM = 0) {
    const dx = x - state.x, dz = z - state.z;
    const fwd = dx * sinH + dz * cosH;
    const right = dx * cosH - dz * sinH;
    if (fwd < 24) return null;
    const sx = VIEW.cx + (right / fwd) * VIEW.focal;
    const sy = horizonY + ((camAltM - altM) / fwd) * VIEW.focal
      + (right / fwd) * state.bank * 120;
    return { x: sx, y: sy, fwd, scale: VIEW.focal / fwd };
  };
}

function poly(ctx, pts, fill, stroke, lineWidth = 1) {
  if (pts.some((p) => !p)) return false;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  return true;
}

export function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 90);
  g.addColorStop(0, '#2fa8d8'); g.addColorStop(0.55, '#7fd0e8'); g.addColorStop(1, '#d8f2ee');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Noon sun, high right, with a hard white core and warm halo.
  const sunX = 1010 - ((state.headingDeg * 2.2) % 360), sunY = 58;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255,252,220,0.95)');
  halo.addColorStop(0.25, 'rgba(255,240,180,0.55)');
  halo.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
  // Seeded noon clouds drifting against heading.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 22; i++) {
    const seedA = (i * 137.5) % 360;
    let sx = ((seedA - state.headingDeg + 540) % 360 - 180) * 7.4 + VIEW.cx;
    const sy = 34 + ((i * 53) % 108);
    const s = 0.55 + ((i * 29) % 10) / 14;
    if (sx < -160 || sx > VIEW.w + 160) continue;
    for (const [ox, oy, r] of [[0, 0, 34], [-30, 6, 24], [32, 7, 26], [4, -13, 24]]) {
      ctx.beginPath(); ctx.ellipse(sx + ox * s, sy + oy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Far sea band at the horizon.
  ctx.fillStyle = '#35b6c4';
  ctx.fillRect(0, VIEW.horizon + state.pitch * 44 - 6, VIEW.w, 16);
}

export function drawGroundBase(ctx, state) {
  const hy = VIEW.horizon + state.pitch * 44 + 8;
  const g = ctx.createLinearGradient(0, hy, 0, VIEW.h);
  g.addColorStop(0, '#e9f4e4'); g.addColorStop(0.35, '#f7f3df'); g.addColorStop(1, '#efe6c8');
  ctx.fillStyle = g;
  ctx.fillRect(0, hy, VIEW.w, VIEW.h - hy);
}

function ribbon(ctx, project, line, widthM, colour) {
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const mid = project((ax + bx) / 2, (az + bz) / 2);
    if (!mid || mid.fwd < 300) continue; // near segments pass under the plane
    const mx = bx - ax, mz = bz - az, len = Math.hypot(mx, mz) || 1;
    const px = (-mz / len) * widthM, pz = (mx / len) * widthM;
    const pts = [
      project(ax + px, az + pz), project(bx + px, bz + pz),
      project(bx - px, bz - pz), project(ax - px, az - pz),
    ];
    if (pts.every(Boolean)) poly(ctx, pts, colour, 'rgba(14,107,122,0.45)', 1.4);
  }
}

export function drawTerrain(ctx, state, detail, t) {
  const project = makeProjector(state);
  const jobs = []; // {fwd, draw} painter queue
  const queue = (x, z, draw) => {
    const p = project(x, z);
    if (p && p.fwd < 8200) jobs.push({ fwd: p.fwd, draw });
  };

  for (const pan of detail.pans) {
    queue(pan.x, pan.z, () => {
      const pts = [];
      for (let i = 0; i < pan.sides; i++) {
        const a = pan.rot + (i / pan.sides) * Math.PI * 2;
        pts.push(project(pan.x + Math.cos(a) * pan.r, pan.z + Math.sin(a) * pan.r));
      }
      const tone = pan.tone;
      const fill = tone < 0.4 ? 'rgba(255,252,240,0.85)' : tone < 0.75 ? 'rgba(246,238,205,0.85)' : 'rgba(214,232,205,0.8)';
      poly(ctx, pts, fill, 'rgba(190,170,120,0.55)', 1);
    });
  }
  // River drawn after pans at its own depth via segment midpoints.
  const riverJob = (line, w, c) => {
    for (let i = 0; i < line.length - 1; i++) {
      const mx = (line[i][0] + line[i + 1][0]) / 2, mz = (line[i][1] + line[i + 1][1]) / 2;
      queue(mx, mz, () => ribbon(ctx, project, [line[i], line[i + 1]], w, c));
    }
  };
  riverJob(RIVER, 150, '#27b3c2');
  riverJob(RIVER, 84, '#3fd2dd');
  riverJob(RIVER_BRANCH, 92, '#2ab8c6');
  riverJob(RIVER_BRANCH, 50, '#46d6e0');

  for (const isle of ISLANDS) {
    queue(isle.x, isle.z, () => drawIsland(ctx, project, isle));
  }
  for (const dot of detail.scrub) {
    queue(dot.x, dot.z, () => {
      const p = project(dot.x, dot.z);
      if (!p || p.fwd > 3400) return;
      const r = Math.max(1, dot.s * p.scale);
      ctx.fillStyle = dot.tone < 0.5 ? 'rgba(90,140,70,0.75)' : 'rgba(120,160,80,0.7)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
  queue(WORLD.runway.x, WORLD.runway.z, () => drawRunway(ctx, project, state));
  for (const zone of SHEAR_ZONES) queue(zone.x, zone.z, () => drawShear(ctx, project, zone, state, t));

  jobs.sort((a, b) => b.fwd - a.fwd);
  for (const job of jobs) job.draw();
  drawRings(ctx, project, state, t);
  return project;
}

function drawIsland(ctx, project, isle) {
  const pts = [], rim = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const wob = 1 + 0.16 * Math.sin(a * 3 + isle.x * 0.01);
    pts.push(project(isle.x + Math.cos(a) * isle.r * wob, isle.z + Math.sin(a) * isle.r * 0.78 * wob));
    rim.push(project(isle.x + Math.cos(a) * isle.r * 1.12 * wob, isle.z + Math.sin(a) * isle.r * 0.88 * wob));
  }
  poly(ctx, rim, 'rgba(240,220,170,0.9)'); // sand rim
  if (!poly(ctx, pts, isle.tint, 'rgba(38,84,40,0.65)', 1.6)) return;
  const c = project(isle.x, isle.z);
  if (!c) return;
  // Tree clusters + a white post hut with coral roof on every island.
  const s = c.scale;
  ctx.fillStyle = 'rgba(46,105,52,0.85)';
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + isle.z * 0.01;
    const p = project(isle.x + Math.cos(a) * isle.r * 0.45, isle.z + Math.sin(a) * isle.r * 0.34);
    if (p) { ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(2, 46 * s), Math.max(1.5, 30 * s), 0, 0, Math.PI * 2); ctx.fill(); }
  }
  if (c.fwd < 4200) {
    const hw = Math.max(3, 60 * s), hh = Math.max(2.5, 44 * s);
    ctx.fillStyle = '#fffdf4'; ctx.fillRect(c.x - hw / 2, c.y - hh, hw, hh);
    ctx.fillStyle = '#e8503a';
    ctx.beginPath(); ctx.moveTo(c.x - hw * 0.62, c.y - hh); ctx.lineTo(c.x, c.y - hh * 1.55);
    ctx.lineTo(c.x + hw * 0.62, c.y - hh); ctx.closePath(); ctx.fill();
  }
  if (c.fwd < 3300 && c.fwd > 260) {
    ctx.font = `700 ${Math.max(10, Math.min(17, 9000 / c.fwd))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,250,0.85)';
    const label = `${isle.name.toUpperCase()} ISLAND`;
    ctx.fillText(label, c.x + 1, c.y + Math.max(14, 120 * s) + 1);
    ctx.fillStyle = '#14532d';
    ctx.fillText(label, c.x, c.y + Math.max(14, 120 * s));
  }
}

function drawRunway(ctx, project, state) {
  const rw = WORLD.runway, hl = rw.length / 2, hw = rw.width / 2;
  const corners = [
    project(rw.x - hl, rw.z - hw), project(rw.x + hl, rw.z - hw),
    project(rw.x + hl, rw.z + hw), project(rw.x - hl, rw.z + hw),
  ];
  if (!poly(ctx, corners, '#3d4a4f', '#f5f2e2', 2)) return;
  // Centreline dashes + threshold bars, projected in world space.
  ctx.fillStyle = '#fffdf0';
  for (let d = -hl + 90; d < hl - 60; d += 150) {
    const a = project(rw.x + d, rw.z - 4), b = project(rw.x + d + 80, rw.z - 4);
    const c = project(rw.x + d + 80, rw.z + 4), e = project(rw.x + d, rw.z + 4);
    poly(ctx, [a, b, c, e], '#fffdf0');
  }
  for (const endX of [rw.x - hl + 40, rw.x + hl - 40]) {
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const z0 = rw.z + i * 11;
      poly(ctx, [project(endX - 26, z0 - 3.4), project(endX + 26, z0 - 3.4),
        project(endX + 26, z0 + 3.4), project(endX - 26, z0 + 3.4)], '#fffdf0');
    }
  }
  const num = project(rw.x + hl - 190, rw.z);
  if (num && num.fwd < 3800) {
    ctx.font = `900 ${Math.max(14, Math.min(64, 260 * num.scale))}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fffdf0';
    ctx.fillText('27', num.x, num.y);
  }
  // Approach chevrons in the air when all letters are home.
  if (state.lettersDelivered >= 7) {
    ctx.fillStyle = 'rgba(255,176,32,0.9)';
    for (let i = 0; i < 4; i++) {
      const p = project(rw.x + hl + 260 + i * 300, rw.z, 60 + i * 26);
      if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3, 26 * p.scale), 0, Math.PI * 2); ctx.fill(); }
    }
  }
}

function drawShear(ctx, project, zone, state, t) {
  const base = project(zone.x, zone.z);
  if (!base || base.fwd > 5200) return;
  const rx = zone.r * base.scale, top = project(zone.x, zone.z, 460);
  if (!top) return;
  const g = ctx.createLinearGradient(0, top.y, 0, base.y);
  g.addColorStop(0, 'rgba(124,92,246,0.04)');
  g.addColorStop(1, 'rgba(124,92,246,0.30)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(base.x, (base.y + top.y) / 2, rx, Math.abs(base.y - top.y) / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(124,92,246,0.38)'; ctx.lineWidth = 1.6;
  for (let i = -3; i <= 3; i++) {
    if (base.fwd > 3600 && i % 2 !== 0) continue;
    const x = base.x + (i / 3) * rx * 0.8;
    const sway = Math.sin(t * 3 + i * 1.7) * rx * 0.08;
    ctx.beginPath(); ctx.moveTo(x, base.y);
    ctx.quadraticCurveTo(x + sway, (base.y + top.y) / 2, x - sway, top.y); ctx.stroke();
  }
  if (base.fwd < 3400) {
    ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#4c2fb3';
    ctx.fillText(`${zone.name} · ${zone.strengthKt} KT`, base.x, top.y - 8);
  }
}

function drawRings(ctx, project, state, t) {
  const rings = LETTER_RINGS.map((ring) => ({
    ring, p: project(ring.x, ring.z, (ring.altFt * state.sortie.ringAltScale) / FT),
  })).filter((r) => r.p).sort((a, b) => b.p.fwd - a.p.fwd);
  for (const { ring, p } of rings) {
    const isNext = ring.n === state.nextRing + 1;
    const done = ring.n <= state.lettersDelivered;
    const radius = Math.max(7, ring.r * p.scale);
    // Light pillar to the water so the target reads from anywhere.
    const foot = project(ring.x, ring.z);
    if (foot && isNext) {
      const g = ctx.createLinearGradient(0, p.y, 0, foot.y);
      g.addColorStop(0, 'rgba(255,150,30,0.5)'); g.addColorStop(1, 'rgba(255,150,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(p.x - radius * 0.16, p.y, radius * 0.32, Math.max(0, foot.y - p.y));
    }
    ctx.save();
    ctx.shadowColor = isNext ? 'rgba(255,140,20,0.95)' : 'transparent';
    ctx.shadowBlur = isNext ? 26 + Math.sin(t * 5) * 8 : 0;
    ctx.strokeStyle = done ? '#2fae5f' : isNext ? '#ff8a1e' : 'rgba(255,170,80,0.55)';
    ctx.lineWidth = Math.max(3, radius * 0.13);
    ctx.beginPath(); ctx.arc(p.x, p.y, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = done ? 'rgba(47,174,95,0.5)' : 'rgba(255,220,160,0.9)';
    ctx.lineWidth = Math.max(1.5, radius * 0.045);
    ctx.beginPath(); ctx.arc(p.x, p.y, radius * 0.86, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (radius > 26) {
      // Addressed envelope riding the top of the ring + number badge.
      const ew = radius * 0.52, eh = ew * 0.66, ex = p.x, ey = p.y - radius - eh * 0.4;
      ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#c33d2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(ex - ew / 2, ey - eh / 2, ew, eh); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ex - ew / 2, ey - eh / 2); ctx.lineTo(ex, ey + eh * 0.12);
      ctx.lineTo(ex + ew / 2, ey - eh / 2); ctx.stroke();
      ctx.fillStyle = done ? '#2fae5f' : '#c33d2a';
      ctx.beginPath(); ctx.arc(p.x + radius * 0.72, p.y - radius * 0.72, Math.max(9, radius * 0.2), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = `900 ${Math.max(11, radius * 0.26)}px system-ui, sans-serif`;
      ctx.fillText(done ? '✓' : String(ring.n), p.x + radius * 0.72, p.y - radius * 0.72 + Math.max(4, radius * 0.09));
      if (isNext && p.fwd < 4200) {
        ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#7a2d12';
        ctx.fillText(`LETTER ${ring.n} → ${ring.to}`, p.x, p.y + radius + 22);
      }
    }
  }
}
