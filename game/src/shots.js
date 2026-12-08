// Deterministic screenshot scenes for ?shot=<name>&seed=<n>.
// Each scene freezes a different highlight so the four screenshots each
// show a different moment: kickoff, a charged SUPER SHOT attack, a goal
// celebration, and the full-time result. The game runs normally when no
// ?shot= parameter is present.

import { CENTER, PITCH } from './config.js';

function place(world, x, y, team, role, num) {
  // num pins which player when a role has two (the strikers): without it,
  // find() would return the first ST — RAY No. 9 — and move the hero.
  const p = world.players.find((q) => q.team === team && q.role === role && (num === undefined || q.num === num));
  if (p) {
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
  }
  return p;
}

export function applyShot(world, shot) {
  const b = world.ball;
  if (shot === 'start') {
    // Title screen over the lined-up teams.
    world.state = 'title';
    world.score = [0, 0];
    world.clock = 120;
    world.resetKickoff(0);
    return;
  }

  if (shot === 'attack') {
    // Mid-match: AZURE lead 1-0, RAY dribbles into the box with a SUPER
    // SHOT almost fully charged, a gold SUPER BALL power-up on the pitch.
    world.state = 'play';
    world.score = [1, 0];
    world.clock = 72;
    world.streak = [1, 0];
    world.resetKickoff(0);
    const u = world.user;
    u.x = PITCH.x + PITCH.w - 300;
    u.y = CENTER.y - 58;
    u.fx = 1;
    u.fy = 0;
    b.owner = u;
    b.x = u.x + 20;
    b.y = u.y;
    world.charge = 0.82;
    world.charging = true;
    // Attackers spread, defenders closing in, keeper set.
    place(world, PITCH.x + PITCH.w - 420, CENTER.y + 110, 0, 'MF');
    place(world, PITCH.x + PITCH.w - 520, CENTER.y - 140, 0, 'ST', 11);
    place(world, PITCH.x + PITCH.w - 260, CENTER.y + 30, 1, 'DF');
    place(world, PITCH.x + PITCH.w - 210, CENTER.y - 110, 1, 'MF');
    const gk = place(world, PITCH.x + PITCH.w - 40, CENTER.y + 20, 1, 'GK');
    if (gk) gk.diveT = 0;
    world.powerups = [{ kind: 'gold', x: PITCH.x + 320, y: CENTER.y + 130, t: 1.2 }];
    world.goldTeam = -1;
    world.goldT = 0;
    return;
  }

  if (shot === 'goal') {
    // The moment after RAY scores: GOAL! banner, confetti in the air,
    // the ball in the net, the keeper beaten on the ground.
    world.state = 'celebrate';
    world.celebrateT = 2.2;
    world.score = [2, 0];
    world.clock = 54;
    world.streak = [2, 0];
    world.stats.bestStreak = 2;
    world.resetKickoff(1);
    const u = world.user;
    u.x = PITCH.x + PITCH.w - 330;
    u.y = CENTER.y - 40;
    u.fx = 1;
    u.fy = 0;
    world.lastScorer = u;
    world.lastGoalTeam = 0;
    world.superGoal = false;
    b.owner = null;
    b.x = PITCH.x + PITCH.w + 16;
    b.y = CENTER.y + 12;
    b.vx = 0;
    b.vy = 0;
    b.super = true;
    const gk = place(world, PITCH.x + PITCH.w - 70, CENTER.y + 88, 1, 'GK');
    if (gk) {
      gk.diveT = 0.3;
      gk.diveX = 0;
      gk.diveY = 0;
    }
    place(world, PITCH.x + PITCH.w - 420, CENTER.y + 60, 0, 'MF');
    place(world, PITCH.x + PITCH.w - 480, CENTER.y - 120, 0, 'ST', 11);
    world.spawnConfetti(0);
    // Freeze the confetti mid-burst: a still that already feels alive.
    for (const c of world.confetti) {
      c.x += c.vx * 0.55;
      c.y += c.vy * 0.55 - 40;
    }
    world.addPopup(PITCH.x + PITCH.w - 120, CENTER.y - 150, 'GOAL!', '#ffc93c', 2.2);
    return;
  }

  if (shot === 'end') {
    // Full time: AZURE win 3-1 with the stats table and trophy.
    world.state = 'fulltime';
    world.score = [3, 1];
    world.clock = 0;
    world.stats = { shots: [11, 6], saves: [3, 5], superGoals: [1, 0], bestStreak: 2 };
    world.resetKickoff(0);
    return;
  }
}
