// config.js — stage size, palette, and the run's tuning numbers.
// One place to read what kind of game this is: a 1280x720 canvas, a clerk
// with 72 HP and 3 Ember, climbing 12 rows of rooms to the Drowned Bell.

export const W = 1280;
export const H = 720;

export const TUNING = {
  playerHp: 72,
  emberPerTurn: 3,
  drawPerTurn: 5,
  handLimit: 9,
  startGold: 60,
  mapRows: 12,
  mapCols: 7,
  restHealFraction: 0.3,
  potionSlots: 2,
  cardRemovePrice: 75,
};

export const PALETTE = {
  ink: '#0b0e16',
  deep: '#121827',
  panel: '#1b2338',
  panelEdge: '#39466b',
  parchment: '#e8dcc0',
  parchmentDim: '#b8ab8c',
  gold: '#e9b44c',
  ember: '#ff7a3c',
  emberHot: '#ffc46b',
  tide: '#4cc3c9',
  stone: '#9db2d9',
  blood: '#e5534b',
  heal: '#7fd08a',
  violet: '#a678e8',
  text: '#f2ead8',
  textDim: '#a9b2c9',
};

export const SCHOOLS = {
  ember: { name: 'Ember', color: '#ff7a3c', dark: '#5a2413' },
  tide: { name: 'Tide', color: '#4cc3c9', dark: '#123f45' },
  stone: { name: 'Stone', color: '#9db2d9', dark: '#26334f' },
  ledger: { name: 'Ledger', color: '#e9b44c', dark: '#54400f' },
};

export const RARITY = {
  starter: { name: 'Starter', color: '#8b93a7' },
  common: { name: 'Common', color: '#c9d2e8' },
  uncommon: { name: 'Uncommon', color: '#4cc3c9' },
  rare: { name: 'Rare', color: '#e9b44c' },
};
