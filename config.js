// Shared between server (Node) and client (browser). Pure data + pure functions only.

export const GAME = Object.freeze({
  NAME: 'WARZONE INDIA',
  VERSION: '0.1.0',
});

export const MODES = Object.freeze({
  solo: Object.freeze({ id: 'solo', label: 'Solo', teamSize: 1, desc: 'Every player for themselves' }),
  duo: Object.freeze({ id: 'duo', label: 'Duo', teamSize: 2, desc: 'Teams of 2' }),
  squad: Object.freeze({ id: 'squad', label: 'Squad', teamSize: 4, desc: 'Teams of 4' }),
});

export const ENVIRONMENTS = Object.freeze({
  day: Object.freeze({ id: 'day', label: 'Day', desc: 'Bright daylight, realistic shadows' }),
  night: Object.freeze({ id: 'night', label: 'Night', desc: 'Moonlight and artificial lights' }),
  snow: Object.freeze({ id: 'snow', label: 'Snow', desc: 'Snow-covered terrain and snowfall' }),
});

// Defaults. The server may override MIN_REAL_PLAYERS / MAX_WAIT_SEC / BOTS_ENABLED via env vars.
export const MATCH = Object.freeze({
  TARGET_PLAYERS: 50,
  MIN_REAL_PLAYERS: 1,
  MAX_WAIT_SEC: 25,
  BOTS_ENABLED: true,
});

export const LIMITS = Object.freeze({
  USERNAME_MIN: 3,
  USERNAME_MAX: 16,
  PASSWORD_MIN: 6,
  PASSWORD_MAX: 64,
  PARTY_MAX: 4,
  FRIENDS_MAX: 100,
  PARTY_INVITE_TTL_SEC: 60,
});

export const STARTER = Object.freeze({
  gold: 1500,
  diamonds: 100,
  skins: ['jungle_commando'],
  weapons: ['p9_nag', 'ar5_garuda', 'kukri'],
  equippedSkin: 'jungle_commando',
  equippedWeapon: 'ar5_garuda',
});

export const AVATARS = Object.freeze([
  { id: 'tiger', name: 'Tiger', glyph: '🐯', colors: ['#ff9a3c', '#c2410c'] },
  { id: 'eagle', name: 'Eagle', glyph: '🦅', colors: ['#38bdf8', '#1d4ed8'] },
  { id: 'cobra', name: 'Cobra', glyph: '🐍', colors: ['#4ade80', '#15803d'] },
  { id: 'wolf', name: 'Wolf', glyph: '🐺', colors: ['#94a3b8', '#334155'] },
  { id: 'rhino', name: 'Rhino', glyph: '🦏', colors: ['#a8a29e', '#57534e'] },
  { id: 'elephant', name: 'Elephant', glyph: '🐘', colors: ['#c4b5fd', '#6d28d9'] },
  { id: 'peacock', name: 'Peacock', glyph: '🦚', colors: ['#2dd4bf', '#0f766e'] },
  { id: 'skull', name: 'Skull', glyph: '💀', colors: ['#f87171', '#7f1d1d'] },
]);

// Colours are used by the 3D character builder. price: null = starter / not for sale.
export const SKINS = Object.freeze([
  {
    id: 'jungle_commando', name: 'Jungle Commando', rarity: 'common', price: null,
    outfit: '#4b5d3a', outfit2: '#3a4a2d', vest: '#2f3a26', helmet: '#3d4a2e', accent: '#c9a227', headgear: 'helmet', skinTone: '#c68e63',
  },
  {
    id: 'desert_storm', name: 'Desert Storm', rarity: 'common', price: { gold: 800 },
    outfit: '#b69a6c', outfit2: '#a38658', vest: '#7d6a45', helmet: '#8d764a', accent: '#f4e3b1', headgear: 'helmet', skinTone: '#b57d55',
  },
  {
    id: 'himalayan_guard', name: 'Himalayan Guard', rarity: 'rare', price: { gold: 2200 },
    outfit: '#e8eef2', outfit2: '#c5d0d8', vest: '#8fa3b0', helmet: '#dfe7ec', accent: '#38bdf8', headgear: 'beanie', skinTone: '#d9a77c',
  },
  {
    id: 'night_raider', name: 'Night Raider', rarity: 'rare', price: { gold: 2600 },
    outfit: '#1b1f27', outfit2: '#12151b', vest: '#0d0f14', helmet: '#111318', accent: '#22d3ee', headgear: 'helmet', skinTone: '#a9714b',
  },
  {
    id: 'tiranga_ace', name: 'Tiranga Ace', rarity: 'epic', price: { diamonds: 160 },
    outfit: '#f6f1e6', outfit2: '#138808', vest: '#ff9933', helmet: '#ff9933', accent: '#1e3a8a', headgear: 'cap', skinTone: '#c68e63',
  },
  {
    id: 'crimson_strike', name: 'Crimson Strike', rarity: 'epic', price: { diamonds: 220 },
    outfit: '#5a1212', outfit2: '#3d0c0c', vest: '#240808', helmet: '#7a1818', accent: '#fca5a5', headgear: 'helmet', skinTone: '#d29a70',
  },
  {
    id: 'golden_eagle', name: 'Golden Eagle', rarity: 'legendary', price: { diamonds: 450 },
    outfit: '#2a2418', outfit2: '#1c180f', vest: '#d4a017', helmet: '#e0b030', accent: '#fff2b0', headgear: 'helmet', skinTone: '#c68e63',
  },
]);

export const RARITY_COLORS = Object.freeze({
  common: '#9aa4ad',
  rare: '#3b9bff',
  epic: '#b44bff',
  legendary: '#ffb020',
});

export const DEFAULT_SETTINGS = Object.freeze({
  quality: 'medium', // low | medium | high
  master: 0.8,
  sfx: 0.8,
  music: 0.4,
  sensitivity: 1.0,
  showFps: false,
});

export const MAX_LEVEL = 100;

export function xpForLevel(level) {
  // XP required to go from `level` to `level + 1`.
  return 100 + (level - 1) * 75;
}

export function levelFromXp(totalXp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (level < MAX_LEVEL && remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  const xpForNext = level >= MAX_LEVEL ? 0 : xpForLevel(level);
  return { level, xpIntoLevel: remaining, xpForNext };
}

export function sanitizeSettings(input) {
  const out = { ...DEFAULT_SETTINGS };
  if (!input || typeof input !== 'object') return out;
  if (['low', 'medium', 'high'].includes(input.quality)) out.quality = input.quality;
  for (const key of ['master', 'sfx', 'music']) {
    const v = Number(input[key]);
    if (Number.isFinite(v)) out[key] = Math.min(1, Math.max(0, v));
  }
  const s = Number(input.sensitivity);
  if (Number.isFinite(s)) out.sensitivity = Math.min(3, Math.max(0.2, s));
  if (typeof input.showFps === 'boolean') out.showFps = input.showFps;
  return out;
}
