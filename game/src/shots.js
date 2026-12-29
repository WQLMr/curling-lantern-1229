// Screenshot scenes behind ?shot=action|aim|score|title. Each stages a real
// mid-match position with the game's own stones and physics, so the frame is
// exactly what a player sees: top-down sheet, house, both teams' stones,
// a brush trail scrubbed into the ice, end / hammer / score on screen.

import { HOUSE, SHEET } from './config.js';
import { PHASE, makeStone } from './world.js';

function place(world, team, x, y, angle = 0.6) {
  const s = makeStone(team, x, y);
  s.thrown = true;
  s.angle = angle;
  world.stones.push(s);
  return s;
}

/** A believable house: counters, a guard, stones biting the rings. */
function stageHouse(world) {
  place(world, 0, HOUSE.x - 14, HOUSE.y + 20, 0.8);          // Ember counter
  place(world, 1, HOUSE.x + 34, HOUSE.y - 30, -0.7);         // Aurora second
  place(world, 0, HOUSE.x - 58, HOUSE.y - 44, 1.9);          // Ember in the 8-foot
  place(world, 1, HOUSE.x + 8, HOUSE.y + 72, 2.6);           // Aurora biting
  place(world, 0, HOUSE.x - 96, HOUSE.y + 52, -1.4);         // Ember edge
  place(world, 1, SHEET.farHogX + 66, SHEET.centreY - 30, 0.3); // Aurora guard
  place(world, 0, SHEET.farHogX + 104, SHEET.centreY + 84, 2.2); // Ember guard
  place(world, 1, HOUSE.x + 88, HOUSE.y + 34, 1.1);          // Aurora outer ring
}

function common(world) {
  world.score = [4, 3];
  world.end = 3;
  world.totalEnds = 4;
  world.endScores = [[2, 0], [0, 2], [2, 1]];
  world.hammer = 0; // Ember holds last stone this end
}

export function stageShot(name, world) {
  world.resetMatch({ ends: 4, twoPlayer: false, pro: true });
  common(world);
  if (name === 'title') {
    stageHouse(world);
    world.thrown = [4, 4];
    world.pro = false;
    world.phase = PHASE.TITLE;
    return;
  }
  if (name === 'aim') {
    stageHouse(world);
    world.thrown = [5, 6];
    world.turn = 0;
    world.aiTurn = false;
    world.phase = PHASE.AIM;
    world.aimAngle = -0.03;
    world.power = 51;
    world.spin = 0.7;
    world.charging = true;
    world.message = 'Ember calls the draw — curl it around the guard';
    return;
  }
  if (name === 'score') {
    stageHouse(world);
    place(world, 0, HOUSE.x - 4, HOUSE.y - 12, 0.4);
    world.thrown = [8, 8];
    world.score = [6, 3];
    world.endScores = [[2, 0], [0, 2], [2, 1]];
    world.lastEndResult = { team: 0, count: 2, end: 3 };
    world.hammer = 1;
    world.phase = PHASE.END_SCORE;
    return;
  }
  // Default 'action': an Ember stone sliding in, brush down, trail behind it.
  stageHouse(world);
  world.thrown = [6, 6];
  world.turn = 0;
  world.aiTurn = false;
  const stone = place(world, 0, 648, SHEET.centreY + 74, 0.9);
  stone.moving = true;
  stone.vx = 300; stone.vy = -46;
  stone.spin = 0.65;
  // The curved path it has travelled from the hack.
  stone.path = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    stone.path.push({
      x: SHEET.hackX + (648 - SHEET.hackX) * t,
      y: SHEET.centreY + 88 * Math.sin(t * Math.PI * 0.8) * t + 74 * t * t,
    });
  }
  // Brush streaks already polished into the ice behind the stone.
  for (let i = 0; i < 30; i++) {
    const t = i / 30;
    world.trails.push({
      x: 430 + 250 * t,
      y: SHEET.centreY + 62 + 30 * Math.sin(t * 2.6) - 22 * t,
      angle: -0.12, life: 0.35 + 0.65 * t,
    });
  }
  world.activeStone = stone;
  world.phase = PHASE.SLIDE;
  world.shotName = 'Draw weight';
  world.sweepHeat = 0.72;
  world.message = 'Sweep! Hold it straight past the guard…';
  // Lay a real brush trail by stepping the physics with the brush down.
  world.sweeping = true;
  for (let i = 0; i < 22; i++) {
    world.step(1 / 60, true);
    if (!stone.moving) break;
  }
  // Smooth the travelled path so it ends exactly at the sliding stone.
  stone.path = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    stone.path.push({
      x: SHEET.hackX + (stone.x - SHEET.hackX) * t,
      y: SHEET.centreY + (stone.y - SHEET.centreY) * t * t
        + 52 * Math.sin(t * Math.PI) * t,
    });
  }
  world.sweeping = true; // keep the brush visible in the still frame
  if (!world.brush) world.brush = { x: stone.x + 34, y: stone.y - 8, angle: -0.14 };
}
