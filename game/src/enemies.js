// enemies.js — the archive's pests and their intent patterns.
//
// An intent is what an enemy will do on its turn, shown to the player before
// they act: that readability is the planning core of the game.
//   { kind: 'attack', dmg, hits }  strike the clerk
//   { kind: 'guard', n }           gain Guard
//   { kind: 'buff', str }          gain Strength (future attacks hit harder)
//   { kind: 'debuff', weak }       apply Weak to the clerk
//   { kind: 'burn', n }            set the clerk's ledger alight
//   { kind: 'summon', id }         call a smaller pest
//   { kind: 'steal', n }           snatch gold (returned if killed)

export const ENEMIES = {
  ink_moth: {
    name: 'Ink Moth', art: 'moth', hp: [16, 20], tier: 1,
    pattern: [
      { kind: 'attack', dmg: 6, hits: 1 },
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 4, hits: 2 },
    ],
  },
  margin_rat: {
    name: 'Margin Rat', art: 'rat', hp: [13, 17], tier: 1,
    pattern: [
      { kind: 'steal', n: 12 },
      { kind: 'attack', dmg: 7, hits: 1 },
      { kind: 'attack', dmg: 5, hits: 1 },
    ],
  },
  candle_imp: {
    name: 'Candle Imp', art: 'imp', hp: [18, 23], tier: 1,
    pattern: [
      { kind: 'burn', n: 2 },
      { kind: 'attack', dmg: 8, hits: 1 },
      { kind: 'attack', dmg: 6, hits: 1 },
    ],
  },
  index_wraith: {
    name: 'Index Wraith', art: 'wraith', hp: [26, 32], tier: 2,
    pattern: [
      { kind: 'attack', dmg: 10, hits: 1 },
      { kind: 'buff', str: 2 },
      { kind: 'attack', dmg: 5, hits: 2 },
      { kind: 'debuff', weak: 2 },
    ],
  },
  stamp_golem: {
    name: 'Stamp Golem', art: 'golem', hp: [38, 46], tier: 2,
    pattern: [
      { kind: 'guard', n: 10 },
      { kind: 'attack', dmg: 13, hits: 1 },
      { kind: 'attack', dmg: 8, hits: 1 },
      { kind: 'buff', str: 2 },
    ],
  },
  quill_serpent: {
    name: 'Quill Serpent', art: 'serpent', hp: [30, 37], tier: 2,
    pattern: [
      { kind: 'attack', dmg: 6, hits: 3 },
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', dmg: 12, hits: 1 },
    ],
  },
  audit_knight: {
    name: 'The Audit Knight', art: 'knight', hp: [78, 84], tier: 3, elite: true,
    pattern: [
      { kind: 'attack', dmg: 12, hits: 1 },
      { kind: 'guard', n: 14 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 7, hits: 2 },
      { kind: 'attack', dmg: 16, hits: 1 },
    ],
  },
  brood_mother: {
    name: 'Moth Brood-Mother', art: 'brood', hp: [66, 72], tier: 3, elite: true,
    pattern: [
      { kind: 'summon', id: 'ink_moth' },
      { kind: 'attack', dmg: 9, hits: 1 },
      { kind: 'debuff', weak: 2 },
      { kind: 'attack', dmg: 6, hits: 2 },
    ],
  },
  drowned_bell: {
    name: 'The Drowned Bell', art: 'bell', hp: [150, 150], tier: 4, boss: true,
    pattern: [
      { kind: 'attack', dmg: 14, hits: 1 },
      { kind: 'burn', n: 3 },
      { kind: 'guard', n: 18 },
      { kind: 'attack', dmg: 8, hits: 3 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 20, hits: 1 },
    ],
  },
};

// Encounter tables by map row depth: early rooms are gentle, later rooms
// combine pests whose intents force real planning.
export function encounterFor(rng, row, kind) {
  if (kind === 'boss') return ['drowned_bell'];
  if (kind === 'elite') return [rng.pick(['audit_knight', 'brood_mother'])];
  if (row <= 1) return [rng.pick(['ink_moth', 'margin_rat', 'candle_imp'])];
  if (row <= 3) {
    return rng.pick([
      ['ink_moth', 'ink_moth'],
      ['margin_rat', 'candle_imp'],
      ['index_wraith'],
      ['candle_imp', 'ink_moth'],
    ]);
  }
  if (row <= 6) {
    return rng.pick([
      ['stamp_golem'],
      ['quill_serpent', 'ink_moth'],
      ['index_wraith', 'margin_rat'],
      ['candle_imp', 'candle_imp'],
    ]);
  }
  return rng.pick([
    ['stamp_golem', 'index_wraith'],
    ['quill_serpent', 'quill_serpent'],
    ['index_wraith', 'candle_imp', 'ink_moth'],
    ['stamp_golem', 'margin_rat'],
  ]);
}

export function intentLabel(intent, enemy) {
  switch (intent.kind) {
    case 'attack': {
      const per = intent.dmg + (enemy ? enemy.strength : 0);
      return intent.hits > 1 ? `${per}×${intent.hits}` : `${per}`;
    }
    case 'guard': return `Guard ${intent.n}`;
    case 'buff': return `+${intent.str} Str`;
    case 'debuff': return `Weak ${intent.weak}`;
    case 'burn': return `Burn ${intent.n}`;
    case 'summon': return 'Summon';
    case 'steal': return `Steal ${intent.n}g`;
    default: return '?';
  }
}

export function intentIcon(intent) {
  switch (intent.kind) {
    case 'attack': return 'sword';
    case 'guard': return 'shield';
    case 'buff': return 'arrow-up';
    case 'debuff': return 'spiral';
    case 'burn': return 'flame';
    case 'summon': return 'plus';
    case 'steal': return 'coin';
    default: return 'spiral';
  }
}
