// cards.js — the whole card pool, relics, and potions as data.
//
// A card is a list of ops the combat engine resolves in order:
//   ['dmg', n]        deal n damage to the target enemy
//   ['dmgAll', n]     deal n damage to every enemy
//   ['dmgHits', n, h] deal n damage h times to the target
//   ['block', n]      gain n Guard (absorbs damage this turn)
//   ['draw', n]       draw n cards
//   ['burn', n]       apply n Burn (ticks at the start of its owner's turn)
//   ['burnAll', n]    apply n Burn to every enemy
//   ['weak', n]       enemy attacks deal 25% less for n turns
//   ['exposed', n]    enemy takes 50% more damage for n turns
//   ['strength', n]   your attacks deal +n for the rest of the battle
//   ['ember', n]      gain n Ember this turn
//   ['heal', n]       restore n HP
//   ['gold', n]       gain n gold
//   ['sift', n]       discard n random cards, then draw n
//   ['guardSlam']     deal damage equal to your current Guard
//   ['burnBurst', n]  deal n damage per Burn on the target
//   ['selfDmg', n]    lose n HP (ignores Guard)
// Three schools that combine into plans: Ember stacks Burn then bursts it,
// Tide draws and sifts to find the right card, Stone turns Guard into damage.

export const CARDS = {
  // ---- starter deck ----
  strike: {
    name: 'Ledger Strike', cost: 1, type: 'attack', school: 'ledger', rarity: 'starter', art: 'quill',
    text: 'Deal 6 damage.', plusText: 'Deal 9 damage.',
    ops: [['dmg', 6]], plusOps: [['dmg', 9]],
  },
  ward: {
    name: 'Paper Ward', cost: 1, type: 'skill', school: 'stone', rarity: 'starter', art: 'shield',
    text: 'Gain 5 Guard.', plusText: 'Gain 8 Guard.',
    ops: [['block', 5]], plusOps: [['block', 8]],
  },
  kindle: {
    name: 'Kindle', cost: 1, type: 'attack', school: 'ember', rarity: 'starter', art: 'flame',
    text: 'Deal 4 damage. Apply 2 Burn.', plusText: 'Deal 6 damage. Apply 3 Burn.',
    ops: [['dmg', 4], ['burn', 2]], plusOps: [['dmg', 6], ['burn', 3]],
  },
  // ---- ember school: burn, then burst ----
  cinder_fan: {
    name: 'Cinder Fan', cost: 1, type: 'attack', school: 'ember', rarity: 'common', art: 'flame',
    text: 'Deal 3 damage to ALL enemies. Apply 1 Burn to ALL.',
    plusText: 'Deal 5 damage to ALL enemies. Apply 2 Burn to ALL.',
    ops: [['dmgAll', 3], ['burnAll', 1]], plusOps: [['dmgAll', 5], ['burnAll', 2]],
  },
  oil_slick: {
    name: 'Lamp Oil', cost: 0, type: 'skill', school: 'ember', rarity: 'common', art: 'flask',
    text: 'Apply 3 Burn.', plusText: 'Apply 5 Burn.',
    ops: [['burn', 3]], plusOps: [['burn', 5]],
  },
  backdraft: {
    name: 'Backdraft', cost: 2, type: 'attack', school: 'ember', rarity: 'uncommon', art: 'flame',
    text: 'Deal 5 damage per Burn on the target.', plusText: 'Deal 7 damage per Burn on the target.',
    ops: [['burnBurst', 5]], plusOps: [['burnBurst', 7]],
  },
  furnace_heart: {
    name: 'Furnace Heart', cost: 2, type: 'power', school: 'ember', rarity: 'rare', art: 'heart',
    text: 'At the start of your turn, apply 2 Burn to ALL enemies.',
    plusText: 'At the start of your turn, apply 3 Burn to ALL enemies.',
    ops: [['power', 'furnace', 2]], plusOps: [['power', 'furnace', 3]],
  },
  ember_dance: {
    name: 'Ember Dance', cost: 1, type: 'attack', school: 'ember', rarity: 'uncommon', art: 'flame',
    text: 'Deal 3 damage 3 times.', plusText: 'Deal 4 damage 3 times.',
    ops: [['dmgHits', 3, 3]], plusOps: [['dmgHits', 4, 3]],
  },
  scorched_page: {
    name: 'Scorched Page', cost: 1, type: 'skill', school: 'ember', rarity: 'common', art: 'page',
    text: 'Gain 1 Ember. Draw 1 card. Exhaust.', plusText: 'Gain 2 Ember. Draw 1 card. Exhaust.',
    ops: [['ember', 1], ['draw', 1]], plusOps: [['ember', 2], ['draw', 1]], exhaust: true,
  },
  // ---- tide school: draw, sift, tempo ----
  tide_surge: {
    name: 'Tide Surge', cost: 1, type: 'attack', school: 'tide', rarity: 'common', art: 'wave',
    text: 'Deal 7 damage. Draw 1 card.', plusText: 'Deal 10 damage. Draw 1 card.',
    ops: [['dmg', 7], ['draw', 1]], plusOps: [['dmg', 10], ['draw', 1]],
  },
  undertow: {
    name: 'Undertow', cost: 1, type: 'skill', school: 'tide', rarity: 'common', art: 'wave',
    text: 'Apply 2 Weak. Draw 1 card.', plusText: 'Apply 3 Weak. Draw 1 card.',
    ops: [['weak', 2], ['draw', 1]], plusOps: [['weak', 3], ['draw', 1]],
  },
  sift_the_wreck: {
    name: 'Sift the Wreck', cost: 0, type: 'skill', school: 'tide', rarity: 'uncommon', art: 'shell',
    text: 'Discard 2 random cards, then draw 2.', plusText: 'Discard 2 random cards, then draw 3.',
    ops: [['sift', 2, 2]], plusOps: [['sift', 2, 3]],
  },
  floodgate: {
    name: 'Floodgate', cost: 2, type: 'attack', school: 'tide', rarity: 'uncommon', art: 'wave',
    text: 'Deal 9 damage to ALL enemies.', plusText: 'Deal 13 damage to ALL enemies.',
    ops: [['dmgAll', 9]], plusOps: [['dmgAll', 13]],
  },
  deep_current: {
    name: 'Deep Current', cost: 1, type: 'power', school: 'tide', rarity: 'rare', art: 'shell',
    text: 'At the start of your turn, draw 1 extra card.',
    plusText: 'At the start of your turn, draw 1 extra card. Gain 1 Ember now.',
    ops: [['power', 'current', 1]], plusOps: [['power', 'current', 1], ['ember', 1]],
  },
  salt_needle: {
    name: 'Salt Needle', cost: 0, type: 'attack', school: 'tide', rarity: 'common', art: 'needle',
    text: 'Deal 4 damage.', plusText: 'Deal 6 damage.',
    ops: [['dmg', 4]], plusOps: [['dmg', 6]],
  },
  // ---- stone school: guard becomes a weapon ----
  bulwark: {
    name: 'Bulwark Shelf', cost: 2, type: 'skill', school: 'stone', rarity: 'common', art: 'shield',
    text: 'Gain 11 Guard.', plusText: 'Gain 15 Guard.',
    ops: [['block', 11]], plusOps: [['block', 15]],
  },
  shelf_slam: {
    name: 'Shelf Slam', cost: 1, type: 'attack', school: 'stone', rarity: 'uncommon', art: 'book',
    text: 'Deal damage equal to your Guard.', plusText: 'Deal damage equal to your Guard. Gain 4 Guard.',
    ops: [['guardSlam']], plusOps: [['guardSlam'], ['block', 4]],
  },
  iron_margin: {
    name: 'Iron Margin', cost: 1, type: 'skill', school: 'stone', rarity: 'common', art: 'shield',
    text: 'Gain 6 Guard. Apply 1 Weak.', plusText: 'Gain 9 Guard. Apply 1 Weak.',
    ops: [['block', 6], ['weak', 1]], plusOps: [['block', 9], ['weak', 1]],
  },
  cornerstone: {
    name: 'Cornerstone', cost: 2, type: 'power', school: 'stone', rarity: 'rare', art: 'stone',
    text: 'At the start of your turn, gain 4 Guard.',
    plusText: 'At the start of your turn, gain 6 Guard.',
    ops: [['power', 'cornerstone', 4]], plusOps: [['power', 'cornerstone', 6]],
  },
  counterweight: {
    name: 'Counterweight', cost: 1, type: 'attack', school: 'stone', rarity: 'common', art: 'stone',
    text: 'Deal 8 damage. Gain 4 Guard.', plusText: 'Deal 11 damage. Gain 6 Guard.',
    ops: [['dmg', 8], ['block', 4]], plusOps: [['dmg', 11], ['block', 6]],
  },
  // ---- ledger school: gold, strength, exposure ----
  red_ink: {
    name: 'Red Ink', cost: 1, type: 'skill', school: 'ledger', rarity: 'common', art: 'quill',
    text: 'Apply 2 Exposed.', plusText: 'Apply 3 Exposed.',
    ops: [['exposed', 2]], plusOps: [['exposed', 3]],
  },
  heavy_stamp: {
    name: 'Heavy Stamp', cost: 2, type: 'attack', school: 'ledger', rarity: 'uncommon', art: 'stamp',
    text: 'Deal 14 damage.', plusText: 'Deal 19 damage.',
    ops: [['dmg', 14]], plusOps: [['dmg', 19]],
  },
  compound_interest: {
    name: 'Compound Interest', cost: 1, type: 'power', school: 'ledger', rarity: 'uncommon', art: 'coin',
    text: 'Gain 2 Strength.', plusText: 'Gain 3 Strength.',
    ops: [['strength', 2]], plusOps: [['strength', 3]],
  },
  petty_cash: {
    name: 'Petty Cash', cost: 0, type: 'skill', school: 'ledger', rarity: 'common', art: 'coin',
    text: 'Gain 12 gold. Exhaust.', plusText: 'Gain 20 gold. Exhaust.',
    ops: [['gold', 12]], plusOps: [['gold', 20]], exhaust: true,
  },
  audit: {
    name: 'Final Audit', cost: 3, type: 'attack', school: 'ledger', rarity: 'rare', art: 'bell',
    text: 'Deal 22 damage. Apply 2 Exposed.', plusText: 'Deal 30 damage. Apply 3 Exposed.',
    ops: [['dmg', 22], ['exposed', 2]], plusOps: [['dmg', 30], ['exposed', 3]],
  },
  second_wind: {
    name: 'Second Wind', cost: 1, type: 'skill', school: 'ledger', rarity: 'uncommon', art: 'heart',
    text: 'Heal 6 HP. Exhaust.', plusText: 'Heal 10 HP. Exhaust.',
    ops: [['heal', 6]], plusOps: [['heal', 10]], exhaust: true,
  },
  blood_ink: {
    name: 'Blood Ink', cost: 0, type: 'skill', school: 'ember', rarity: 'uncommon', art: 'quill',
    text: 'Lose 3 HP. Gain 2 Ember. Draw 1 card.', plusText: 'Lose 3 HP. Gain 2 Ember. Draw 2 cards.',
    ops: [['selfDmg', 3], ['ember', 2], ['draw', 1]],
    plusOps: [['selfDmg', 3], ['ember', 2], ['draw', 2]],
  },
  bell_toll: {
    name: 'Bell Toll', cost: 2, type: 'attack', school: 'ledger', rarity: 'rare', art: 'bell',
    text: 'Deal 7 damage to ALL enemies. Apply 1 Weak to ALL.',
    plusText: 'Deal 10 damage to ALL enemies. Apply 2 Weak to ALL.',
    ops: [['dmgAll', 7], ['weakAll', 1]], plusOps: [['dmgAll', 10], ['weakAll', 2]],
  },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'ward', 'ward', 'ward', 'ward',
  'kindle', 'kindle',
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== 'starter',
);

export function cardDef(instance) {
  return CARDS[instance.id];
}

export function cardCost(instance) {
  return CARDS[instance.id].cost;
}

export function cardText(instance) {
  const def = CARDS[instance.id];
  return instance.plus ? def.plusText : def.text;
}

export function cardOps(instance) {
  const def = CARDS[instance.id];
  return instance.plus ? def.plusOps : def.ops;
}

export function needsTarget(instance) {
  return cardOps(instance).some(
    (op) => ['dmg', 'dmgHits', 'burn', 'weak', 'exposed', 'burnBurst', 'guardSlam'].includes(op[0]),
  );
}

let nextUid = 1;
export function makeCard(id, plus = false) {
  return { uid: nextUid++, id, plus };
}

export const RELICS = {
  ember_heart: { name: 'Ember Heart', icon: 'heart', text: '+1 Ember every turn.' },
  brass_bookmark: { name: 'Brass Bookmark', icon: 'page', text: 'Draw 2 extra cards on turn 1.' },
  stone_abacus: { name: 'Stone Abacus', icon: 'stone', text: 'Start each battle with 8 Guard.' },
  inkwell: { name: 'Bottomless Inkwell', icon: 'flask', text: 'Your Burn applies +1.' },
  moth_lantern: { name: 'Moth Lantern', icon: 'flame', text: 'Heal 3 HP after each battle.' },
  gilded_quill: { name: 'Gilded Quill', icon: 'quill', text: 'Battles pay 25% more gold.' },
  wax_seal: { name: 'Wax Seal', icon: 'stamp', text: 'Half your Guard carries to next turn.' },
  tide_pearl: { name: 'Tide Pearl', icon: 'shell', text: 'The first card you play each turn costs 0.' },
  iron_spine: { name: 'Iron Spine', icon: 'book', text: '+1 Strength in every battle.' },
  bell_rope: { name: 'Bell Rope', icon: 'bell', text: 'Start each battle: apply 2 Burn to ALL enemies.' },
};

export const POTIONS = {
  fire_flask: { name: 'Fire Flask', icon: 'flask', text: 'Deal 12 damage to ALL enemies.' },
  ember_tonic: { name: 'Ember Tonic', icon: 'flame', text: 'Gain 2 Ember.' },
  mending: { name: 'Mending Draught', icon: 'heart', text: 'Heal 14 HP.' },
  guard_oil: { name: 'Guard Oil', icon: 'shield', text: 'Gain 14 Guard.' },
};

export const CARD_PRICE = { common: 45, uncommon: 70, rare: 130 };
export const RELIC_PRICE = 150;
export const POTION_PRICE = 40;
