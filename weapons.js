// Weapon + item catalogue. The server uses these numbers for combat (Phase 5);
// the client uses them for the lobby collection screen and HUD.
//
// damage   : damage per bullet/pellet at close range
// rpm      : rounds per minute (fire rate)
// reload   : reload time in seconds
// range    : effective range in metres (damage falls off past ~70% of this)
// mag      : magazine size
// spread   : hip-fire spread in degrees (aiming halves it)
// recoil   : vertical kick per shot in degrees
// pellets  : bullets per shot (shotguns)
// headshot : head damage multiplier
// price    : null = starter-only. { gold } or { diamonds }

export const WEAPON_TYPES = Object.freeze({
  pistol: { id: 'pistol', label: 'Pistol' },
  smg: { id: 'smg', label: 'SMG' },
  ar: { id: 'ar', label: 'Assault Rifle' },
  sniper: { id: 'sniper', label: 'Sniper Rifle' },
  shotgun: { id: 'shotgun', label: 'Shotgun' },
  melee: { id: 'melee', label: 'Melee' },
});

export const AMMO_TYPES = Object.freeze({
  '9mm': { id: '9mm', label: '9mm', stack: 120 },
  '5.56': { id: '5.56', label: '5.56mm', stack: 180 },
  '7.62': { id: '7.62', label: '7.62mm', stack: 150 },
  '12g': { id: '12g', label: '12 Gauge', stack: 40 },
  '.300': { id: '.300', label: '.300 Mag', stack: 30 },
});

export const WEAPONS = Object.freeze({
  p9_nag: {
    id: 'p9_nag', name: 'P9 Nag', type: 'pistol', ammo: '9mm', rarity: 'common', price: null,
    damage: 22, rpm: 360, reload: 1.4, range: 55, mag: 15, spread: 2.2, recoil: 1.6, pellets: 1, headshot: 1.8, auto: false,
  },
  p45_kaal: {
    id: 'p45_kaal', name: 'P45 Kaal', type: 'pistol', ammo: '9mm', rarity: 'rare', price: { gold: 1800 },
    damage: 38, rpm: 220, reload: 1.9, range: 65, mag: 8, spread: 1.8, recoil: 3.4, pellets: 1, headshot: 2.0, auto: false,
  },
  sm9_cheetah: {
    id: 'sm9_cheetah', name: 'SM9 Cheetah', type: 'smg', ammo: '9mm', rarity: 'common', price: { gold: 1200 },
    damage: 17, rpm: 900, reload: 1.7, range: 45, mag: 30, spread: 3.4, recoil: 1.1, pellets: 1, headshot: 1.6, auto: true,
  },
  sm4_bichhu: {
    id: 'sm4_bichhu', name: 'SM4 Bichhu', type: 'smg', ammo: '9mm', rarity: 'rare', price: { gold: 2400 },
    damage: 20, rpm: 780, reload: 1.5, range: 50, mag: 35, spread: 3.0, recoil: 1.3, pellets: 1, headshot: 1.7, auto: true,
  },
  ar5_garuda: {
    id: 'ar5_garuda', name: 'AR5 Garuda', type: 'ar', ammo: '5.56', rarity: 'common', price: null,
    damage: 27, rpm: 650, reload: 2.1, range: 110, mag: 30, spread: 2.6, recoil: 1.5, pellets: 1, headshot: 1.7, auto: true,
  },
  ar7_vajra: {
    id: 'ar7_vajra', name: 'AR7 Vajra', type: 'ar', ammo: '7.62', rarity: 'epic', price: { diamonds: 180 },
    damage: 36, rpm: 520, reload: 2.4, range: 120, mag: 30, spread: 2.9, recoil: 2.4, pellets: 1, headshot: 1.8, auto: true,
  },
  ar3_shakti: {
    id: 'ar3_shakti', name: 'AR3 Shakti', type: 'ar', ammo: '5.56', rarity: 'rare', price: { gold: 3200 },
    damage: 30, rpm: 700, reload: 2.0, range: 115, mag: 30, spread: 2.4, recoil: 1.8, pellets: 1, headshot: 1.7, auto: true,
  },
  sr1_eagle_eye: {
    id: 'sr1_eagle_eye', name: 'SR1 Eagle Eye', type: 'sniper', ammo: '.300', rarity: 'epic', price: { diamonds: 240 },
    damage: 95, rpm: 45, reload: 3.2, range: 400, mag: 5, spread: 0.6, recoil: 6.0, pellets: 1, headshot: 2.5, auto: false,
  },
  sr2_bolt: {
    id: 'sr2_bolt', name: 'SR2 Bolt', type: 'sniper', ammo: '7.62', rarity: 'rare', price: { gold: 4200 },
    damage: 78, rpm: 55, reload: 2.8, range: 320, mag: 5, spread: 0.8, recoil: 5.0, pellets: 1, headshot: 2.3, auto: false,
  },
  sg8_toofan: {
    id: 'sg8_toofan', name: 'SG8 Toofan', type: 'shotgun', ammo: '12g', rarity: 'rare', price: { gold: 2800 },
    damage: 11, rpm: 75, reload: 3.0, range: 28, mag: 8, spread: 6.5, recoil: 5.5, pellets: 9, headshot: 1.5, auto: false,
  },
  sg12_pump: {
    id: 'sg12_pump', name: 'SG12 Pump', type: 'shotgun', ammo: '12g', rarity: 'common', price: { gold: 1500 },
    damage: 13, rpm: 60, reload: 3.4, range: 25, mag: 6, spread: 7.0, recoil: 6.0, pellets: 8, headshot: 1.5, auto: false,
  },
  kukri: {
    id: 'kukri', name: 'Kukri', type: 'melee', ammo: null, rarity: 'common', price: null,
    damage: 45, rpm: 80, reload: 0, range: 2.2, mag: 0, spread: 0, recoil: 0, pellets: 1, headshot: 1.0, auto: false,
  },
  lathi: {
    id: 'lathi', name: 'Lathi', type: 'melee', ammo: null, rarity: 'common', price: { gold: 600 },
    damage: 32, rpm: 100, reload: 0, range: 2.8, mag: 0, spread: 0, recoil: 0, pellets: 1, headshot: 1.0, auto: false,
  },
  combat_knife: {
    id: 'combat_knife', name: 'Combat Knife', type: 'melee', ammo: null, rarity: 'rare', price: { gold: 1400 },
    damage: 40, rpm: 140, reload: 0, range: 1.9, mag: 0, spread: 0, recoil: 0, pellets: 1, headshot: 1.0, auto: false,
  },
});

export const ITEMS = Object.freeze({
  medkit: { id: 'medkit', name: 'Medkit', kind: 'heal', heal: 75, useTime: 4.0, stack: 4 },
  bandage: { id: 'bandage', name: 'Bandage', kind: 'heal', heal: 15, useTime: 1.5, stack: 10 },
  energy_drink: { id: 'energy_drink', name: 'Energy Drink', kind: 'boost', heal: 25, useTime: 2.5, stack: 6 },
  frag_grenade: { id: 'frag_grenade', name: 'Frag Grenade', kind: 'grenade', damage: 85, radius: 6, fuse: 3.0, stack: 5 },
  smoke_grenade: { id: 'smoke_grenade', name: 'Smoke Grenade', kind: 'grenade', damage: 0, radius: 8, fuse: 2.0, stack: 5 },
  vest_1: { id: 'vest_1', name: 'Armor Lv.1', kind: 'armor', armor: 40, reduction: 0.25 },
  vest_2: { id: 'vest_2', name: 'Armor Lv.2', kind: 'armor', armor: 80, reduction: 0.4 },
  vest_3: { id: 'vest_3', name: 'Armor Lv.3', kind: 'armor', armor: 120, reduction: 0.55 },
  helmet_1: { id: 'helmet_1', name: 'Helmet Lv.1', kind: 'helmet', reduction: 0.3 },
  helmet_2: { id: 'helmet_2', name: 'Helmet Lv.2', kind: 'helmet', reduction: 0.45 },
  helmet_3: { id: 'helmet_3', name: 'Helmet Lv.3', kind: 'helmet', reduction: 0.6 },
  backpack_1: { id: 'backpack_1', name: 'Backpack Lv.1', kind: 'backpack', slots: 8 },
  backpack_2: { id: 'backpack_2', name: 'Backpack Lv.2', kind: 'backpack', slots: 12 },
  backpack_3: { id: 'backpack_3', name: 'Backpack Lv.3', kind: 'backpack', slots: 16 },
});

export const ATTACHMENTS = Object.freeze({
  red_dot: { id: 'red_dot', name: 'Red Dot Sight', slot: 'sight', zoom: 1.2 },
  scope_4x: { id: 'scope_4x', name: '4x Scope', slot: 'sight', zoom: 4 },
  scope_8x: { id: 'scope_8x', name: '8x Scope', slot: 'sight', zoom: 8 },
  suppressor: { id: 'suppressor', name: 'Suppressor', slot: 'muzzle', soundMult: 0.3 },
  ext_mag: { id: 'ext_mag', name: 'Extended Magazine', slot: 'mag', magMult: 1.4 },
  foregrip: { id: 'foregrip', name: 'Vertical Foregrip', slot: 'grip', recoilMult: 0.8 },
});

export function weaponList() {
  return Object.values(WEAPONS);
}
