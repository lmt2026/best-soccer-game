// Super Strikers — Night Cup. Entry point: game loop, state machine, sound
// wiring, deterministic screenshot mode (?shot=start|attack|goal|end&seed=N).

import { H, W } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const shotMode = shot === 'start' || shot === 'attack' || shot === 'goal' || shot === 'end';

const input = new Input(canvas);
const sfx = new Sfx();
const world = new World(seed);
const renderer = new Renderer(canvas);

// Debug handle for automated playtests (read-only state inspection).
window.__superStrikers = { world, input };

let lastStatus = '';

function setStatus(text) {
  if (text !== lastStatus) {
    lastStatus = text;
    statusEl.textContent = text;
  }
}

function playEvents() {
  for (const e of world.events) {
    if (e === 'kick') sfx.kick(0.8);
    else if (e === 'goal') sfx.goal();
    else if (e === 'save') sfx.save();
    else if (e === 'power') sfx.power();
    else if (e === 'super') sfx.superShot();
    else if (e === 'whistle') sfx.whistle(2);
  }
  world.events.length = 0;
}

if (shotMode) {
  applyShot(world, shot);
  // Freeze the scene: one deterministic frame, no clock, no simulation.
  renderer.render(world, 'shot');
  setStatus(`Super Strikers screenshot scene: ${shot}. Azure ${world.score[0]}, Ember ${world.score[1]}.`);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;

    // First gesture unlocks audio.
    if (input.pressed.size > 0 || input.mouse.clicked) sfx.ensure();

    if (input.hit('KeyM')) {
      world.muted = !world.muted;
      sfx.muted = world.muted;
    }
    if (input.hit('KeyP') && world.state === 'play') {
      world.paused = !world.paused;
      sfx.click();
    }
    if (input.hit('KeyR') && (world.state === 'fulltime' || world.state === 'play' || world.state === 'celebrate')) {
      world.startMatch();
      sfx.click();
    }
    if (world.state === 'title' && (input.hit('Enter') || input.mouse.clicked)) {
      world.startMatch();
      sfx.click();
    } else if (world.state === 'fulltime' && (input.hit('Enter') || input.mouse.clicked)) {
      world.startMatch();
      sfx.click();
    }

    world.update(dt, input);
    playEvents();
    renderer.render(world, 'live');

    const u = world.user;
    setStatus(
      world.state === 'title'
        ? 'Super Strikers, Night Cup. Press Enter to kick off. You are Ray, number 9, Azure.'
        : world.state === 'fulltime'
          ? `Full time. Azure ${world.score[0]}, Ember ${world.score[1]}. Press R for a rematch.`
          : `Azure ${world.score[0]}, Ember ${world.score[1]}. ${Math.ceil(world.clock)} seconds left. ${
              world.ball.owner === u ? 'You have the ball. Hold Space to charge a super shot.' : ''
            }`,
    );

    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the canvas 16:9 and fitted to the window.
function fit() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
