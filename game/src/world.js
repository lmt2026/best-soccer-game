// Super Strikers — world simulation: 5-a-side match, ball physics, AI teams,
// tackles, charged SUPER SHOTs, power-ups, goals and celebrations.
// Pure logic (no drawing); render.js reads this state.

import { CENTER, GOAL, H, MATCH_SECONDS, NAMES, NUMBERS, PALETTE, PITCH, POWERUPS, ROLES, TEAMS, TUNING } from './config.js';
import { clamp, dist, makeRng } from './random.js';

let uid = 0;

function makePlayer(team, idx, rng) {
  const role = ROLES[idx];
  return {
    id: uid++,
    team,
    role,
    num: NUMBERS[idx],
    name: NAMES[team][idx],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    fx: TEAMS[team].attackX, // facing: toward the goal they attack
    fy: 0,
    home: { x: 0, y: 0 },
    isUser: team === 0 && idx === 3, // AZURE No. 9 RAY
    stamina: 100,
    speedMul: 1,
    speedMulT: 0,
    superT: 0, // instant super-shot power-up timer
    tackleCd: 0,
    shieldT: 0, // brief immunity after gaining the ball
    diveT: 0,
    diveX: 0,
    diveY: 0,
    moving: false,
  };
}

// Kickoff formation for `team` (team 0 lines up left, team 1 right).
function formation(team, kickoff) {
  const dir = team === 0 ? -1 : 1; // team 0 defends the left goal
  const gx = team === 0 ? PITCH.x + 46 : PITCH.x + PITCH.w - 46;
  const ax = team === 0 ? PITCH.x + PITCH.w - 46 : PITCH.x + 46;
  const spots = {
    GK: { x: gx, y: CENTER.y },
    DF: { x: CENTER.x + dir * 300, y: CENTER.y - 130 },
    MF: { x: CENTER.x + dir * 150, y: CENTER.y + 120 },
    ST: [
      { x: CENTER.x + dir * 60, y: CENTER.y - 46 },
      { x: CENTER.x + dir * 60, y: CENTER.y + 46 },
    ],
  };
  const out = [];
  let st = 0;
  for (const role of ROLES) {
    if (role === 'ST') {
      const s = spots.ST[st++];
      // The kickoff striker stands on the ball.
      if (kickoff && st === 1) out.push({ x: CENTER.x - dir * 16, y: CENTER.y });
      else out.push({ ...s });
    } else {
      out.push({ ...spots[role] });
    }
  }
  return out;
}

export class World {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.players = [];
    for (let t = 0; t < 2; t++) {
      for (let i = 0; i < 5; i++) this.players.push(makePlayer(t, i, this.rng));
    }
    this.user = this.players.find((p) => p.isUser);
    this.ball = { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, owner: null, lastTouch: 0, super: false, trail: [] };
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.state = 'title'; // title | countdown | play | celebrate | fulltime
    this.countdownT = 0;
    this.celebrateT = 0;
    this.lastScorer = null;
    this.lastShooter = null; // player who took the shot that scored
    this.superGoal = false;
    this.streak = [0, 0];
    this.stats = { shots: [0, 0], saves: [0, 0], superGoals: [0, 0], bestStreak: 0 };
    this.powerups = [];
    this.powerupTimer = 9;
    this.goldTeam = -1; // team whose next goal counts x2
    this.goldT = 0;
    this.charge = 0; // user's shot charge 0..1
    this.charging = false;
    this.paused = false;
    this.muted = false;
    this.confetti = [];
    this.popups = [];
    this.shake = 0;
    this.time = 0;
    this.events = []; // one-frame event flags for the sound layer: 'kick','goal','save','power','whistle','super'
    this.crowdSeed = makeRng(seed * 7 + 3);
    this.crowd = [];
    for (let i = 0; i < 420; i++) {
      this.crowd.push({
        x: this.crowdSeed.range(0, 1280),
        y: this.crowdSeed.pick([this.crowdSeed.range(6, 58), this.crowdSeed.range(664, 714)]),
        c: this.crowdSeed.pick(['#ff5a5a', '#ffd23c', '#4dd2ff', '#ff8ad8', '#7dff8a', '#ffffff', '#c9b8ff']),
        ph: this.crowdSeed.range(0, Math.PI * 2),
      });
    }
    this.resetKickoff(0);
  }

  resetKickoff(team) {
    for (let t = 0; t < 2; t++) {
      const spots = formation(t, t === team);
      const ps = this.players.filter((p) => p.team === t);
      ps.forEach((p, i) => {
        p.x = spots[i].x;
        p.y = spots[i].y;
        p.home = { ...spots[i] };
        p.vx = 0;
        p.vy = 0;
        p.fx = TEAMS[t].attackX;
        p.fy = 0;
        p.tackleCd = 0;
        p.shieldT = 0;
        p.diveT = 0;
      });
    }
    this.ball.x = CENTER.x;
    this.ball.y = CENTER.y;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.owner = team === 0 ? this.players.find((p) => p.team === 0 && p.role === 'ST' && p.num === 9) : this.players.find((p) => p.team === 1 && p.role === 'ST' && p.num === 11);
    this.ball.lastTouch = team;
    this.ball.trail = [];
    // The kickoff receiver gets a moment to play the ball before anyone
    // can tackle them — otherwise the nearest opponent steals instantly.
    if (this.ball.owner) this.ball.owner.shieldT = 1.2;
    this.charge = 0;
    this.charging = false;
  }

  startMatch() {
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.streak = [0, 0];
    this.stats = { shots: [0, 0], saves: [0, 0], superGoals: [0, 0], bestStreak: 0 };
    this.powerups = [];
    this.powerupTimer = 9;
    this.goldTeam = -1;
    this.goldT = 0;
    this.confetti = [];
    this.popups = [];
    this.state = 'countdown';
    this.countdownT = TUNING.countdownSeconds;
    this.resetKickoff(0);
    this.events.push('whistle');
  }

  goalScored(team) {
    const isSuper = this.goldTeam === team;
    this.score[team] += isSuper ? 2 : 1;
    if (isSuper) {
      this.stats.superGoals[team]++;
      this.goldTeam = -1;
      this.goldT = 0;
    }
    this.streak[team]++;
    this.streak[1 - team] = 0;
    this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak[team]);
    this.lastScorer = this.lastShooter && this.lastShooter.team === team ? this.lastShooter : null;
    this.lastGoalTeam = team;
    this.superGoal = isSuper;
    this.state = 'celebrate';
    this.celebrateT = TUNING.celebrateSeconds;
    this.spawnConfetti(team);
    this.events.push('goal');
    const gx = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
    this.addPopup(gx, CENTER.y - 120, isSuper ? 'SUPER GOAL ×2!' : 'GOAL!', PALETTE.gold, 1.6);
  }

  playerById(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  spawnConfetti(team) {
    const gx = team === 0 ? PITCH.x + PITCH.w - 40 : PITCH.x + 40;
    const colors = ['#ffc93c', '#19c3ff', '#ff5a2a', '#ffffff', '#7dff8a', '#ff7ad9'];
    for (let i = 0; i < 170; i++) {
      this.confetti.push({
        x: gx + this.rng.range(-60, 60),
        y: CENTER.y + this.rng.range(-120, 40),
        vx: this.rng.range(-160, 160),
        vy: this.rng.range(-260, -40),
        c: this.rng.pick(colors),
        s: this.rng.range(4, 9),
        rot: this.rng.range(0, Math.PI * 2),
        vr: this.rng.range(-6, 6),
        life: this.rng.range(1.6, 2.6),
      });
    }
  }

  addPopup(x, y, text, color, life = 1.2) {
    this.popups.push({ x, y, text, color, t: 0, life });
  }

  spawnPowerup() {
    const kinds = ['gold', 'boots', 'star'];
    const kind = kinds[Math.floor(this.rng.next() * kinds.length)];
    // Keep spawns in open play, away from the boxes.
    const x = this.rng.range(PITCH.x + 220, PITCH.x + PITCH.w - 220);
    const y = this.rng.range(PITCH.y + 70, PITCH.y + PITCH.h - 70);
    this.powerups.push({ kind, x, y, t: 0 });
  }

  applyPowerup(p, kind) {
    if (kind === 'gold') {
      this.goldTeam = p.team;
      this.goldT = POWERUPS.gold.duration;
      this.addPopup(p.x, p.y - 34, 'SUPER BALL ×2!', POWERUPS.gold.color);
    } else if (kind === 'boots') {
      p.speedMul = 1.35;
      p.speedMulT = POWERUPS.boots.duration;
      this.addPopup(p.x, p.y - 34, 'TURBO BOOTS!', POWERUPS.boots.color);
    } else {
      p.superT = POWERUPS.star.duration;
      this.addPopup(p.x, p.y - 34, 'SUPER SHOT READY!', POWERUPS.star.color);
    }
    this.events.push('power');
  }

  shoot(p, power, aimX, aimY, isSuper) {
    const b = this.ball;
    const dx = aimX - p.x;
    const dy = aimY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = isSuper ? TUNING.shotMax : TUNING.shotBase + power * 420;
    b.vx = (dx / d) * speed;
    b.vy = (dy / d) * speed;
    b.owner = null;
    b.lastTouch = p.team;
    b.super = isSuper;
    b.trail = [];
    this.lastShooter = p;
    this.stats.shots[p.team]++;
    if (isSuper) {
      this.events.push('super');
      this.shake = 0.45;
      this.addPopup(p.x, p.y - 40, 'SUPER SHOT!', PALETTE.gold);
    } else {
      this.events.push('kick');
      this.shake = Math.max(this.shake, 0.12);
    }
    p.shieldT = 0.2;
  }

  pass(p) {
    const mates = this.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
    if (!mates.length) return;
    // Best pass: furthest upfield, open, roughly ahead of the play.
    const dir = TEAMS[p.team].attackX;
    let best = null;
    let bestScore = -1e9;
    for (const m of mates) {
      const forward = (m.x - p.x) * dir;
      const d = dist(p.x, p.y, m.x, m.y);
      const score = forward * 1.4 - d * 0.4 + this.rng.range(0, 30);
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    if (!best) return;
    const b = this.ball;
    const lead = 0.22;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    const d = dist(p.x, p.y, tx, ty) || 1;
    b.vx = ((tx - p.x) / d) * TUNING.passSpeed;
    b.vy = ((ty - p.y) / d) * TUNING.passSpeed;
    b.owner = null;
    b.lastTouch = p.team;
    b.super = false;
    this.events.push('kick');
  }

  // ---- per-frame update -------------------------------------------------

  update(dt, input) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    this.updateParticles(dt);
    this.updatePopups(dt);

    if (this.state === 'countdown') {
      this.countdownT -= dt;
      if (this.countdownT <= 0) {
        this.state = 'play';
        this.events.push('whistle');
      }
      return;
    }
    if (this.state === 'celebrate') {
      this.celebrateT -= dt;
      this.updateBallFree(dt);
      if (this.celebrateT <= 0) {
        if (this.clock <= 0) {
          this.state = 'fulltime';
          this.events.push('whistle');
        } else {
          // The team that conceded kicks off.
          this.resetKickoff(1 - this.lastGoalTeam);
          this.state = 'play';
        }
      }
      return;
    }
    if (this.state !== 'play' || this.paused) return;

    // Clock runs only while the ball is live.
    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      // Let a goal in flight finish: end at the next stoppage; if no goal
      // is scored within 1.5s the match ends at kickoff reset. Simplest
      // honest rule: the whistle goes when play next stops — here, end now
      // unless the ball is inside a box and moving at goal.
      const inBox =
        (this.ball.x < PITCH.x + 170 || this.ball.x > PITCH.x + PITCH.w - 170) &&
        Math.abs(this.ball.vx) > 200;
      if (!inBox) {
        this.state = 'fulltime';
        this.events.push('whistle');
        return;
      }
    }

    if (this.goldT > 0) {
      this.goldT -= dt;
      if (this.goldT <= 0) this.goldTeam = -1;
    }

    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0 && this.powerups.length < 2) {
      this.spawnPowerup();
      this.powerupTimer = this.rng.range(TUNING.powerupEveryMin, TUNING.powerupEveryMax);
    }
    for (const pu of this.powerups) pu.t += dt;
    this.powerups = this.powerups.filter((pu) => pu.t < 14);

    this.updateUser(dt, input);
    this.updateAI(dt);
    this.updateBall(dt);
    this.updatePowerupPickup();
    this.separatePlayers();
  }

  updateParticles(dt) {
    for (const c of this.confetti) {
      c.vy += 320 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
    }
    this.confetti = this.confetti.filter((c) => c.life > 0 && c.y < H + 20);
  }

  updatePopups(dt) {
    for (const p of this.popups) {
      p.t += dt;
      p.y -= 26 * dt;
    }
    this.popups = this.popups.filter((p) => p.t < p.life);
  }

  updateUser(dt, input) {
    const u = this.user;
    if (u.tackleCd > 0) u.tackleCd -= dt;
    if (u.shieldT > 0) u.shieldT -= dt;
    if (u.speedMulT > 0) {
      u.speedMulT -= dt;
      if (u.speedMulT <= 0) u.speedMul = 1;
    }
    if (u.superT > 0) u.superT -= dt;

    const mv = input.moveVector();
    const sprinting = (input.down('ShiftLeft') || input.down('ShiftRight')) && u.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    if (sprinting) u.stamina = Math.max(0, u.stamina - TUNING.staminaDrain * dt);
    else u.stamina = Math.min(100, u.stamina + TUNING.staminaRegen * dt);

    const speed = TUNING.userSpeed * u.speedMul * (sprinting ? TUNING.sprintMul : 1);
    u.vx = mv.x * speed;
    u.vy = mv.y * speed;
    u.moving = mv.x !== 0 || mv.y !== 0;
    if (u.moving) {
      u.fx = mv.x;
      u.fy = mv.y;
      const l = Math.hypot(u.fx, u.fy) || 1;
      u.fx /= l;
      u.fy /= l;
    }
    u.x = clamp(u.x + u.vx * dt, PITCH.x + 14, PITCH.x + PITCH.w - 14);
    u.y = clamp(u.y + u.vy * dt, PITCH.y + 14, PITCH.y + PITCH.h - 14);

    const hasBall = this.ball.owner === u;
    const goalX = TEAMS[0].attackX > 0 ? PITCH.x + PITCH.w : PITCH.x;
    const aimY = CENTER.y + input.aimOffset() * 46;
    // With a STAR active, one tap of SPACE fires an instant SUPER SHOT.
    if (hasBall && u.superT > 0 && input.hit('Space')) {
      this.shoot(u, 1, goalX, aimY, true);
      this.charge = 0;
      this.charging = false;
    } else if (hasBall && input.down('Space')) {
      // Charge a shot while SPACE is held with the ball.
      this.charging = true;
      this.charge = Math.min(1, this.charge + dt / TUNING.chargeTime);
    } else if (this.charging) {
      // Released SPACE: shoot — but only if we still have the ball; if a
      // defender stripped it mid-charge, the charge just fizzles.
      if (hasBall && this.charge > 0.12) {
        this.shoot(u, this.charge, goalX, aimY, this.charge >= 0.97);
      }
      this.charge = 0;
      this.charging = false;
    }
    // Click (mouse) shoots toward the pointer.
    if (input.mouse.clicked && hasBall) {
      this.shoot(u, 0.7, input.mouse.clickX, input.mouse.clickY, u.superT > 0);
      this.charge = 0;
      this.charging = false;
    }
    // X passes to the best teammate.
    if (input.hit('KeyX') && hasBall) {
      this.pass(u);
      this.charge = 0;
      this.charging = false;
    }
    // Tackle: when the opponent has the ball and we are close, steal it.
    // (The check is the carrier's shield — a fresh receiver can't be
    // stripped the instant they touch the ball.)
    if (this.ball.owner && this.ball.owner.team === 1 && u.tackleCd <= 0) {
      const o = this.ball.owner;
      if (o.shieldT <= 0 && dist(u.x, u.y, o.x, o.y) < TUNING.tackleRadius + 8) {
        this.ball.owner = u;
        this.ball.lastTouch = 0;
        u.tackleCd = TUNING.tackleCooldown;
        o.tackleCd = TUNING.tackleCooldown;
        u.shieldT = TUNING.stealShield;
        this.events.push('kick');
      }
    }
  }

  updateAI(dt) {
    const b = this.ball;
    for (const p of this.players) {
      if (p.isUser) continue;
      if (p.tackleCd > 0) p.tackleCd -= dt;
      if (p.shieldT > 0) p.shieldT -= dt;
      if (p.speedMulT > 0) {
        p.speedMulT -= dt;
        if (p.speedMulT <= 0) p.speedMul = 1;
      }
      if (p.superT > 0) p.superT -= dt;
      if (p.diveT > 0) {
        p.diveT -= dt;
        p.x = clamp(p.x + p.diveX * dt, PITCH.x + 10, PITCH.x + PITCH.w - 10);
        p.y = clamp(p.y + p.diveY * dt, PITCH.y + 10, PITCH.y + PITCH.h - 10);
        continue;
      }

      let tx;
      let ty;
      let speed = TUNING.aiSpeed * p.speedMul;
      const ownerTeam = b.owner ? b.owner.team : -1;
      const myGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
      const oppGoalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;

      if (p.role === 'GK') {
        // A keeper who ends up with the ball distributes it upfield at once.
        if (b.owner === p) {
          this.pass(p);
          continue;
        }
        // Track the ball along the goal line; dive at close shots.
        tx = myGoalX + (p.team === 0 ? 26 : -26);
        ty = clamp(b.y, CENTER.y - GOAL.half + 8, CENTER.y + GOAL.half - 8);
        const towardGoal = (p.team === 0 ? b.vx < -260 : b.vx > 260);
        const nearGoal = p.team === 0 ? b.x < PITCH.x + 210 : b.x > PITCH.x + PITCH.w - 210;
        if (towardGoal && nearGoal && Math.abs(b.y - CENTER.y) < GOAL.half + 26) {
          const d = dist(p.x, p.y, b.x, b.y);
          if (d < 150) {
            p.diveT = 0.42;
            const dd = Math.max(1, d);
            p.diveX = ((b.x - p.x) / dd) * 560;
            p.diveY = ((b.y - p.y) / dd) * 560;
            continue;
          }
        }
        speed = TUNING.gkSpeed;
      } else if (ownerTeam === p.team) {
        if (b.owner === p) {
          // Dribble upfield, veering away from the nearest opponent.
          const opp = this.nearestOpponent(p);
          let ax = TEAMS[p.team].attackX;
          let ay = 0;
          if (opp && dist(p.x, p.y, opp.x, opp.y) < 90) {
            ay = p.y < opp.y ? -0.9 : 0.9;
          }
          tx = p.x + ax * 120;
          ty = clamp(p.y + ay * 120, PITCH.y + 20, PITCH.y + PITCH.h - 20);
          // Shoot when close to goal.
          const gd = Math.abs(oppGoalX - p.x);
          if (gd < 260 && Math.abs(p.y - CENTER.y) < 150 && this.rng.next() < dt * 1.6) {
            const aimY = CENTER.y + this.rng.range(-52, 52);
            const power = this.rng.range(0.55, 0.9);
            const isSuper = p.superT > 0;
            this.shoot(p, power, oppGoalX, aimY, isSuper);
          }
          // Pass if crowded.
          if (opp && dist(p.x, p.y, opp.x, opp.y) < 46 && this.rng.next() < dt * 1.2) {
            this.pass(p);
          }
        } else {
          // Support run: home spot shifted toward the ball.
          const s = this.supportSpot(p);
          tx = s.x;
          ty = s.y;
        }
      } else if (ownerTeam === 1 - p.team) {
        // Defending: the two nearest field players press the carrier.
        const chasers = this.defenders(p.team).sort(
          (a, c) => dist(a.x, a.y, b.owner.x, b.owner.y) - dist(c.x, c.y, b.owner.x, b.owner.y),
        );
        if (chasers[0] === p || chasers[1] === p) {
          tx = b.owner.x + b.owner.vx * 0.18;
          ty = b.owner.y + b.owner.vy * 0.18;
          speed *= 1.06;
        } else {
          const s = this.supportSpot(p);
          tx = s.x;
          ty = s.y;
        }
      } else {
        // Loose ball: nearest player of each team chases.
        const mine = this.players
          .filter((q) => q.team === p.team && q.role !== 'GK')
          .sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
        if (mine[0] === p) {
          tx = b.x + b.vx * 0.15;
          ty = b.y + b.vy * 0.15;
          speed *= 1.08;
        } else {
          const s = this.supportSpot(p);
          tx = s.x;
          ty = s.y;
        }
      }

      const dx = tx - p.x;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        p.vx = (dx / d) * speed;
        p.vy = (dy / d) * speed;
        p.moving = true;
        p.fx = dx / d;
        p.fy = dy / d;
      } else {
        p.vx = 0;
        p.vy = 0;
        p.moving = false;
      }
      p.x = clamp(p.x + p.vx * dt, PITCH.x + 12, PITCH.x + PITCH.w - 12);
      p.y = clamp(p.y + p.vy * dt, PITCH.y + 12, PITCH.y + PITCH.h - 12);

      // AI tackle: steal from the carrier when close. Slightly shorter
      // reach than the user's tackle and not always successful, so the
      // player can shield the ball and dribble away after a steal.
      // A carrier winding up a SUPER SHOT cannot be stripped mid-charge:
      // the wind-up is the game's signature move and has to be usable even
      // with a defender on your back.
      const chargingCarrier = this.charging && b.owner === this.user;
      if (b.owner && b.owner.team !== p.team && p.role !== 'GK' && p.tackleCd <= 0 && b.owner.shieldT <= 0 && !chargingCarrier) {
        if (dist(p.x, p.y, b.owner.x, b.owner.y) < TUNING.tackleRadius + 3) {
          const prev = b.owner;
          p.tackleCd = TUNING.tackleCooldown;
          prev.tackleCd = TUNING.tackleCooldown;
          if (this.rng.next() < 0.8) {
            b.owner = p;
            b.lastTouch = p.team;
            p.shieldT = TUNING.stealShield;
            this.events.push('kick');
          }
        }
      }
    }
  }

  defenders(team) {
    return this.players.filter((p) => p.team === team && p.role !== 'GK' && !p.isUser);
  }

  nearestOpponent(p) {
    let best = null;
    let bd = 1e9;
    for (const q of this.players) {
      if (q.team === p.team) continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < bd) {
        bd = d;
        best = q;
      }
    }
    return best;
  }

  supportSpot(p) {
    // Home position pulled toward the ball, and toward our own goal when
    // the other team has the ball.
    const b = this.ball;
    const pull = 0.38;
    let x = p.home.x + (b.x - p.home.x) * pull;
    let y = p.home.y + (b.y - p.home.y) * pull * 0.7;
    if (b.owner && b.owner.team !== p.team) {
      const myGoalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
      x = x * 0.7 + myGoalX * 0.3;
    }
    return { x: clamp(x, PITCH.x + 16, PITCH.x + PITCH.w - 16), y: clamp(y, PITCH.y + 16, PITCH.y + PITCH.h - 16) };
  }

  updateBall(dt) {
    const b = this.ball;
    if (b.owner) {
      const o = b.owner;
      const bx = o.x + o.fx * 20;
      const by = o.y + o.fy * 20;
      b.x = bx;
      b.y = by;
      b.vx = o.vx * 0.85;
      b.vy = o.vy * 0.85;
      b.trail.push({ x: b.x, y: b.y, t: 0 });
      if (b.trail.length > 14) b.trail.shift();
      return;
    }
    this.updateBallFree(dt);
  }

  updateBallFree(dt) {
    const b = this.ball;
    const decay = Math.exp(-TUNING.ballFriction * dt);
    b.vx *= decay;
    b.vy *= decay;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 40) {
      b.trail.push({ x: b.x, y: b.y, t: 0 });
      if (b.trail.length > 16) b.trail.shift();
    } else if (b.trail.length > 0) {
      b.trail.shift();
    }
    for (const t of b.trail) t.t += dt;

    // Goal mouths: left goal (x < PITCH.x) and right goal (x > right edge).
    const inMouth = Math.abs(b.y - CENTER.y) < GOAL.half;
    if (b.x < PITCH.x - GOAL.depth) {
      // Inside the left net: only possible through the mouth.
      if (inMouth && this.state === 'play') {
        this.goalScored(1);
        b.x = PITCH.x - GOAL.depth + 6;
      } else {
        b.x = PITCH.x - GOAL.depth;
        b.vx = Math.abs(b.vx) * 0.4;
      }
    }
    if (b.x > PITCH.x + PITCH.w + GOAL.depth) {
      if (inMouth && this.state === 'play') {
        this.goalScored(0);
        b.x = PITCH.x + PITCH.w + GOAL.depth - 6;
      } else {
        b.x = PITCH.x + PITCH.w + GOAL.depth;
        b.vx = -Math.abs(b.vx) * 0.4;
      }
    }
    // Side walls (outside the mouths the ball bounces; inside the mouth it
    // is already inside the net).
    if (b.x < PITCH.x + TUNING.ballRadius && !inMouth) {
      b.x = PITCH.x + TUNING.ballRadius;
      b.vx = Math.abs(b.vx) * 0.55;
    }
    if (b.x > PITCH.x + PITCH.w - TUNING.ballRadius && !inMouth) {
      b.x = PITCH.x + PITCH.w - TUNING.ballRadius;
      b.vx = -Math.abs(b.vx) * 0.55;
    }
    if (b.y < PITCH.y + TUNING.ballRadius) {
      b.y = PITCH.y + TUNING.ballRadius;
      b.vy = Math.abs(b.vy) * 0.55;
    }
    if (b.y > PITCH.y + PITCH.h - TUNING.ballRadius) {
      b.y = PITCH.y + PITCH.h - TUNING.ballRadius;
      b.vy = -Math.abs(b.vy) * 0.55;
    }

    // Goalkeeper save: a fast ball toward goal that meets the keeper.
    if (this.state === 'play' && speed > 300) {
      for (const gk of this.players.filter((p) => p.role === 'GK')) {
        const toward = gk.team === 0 ? b.vx < 0 : b.vx > 0;
        if (!toward) continue;
        if (dist(b.x, b.y, gk.x, gk.y) < 30) {
          const dir = gk.team === 0 ? 1 : -1;
          b.vx = dir * (300 + this.rng.range(0, 160));
          b.vy = (this.rng.next() - 0.5) * 420;
          b.lastTouch = gk.team;
          this.stats.saves[gk.team]++;
          this.events.push('save');
          this.addPopup(gk.x, gk.y - 36, 'SAVE!', '#37e0ff');
          break;
        }
      }
    }

    // A free ball near a player is controlled by the nearest one.
    if (this.state === 'play' && speed < 620) {
      let best = null;
      let bd = TUNING.controlRadius;
      for (const p of this.players) {
        const d = dist(b.x, b.y, p.x, p.y);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (best) {
        b.owner = best;
        b.lastTouch = best.team;
        // Same brief shield as after a tackle: a pickup with a defender
        // standing on top of you should not be stripped instantly.
        best.shieldT = Math.max(best.shieldT, TUNING.stealShield);
        b.vx = 0;
        b.vy = 0;
      }
    }
  }

  updatePowerupPickup() {
    for (const pu of [...this.powerups]) {
      for (const p of this.players) {
        if (dist(p.x, p.y, pu.x, pu.y) < 28) {
          this.applyPowerup(p, pu.kind);
          this.powerups = this.powerups.filter((q) => q !== pu);
          break;
        }
      }
    }
  }

  separatePlayers() {
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const c = this.players[j];
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = 26;
        if (d > 0.01 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          c.x += nx * push;
          c.y += ny * push;
        }
      }
    }
  }
}
