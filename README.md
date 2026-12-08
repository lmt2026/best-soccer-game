[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lmt2026/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lmt2026/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Super Strikers — Night Cup

A complete, original 5-a-side soccer game that plays offline in a desktop browser from its own static files. Built for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on make.fun ($100, 50 places paid).

## What makes it stand out

- **⚡ SUPER SHOT** — hold SPACE to charge a golden rocket shot: the charge meter, the flaming gold ball trail and the screen shake are all visible mid-play.
- **×2 SUPER BALL** — a gold ball drops on the pitch: whoever scores next with it active gets a **double goal**, announced by a gold banner under the scoreboard.
- **» TURBO BOOTS & ★ power-ups** — speed boots and instant super-shot stars spawn throughout the match; the HUD shows what is live and for how long.
- **Night match under floodlights** — deep-navy stadium, a living crowd, light cones, ad boards and a vivid striped pitch, so every screenshot reads as a match, not a prototype.
- **A real match that ends** — 2:00 on the clock, kickoff countdown, goal celebrations with confetti and scorer call-outs, saves, streaks, and a full-time screen with stats and a trophy.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no installs, no accounts.

| Control | Action |
| --- | --- |
| WASD / arrows | Move RAY No. 9 (AZURE, cyan) |
| Hold SPACE, release | Shoot — hold to a full charge for a SUPER SHOT |
| X | Pass to the best teammate |
| Click | Shoot toward the pointer |
| SHIFT | Sprint (drains stamina, shown under your player) |
| P / M / R | Pause / mute / restart |
| ENTER | Kick off / rematch |

You are RAY No. 9 for AZURE (cyan) against EMBER (orange). First to the final whistle wins; the full-time screen shows goals, shots, saves, super goals and best streak.

## Screenshots

Four real renders of the game's own code (`screenshots/`, first is the cover):

1. **Kickoff** — title screen over the lined-up teams, with the three headline features.
2. **Attack** — RAY dribbles into the box with a SUPER SHOT 82% charged, gold power-up on the pitch.
3. **Goal** — GOAL! banner, confetti, ball in the net, keeper beaten.
4. **Full time** — 3–1 win, stats table and the Night Cup trophy.

Deterministic scenes: load the game with `?shot=start|attack|goal|end&seed=1` (see `shots.json`).

## Structure

- `game/index.html` — page and canvas
- `game/src/config.js` — pitch geometry, teams, palette, tuning
- `game/src/world.js` — match simulation: physics, AI teams, tackles, shots, power-ups
- `game/src/render.js` — all drawing: stadium, pitch, players, HUD, banners, confetti
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized WebAudio effects (kick, whistle, goal cheer, crowd)
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — loop and state machine
- `main.ts` / `serve.ts` / `vendor/` — make.fun kit plumbing

## License

MIT — see `LICENSE`.
