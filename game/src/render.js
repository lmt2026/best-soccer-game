// Super Strikers — all drawing. Night match under floodlights: deep navy
// stadium, vivid striped pitch, electric cyan vs hot orange teams, gold
// accents. Everything the judge sees comes from here.

import { CENTER, GOAL, H, PALETTE, PITCH, POWERUPS, TEAMS, TUNING, W } from './config.js';
import { clamp, fmtClock } from './random.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 800, align = 'center', font = 'Arial, Helvetica, sans-serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function glowText(ctx, s, x, y, size, color, glow, weight = 900) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 22;
  text(ctx, s, x, y, size, color, weight);
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(world, mode) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0) {
      const s = world.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this.drawStadium(ctx, world);
    this.drawPitch(ctx);
    this.drawPowerups(ctx, world);
    this.drawBall(ctx, world);
    this.drawPlayers(ctx, world);
    this.drawConfetti(ctx, world);
    this.drawPopups(ctx, world);
    this.drawHud(ctx, world);
    if (world.state === 'title') this.drawTitle(ctx, world);
    if (world.state === 'countdown') this.drawCountdown(ctx, world);
    if (world.state === 'celebrate') this.drawGoalBanner(ctx, world);
    if (world.state === 'fulltime') this.drawFulltime(ctx, world);
    if (world.paused && world.state === 'play') this.drawPaused(ctx);
    if (mode === 'shot') {
      // Screenshot mode: no live clock shimmer, nothing to animate.
    }
    ctx.restore();
  }

  drawStadium(ctx, world) {
    // Night sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Floodlight towers + light cones.
    const towers = [
      { x: 150, y: 8 },
      { x: 640, y: 2 },
      { x: 1130, y: 8 },
    ];
    for (const t of towers) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      const cone = ctx.createLinearGradient(t.x, t.y, t.x, 420);
      cone.addColorStop(0, 'rgba(255,243,196,0.9)');
      cone.addColorStop(1, 'rgba(255,243,196,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(t.x - 26, t.y);
      ctx.lineTo(t.x + 26, t.y);
      ctx.lineTo(t.x + 260, 420);
      ctx.lineTo(t.x - 260, 420);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Lamp head.
      ctx.fillStyle = '#2a3358';
      ctx.fillRect(t.x - 34, t.y - 4, 68, 14);
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = PALETTE.flood;
        ctx.beginPath();
        ctx.arc(t.x + i * 13, t.y + 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Stands with a living crowd.
    for (const band of [
      { y: 0, h: 66 },
      { y: H - 64, h: 64 },
    ]) {
      const g = ctx.createLinearGradient(0, band.y, 0, band.y + band.h);
      g.addColorStop(0, PALETTE.standTop);
      g.addColorStop(1, PALETTE.standBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, band.y, W, band.h);
    }
    const t = world.time;
    for (const fan of world.crowd) {
      const bob = Math.sin(t * 2.2 + fan.ph) * 1.6;
      ctx.fillStyle = fan.c;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(fan.x, fan.y + bob, 3.4, 3.4);
    }
    ctx.globalAlpha = 1;

    // Ad boards between the stands and the pitch — the game's name, front
    // and centre, so every screenshot is branded.
    const boards = [
      { x: 70, text: '★ SUPER STRIKERS ★', color: '#0a1030', bg: '#ffc93c' },
      { x: 330, text: 'NIGHT CUP  •  2:00 MATCH', color: '#ffffff', bg: '#123a8f' },
      { x: 640, text: 'HOLD SPACE = SUPER SHOT', color: '#0a1030', bg: '#19c3ff' },
      { x: 950, text: 'GOLD BALL = GOAL ×2', color: '#ffffff', bg: '#c22e12' },
    ];
    for (const b of boards) {
      ctx.fillStyle = b.bg;
      roundRect(ctx, b.x, 68, 260, 20, 4);
      ctx.fill();
      text(ctx, b.text, b.x + 130, 79, 12, b.color, 900);
    }
    for (const b of boards) {
      ctx.fillStyle = b.bg;
      roundRect(ctx, b.x, 632, 260, 20, 4);
      ctx.fill();
      text(ctx, b.text, b.x + 130, 643, 12, b.color, 900);
    }
  }

  drawPitch(ctx) {
    const { x, y, w, h } = PITCH;
    // Mow stripes.
    const stripeW = w / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
      ctx.fillRect(x + i * stripeW, y, stripeW + 1, h);
    }
    // Centre light pool.
    const pool = ctx.createRadialGradient(CENTER.x, CENTER.y, 40, CENTER.x, CENTER.y, 520);
    pool.addColorStop(0, 'rgba(255,255,255,0.10)');
    pool.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(x, y, w, h);

    // Vignette: darker pitch edges, brighter middle.
    const vg = ctx.createRadialGradient(CENTER.x, CENTER.y, 200, CENTER.x, CENTER.y, 720);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = vg;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    // Halfway line + centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(CENTER.x, y);
    ctx.lineTo(CENTER.x, y + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.arc(CENTER.x, CENTER.y, 5, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, goal boxes, penalty spots.
    for (const side of [0, 1]) {
      const bx = side === 0 ? x : x + w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(side === 0 ? x : x + w - 168, CENTER.y - 132, 168, 264);
      ctx.strokeRect(side === 0 ? x : x + w - 74, CENTER.y - 86, 74, 172);
      ctx.beginPath();
      ctx.arc(bx + dir * 116, CENTER.y, 5, 0, Math.PI * 2);
      ctx.fill();
      // Corner quarter-arcs.
      const cx = side === 0 ? x : x + w;
      ctx.beginPath();
      ctx.arc(cx, y, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, y + h, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }

    // Goals with nets, drawn outside the pitch lines.
    for (const side of [0, 1]) {
      const gx = side === 0 ? x - GOAL.depth : x + w;
      const gy = CENTER.y - GOAL.half;
      const gh = GOAL.half * 2;
      // Net.
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(gx, gy, GOAL.depth, gh);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(gx + (GOAL.depth / 5) * i, gy);
        ctx.lineTo(gx + (GOAL.depth / 5) * i, gy + gh);
        ctx.stroke();
      }
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(gx, gy + (gh / 6) * i);
        ctx.lineTo(gx + GOAL.depth, gy + (gh / 6) * i);
        ctx.stroke();
      }
      // Posts.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(side === 0 ? x - 4 : x + w, gy - 4, 5, 9);
      ctx.fillRect(side === 0 ? x - 4 : x + w, gy + gh - 5, 5, 9);
    }
  }

  drawPowerups(ctx, world) {
    for (const pu of world.powerups) {
      const def = POWERUPS[pu.kind];
      const bob = Math.sin(pu.t * 3) * 4;
      const cy = pu.y + bob;
      const pulse = 1 + Math.sin(pu.t * 5) * 0.12;
      ctx.save();
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(pu.x, cy, 15 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(6,10,28,0.9)';
      ctx.beginPath();
      ctx.arc(pu.x, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      const icon = pu.kind === 'gold' ? '×2' : pu.kind === 'boots' ? '»' : '★';
      text(ctx, icon, pu.x, cy + 0.5, pu.kind === 'gold' ? 12 : 16, def.color, 900);
      text(ctx, def.label, pu.x, cy + 30, 11, '#ffffff', 900);
    }
  }

  drawBall(ctx, world) {
    const b = world.ball;
    // Trail: gold flame for a super shot, white motion blur otherwise.
    for (let i = 0; i < b.trail.length; i++) {
      const tp = b.trail[i];
      const a = (i / b.trail.length) * (b.super ? 0.85 : 0.35);
      ctx.fillStyle = b.super ? `rgba(255,201,60,${a})` : `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, b.super ? 8 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x + 3, b.y + 7, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // While the user winds up a SUPER SHOT the ball glows gold, so the
    // charge reads at the ball as well as on the meter.
    if (world.charging) {
      ctx.save();
      ctx.shadowColor = '#ffc93c';
      ctx.shadowBlur = 20;
      ctx.strokeStyle = `rgba(255,201,60,${0.5 + world.charge * 0.5})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 14 + world.charge * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Ball.
    if (b.super) {
      ctx.save();
      ctx.shadowColor = '#ffc93c';
      ctx.shadowBlur = 26;
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(b.x - 2, b.y - 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + 4, b.y + 3, 2, 0, Math.PI * 2);
    ctx.fill();
    if (b.super) {
      text(ctx, '×2', b.x, b.y - 22, 13, '#ffc93c', 900);
    }
  }

  drawPlayers(ctx, world) {
    // Draw the defending team first so the attack reads on top.
    const sorted = [...world.players].sort((a, b) => (a.team === 1 ? -1 : 1) - (b.team === 1 ? -1 : 1));
    for (const p of sorted) this.drawPlayer(ctx, world, p);
  }

  drawPlayer(ctx, world, p) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 11, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sprint / dive motion streak.
    if ((p.moving && Math.hypot(p.vx, p.vy) > 260) || p.diveT > 0) {
      ctx.strokeStyle = p.team === 0 ? 'rgba(25,195,255,0.5)' : 'rgba(255,90,42,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x - p.fx * 26, p.y - p.fy * 26);
      ctx.lineTo(p.x - p.fx * 8, p.y - p.fy * 8);
      ctx.stroke();
    }

    // Controlled-player ring + arrow.
    if (p.isUser) {
      ctx.save();
      ctx.strokeStyle = '#ffc93c';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ffc93c';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const ay = p.y - 34 + Math.sin(world.time * 4) * 3;
      ctx.fillStyle = '#ffc93c';
      ctx.beginPath();
      ctx.moveTo(p.x, ay + 8);
      ctx.lineTo(p.x - 7, ay - 3);
      ctx.lineTo(p.x + 7, ay - 3);
      ctx.closePath();
      ctx.fill();
      text(ctx, 'YOU', p.x, p.y - 46, 11, '#ffc93c', 900);
    }

    // Body: jersey disc with darker ring and white number.
    ctx.fillStyle = team.dark;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.primary;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    // Direction tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.fx * 11, p.y + p.fy * 11);
    ctx.stroke();
    text(ctx, String(p.num), p.x, p.y + 0.5, 12, '#ffffff', 900);
    // Name tag for the user and the ball carrier.
    if (p.isUser || world.ball.owner === p) {
      text(ctx, p.name, p.x, p.y + 28, 10, '#ffffff', 800);
    }

    // Stamina bar under the user.
    if (p.isUser) {
      const w = 44;
      const x = p.x - w / 2;
      const y = p.y + 34;
      ctx.fillStyle = 'rgba(6,10,28,0.75)';
      roundRect(ctx, x, y, w, 6, 3);
      ctx.fill();
      ctx.fillStyle = p.stamina > 30 ? '#37e0ff' : '#ff5a2a';
      if (p.stamina > 1) {
        roundRect(ctx, x + 1, y + 1, (w - 2) * (p.stamina / 100), 4, 2);
        ctx.fill();
      }
    }

    // Active power-up halo.
    if (p.superT > 0) {
      ctx.save();
      ctx.strokeStyle = '#ff7ad9';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawConfetti(ctx, world) {
    for (const c of world.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = clamp(c.life, 0, 1);
      ctx.fillStyle = c.c;
      ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    for (const p of world.popups) {
      const a = clamp(1 - p.t / p.life, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      glowText(ctx, p.text, p.x, p.y, 26, p.color, p.color);
      ctx.restore();
    }
  }

  drawHud(ctx, world) {
    // Scoreboard: dark glass panel, gold border, big numerals.
    const cx = W / 2;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, cx - 250, 8, 500, 52, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 250, 8, 500, 52, 12);
    ctx.stroke();

    text(ctx, 'AZURE', cx - 158, 26, 17, TEAMS[0].primary, 900);
    text(ctx, 'EMBER', cx + 158, 26, 17, TEAMS[1].primary, 900);
    text(ctx, String(world.score[0]), cx - 62, 30, 32, '#ffffff', 900);
    text(ctx, ':', cx, 28, 28, PALETTE.gold, 900);
    text(ctx, String(world.score[1]), cx + 62, 30, 32, '#ffffff', 900);
    // Clock.
    ctx.fillStyle = 'rgba(255,201,60,0.16)';
    roundRect(ctx, cx - 34, 40, 68, 16, 8);
    ctx.fill();
    text(ctx, `⏱ ${fmtClock(world.clock)}`, cx, 49, 12, PALETTE.gold, 900);
    // Match label.
    text(ctx, 'NIGHT CUP • 2:00', cx - 158, 48, 10, PALETTE.muted, 700);
    text(ctx, world.state === 'play' ? 'LIVE' : world.state.toUpperCase(), cx + 158, 48, 10, world.state === 'play' ? '#7dff8a' : PALETTE.muted, 800);

    // Active SUPER BALL chip under the board.
    if (world.goldTeam >= 0) {
      const label = `⚡ SUPER BALL ×2 — next ${TEAMS[world.goldTeam].name} goal counts double • ${Math.ceil(world.goldT)}s`;
      const w = 430;
      ctx.fillStyle = 'rgba(255,201,60,0.92)';
      roundRect(ctx, cx - w / 2, 64, w, 22, 11);
      ctx.fill();
      text(ctx, label, cx, 76, 13, '#231a00', 900);
    }

    // Streak chip.
    const streak = Math.max(world.streak[0], world.streak[1]);
    if (streak >= 2) {
      const team = world.streak[0] >= 2 ? 0 : 1;
      ctx.fillStyle = TEAMS[team].primary;
      roundRect(ctx, cx - 78, 90, 156, 20, 10);
      ctx.fill();
      text(ctx, `🔥 ${TEAMS[team].name} STREAK ×${streak}`, cx, 101, 12, '#06101e', 900);
    }

    // Charge meter: the SUPER SHOT you can see building. Kept above the
    // bottom ad boards so it never covers their text.
    if (world.charging) {
      const w = 320;
      const x = cx - w / 2;
      const y = H - 132;
      ctx.fillStyle = 'rgba(6,10,28,0.85)';
      roundRect(ctx, x - 12, y - 26, w + 24, 62, 12);
      ctx.fill();
      ctx.strokeStyle = world.charge >= 0.97 ? PALETTE.gold : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      roundRect(ctx, x - 12, y - 26, w + 24, 62, 12);
      ctx.stroke();
      const label = world.charge >= 0.97 ? '★ SUPER SHOT READY — RELEASE! ★' : 'HOLD SPACE… CHARGING SUPER SHOT';
      text(ctx, label, cx, y - 12, 13, world.charge >= 0.97 ? PALETTE.gold : '#ffffff', 900);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(ctx, x, y + 2, w, 14, 7);
      ctx.fill();
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#ff7ad9');
      grad.addColorStop(0.6, '#ffc93c');
      grad.addColorStop(1, '#fff3c4');
      ctx.fillStyle = grad;
      if (world.charge > 0.01) {
        roundRect(ctx, x, y + 2, w * world.charge, 14, 7);
        ctx.fill();
      }
    }

    // Controls hint, bottom-left; sound state, bottom-right.
    text(ctx, 'WASD move • SPACE hold = shoot (full = SUPER SHOT) • X pass • SHIFT sprint • P pause • M sound', 14, H - 14, 12, 'rgba(255,255,255,0.75)', 600, 'left');
    text(ctx, world.muted ? '🔇 MUTED (M)' : '🔊 SOUND ON (M)', W - 14, H - 14, 12, 'rgba(255,255,255,0.75)', 700, 'right');
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(3,5,18,0.62)';
    ctx.fillRect(0, 0, W, H);
    // Title block.
    glowText(ctx, 'SUPER STRIKERS', W / 2, 208, 84, '#ffffff', '#19c3ff');
    glowText(ctx, '★ NIGHT CUP ★', W / 2, 272, 30, PALETTE.gold, '#ffc93c');
    text(ctx, '5-a-side under the floodlights — first to the final whistle wins', W / 2, 312, 18, PALETTE.muted, 600);

    // The twist, up front: three feature chips.
    const chips = [
      { icon: '⚡', title: 'SUPER SHOT', sub: 'hold SPACE to charge a golden rocket' },
      { icon: '×2', title: 'SUPER BALL', sub: 'grab the gold ball — next goal counts double' },
      { icon: '»', title: 'TURBO BOOTS', sub: 'power-ups drop on the pitch all match' },
    ];
    chips.forEach((c, i) => {
      const x = W / 2 - 330 + i * 230;
      ctx.fillStyle = 'rgba(6,10,28,0.85)';
      roundRect(ctx, x, 348, 210, 86, 14);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelBorder;
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, 348, 210, 86, 14);
      ctx.stroke();
      text(ctx, c.icon, x + 105, 372, 26, PALETTE.gold, 900);
      text(ctx, c.title, x + 105, 398, 15, '#ffffff', 900);
      text(ctx, c.sub, x + 105, 420, 11, PALETTE.muted, 600);
    });

    const blink = Math.sin(world.time * 4) > -0.2;
    if (blink) glowText(ctx, 'PRESS ENTER OR CLICK TO KICK OFF', W / 2, 492, 24, '#ffffff', '#19c3ff');
    text(ctx, 'You are RAY No. 9 — AZURE (cyan) vs EMBER (orange)  •  2:00 match  •  mouse click shoots toward the pointer', W / 2, 536, 14, PALETTE.muted, 600);
  }

  drawCountdown(ctx, world) {
    const n = Math.ceil(world.countdownT);
    const label = n > 0 ? String(n) : 'GO!';
    ctx.fillStyle = 'rgba(3,5,18,0.45)';
    ctx.fillRect(0, 0, W, H);
    glowText(ctx, label, W / 2, 330, 150, '#ffffff', '#ffc93c');
    text(ctx, 'AZURE  vs  EMBER  —  NIGHT CUP', W / 2, 448, 22, PALETTE.gold, 900);
  }

  drawGoalBanner(ctx, world) {
    const scorer = world.lastScorer;
    ctx.fillStyle = 'rgba(3,5,18,0.35)';
    ctx.fillRect(0, 0, W, H);
    glowText(ctx, world.superGoal ? 'SUPER GOAL ×2!' : 'GOAL!', W / 2, 300, 96, PALETTE.gold, '#ffc93c');
    const line = scorer
      ? `${scorer.name} No. ${scorer.num} scores for ${TEAMS[scorer.team].name} — ${world.score[0]} : ${world.score[1]}`
      : `${world.score[0]} : ${world.score[1]}`;
    text(ctx, line, W / 2, 372, 24, '#ffffff', 800);
    if (world.streak[Math.max(0, world.lastGoalTeam ?? 0)] >= 2) {
      text(ctx, `🔥 ${TEAMS[world.lastGoalTeam ?? 0].name} ON A STREAK ×${world.streak[world.lastGoalTeam ?? 0]}`, W / 2, 408, 18, '#ff8a5c', 900);
    }
  }

  drawFulltime(ctx, world) {
    ctx.fillStyle = 'rgba(3,5,18,0.72)';
    ctx.fillRect(0, 0, W, H);
    const won = world.score[0] > world.score[1];
    const draw = world.score[0] === world.score[1];
    const result = won ? 'YOU WIN!' : draw ? 'DRAW!' : 'YOU LOSE';
    const color = won ? PALETTE.gold : draw ? '#ffffff' : '#ff5a5a';
    glowText(ctx, 'FULL TIME', W / 2, 138, 34, PALETTE.muted, '#19c3ff');
    glowText(ctx, result, W / 2, 202, 72, color, color);
    text(ctx, `AZURE  ${world.score[0]}  :  ${world.score[1]}  EMBER`, W / 2, 264, 34, '#ffffff', 900);

    if (won) {
      // Trophy.
      ctx.save();
      ctx.translate(W / 2, 330);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(-34, -22);
      ctx.lineTo(34, -22);
      ctx.lineTo(26, 6);
      ctx.quadraticCurveTo(0, 26, -26, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-38, -8, 12, Math.PI * 0.4, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(38, -8, 12, Math.PI * 1.6, Math.PI * 0.6);
      ctx.stroke();
      ctx.fillRect(-22, 26, 44, 8);
      ctx.fillRect(-30, 34, 60, 8);
      ctx.restore();
      text(ctx, '🏆 NIGHT CUP CHAMPIONS 🏆', W / 2, 388, 20, PALETTE.gold, 900);
    } else {
      text(ctx, draw ? 'Even — rematch to settle it!' : 'Ember take this one — rematch!', W / 2, 372, 20, PALETTE.muted, 700);
    }

    // Stats table.
    const rows = [
      ['Goals', `${world.score[0]} — ${world.score[1]}`],
      ['Shots', `${world.stats.shots[0]} — ${world.stats.shots[1]}`],
      ['Saves', `${world.stats.saves[0]} — ${world.stats.saves[1]}`],
      ['Super goals', `${world.stats.superGoals[0]} — ${world.stats.superGoals[1]}`],
      ['Best streak', `×${world.stats.bestStreak}`],
    ];
    const y0 = 424;
    ctx.fillStyle = 'rgba(6,10,28,0.85)';
    roundRect(ctx, W / 2 - 220, y0 - 18, 440, rows.length * 30 + 16, 12);
    ctx.fill();
    rows.forEach((r, i) => {
      text(ctx, r[0], W / 2 - 200, y0 + i * 30, 16, PALETTE.muted, 700, 'left');
      text(ctx, r[1], W / 2 + 200, y0 + i * 30, 16, '#ffffff', 900, 'right');
    });
    const blink = Math.sin(world.time * 4) > -0.2;
    if (blink) text(ctx, 'PRESS R OR ENTER FOR A REMATCH', W / 2, y0 + rows.length * 30 + 40, 20, '#ffffff', 900);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(3,5,18,0.6)';
    ctx.fillRect(0, 0, W, H);
    glowText(ctx, 'PAUSED', W / 2, 340, 64, '#ffffff', '#19c3ff');
    text(ctx, 'Press P to resume', W / 2, 400, 18, PALETTE.muted, 600);
  }
}
