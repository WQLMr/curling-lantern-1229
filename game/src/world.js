// The match itself: stones, ice physics, sweeping, scoring, hammer and the
// Aurora skip's brain. Pure logic — no canvas, no DOM — so the screenshot
// scenes and the live game run exactly the same rules.

import { HOUSE, PHYSICS, SHEET, STONE_R, STONES_PER_END } from './config.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', SLIDE: 'slide',
  END_SCORE: 'endScore', MATCH_END: 'matchEnd',
};

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++, team, x, y, vx: 0, vy: 0,
    spin: 0, angle: Math.random() * Math.PI * 2,
    moving: false, out: false, thrown: false, path: [],
  };
}

export class World {
  constructor() {
    this.resetMatch({ ends: 4, twoPlayer: false, pro: false });
    this.phase = PHASE.TITLE;
  }

  resetMatch({ ends = 4, twoPlayer = false, pro = false } = {}) {
    this.totalEnds = ends;
    this.twoPlayer = twoPlayer;
    this.pro = pro;
    this.end = 1;
    this.score = [0, 0];
    this.endScores = [];       // [ember, aurora] per finished end
    this.hammer = 1;           // Aurora holds last stone in end 1
    this.message = '';
    this.subMessage = '';
    this.lastEndResult = null;
    this.winner = null;
    this.startEnd();
  }

  startEnd() {
    this.stones = [];
    this.thrown = [0, 0];
    this.phase = PHASE.AIM;
    this.aimAngle = 0;
    this.power = 48;
    this.spin = 0.55;          // positive curls toward the bottom of the sheet
    this.charging = false;
    this.sweeping = false;
    this.sweepHeat = 1;        // 0..1 stamina for the brush
    this.activeStone = null;
    this.trails = [];          // brush streaks left on the ice
    this.spray = [];           // ice crystals kicked up by the brush
    this.aiTimer = 0;
    this.settleTimer = 0;
    this.shotName = '';
    this.updateTurn();
  }

  /** Who throws next: the team without hammer opens, then they alternate. */
  updateTurn() {
    const first = 1 - this.hammer;
    const total = this.thrown[0] + this.thrown[1];
    this.turn = total % 2 === 0 ? first : this.hammer;
    if (this.thrown[this.turn] >= STONES_PER_END) this.turn = 1 - this.turn;
    this.aiTurn = !this.twoPlayer && this.turn === 1 && this.phase === PHASE.AIM;
    if (this.aiTurn) this.aiTimer = 1.15;
  }

  get endComplete() {
    return this.thrown[0] >= STONES_PER_END && this.thrown[1] >= STONES_PER_END;
  }

  /** Stones counting right now, best first, with distance to the button. */
  ranked() {
    return this.stones
      .filter((s) => !s.out)
      .map((s) => ({ stone: s, dist: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
      .filter((r) => r.dist <= HOUSE.radii[0] + STONE_R)
      .sort((a, b) => a.dist - b.dist);
  }

  /** Live count: how many the leading team would score if the end stopped. */
  liveCount() {
    const r = this.ranked();
    if (!r.length) return { team: -1, count: 0 };
    const team = r[0].stone.team;
    let count = 0;
    for (const entry of r) {
      if (entry.stone.team !== team) break;
      count += 1;
    }
    return { team, count };
  }

  throwStone(angle, power, spin) {
    const stone = makeStone(this.turn, SHEET.hackX, SHEET.centreY);
    const speed = PHYSICS.minSpeed + power * PHYSICS.speedPerPower;
    stone.vx = Math.cos(angle) * speed;
    stone.vy = Math.sin(angle) * speed;
    stone.spin = spin;
    stone.moving = true;
    stone.thrown = true;
    stone.path = [{ x: stone.x, y: stone.y }];
    this.stones.push(stone);
    this.thrown[this.turn] += 1;
    this.activeStone = stone;
    this.phase = PHASE.SLIDE;
    this.sweeping = false;
    this.settleTimer = 0;
    this.shotName = power < 38 ? 'Guard weight' : power < 58 ? 'Draw weight'
      : power < 74 ? 'Hack weight' : 'Takeout weight';
    return stone;
  }

  /** Advance physics. `sweep` is the player's brush held down this step. */
  step(dt, sweep) {
    // Brush stamina drains while sweeping, recovers while resting.
    const canSweep = this.phase === PHASE.SLIDE && this.activeStone
      && this.activeStone.moving && this.sweepHeat > 0.02;
    this.sweeping = Boolean(sweep && canSweep);
    this.sweepHeat = clamp(this.sweepHeat + (this.sweeping ? -dt * 0.34 : dt * 0.22), 0, 1);

    for (const s of this.stones) {
      if (!s.moving || s.out) continue;
      const speed = Math.hypot(s.vx, s.vy);
      if (speed <= PHYSICS.stopSpeed) { s.moving = false; s.vx = s.vy = 0; continue; }
      const swept = this.sweeping && s === this.activeStone;
      const drag = PHYSICS.friction * (swept ? PHYSICS.sweptFriction : 1);
      // Curl bites hardest as the stone slows — the classic late bend.
      const curlAccel = s.spin * PHYSICS.curl * (swept ? PHYSICS.sweptCurl : 1)
        * clamp(1.25 - speed / 620, 0.12, 1);
      const px = -s.vy / speed, py = s.vx / speed; // left-hand perpendicular
      s.vx += px * curlAccel * dt;
      s.vy += py * curlAccel * dt;
      const newSpeed = Math.max(0, speed - drag * dt);
      const scale = newSpeed / speed;
      s.vx *= scale; s.vy *= scale;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.angle += s.spin * dt * 1.6;
      if (s === this.activeStone) {
        const last = s.path[s.path.length - 1];
        if (!last || Math.hypot(s.x - last.x, s.y - last.y) > 9) s.path.push({ x: s.x, y: s.y });
        if (this.sweeping) this.layBrushTrail(s, dt);
      }
      // Out of play: off the sides, or clean through the back of the house.
      if (s.y < SHEET.y + 4 || s.y > SHEET.y + SHEET.height - 4 || s.x > SHEET.backX + 46) {
        s.out = true; s.moving = false;
      }
    }
    this.collide();
    this.ageEffects(dt);

    if (this.phase === PHASE.SLIDE && !this.stones.some((s) => s.moving)) {
      this.settleTimer += dt;
      if (this.settleTimer > 0.55) this.finishShot();
    }
  }

  layBrushTrail(stone, dt) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const ux = stone.vx / speed, uy = stone.vy / speed;
    // The brush works just ahead of the stone, scrubbing side to side.
    const scrub = Math.sin(performance.now() / 55) * 13;
    const bx = stone.x + ux * 30 - uy * scrub;
    const by = stone.y + uy * 30 + ux * scrub;
    this.brush = { x: bx, y: by, angle: Math.atan2(uy, ux) };
    this.trails.push({ x: bx, y: by, angle: Math.atan2(uy, ux), life: 1 });
    if (this.trails.length > 260) this.trails.splice(0, this.trails.length - 260);
    for (let i = 0; i < 2; i++) {
      this.spray.push({
        x: bx + (Math.random() - 0.5) * 16, y: by + (Math.random() - 0.5) * 16,
        vx: -ux * 40 + (Math.random() - 0.5) * 70,
        vy: -uy * 40 + (Math.random() - 0.5) * 70, life: 0.5 + Math.random() * 0.4,
      });
    }
    void dt;
  }

  ageEffects(dt) {
    for (const t of this.trails) t.life -= dt * 0.16;
    this.trails = this.trails.filter((t) => t.life > 0);
    for (const p of this.spray) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.spray = this.spray.filter((p) => p.life > 0);
  }

  collide() {
    const live = this.stones.filter((s) => !s.out);
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const min = STONE_R * 2;
        if (dist === 0 || dist >= min) continue;
        const nx = dx / dist, ny = dy / dist;
        const overlap = (min - dist) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel >= 0) continue;
        const impulse = -(1 + PHYSICS.restitution) * rel / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = b.moving = true;
        // A struck stone picks up a whisper of the striker's turn.
        b.spin = clamp(b.spin + a.spin * 0.25, -1, 1);
        this.lastClack = Math.min(1, Math.abs(rel) / 420);
        this.clackAt = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, life: 0.35 };
      }
    }
  }

  finishShot() {
    // A stone that never crossed the far hog line is pulled from play,
    // unless it struck another stone on the way (house rule, kept simple).
    const s = this.activeStone;
    if (s && !s.out && s.x < SHEET.farHogX && this.stones.length > 1) {
      const touched = this.stones.some((o) => o !== s && !o.out
        && Math.hypot(o.x - s.x, o.y - s.y) < STONE_R * 2.6);
      if (!touched && s.x < SHEET.farHogX - 60) s.out = true;
    }
    this.activeStone = null;
    this.sweeping = false;
    if (this.endComplete) { this.scoreEnd(); return; }
    this.phase = PHASE.AIM;
    this.power = 48;
    this.updateTurn();
  }

  scoreEnd() {
    const { team, count } = this.liveCount();
    const gained = [0, 0];
    if (team >= 0) {
      gained[team] = count;
      this.score[team] += count;
      this.hammer = 1 - team; // scoring team gives up last stone
    }
    this.endScores.push(gained);
    this.lastEndResult = { team, count, end: this.end };
    const matchOver = this.end >= this.totalEnds && this.score[0] !== this.score[1];
    if (matchOver) {
      this.winner = this.score[0] > this.score[1] ? 0 : 1;
      this.phase = PHASE.MATCH_END;
    } else {
      this.phase = PHASE.END_SCORE;
    }
  }

  nextEnd() {
    if (this.end >= this.totalEnds && this.score[0] === this.score[1]) {
      this.totalEnds += 1; // tied after the last end: play an extra end
      this.extraEnd = true;
    }
    this.end += 1;
    this.startEnd();
  }

  /**
   * The Aurora skip: reads the house, picks draw / guard / takeout, and
   * throws with human error (tighter on Pro). Returns the throw it made.
   */
  aiThrow() {
    const ranked = this.ranked();
    const myBest = ranked.find((r) => r.stone.team === 1);
    const oppBest = ranked.find((r) => r.stone.team === 0);
    const stonesLeft = STONES_PER_END - this.thrown[1];
    let targetX = HOUSE.x, targetY = HOUSE.y, stopAt = true, powerBoost = 0;

    if (oppBest && (!myBest || oppBest.dist < myBest.dist) && oppBest.dist < 86) {
      // Counting against us and hittable: take it out, roll to the side.
      targetX = oppBest.stone.x; targetY = oppBest.stone.y;
      stopAt = false; powerBoost = 26;
    } else if (myBest && myBest.dist < 40 && stonesLeft > 1) {
      // Already sitting pretty: lay a guard in front of the house.
      targetX = SHEET.farHogX + 78;
      targetY = HOUSE.y + (myBest.stone.y >= HOUSE.y ? 26 : -26);
    } else {
      // Draw to the button, offset to the emptier side of the house.
      const crowded = ranked.filter((r) => r.dist < 70);
      const bias = crowded.length
        ? (crowded.reduce((sum, r) => sum + (r.stone.y - HOUSE.y), 0) >= 0 ? -34 : 34)
        : (Math.random() < 0.5 ? -22 : 22);
      targetX = HOUSE.x - 6; targetY = HOUSE.y + bias;
    }

    const dx = targetX - SHEET.hackX, dy = targetY - SHEET.centreY;
    const dist = Math.hypot(dx, dy);
    const spin = targetY >= HOUSE.y ? 0.6 : -0.6;
    // Aim off for the curl, then solve release speed for the stopping point.
    const aimOff = spin * 0.028;
    let angle = Math.atan2(dy, dx) - aimOff;
    const stopSpeed = Math.sqrt(2 * PHYSICS.friction * dist);
    let power = (stopSpeed - PHYSICS.minSpeed) / PHYSICS.speedPerPower + powerBoost;
    if (!stopAt) power = Math.max(power, 72);

    const err = this.pro ? 0.55 : 1;
    angle += gauss() * 0.011 * err;
    power += gauss() * 3.4 * err;
    power = clamp(power, 18, 98);
    this.aimAngle = angle; this.power = power; this.spin = spin;
    return this.throwStone(angle, power, spin);
  }

  /** Predicted resting point + dotted path for the current aim (no collisions). */
  predict(angle, power, spin) {
    let x = SHEET.hackX, y = SHEET.centreY;
    const speed0 = PHYSICS.minSpeed + power * PHYSICS.speedPerPower;
    let vx = Math.cos(angle) * speed0, vy = Math.sin(angle) * speed0;
    const points = [];
    const dt = 1 / 60;
    for (let i = 0; i < 60 * 6; i++) {
      const speed = Math.hypot(vx, vy);
      if (speed <= PHYSICS.stopSpeed) break;
      const curlAccel = spin * PHYSICS.curl * clamp(1.25 - speed / 620, 0.12, 1);
      vx += (-vy / speed) * curlAccel * dt;
      vy += (vx / speed) * curlAccel * dt;
      const scale = Math.max(0, speed - PHYSICS.friction * dt) / speed;
      vx *= scale; vy *= scale;
      x += vx * dt; y += vy * dt;
      if (i % 7 === 0) points.push({ x, y });
      if (y < SHEET.y || y > SHEET.y + SHEET.height || x > SHEET.backX + 40) break;
    }
    return { points, rest: { x, y } };
  }
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
