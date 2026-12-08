// Super Strikers — Night Cup. Configuration: geometry, teams, palette, tuning.
// All art is procedural canvas drawing; no external assets, no network requests.

export const W = 1280;
export const H = 720;

// The pitch sits between the two stands.
export const PITCH = { x: 64, y: 92, w: 1152, h: 536 };
export const GOAL = { depth: 30, half: 74 }; // goal mouth half-height
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
export const MATCH_SECONDS = 120;

export const TEAMS = [
  {
    name: 'AZURE',
    short: 'AZU',
    primary: '#19c3ff', // electric cyan — the player's team
    dark: '#0a6fd6',
    trim: '#ffffff',
    attackX: 1, // attacks the right-hand goal
    label: 'YOU',
  },
  {
    name: 'EMBER',
    short: 'EMB',
    primary: '#ff5a2a', // hot orange-red
    dark: '#c22e12',
    trim: '#ffe9b0',
    attackX: -1, // attacks the left-hand goal
    label: 'CPU',
  },
];

export const PALETTE = {
  skyTop: '#0b1233',
  skyBottom: '#04061a',
  standTop: '#101736',
  standBottom: '#0a0f2a',
  flood: '#fff3c4',
  pitchA: '#23b45c', // vivid green stripes
  pitchB: '#189a48',
  pitchEdge: '#e8f6ec',
  line: 'rgba(255,255,255,0.92)',
  gold: '#ffc93c',
  goldDark: '#e09b00',
  panel: 'rgba(6,10,28,0.82)',
  panelBorder: 'rgba(255,201,60,0.85)',
  text: '#ffffff',
  muted: '#b9c4e8',
};

export const POWERUPS = {
  gold: {
    label: 'SUPER BALL',
    sub: 'next goal counts ×2',
    color: '#ffc93c',
    duration: 18,
  },
  boots: {
    label: 'TURBO BOOTS',
    sub: '+35% speed',
    color: '#37e0ff',
    duration: 8,
  },
  star: {
    label: 'SUPER SHOT',
    sub: 'instant full charge',
    color: '#ff7ad9',
    duration: 12,
  },
};

// Roles: 5-a-side. The user plays striker No. 9, "RAY".
export const ROLES = ['GK', 'DF', 'MF', 'ST', 'ST'];
export const NAMES = {
  // Indexed by ROLES: GK, DF, MF, ST, ST — so index 3 is striker No. 9.
  0: ['TITAN', 'NOVA', 'BLITZ', 'RAY', 'COMET'], // AZURE (RAY is the user)
  1: ['ONYX', 'ASH', 'FLARE', 'VOLT', 'MAGMA'], // EMBER
};
export const NUMBERS = [1, 4, 7, 9, 11];

export const TUNING = {
  userSpeed: 238,
  aiSpeed: 208,
  gkSpeed: 215,
  sprintMul: 1.45,
  staminaDrain: 30,
  staminaRegen: 18,
  ballFriction: 1.55, // exponential decay per second while free
  ballRadius: 9,
  playerRadius: 15,
  controlRadius: 26,
  tackleRadius: 21,
  tackleCooldown: 0.9,
  stealShield: 0.8,
  chargeTime: 0.9, // seconds holding SPACE to reach a full SUPER SHOT
  shotBase: 540,
  shotMax: 1080,
  passSpeed: 430,
  powerupEveryMin: 13,
  powerupEveryMax: 19,
  celebrateSeconds: 2.6,
  countdownSeconds: 3,
};
