// All drawing: a lantern-lit night sheet seen from above, glossy granite,
// brush trails scrubbed into the ice, and a scoreboard that always shows
// the end, the hammer and the score.

import { FIELD, FONT, HOUSE, PALETTE, SERIF, SHEET, STONE_R, TEAMS } from './config.js';
import { PHASE } from './world.js';

let iceCanvas = null;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** Pre-rendered pebbled ice: gradient, speckle, faint skate scratches. */
function buildIce() {
  const c = document.createElement('canvas');
  c.width = FIELD.width; c.height = FIELD.height;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.height);
  grad.addColorStop(0, PALETTE.iceTop);
  grad.addColorStop(0.5, '#dff1f9');
  grad.addColorStop(1, PALETTE.iceBottom);
  g.fillStyle = grad;
  roundRect(g, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  g.fill();
  const rnd = seeded(20261229);
  for (let i = 0; i < 5200; i++) {
    const x = SHEET.x + rnd() * SHEET.width;
    const y = SHEET.y + rnd() * SHEET.height;
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(140,190,220,.28)';
    g.beginPath(); g.arc(x, y, 0.7 + rnd() * 1.5, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(150,200,230,.20)';
  g.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = SHEET.x + rnd() * SHEET.width, y = SHEET.y + rnd() * SHEET.height;
    const len = 30 + rnd() * 130, a = (rnd() - 0.5) * 0.35;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // Long soft sheen bands so the sheet reads as polished ice, not paper.
  for (const [y, h, alpha] of [[150, 60, 0.16], [330, 90, 0.10], [500, 55, 0.14]]) {
    const sheen = g.createLinearGradient(0, y, 0, y + h);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.fillRect(SHEET.x + 8, y, SHEET.width - 16, h);
  }
  return c;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawBackdrop(g, time) {
  const grad = g.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#101c42');
  grad.addColorStop(0.55, PALETTE.night);
  grad.addColorStop(1, PALETTE.nightDeep);
  g.fillStyle = grad;
  g.fillRect(0, 0, FIELD.width, FIELD.height);
  // Aurora ribbons drifting over the far boards.
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = 26 + band * 17 + Math.sin(x / 210 + time * 0.22 + band * 1.7) * 13;
      if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = band === 1 ? 'rgba(45,212,191,.30)' : 'rgba(96,165,250,.20)';
    g.lineWidth = 13 - band * 3;
    g.lineCap = 'round';
    g.stroke();
  }
  // Stars.
  const rnd = seeded(777);
  g.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 110; i++) {
    const x = rnd() * FIELD.width, y = rnd() * 104;
    g.globalAlpha = 0.25 + rnd() * 0.7;
    g.fillRect(x, y, 1.6, 1.6);
  }
  g.globalAlpha = 1;
  drawLanternString(g, 100, time, 0);
  drawLanternString(g, 592, time, 2.4);
}

function drawLanternString(g, baseY, time, phase) {
  const n = 13;
  g.strokeStyle = 'rgba(20,16,30,.85)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const x = 40 + (FIELD.width - 80) * (i / n);
    const y = baseY + Math.sin((i / n) * Math.PI * 3 + phase) * 7;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = 40 + (FIELD.width - 80) * t;
    const y = baseY + Math.sin(t * Math.PI * 3 + phase) * 7 + 13;
    const flicker = 0.85 + Math.sin(time * 3.1 + i * 1.93) * 0.15;
    const warm = i % 2 === 0;
    const glow = g.createRadialGradient(x, y, 2, x, y, 34);
    glow.addColorStop(0, warm ? `rgba(255,183,77,${0.55 * flicker})` : `rgba(45,212,191,${0.40 * flicker})`);
    glow.addColorStop(1, 'rgba(255,183,77,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill();
    g.fillStyle = warm ? PALETTE.lantern : '#5eead4';
    g.beginPath(); g.ellipse(x, y, 9, 11.5, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(120,53,15,.55)';
    g.lineWidth = 1;
    for (const dx of [-5, 0, 5]) {
      g.beginPath(); g.ellipse(x, y, Math.abs(dx) + 2.5, 11.5, 0, 0, 7); g.stroke();
    }
    g.fillStyle = '#7c2d12';
    g.fillRect(x - 4, y - 14, 8, 3);
    g.fillRect(x - 4, y + 11, 8, 3);
  }
}

function drawSheetMarkings(g) {
  // Boards.
  g.save();
  g.shadowColor = 'rgba(0,0,0,.55)';
  g.shadowBlur = 26;
  g.shadowOffsetY = 10;
  g.fillStyle = '#274b73';
  roundRect(g, SHEET.x - 12, SHEET.y - 12, SHEET.width + 24, SHEET.height + 24, 34);
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255,214,150,.5)';
  g.lineWidth = 2;
  roundRect(g, SHEET.x - 12, SHEET.y - 12, SHEET.width + 24, SHEET.height + 24, 34);
  g.stroke();

  if (!iceCanvas) iceCanvas = buildIce();
  g.drawImage(iceCanvas, 0, 0);

  // House rings, painted under the ice sheen.
  const rings = [PALETTE.ringOuter, PALETTE.ringMid, PALETTE.ringInner, PALETTE.button];
  HOUSE.radii.forEach((r, i) => {
    g.beginPath(); g.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    g.fillStyle = rings[i]; g.globalAlpha = i === 1 ? 0.92 : 0.88; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke();
  });
  // Centre + tee lines and the button cross.
  g.strokeStyle = PALETTE.iceLine;
  g.lineWidth = 2;
  line(g, SHEET.x + 18, SHEET.centreY, SHEET.x + SHEET.width - 18, SHEET.centreY);
  line(g, HOUSE.x, SHEET.y + 16, HOUSE.x, SHEET.y + SHEET.height - 16);
  g.strokeStyle = '#b91c1c';
  g.lineWidth = 3;
  line(g, HOUSE.x - 11, HOUSE.y, HOUSE.x + 11, HOUSE.y);
  line(g, HOUSE.x, HOUSE.y - 11, HOUSE.x, HOUSE.y + 11);
  // Hog lines + back line, labelled like a club sheet.
  for (const [x, label] of [[SHEET.nearHogX, 'HOG'], [SHEET.farHogX, 'HOG'], [SHEET.backX, 'BACK']]) {
    g.strokeStyle = 'rgba(185,28,28,.65)';
    g.lineWidth = 5;
    line(g, x, SHEET.y + 10, x, SHEET.y + SHEET.height - 10);
    g.fillStyle = 'rgba(120,30,30,.75)';
    g.font = `700 12px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(label, x, SHEET.y + 26);
  }
  // The hack: two footholds the thrower pushes from.
  g.fillStyle = '#334155';
  roundRect(g, SHEET.hackX - 26, SHEET.centreY - 30, 34, 15, 5); g.fill();
  roundRect(g, SHEET.hackX - 26, SHEET.centreY + 15, 34, 15, 5); g.fill();
  g.fillStyle = 'rgba(51,65,85,.8)';
  g.font = `700 12px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('HACK', SHEET.hackX - 9, SHEET.centreY + 52);
  g.fillText('HOUSE', HOUSE.x, SHEET.y + SHEET.height - 14);
}

function line(g, x1, y1, x2, y2) {
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}

function drawStone(g, s, opts = {}) {
  const team = TEAMS[s.team];
  const r = STONE_R;
  // Contact shadow + coloured reflection smear on the ice.
  g.fillStyle = 'rgba(30,60,90,.30)';
  g.beginPath(); g.ellipse(s.x + 3, s.y + 6, r * 1.02, r * 0.82, 0, 0, 7); g.fill();
  g.fillStyle = team.glow;
  g.beginPath(); g.ellipse(s.x, s.y + r + 5, r * 0.8, 4.5, 0, 0, 7); g.fill();
  // Granite body.
  const body = g.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, r + 2);
  body.addColorStop(0, '#c3ced8');
  body.addColorStop(0.55, PALETTE.granite);
  body.addColorStop(1, PALETTE.graniteDark);
  g.fillStyle = body;
  g.beginPath(); g.arc(s.x, s.y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,55,70,.65)';
  g.lineWidth = 1.4; g.stroke();
  // Running band + speckles.
  g.strokeStyle = 'rgba(230,240,248,.5)';
  g.beginPath(); g.arc(s.x, s.y, r - 3.2, 0, 7); g.stroke();
  const rnd = seeded(s.id * 131 + 7);
  g.fillStyle = 'rgba(50,65,80,.5)';
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 7, d = rnd() * (r - 4);
    g.fillRect(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 1.5, 1.5);
  }
  // Team-coloured top disc and the handle, turned by the stone's spin.
  g.fillStyle = team.colour;
  g.beginPath(); g.arc(s.x, s.y, r * 0.62, 0, 7); g.fill();
  g.strokeStyle = team.deep; g.lineWidth = 2; g.stroke();
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.angle);
  g.strokeStyle = '#f8fafc';
  g.lineWidth = 4.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-r * 0.42, 0);
  g.quadraticCurveTo(0, -r * 0.52, r * 0.42, 0);
  g.stroke();
  g.fillStyle = '#f8fafc';
  g.beginPath(); g.arc(-r * 0.42, 0, 3, 0, 7); g.fill();
  g.beginPath(); g.arc(r * 0.42, 0, 3, 0, 7); g.fill();
  g.restore();
  if (opts.counting) {
    g.strokeStyle = 'rgba(255,196,64,.95)';
    g.lineWidth = 2.6;
    g.setLineDash([5, 4]);
    g.beginPath(); g.arc(s.x, s.y, r + 6, 0, 7); g.stroke();
    g.setLineDash([]);
  }
  if (opts.active) {
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 2;
    g.beginPath(); g.arc(s.x, s.y, r + 4, 0, 7); g.stroke();
  }
}

function drawBrush(g, world) {
  // Scrubbed streaks the brush has already polished into the ice.
  for (const t of world.trails) {
    g.save();
    g.translate(t.x, t.y);
    g.rotate(t.angle);
    g.fillStyle = `rgba(255,255,255,${0.34 * t.life})`;
    roundRect(g, -17, -8, 34, 16, 8);
    g.fill();
    g.strokeStyle = `rgba(120,190,225,${0.5 * t.life})`;
    g.lineWidth = 1.2;
    for (const dy of [-5, 0, 5]) line(g, -15, dy, 15, dy);
    g.restore();
  }
  if (!world.sweeping || !world.brush) return;
  const b = world.brush;
  g.save();
  g.translate(b.x, b.y);
  g.rotate(b.angle);
  // Brush head with bristles, handle angling back toward the sweeper.
  g.fillStyle = 'rgba(30,60,90,.28)';
  g.beginPath(); g.ellipse(2, 5, 20, 10, 0, 0, 7); g.fill();
  g.fillStyle = '#f59e0b';
  roundRect(g, -19, -9, 38, 18, 6); g.fill();
  g.strokeStyle = '#92400e'; g.lineWidth = 1.6; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.9)';
  g.lineWidth = 1.6;
  for (let x = -15; x <= 15; x += 5) line(g, x, -8, x, 8);
  g.strokeStyle = '#78350f';
  g.lineWidth = 5;
  g.lineCap = 'round';
  line(g, -4, 0, -58, -34);
  g.restore();
  // Ice spray.
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (const p of world.spray) {
    g.globalAlpha = Math.max(0, p.life);
    g.fillRect(p.x, p.y, 2.2, 2.2);
  }
  g.globalAlpha = 1;
  g.font = `800 17px ${FONT}`;
  g.textAlign = 'center';
  g.fillStyle = '#b45309';
  g.fillText('SWEEP!', b.x, b.y - 34);
}

function drawAim(g, world) {
  if (world.phase !== PHASE.AIM) return;
  const { points, rest } = world.predict(world.aimAngle, world.power, world.spin);
  points.forEach((p, i) => {
    g.fillStyle = `rgba(185,28,28,${0.75 - i * 0.012})`;
    g.beginPath(); g.arc(p.x, p.y, 3.4, 0, 7); g.fill();
  });
  // Ghost of where the stone would rest.
  g.strokeStyle = 'rgba(185,28,28,.8)';
  g.lineWidth = 2;
  g.setLineDash([4, 4]);
  g.beginPath(); g.arc(rest.x, rest.y, STONE_R, 0, 7); g.stroke();
  g.setLineDash([]);
  // The stone in the hack, handle set for the chosen turn.
  drawStone(g, {
    id: 999, team: world.turn, x: SHEET.hackX, y: SHEET.centreY,
    angle: world.spin >= 0 ? 0.5 : -0.5,
  }, { active: true });
  // Broom target marker where the skip is calling the shot.
  const tx = SHEET.hackX + Math.cos(world.aimAngle) * 620;
  const ty = SHEET.centreY + Math.sin(world.aimAngle) * 620;
  g.strokeStyle = TEAMS[world.turn].colour;
  g.lineWidth = 3;
  line(g, tx, ty - 16, tx, ty + 16);
  g.beginPath(); g.arc(tx, ty, 9, 0, 7); g.stroke();
}

function drawStonePath(g, world) {
  const s = world.activeStone;
  if (!s || s.path.length < 2) return;
  g.strokeStyle = 'rgba(255,255,255,.65)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  s.path.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  g.stroke();
}

function hammerBadge(g, x, y) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.6);
  g.fillStyle = '#fbbf24';
  roundRect(g, -3, -13, 20, 10, 3); g.fill();
  g.fillStyle = '#92400e';
  g.fillRect(-2, -4, 5, 17);
  g.restore();
}

function drawScoreboard(g, world) {
  const live = world.liveCount();
  // Centre board: teams, score, end, hammer.
  g.fillStyle = PALETTE.panel;
  roundRect(g, 330, 10, 620, 98, 18); g.fill();
  g.strokeStyle = PALETTE.panelEdge; g.lineWidth = 1.6; g.stroke();
  g.textAlign = 'center';
  for (const team of TEAMS) {
    const cx = team.id === 0 ? 452 : 828;
    g.fillStyle = team.colour;
    g.beginPath(); g.arc(cx - 74, 40, 11, 0, 7); g.fill();
    g.strokeStyle = '#f8fafc'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(cx - 74, 40, 5.5, Math.PI, 0); g.stroke();
    g.font = `800 21px ${FONT}`;
    g.fillStyle = PALETTE.text;
    g.fillText(team.name, cx, 47);
    g.font = `800 32px ${FONT}`;
    g.fillText(String(world.score[team.id]), cx, 80);
    if (world.hammer === team.id) {
      hammerBadge(g, cx + 66, 38);
      g.font = `700 10px ${FONT}`;
      g.fillStyle = '#fbbf24';
      g.fillText('HAMMER', cx + 66, 60);
    }
    // Stones still to throw this end.
    for (let i = 0; i < 8; i++) {
      const sx = cx - 49 + i * 14;
      g.beginPath(); g.arc(sx, 95, 5, 0, 7);
      if (i < 8 - world.thrown[team.id]) { g.fillStyle = team.colour; g.fill(); }
      else { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.stroke(); }
    }
    if (live.team === team.id && live.count > 0) {
      g.font = `800 12px ${FONT}`;
      g.fillStyle = '#fbbf24';
      g.fillText(`★ counting ${live.count}`, cx + 58, 80);
    }
  }
  g.font = `700 15px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText(world.extraEnd ? 'EXTRA END' : `END ${world.end} OF ${world.totalEnds}`, 640, 42);
  g.font = `800 30px ${SERIF}`;
  g.fillStyle = PALETTE.text;
  g.fillText('—', 640, 80);
  // Per-end scores, small, under the board.
  if (world.endScores.length) {
    g.font = `600 12px ${FONT}`;
    g.fillStyle = PALETTE.muted;
    const txt = world.endScores.map((e, i) => `E${i + 1} ${e[0]}–${e[1]}`).join('   ');
    g.fillText(txt, 640, 100);
  }
  // Title, top-left.
  g.textAlign = 'left';
  g.font = `800 25px ${SERIF}`;
  g.fillStyle = '#ffe9c4';
  g.fillText('Pebble & Lantern', 26, 42);
  g.font = `600 13px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText('CURLING NIGHTS · club championship', 27, 64);
  // Turn banner, top-right.
  g.textAlign = 'right';
  const turnTeam = TEAMS[world.turn];
  g.font = `800 18px ${FONT}`;
  g.fillStyle = turnTeam.colour;
  const turnText = world.phase === PHASE.SLIDE ? `${turnTeam.name} stone sliding…`
    : world.aiTurn ? 'AURORA skip is reading the house…'
      : `${turnTeam.name} to throw`;
  g.fillText(turnText, FIELD.width - 26, 42);
  g.font = `600 13px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText(world.shotName && world.phase === PHASE.SLIDE ? world.shotName : 'last stone wins the argument', FIELD.width - 26, 64);
}

function meter(g, x, y, w, label, value, colour, zones) {
  g.textAlign = 'left';
  g.font = `800 12px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText(label, x, y - 6);
  g.fillStyle = 'rgba(255,255,255,.14)';
  roundRect(g, x, y, w, 16, 8); g.fill();
  if (zones) {
    for (const [from, to, c] of zones) {
      g.fillStyle = c;
      g.fillRect(x + (from / 100) * w, y + 2, ((to - from) / 100) * w, 12);
    }
  }
  g.fillStyle = colour;
  roundRect(g, x, y, Math.max(10, (value / 100) * w), 16, 8); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.4)';
  g.lineWidth = 1;
  roundRect(g, x, y, w, 16, 8); g.stroke();
}

function drawBottomBar(g, world, ui) {
  g.fillStyle = PALETTE.panel;
  roundRect(g, 56, 618, 1168, 86, 18); g.fill();
  g.strokeStyle = PALETTE.panelEdge; g.lineWidth = 1.4; g.stroke();

  meter(g, 84, 652, 360, `POWER  ${Math.round(world.power)}%`, world.power,
    world.charging ? '#fbbf24' : '#38bdf8',
    [[38, 58, 'rgba(74,222,128,.35)'], [74, 100, 'rgba(248,113,113,.35)']]);
  g.font = `600 11px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText('guard        draw weight              takeout', 88, 686);

  // Spin dial: which way the stone will curl.
  g.textAlign = 'left';
  g.font = `800 12px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText('CURL (Q / E)', 486, 646);
  g.strokeStyle = 'rgba(255,255,255,.35)';
  g.beginPath(); g.arc(540, 668, 21, 0, 7); g.stroke();
  const a = world.spin * 1.9;
  g.strokeStyle = '#fbbf24'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath();
  g.arc(540, 668, 15, -Math.PI / 2, -Math.PI / 2 + a, a < 0);
  g.stroke();
  g.fillStyle = PALETTE.text;
  g.font = `700 13px ${FONT}`;
  g.fillText(world.spin > 0.08 ? 'curls down ↷' : world.spin < -0.08 ? 'curls up ↶' : 'straight', 574, 673);

  meter(g, 700, 652, 150, 'SWEEP STAMINA', world.sweepHeat * 100,
    world.sweeping ? '#f59e0b' : '#2dd4bf');

  g.textAlign = 'right';
  g.font = `600 13.5px ${FONT}`;
  g.fillStyle = PALETTE.text;
  const hint = world.phase === PHASE.AIM
    ? (world.aiTurn ? 'Aurora throws next…'
      : 'Aim: mouse / ←→ · hold to charge, release to throw')
    : world.phase === PHASE.SLIDE
      ? 'Hold SPACE / mouse to SWEEP!'
      : 'Enter / click to continue';
  g.fillText(hint, 1196, 656);
  g.font = `600 12px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  g.fillText(`H help · P pause · M ${ui.muted ? 'unmute' : 'mute'} · R restart`, 1196, 680);
  if (world.message) {
    g.textAlign = 'center';
    g.font = `800 19px ${FONT}`;
    g.fillStyle = '#ffe9c4';
    g.fillText(world.message, 640, 608);
  }
}

function panel(g, x, y, w, h) {
  g.fillStyle = PALETTE.panel;
  roundRect(g, x, y, w, h, 22); g.fill();
  g.strokeStyle = PALETTE.panelEdge; g.lineWidth = 2; g.stroke();
}

function drawTitle(g, world, ui) {
  panel(g, 92, 156, 500, 414);
  g.textAlign = 'left';
  g.font = `800 46px ${SERIF}`;
  g.fillStyle = '#ffe9c4';
  g.fillText('Pebble & Lantern', 128, 232);
  g.font = `700 19px ${FONT}`;
  g.fillStyle = '#5eead4';
  g.fillText('CURLING NIGHTS', 130, 262);
  g.font = `500 16.5px ${FONT}`;
  g.fillStyle = PALETTE.text;
  const lines = [
    'Eight stones each, four ends, one lantern-lit sheet.',
    'Draw to the button, guard your counter, or take',
    'theirs out — then sweep like the rent is due.',
    '',
    'Aim with the mouse or ← →. Hold to charge power,',
    'release to throw. Q / E sets the curl. While the',
    'stone slides, hold again to sweep it farther.',
  ];
  lines.forEach((t, i) => g.fillText(t, 130, 300 + i * 25));
  // Mode buttons (clickable; also keys 1-4).
  const opts = [
    ['1', 'vs AURORA · Club', !world.twoPlayer && !world.pro],
    ['2', 'vs AURORA · Pro skip', !world.twoPlayer && world.pro],
    ['3', 'Two players, one mouse', world.twoPlayer],
    ['4', `Ends: ${world.totalEnds}  (tap to change)`, false],
  ];
  ui.buttons = [];
  opts.forEach(([key, label, active], i) => {
    const y = 452 + i * 0; // stacked below via rows
    void y;
    const bx = 128 + (i % 2) * 238;
    const by = 446 + Math.floor(i / 2) * 48;
    g.fillStyle = active ? 'rgba(255,183,77,.92)' : 'rgba(255,255,255,.10)';
    roundRect(g, bx, by, 226, 38, 12); g.fill();
    g.strokeStyle = active ? '#fbbf24' : 'rgba(255,255,255,.3)';
    g.stroke();
    g.font = `700 14.5px ${FONT}`;
    g.fillStyle = active ? '#451a03' : PALETTE.text;
    g.fillText(`${key}  ${label}`, bx + 14, by + 24);
    ui.buttons.push({ x: bx, y: by, w: 226, h: 38, action: `mode${key}` });
  });
  g.font = `800 17px ${FONT}`;
  g.fillStyle = '#fbbf24';
  g.fillText('Press ENTER or click the ice to play ▸', 130, 556);
  if (ui.best) {
    g.font = `600 13px ${FONT}`;
    g.fillStyle = PALETTE.muted;
    g.fillText(`Best: ${ui.best}`, 452, 556);
  }
}

function drawEndScore(g, world) {
  const r = world.lastEndResult;
  panel(g, 400, 238, 480, 210);
  g.textAlign = 'center';
  g.font = `800 34px ${SERIF}`;
  g.fillStyle = '#ffe9c4';
  g.fillText(`End ${r.end} scored`, 640, 296);
  g.font = `700 21px ${FONT}`;
  if (r.team < 0) {
    g.fillStyle = PALETTE.text;
    g.fillText('Blank end — nobody counts.', 640, 340);
    g.font = `500 16px ${FONT}`;
    g.fillStyle = PALETTE.muted;
    g.fillText(`${TEAMS[world.hammer].name} keeps the hammer.`, 640, 372);
  } else {
    g.fillStyle = TEAMS[r.team].colour;
    g.fillText(`${TEAMS[r.team].name} takes ${r.count}`, 640, 340);
    g.font = `500 16px ${FONT}`;
    g.fillStyle = PALETTE.muted;
    g.fillText(`Hammer passes to ${TEAMS[world.hammer].name}.  Gold-ringed stones counted.`, 640, 372);
  }
  g.font = `800 18px ${FONT}`;
  g.fillStyle = '#fbbf24';
  g.fillText(world.end >= world.totalEnds && world.score[0] === world.score[1]
    ? 'Tied — extra end!  ENTER ▸' : 'ENTER for the next end ▸', 640, 416);
}

function drawMatchEnd(g, world) {
  panel(g, 360, 208, 560, 262);
  g.textAlign = 'center';
  const w = TEAMS[world.winner];
  g.font = `800 44px ${SERIF}`;
  g.fillStyle = w.colour;
  g.fillText(`${w.name} WINS`, 640, 282);
  g.font = `800 30px ${FONT}`;
  g.fillStyle = PALETTE.text;
  g.fillText(`${world.score[0]} — ${world.score[1]}`, 640, 330);
  g.font = `500 16px ${FONT}`;
  g.fillStyle = PALETTE.muted;
  const per = world.endScores.map((e, i) => `End ${i + 1}: ${e[0]}–${e[1]}`).join('   ·   ');
  g.fillText(per, 640, 366);
  g.fillText(world.winner === 0 && !world.twoPlayer
    ? 'The lanterns are yours tonight. The Aurora skip wants a rematch.'
    : 'Handshakes all round — good curling.', 640, 398);
  g.font = `800 18px ${FONT}`;
  g.fillStyle = '#fbbf24';
  g.fillText('ENTER to play again ▸', 640, 442);
}

function drawHelp(g) {
  panel(g, 330, 150, 620, 420);
  g.textAlign = 'left';
  g.font = `800 30px ${SERIF}`;
  g.fillStyle = '#ffe9c4';
  g.fillText('How an end works', 372, 204);
  g.font = `500 16.5px ${FONT}`;
  g.fillStyle = PALETTE.text;
  const lines = [
    '• Teams alternate throwing 8 stones each toward the house.',
    '• Only the team with the stone closest to the button scores:',
    '   one point for each of its stones closer than your best.',
    '• The hammer is last stone — a big edge. Score and you',
    '   hand it over; blank the end and you keep it.',
    '• A stone that stops short of the far hog line is removed.',
    '• Sweeping melts the ice film: the stone runs farther',
    '   and curls less. Watch the stamina meter.',
    '',
    'Mouse / ←→ aim · hold SPACE or mouse = charge, release',
    '= throw · Q/E curl · hold while sliding = sweep',
    'P pause · M mute · R restart · H close help',
  ];
  lines.forEach((t, i) => g.fillText(t, 372, 244 + i * 26));
}

export function draw(g, world, ui, time) {
  drawBackdrop(g, time);
  drawSheetMarkings(g);
  drawStonePath(g, world);
  drawBrush(g, world);
  const counting = new Set();
  const ranked = world.ranked();
  if (ranked.length) {
    const team = ranked[0].stone.team;
    for (const r of ranked) {
      if (r.stone.team !== team) break;
      counting.add(r.stone.id);
    }
  }
  // Resting stones first, the sliding one on top.
  const sorted = [...world.stones].filter((s) => !s.out)
    .sort((a, b) => (a.moving ? 1 : 0) - (b.moving ? 1 : 0));
  for (const s of sorted) {
    drawStone(g, s, { counting: counting.has(s.id), active: s === world.activeStone });
  }
  if (world.clackAt && world.clackAt.life > 0) {
    g.strokeStyle = `rgba(255,255,255,${world.clackAt.life * 2})`;
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(world.clackAt.x, world.clackAt.y, 12 + (0.35 - world.clackAt.life) * 60, 0, 7);
    g.stroke();
  }
  drawAim(g, world);
  drawScoreboard(g, world);
  drawBottomBar(g, world, ui);
  if (world.phase === PHASE.TITLE) drawTitle(g, world, ui);
  if (world.phase === PHASE.END_SCORE) drawEndScore(g, world);
  if (world.phase === PHASE.MATCH_END) drawMatchEnd(g, world);
  if (ui.help) drawHelp(g);
  if (ui.paused) {
    g.fillStyle = 'rgba(6,11,29,.55)';
    g.fillRect(0, 0, FIELD.width, FIELD.height);
    g.textAlign = 'center';
    g.font = `800 44px ${SERIF}`;
    g.fillStyle = '#ffe9c4';
    g.fillText('Paused — the ice waits', 640, 366);
  }
}
