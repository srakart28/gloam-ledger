// shots.js — deterministic screenshot scenes staged through the real run
// and combat code, so every render shows a state the game truly reaches:
// a mid-battle cover, the branching map, a card reward beside the deck,
// and the boss fight. Open ?shot=battle|map|reward|boss&seed=1.

import { makeRng } from './random.js';
import { makeCard } from './cards.js';
import { createRun, battleReward } from './run.js';
import { startBattle } from './combat.js';
import { reachableNodes } from './map.js';

function seasonedRun(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const run = createRun(seed, rng);
  // A deck that has grown through several rewards, as mid-run decks do.
  for (const id of ['cinder_fan', 'tide_surge', 'red_ink', 'bulwark', 'sift_the_wreck']) {
    run.deck.push(makeCard(id));
  }
  run.deck[0].plus = true;
  run.hp = 54;
  run.gold = 132;
  run.relics = ['ember_heart', 'moth_lantern'];
  run.potions = ['fire_flask', 'ember_tonic'];
  run.roomsCleared = 5;
  run.battlesWon = 4;
  // Walk a real path up the map so the taken road lights correctly.
  let current = null;
  for (let row = 0; row < 5; row++) {
    const options = reachableNodes(run.map, current);
    const node = options[Math.min(1, options.length - 1)];
    node.visited = true;
    current = node.id;
  }
  run.currentNodeId = current;
  return run;
}

function stageHand(battle, ids) {
  battle.hand = ids.map(([id, plus]) => makeCard(id, !!plus));
  battle.drawPile = battle.drawPile.slice(0, 8);
  battle.discardPile = [makeCard('ward'), makeCard('strike'), makeCard('kindle'), makeCard('ward')];
}

export function stageShot(name, seed) {
  const run = seasonedRun(seed);
  const state = {
    screen: 'map', run, battle: null, reward: null, shop: null,
    event: null, eventResult: null, treasure: null,
    selected: null, hover: { x: -1, y: -1 }, message: '',
    deckOpen: false, upgradeMode: false, removeMode: false,
    hits: [], t: 4200, seed, shotTitle: false, playerHurt: 0,
    refreshFloaters: true,
  };
  if (name === 'battle') {
    const battle = startBattle(run, run.rng, ['stamp_golem', 'ink_moth'], 'battle');
    battle.turn = 3;
    battle.ember = 2;
    battle.guard = 9;
    battle.strength = 1;
    stageHand(battle, [['kindle'], ['strike', true], ['cinder_fan'], ['ward'], ['tide_surge']]);
    battle.enemies[0].hp = 31;
    battle.enemies[0].burn = 4;
    battle.enemies[0].intent = { kind: 'attack', dmg: 13, hits: 1 };
    battle.enemies[1].hp = 12;
    battle.enemies[1].weak = 1;
    battle.enemies[1].intent = { kind: 'debuff', weak: 1 };
    battle.events = [
      { target: battle.enemies[0], text: '9', color: '#ffd97a', big: false, born: 0 },
      { target: battle.enemies[0], text: 'Burn 4', color: '#ff7a3c', big: false, born: 0 },
      { target: 'player', text: '+9 Guard', color: '#9db2d9', big: false, born: 0 },
    ];
    state.battle = battle;
    state.screen = 'battle';
    state.shotTitle = true;
    state.message = '';
  } else if (name === 'map') {
    state.screen = 'map';
  } else if (name === 'reward') {
    const reward = battleReward(run, 'elite');
    reward.gold = 47;
    run.gold = 136 + 47;
    reward.cards = [makeCard('backdraft'), makeCard('floodgate'), makeCard('shelf_slam')];
    reward.potion = 'mending';
    reward.relic = 'inkwell';
    state.reward = reward;
    state.screen = 'reward';
  } else if (name === 'boss') {
    run.hp = 27;
    run.relics = ['ember_heart', 'moth_lantern', 'inkwell', 'wax_seal'];
    run.deck.push(makeCard('audit', true), makeCard('furnace_heart'));
    const battle = startBattle(run, run.rng, ['drowned_bell'], 'boss');
    battle.turn = 6;
    battle.ember = 3;
    battle.guard = 12;
    battle.strength = 2;
    battle.powers.furnace = 2;
    stageHand(battle, [['audit', true], ['backdraft'], ['bulwark', true], ['blood_ink'], ['ember_dance']]);
    battle.enemies[0].hp = 94;
    battle.enemies[0].burn = 7;
    battle.enemies[0].exposed = 2;
    battle.enemies[0].intent = { kind: 'attack', dmg: 8, hits: 3 };
    battle.events = [
      { target: battle.enemies[0], text: '21', color: '#ffd97a', big: true, born: 0 },
      { target: battle.enemies[0], text: 'Burn 7', color: '#ff7a3c', big: false, born: 0 },
      { target: 'player', text: '+12 Guard', color: '#9db2d9', big: false, born: 0 },
    ];
    state.battle = battle;
    state.screen = 'battle';
  }
  return state;
}
