// Boot, input (mouse + keyboard), synthesized sound and the fixed-step loop.
// No network, no assets: every pixel and noise is made here.

import { BEST_KEY, FIELD, SHEET, STEP } from './config.js';
import { PHASE, World, clamp } from './world.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const g = canvas.getContext('2d');
const world = new World();
const ui = { help: false, paused: false, muted: false, buttons: [], best: readBest() };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot, world);

const keys = new Set();
let mouse = { x: 900, y: SHEET.centreY, down: false };
let chargeDir = 1;
let lastClackSeen = 0;

// ---------- sound: granite, ice and brush, all synthesized ----------
let audio = null;
function ensureAudio() {
  if (audio || ui.muted) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    // Looping filtered noise = stone rumble + brush swish, gain by speed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const noiseGain = ctx.createGain(); noiseGain.gain.value = 0;
    noise.connect(filter).connect(noiseGain).connect(master);
    noise.start();
    audio = { ctx, master, noiseGain, filter };
  } catch { audio = null; }
}
function clack(strength) {
  if (!audio || ui.muted) return;
  const { ctx, master } = audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1900 + strength * 900, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(0.35 * strength + 0.05, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
  osc.connect(gain).connect(master);
  osc.start(); osc.stop(ctx.currentTime + 0.13);
}
function chime(good) {
  if (!audio || ui.muted) return;
  const { ctx, master } = audio;
  [523, 659, 784].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = good ? f : f / 2;
    const t = ctx.currentTime + i * 0.11;
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain).connect(master);
    osc.start(t); osc.stop(t + 0.42);
  });
}

// ---------- helpers ----------
function readBest() {
  try { return localStorage.getItem(BEST_KEY) || ''; } catch { return ''; }
}
function saveBest() {
  const text = `Ember ${world.score[0]}–${world.score[1]} Aurora`;
  try { localStorage.setItem(BEST_KEY, text); } catch { /* private mode */ }
  ui.best = text;
}
function announce(text) { statusEl.textContent = text; }

function startMatch() {
  const { totalEnds, twoPlayer, pro } = world;
  world.resetMatch({ ends: totalEnds, twoPlayer, pro });
  world.message = world.hammer === 0
    ? 'End 1 — Aurora opens, Ember holds the hammer'
    : 'End 1 — Ember opens, Aurora holds the hammer';
  announce(world.message);
}

function advance() {
  if (world.phase === PHASE.TITLE) startMatch();
  else if (world.phase === PHASE.END_SCORE) {
    world.nextEnd();
    world.message = `End ${world.end} — ${world.hammer === 0 ? 'Ember' : 'Aurora'} holds the hammer`;
  } else if (world.phase === PHASE.MATCH_END) {
    world.phase = PHASE.TITLE;
    world.resetMatch({ ends: world.totalEnds, twoPlayer: world.twoPlayer, pro: world.pro });
    world.phase = PHASE.TITLE;
  }
}

function humanTurn() {
  return world.phase === PHASE.AIM && !world.aiTurn;
}

function beginCharge() {
  if (!humanTurn()) return;
  world.charging = true;
  world.power = 14;
  chargeDir = 1;
}
function releaseThrow() {
  if (!world.charging || !humanTurn()) { world.charging = false; return; }
  world.charging = false;
  world.throwStone(world.aimAngle, world.power, world.spin);
  announce(`${world.shotName} thrown at ${Math.round(world.power)} percent. Hold to sweep.`);
}

// ---------- input ----------
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

canvas.addEventListener('pointermove', (event) => {
  mouse = { ...mouse, ...toLogical(event) };
  if (humanTurn() && !world.charging) {
    const dx = mouse.x - SHEET.hackX;
    const dy = mouse.y - SHEET.centreY;
    if (dx > 60) world.aimAngle = clamp(Math.atan2(dy, dx), -0.30, 0.30);
  }
});
canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  mouse = { ...mouse, ...toLogical(event), down: true };
  if (world.phase === PHASE.TITLE) {
    const hit = ui.buttons.find((b) => mouse.x >= b.x && mouse.x <= b.x + b.w
      && mouse.y >= b.y && mouse.y <= b.y + b.h);
    if (hit) { applyMode(hit.action); return; }
    startMatch();
    return;
  }
  if (world.phase === PHASE.END_SCORE || world.phase === PHASE.MATCH_END) { advance(); return; }
  beginCharge();
});
window.addEventListener('pointerup', () => {
  mouse.down = false;
  releaseThrow();
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (humanTurn()) world.spin = clamp(world.spin + Math.sign(event.deltaY) * 0.12, -1, 1);
}, { passive: false });

function applyMode(action) {
  if (action === 'mode1') { world.twoPlayer = false; world.pro = false; }
  if (action === 'mode2') { world.twoPlayer = false; world.pro = true; }
  if (action === 'mode3') { world.twoPlayer = true; }
  if (action === 'mode4') {
    const options = [2, 4, 6, 8];
    world.totalEnds = options[(options.indexOf(world.totalEnds) + 1) % options.length];
  }
}

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  if (key === 'h') ui.help = !ui.help;
  if (key === 'p') ui.paused = !ui.paused;
  if (key === 'm') {
    ui.muted = !ui.muted;
    if (audio) audio.master.gain.value = ui.muted ? 0 : 0.5;
  }
  if (key === 'r' && world.phase !== PHASE.TITLE) startMatch();
  if (key === 'enter') advance();
  if (world.phase === PHASE.TITLE && ['1', '2', '3', '4'].includes(key)) applyMode(`mode${key}`);
  if (key === ' ' && humanTurn()) beginCharge();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseThrow();
});

// ---------- per-frame update ----------
let accumulator = 0;
let lastTime = performance.now();
let announcedPhase = '';

function update(dt) {
  if (ui.paused || ui.help) return;
  // Keyboard aiming / curl / preset power.
  if (humanTurn()) {
    if (keys.has('arrowleft') || keys.has('a')) world.aimAngle = clamp(world.aimAngle - dt * 0.16, -0.30, 0.30);
    if (keys.has('arrowright') || keys.has('d')) world.aimAngle = clamp(world.aimAngle + dt * 0.16, -0.30, 0.30);
    if (keys.has('q')) world.spin = clamp(world.spin - dt * 1.6, -1, 1);
    if (keys.has('e')) world.spin = clamp(world.spin + dt * 1.6, -1, 1);
    if (!world.charging) {
      if (keys.has('arrowup') || keys.has('w')) world.power = clamp(world.power + dt * 42, 5, 100);
      if (keys.has('arrowdown') || keys.has('s')) world.power = clamp(world.power - dt * 42, 5, 100);
    }
  }
  // Charging: power sweeps up and eases back down if you hold too long,
  // so timing the release is the skill.
  if (world.charging && humanTurn()) {
    world.power += chargeDir * dt * 62;
    if (world.power >= 100) { world.power = 100; chargeDir = -1; }
    if (world.power <= 14) { world.power = 14; chargeDir = 1; }
  }
  // Aurora skip takes its throw after a thoughtful pause.
  if (world.aiTurn && world.phase === PHASE.AIM) {
    world.aiTimer -= dt;
    if (world.aiTimer <= 0) {
      world.aiThrow();
      announce('Aurora throws. Watch the curl.');
    }
  }
  const playerSweep = mouse.down || keys.has(' ');
  const stone = world.activeStone;
  const aiSweep = Boolean(stone && stone.team === 1 && !world.twoPlayer
    && stone.moving && stone.x > 480
    && Math.hypot(stone.vx, stone.vy) < 345);
  const beforePhase = world.phase;
  accumulator += Math.min(dt, 0.1);
  while (accumulator >= STEP) {
    world.step(STEP, playerSweep || aiSweep);
    accumulator -= STEP;
  }
  if (world.clackAt && world.clackAt.life > 0.3 && world.lastClack !== lastClackSeen) {
    lastClackSeen = world.lastClack;
    clack(world.lastClack || 0.4);
  }
  if (world.clackAt) world.clackAt.life -= dt;
  if (beforePhase === PHASE.SLIDE && world.phase !== PHASE.SLIDE) {
    const live = world.liveCount();
    world.message = live.team < 0
      ? 'House is empty — next stone owns it'
      : `${live.team === 0 ? 'Ember' : 'Aurora'} counting ${live.count}`;
    announce(world.message);
  }
  if (world.phase === PHASE.MATCH_END && announcedPhase !== PHASE.MATCH_END) {
    saveBest();
    chime(world.winner === 0);
  }
  if (world.phase === PHASE.END_SCORE && announcedPhase !== PHASE.END_SCORE) {
    chime(world.lastEndResult.team === 0);
  }
  announcedPhase = world.phase;
  // Ice rumble follows the sliding stone; sweeping brightens it.
  if (audio) {
    const speed = stone && stone.moving ? Math.hypot(stone.vx, stone.vy) : 0;
    const target = ui.muted ? 0 : clamp(speed / 900, 0, 0.32) + (world.sweeping ? 0.10 : 0);
    audio.noiseGain.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.08);
    audio.filter.frequency.setTargetAtTime(world.sweeping ? 1500 : 420, audio.ctx.currentTime, 0.1);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shot) update(dt);
  // Letterbox the 1280x720 stage into the window at device resolution.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.floor(window.innerWidth * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const scale = Math.min(w / FIELD.width, h / FIELD.height);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#060b1d';
  g.fillRect(0, 0, w, h);
  g.setTransform(scale, 0, 0, scale, (w - FIELD.width * scale) / 2, (h - FIELD.height * scale) / 2);
  draw(g, world, ui, shot ? 12.5 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
