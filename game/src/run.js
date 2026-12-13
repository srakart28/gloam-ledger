// run.js — one climb of the tower: HP, gold, deck, relics, potions, map
// position, and everything that happens between battles (card rewards,
// the shop, rest shelves, strange events, treasure).

import { TUNING } from './config.js';
import {
  CARDS, STARTER_DECK, REWARD_POOL, RELICS, POTIONS,
  CARD_PRICE, RELIC_PRICE, POTION_PRICE, makeCard,
} from './cards.js';
import { generateMap } from './map.js';
import { hasRelic } from './combat.js';

export function createRun(seed, rng) {
  return {
    seed, rng,
    hp: TUNING.playerHp, maxHp: TUNING.playerHp,
    gold: TUNING.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], potions: ['fire_flask'],
    map: generateMap(rng),
    currentNodeId: null,
    roomsCleared: 0, battlesWon: 0, cardsAdded: 0,
    over: false, won: false,
    startedAt: Date.now(),
  };
}

export function unownedRelics(run) {
  return Object.keys(RELICS).filter((id) => !run.relics.includes(id));
}

export function gainRelic(run, id) {
  if (id && !run.relics.includes(id)) run.relics.push(id);
}

export function gainPotion(run, id) {
  if (run.potions.length < TUNING.potionSlots && id) {
    run.potions.push(id);
    return true;
  }
  return false;
}

function rollCardId(run, elite) {
  const rarity = run.rng.weighted(elite
    ? [['common', 30], ['uncommon', 45], ['rare', 25]]
    : [['common', 58], ['uncommon', 32], ['rare', 10]]);
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return run.rng.pick(pool.length ? pool : REWARD_POOL);
}

export function rollCardChoices(run, elite = false) {
  const choices = [];
  const seen = new Set();
  while (choices.length < 3) {
    const id = rollCardId(run, elite);
    if (seen.has(id)) continue;
    seen.add(id);
    choices.push(makeCard(id));
  }
  return choices;
}

// What a won battle pays: gold always, a card choice, sometimes a potion,
// and a relic from elites. Returns a reward object the UI presents.
export function battleReward(run, kind) {
  const base = kind === 'elite' ? run.rng.int(35, 55)
    : kind === 'boss' ? 0
    : run.rng.int(14, 26);
  const gold = Math.round(base * (hasRelic(run, 'gilded_quill') ? 1.25 : 1));
  run.gold += gold;
  const reward = {
    gold,
    cards: rollCardChoices(run, kind === 'elite'),
    potion: null, relic: null,
  };
  if (run.rng.chance(0.35)) reward.potion = run.rng.pick(Object.keys(POTIONS));
  if (kind === 'elite') {
    const pool = unownedRelics(run);
    if (pool.length) reward.relic = run.rng.pick(pool);
  }
  if (hasRelic(run, 'moth_lantern')) {
    run.hp = Math.min(run.maxHp, run.hp + 3);
  }
  return reward;
}

export function takeRewardCard(run, reward, index) {
  const card = reward.cards[index];
  if (card) {
    run.deck.push(card);
    run.cardsAdded += 1;
  }
  finishReward(run, reward);
}

export function finishReward(run, reward) {
  if (reward.potion) gainPotion(run, reward.potion);
  if (reward.relic) gainRelic(run, reward.relic);
}

export function treasureReward(run) {
  const gold = run.rng.int(40, 70);
  run.gold += gold;
  const pool = unownedRelics(run);
  const relic = pool.length ? run.rng.pick(pool) : null;
  if (relic) gainRelic(run, relic);
  return { gold, relic };
}

export function rollShop(run) {
  const cards = rollCardChoices(run, false).concat([makeCard(rollCardId(run, true))]);
  const relicPool = unownedRelics(run);
  return {
    cards: cards.map((card) => ({
      card, price: CARD_PRICE[CARDS[card.id].rarity], sold: false,
    })),
    relic: relicPool.length
      ? { id: run.rng.pick(relicPool), price: RELIC_PRICE, sold: false }
      : null,
    potion: { id: run.rng.pick(Object.keys(POTIONS)), price: POTION_PRICE, sold: false },
    removePrice: TUNING.cardRemovePrice,
    removeUsed: false,
  };
}

export function restHealAmount(run) {
  return Math.floor(run.maxHp * TUNING.restHealFraction);
}

export const EVENTS = [
  {
    id: 'flooded_vault',
    title: 'The Flooded Vault',
    art: 'wave',
    text: 'A vault door hangs open under black water. Something glints below — '
      + 'and something down there is breathing through the pages.',
    choices: [
      { label: 'Dive for the glint', detail: 'Lose 8 HP. Gain 70 gold.' },
      { label: 'Read the dry shelf', detail: 'Upgrade a random card.' },
      { label: 'Leave it drowned', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'moth_oracle',
    title: 'The Moth Oracle',
    art: 'moth',
    text: 'A moth the size of a psalter beats its wings against a lantern, '
      + 'spelling words in dust: ASK. PAY. FORGET.',
    choices: [
      { label: 'Pay 40 gold', detail: 'Gain a random relic.' },
      { label: 'Forget a card', detail: 'Remove a random starter card. Heal 6.' },
      { label: 'Walk away', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'candle_shrine',
    title: 'Shrine of Stub Candles',
    art: 'flame',
    text: 'A thousand candle stubs, each labelled with a debt someone owed. '
      + 'One label is blank. The wick is fresh.',
    choices: [
      { label: 'Light the blank candle', detail: 'Gain a rare card. Lose 6 HP.' },
      { label: 'Snuff a debt', detail: 'Heal 14 HP.' },
      { label: 'Leave the debts lit', detail: 'Nothing happens.' },
    ],
  },
  {
    id: 'bell_rope_event',
    title: 'A Rope From Above',
    art: 'bell',
    text: 'A bell-rope sways through a hole in the ceiling, though no bell '
      + 'sounds. Climbing it would skip a floor of trouble — or worse.',
    choices: [
      { label: 'Climb', detail: 'Gain 45 gold and a potion. Lose 5 HP.' },
      { label: 'Tie off and rest', detail: 'Heal 10 HP.' },
      { label: 'Ignore the rope', detail: 'Nothing happens.' },
    ],
  },
];

export function resolveEvent(run, event, choiceIndex) {
  const id = event.id;
  if (id === 'flooded_vault') {
    if (choiceIndex === 0) { run.hp = Math.max(1, run.hp - 8); run.gold += 70; return 'You surface with 70 gold and lungs full of ink.'; }
    if (choiceIndex === 1) {
      const plain = run.deck.filter((c) => !c.plus);
      if (plain.length) run.rng.pick(plain).plus = true;
      return 'The dry shelf teaches one of your cards a sharper trick.';
    }
  }
  if (id === 'moth_oracle') {
    if (choiceIndex === 0 && run.gold >= 40) {
      run.gold -= 40;
      const pool = unownedRelics(run);
      if (pool.length) gainRelic(run, run.rng.pick(pool));
      return 'The oracle sheds a wing. It is heavier than it looks.';
    }
    if (choiceIndex === 1) {
      const idx = run.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
      if (idx >= 0) run.deck.splice(idx, 1);
      run.hp = Math.min(run.maxHp, run.hp + 6);
      return 'A page of your past turns to dust. You feel lighter.';
    }
  }
  if (id === 'candle_shrine') {
    if (choiceIndex === 0) {
      run.hp = Math.max(1, run.hp - 6);
      const rares = REWARD_POOL.filter((c) => CARDS[c].rarity === 'rare');
      run.deck.push(makeCard(run.rng.pick(rares)));
      run.cardsAdded += 1;
      return 'The blank candle takes your name and gives back a rare entry.';
    }
    if (choiceIndex === 1) {
      run.hp = Math.min(run.maxHp, run.hp + 14);
      return 'One debt goes dark. Your shoulders drop an inch.';
    }
  }
  if (id === 'bell_rope_event') {
    if (choiceIndex === 0) {
      run.hp = Math.max(1, run.hp - 5);
      run.gold += 45;
      gainPotion(run, run.rng.pick(Object.keys(POTIONS)));
      return 'The rope hauls up a cache some earlier clerk hid.';
    }
    if (choiceIndex === 1) {
      run.hp = Math.min(run.maxHp, run.hp + 10);
      return 'You rest in the rope\'s shadow, undisturbed.';
    }
  }
  return 'You move on. The tower keeps its counsel.';
}
