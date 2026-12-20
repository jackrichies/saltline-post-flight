// Aircraft render: the coral-red mail plane, giant in chase view, and the
// cockpit frame with lit panel for the C-key view. All vector, all original.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawMailPlane(ctx, state, t, cx = 640, cy = 322, scale = 1) {
  const bank = state.bank * 0.42;
  const bob = Math.sin(t * 2.1) * 3 - state.pitch * 16;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(bank);
  ctx.scale(scale, scale);

  // Soft shadow blob on the salt far below (drawn in plane space, offset down).
  ctx.fillStyle = 'rgba(20,60,60,0.18)';
  ctx.beginPath(); ctx.ellipse(14, 118, 215, 26, 0, 0, Math.PI * 2); ctx.fill();

  // Main wing: broad high wing, coral top, cream underside edge, tip tanks.
  const wingGrad = ctx.createLinearGradient(-270, 0, 270, 0);
  wingGrad.addColorStop(0, '#d63c26'); wingGrad.addColorStop(0.5, '#f0563a'); wingGrad.addColorStop(1, '#d63c26');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-272, -34); ctx.quadraticCurveTo(-278, -52, -252, -56);
  ctx.lineTo(-58, -70); ctx.lineTo(58, -70); ctx.lineTo(252, -56);
  ctx.quadraticCurveTo(278, -52, 272, -34);
  ctx.lineTo(120, -16); ctx.lineTo(-120, -16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3dc'; // cream leading-edge band
  ctx.beginPath();
  ctx.moveTo(-272, -34); ctx.lineTo(272, -34); ctx.lineTo(252, -24); ctx.lineTo(-252, -24);
  ctx.closePath(); ctx.fill();
  // Ailerons deflect with bank — controls that answer, visibly.
  ctx.fillStyle = '#b92f1d';
  const ail = state.bank * 14;
  ctx.beginPath(); ctx.moveTo(-258, -30); ctx.lineTo(-150, -22); ctx.lineTo(-150, -14 + ail); ctx.lineTo(-252, -20 + ail); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(258, -30); ctx.lineTo(150, -22); ctx.lineTo(150, -14 - ail); ctx.lineTo(252, -20 - ail); ctx.closePath(); ctx.fill();
  // Wing lettering + roundels.
  ctx.fillStyle = '#fff8ea'; ctx.textAlign = 'center';
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.fillText('SALTLINE', -146, -36);
  ctx.fillText('POST · 27', 146, -36);
  for (const sx of [-252, 252]) {
    ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.arc(sx, -42, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8503a'; ctx.beginPath(); ctx.arc(sx, -42, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(sx, -42, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  // Nav lights: red left, green right, strobing white tail.
  const strobe = (t % 1.1) < 0.09;
  ctx.fillStyle = '#ff2d2d'; ctx.beginPath(); ctx.arc(-274, -40, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#27e07a'; ctx.beginPath(); ctx.arc(274, -40, 5, 0, Math.PI * 2); ctx.fill();
  if (strobe) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(0, 96, 7, 0, Math.PI * 2); ctx.fill(); }

  // Struts from fuselage to wing.
  ctx.strokeStyle = '#8c2415'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 34, 34); ctx.lineTo(sx * 128, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 40, 52); ctx.lineTo(sx * 170, -34); ctx.stroke();
  }

  // Fuselage: coral spine, cream belly, tapering to the tail cone.
  const body = ctx.createLinearGradient(0, -78, 0, 92);
  body.addColorStop(0, '#f2603f'); body.addColorStop(0.45, '#e8503a');
  body.addColorStop(0.72, '#f6e7c8'); body.addColorStop(1, '#e8d3a8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -86);
  ctx.bezierCurveTo(46, -84, 58, -48, 56, -6);
  ctx.bezierCurveTo(54, 40, 34, 78, 12, 96);
  ctx.lineTo(-12, 96);
  ctx.bezierCurveTo(-34, 78, -54, 40, -56, -6);
  ctx.bezierCurveTo(-58, -48, -46, -84, 0, -86);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,30,16,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // Cheatline + cabin windows (lit warm).
  ctx.fillStyle = '#ffb020'; ctx.fillRect(-55, 6, 110, 7);
  for (let i = 0; i < 4; i++) {
    const wy = -34 + i * 24, ww = 15 - i * 1.6;
    for (const sx of [-1, 1]) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, sx * 38 - ww / 2, wy, ww, 13, 5); ctx.fill();
      ctx.strokeStyle = '#8c2415'; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
  // Cockpit glass with noon glint.
  const glass = ctx.createLinearGradient(-30, -84, 30, -44);
  glass.addColorStop(0, '#bfeaf2'); glass.addColorStop(0.5, '#3d8fa8'); glass.addColorStop(1, '#1d5a70');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -62, 33, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7c2012'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-13, -70, 13, 6, -0.5, 0, Math.PI * 2); ctx.fill();
  // Mail sack bulge + envelope badge on the spine.
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(0, 34, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6d38'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(138,109,56,0.7)'; ctx.lineWidth = 1.6;
  for (const yy of [16, 34, 52]) { ctx.beginPath(); ctx.moveTo(-27, yy); ctx.quadraticCurveTo(0, yy + 7, 27, yy); ctx.stroke(); }
  ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = '#c33d2a'; ctx.lineWidth = 2;
  rr(ctx, -17, 22, 34, 23, 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-17, 22); ctx.lineTo(0, 36); ctx.lineTo(17, 22); ctx.stroke();

  // Tail: fin with POST flash, tailplane with elevator deflection by pitch.
  ctx.fillStyle = '#e8503a';
  ctx.beginPath();
  ctx.moveTo(-7, 58); ctx.lineTo(0, 6); ctx.lineTo(9, 58); ctx.lineTo(7, 98); ctx.lineTo(-7, 98);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb020'; ctx.fillRect(-6, 22, 13, 6);
  ctx.fillStyle = '#fff8ea'; ctx.font = '900 12px system-ui, sans-serif';
  ctx.fillText('27', 1, 46);
  const elev = state.pitch * 10;
  ctx.fillStyle = '#d63c26';
  ctx.beginPath();
  ctx.moveTo(-118, 84); ctx.lineTo(-16, 74); ctx.lineTo(16, 74); ctx.lineTo(118, 84);
  ctx.lineTo(112, 96 + elev); ctx.lineTo(-112, 96 + elev); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3dc'; ctx.fillRect(-112, 88 + elev * 0.4, 224, 5);

  // Fixed gear with wheel spats, hanging in the slipstream.
  ctx.strokeStyle = '#5a3a28'; ctx.lineWidth = 7;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 30, 62); ctx.lineTo(sx * 62, 104); ctx.stroke();
    ctx.fillStyle = '#e8503a';
    ctx.beginPath(); ctx.ellipse(sx * 66, 108, 13, 19, sx * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.ellipse(sx * 68, 118, 9, 13, sx * 0.24, 0, Math.PI * 2); ctx.fill();
  }

  // Propeller blur disc peeking over the nose + spinner.
  const propR = 74;
  ctx.save();
  ctx.translate(0, -88);
  ctx.fillStyle = 'rgba(240,248,250,0.30)';
  ctx.beginPath(); ctx.ellipse(0, 0, propR, propR * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,234,0.65)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 0, propR, propR * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,40,0.55)'; ctx.lineWidth = 5;
  const a = t * (14 + state.throttle * 40);
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * propR, Math.sin(ang) * propR * 0.30); ctx.stroke();
  }
  ctx.fillStyle = '#ffb020';
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawCockpitFrame(ctx, state, t) {
  // Nose + prop blur centre-frame, wing roots at the edges.
  ctx.fillStyle = '#d63c26';
  ctx.beginPath(); ctx.moveTo(560, 480); ctx.quadraticCurveTo(640, 312, 720, 480); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0563a';
  ctx.beginPath(); ctx.moveTo(592, 480); ctx.quadraticCurveTo(640, 338, 688, 480); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(640, 326);
  ctx.fillStyle = 'rgba(240,248,250,0.14)';
  ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,234,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,45,30,0.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const a = t * (14 + state.throttle * 40);
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 97, Math.sin(ang) * 97); ctx.stroke();
  }
  ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Wing roots sweeping in from both lower corners.
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#e8503a';
    ctx.beginPath();
    ctx.moveTo(sx < 0 ? 0 : 1280, 402);
    ctx.lineTo(sx < 0 ? 330 : 950, 452);
    ctx.lineTo(sx < 0 ? 330 : 950, 480);
    ctx.lineTo(sx < 0 ? 0 : 1280, 480);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3dc';
    ctx.beginPath();
    if (sx < 0) { ctx.moveTo(0, 414); ctx.lineTo(330, 458); ctx.lineTo(330, 466); ctx.lineTo(0, 424); }
    else { ctx.moveTo(1280, 414); ctx.lineTo(950, 458); ctx.lineTo(950, 466); ctx.lineTo(1280, 424); }
    ctx.closePath(); ctx.fill();
  }
  // Windscreen pillars + top rail, deep teal frame.
  ctx.fillStyle = '#0d3a42';
  ctx.beginPath(); ctx.moveTo(150, 480); ctx.lineTo(196, 36); ctx.lineTo(232, 36); ctx.lineTo(206, 480); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1130, 480); ctx.lineTo(1084, 36); ctx.lineTo(1048, 36); ctx.lineTo(1074, 480); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 30, 1280, 14);
  ctx.fillStyle = '#ffb020'; ctx.fillRect(0, 44, 1280, 3);
  // Glareshield shelf the gauges sit under.
  const shelf = ctx.createLinearGradient(0, 392, 0, 480);
  shelf.addColorStop(0, '#14505c'); shelf.addColorStop(1, '#0a2e36');
  ctx.fillStyle = shelf;
  ctx.beginPath(); ctx.moveTo(196, 480); ctx.lineTo(232, 398); ctx.lineTo(1048, 398); ctx.lineTo(1084, 480); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb020'; ctx.fillRect(232, 396, 816, 3);
}
