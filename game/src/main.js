// main.js — boot, the screen state machine, and every player action:
// start a run, pick a room, play a card at a target, end the turn,
// take rewards, shop, rest, answer events, and end the run.

import { W, H } from './config.js';
import { makeRng } from './random.js';
import { needsTarget, POTIONS } from './cards.js';
import { encounterFor } from './enemies.js';
import { reachableNodes } from './map.js';
import { startBattle, playCard, endTurn, usePotion, canPlay } from './combat.js';
import {
  createRun, battleReward, takeRewardCard, finishReward, treasureReward,
  rollShop, restHealAmount, EVENTS, resolveEvent,
} from './run.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - H * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0
  ? seedParam : Math.floor(Math.random() * 900000) + 1000;

let state;
if (params.get('shot')) {
  state = stageShot(params.get('shot'), seed);
} else {
  const rng = makeRng(seed * 7919 + 13);
  state = {
    screen: 'title', run: createRun(seed, rng), battle: null, reward: null,
    shop: null, event: null, eventResult: null, treasure: null,
    selected: null, hover: { x: -1, y: -1 }, message: '',
    deckOpen: false, upgradeMode: false, removeMode: false,
    hits: [], t: 0, seed, shotTitle: false, playerHurt: 0, pendingEnd: 0,
  };
}

function announce(message) {
  state.message = message;
  const status = document.getElementById('status');
  if (status) status.textContent = message;
}

function enterRoom(node) {
  const { run } = state;
  node.visited = true;
  run.currentNodeId = node.id;
  state.selected = null;
  sfx.mapStep();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    const enemies = encounterFor(run.rng, node.row, node.kind);
    state.battle = startBattle(run, run.rng, enemies, node.kind);
    state.screen = 'battle';
    if (node.kind === 'boss') { sfx.bell(); announce('The Drowned Bell tolls. Read its intent.'); }
    else announce('Read the intents, then spend your Ember.');
  } else if (node.kind === 'rest') {
    state.upgradeMode = false;
    state.screen = 'rest';
  } else if (node.kind === 'shop') {
    state.shop = rollShop(run);
    state.screen = 'shop';
  } else if (node.kind === 'event') {
    state.event = run.rng.pick(EVENTS);
    state.eventResult = null;
    state.screen = 'event';
  } else if (node.kind === 'treasure') {
    state.treasure = treasureReward(run);
    state.screen = 'treasure';
    sfx.gold();
  }
}

function afterRoom() {
  const { run } = state;
  run.roomsCleared += 1;
  state.battle = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.treasure = null;
  state.screen = 'map';
  announce('Choose the next room.');
}

function settleBattle() {
  const { run, battle } = state;
  if (!battle || !battle.over) return;
  if (!battle.won) {
    run.over = true;
    run.won = false;
    state.screen = 'end';
    sfx.defeat();
    return;
  }
  run.battlesWon += 1;
  if (battle.kind === 'boss') {
    run.over = true;
    run.won = true;
    run.roomsCleared += 1;
    state.screen = 'end';
    sfx.victory();
    return;
  }
  sfx.gold();
  state.reward = battleReward(run, battle.kind);
  state.screen = 'reward';
  announce('Victory. Choose a card for your deck.');
}

function queueSettle() {
  if (state.battle && state.battle.over && !state.pendingEnd) {
    state.pendingEnd = performance.now() + 1100;
  }
}

function tryPlayCard(handIndex, targetIndex = -1) {
  const { run, battle } = state;
  if (!battle || battle.over) return;
  const instance = battle.hand[handIndex];
  if (!instance) return;
  if (!canPlay(run, battle, instance)) {
    announce('Not enough Ember for that card.');
    return;
  }
  const living = battle.enemies.filter((e) => e.hp > 0);
  if (needsTarget(instance) && living.length > 1 && targetIndex < 0) {
    state.selected = handIndex;
    announce('Choose a target.');
    sfx.click();
    return;
  }
  const hpBefore = run.hp;
  if (playCard(run, battle, handIndex, targetIndex)) {
    state.selected = null;
    sfx.cardPlay();
    if (run.hp < hpBefore) state.playerHurt = 1;
    const lastEvents = battle.events.slice(-3);
    if (lastEvents.some((e) => e.big)) sfx.bigHit();
    else if (lastEvents.some((e) => /^\d+$/.test(e.text))) sfx.hit();
    queueSettle();
  }
}

function dispatch(action, data) {
  const { run } = state;
  if (state.pendingEnd && action !== 'mute') return;
  switch (action) {
    case 'start': case 'restart': {
      const newSeed = action === 'restart' ? Math.floor(Math.random() * 900000) + 1000 : seed;
      const rng = makeRng(newSeed * 7919 + 13);
      state.run = createRun(newSeed, rng);
      state.seed = newSeed;
      state.battle = null;
      state.deckOpen = false;
      state.screen = 'map';
      sfx.bell();
      announce('Choose your first room.');
      break;
    }
    case 'room': {
      const node = run.map.nodes[data];
      if (reachableNodes(run.map, run.currentNodeId).some((n) => n.id === data)) enterRoom(node);
      break;
    }
    case 'card':
      if (state.selected === data) state.selected = null;
      else tryPlayCard(data);
      break;
    case 'enemy':
      if (state.selected !== null) tryPlayCard(state.selected, data);
      break;
    case 'endTurn': case 'endTurnKey':
      if (state.screen === 'battle' && state.battle && !state.battle.over) {
        state.selected = null;
        const hpBefore = run.hp;
        endTurn(run, state.battle);
        sfx.endTurn();
        if (run.hp < hpBefore) { state.playerHurt = 1; sfx.hit(); }
        queueSettle();
      }
      break;
    case 'potion':
      if (state.screen === 'battle' && usePotion(run, state.battle, data)) {
        sfx.potion();
        announce('Potion drunk. The tower notices.');
        queueSettle();
      }
      break;
    case 'rewardCard':
      takeRewardCard(run, state.reward, data);
      sfx.cardDraw();
      afterRoom();
      break;
    case 'rewardSkip':
      finishReward(run, state.reward);
      afterRoom();
      break;
    case 'buyCard': {
      const entry = state.shop.cards[data];
      if (!entry.sold && run.gold >= entry.price) {
        run.gold -= entry.price;
        entry.sold = true;
        run.deck.push(entry.card);
        run.cardsAdded += 1;
        sfx.gold();
      }
      break;
    }
    case 'buyRelic':
      if (state.shop.relic && !state.shop.relic.sold && run.gold >= state.shop.relic.price) {
        run.gold -= state.shop.relic.price;
        state.shop.relic.sold = true;
        run.relics.push(state.shop.relic.id);
        sfx.gold();
      }
      break;
    case 'buyPotion':
      if (!state.shop.potion.sold && run.gold >= state.shop.potion.price
        && run.potions.length < 2) {
        run.gold -= state.shop.potion.price;
        state.shop.potion.sold = true;
        run.potions.push(state.shop.potion.id);
        sfx.potion();
      }
      break;
    case 'shopRemove':
      if (!state.shop.removeUsed && run.gold >= state.shop.removePrice) {
        state.removeMode = true;
        state.deckOpen = true;
      }
      break;
    case 'removeCard': {
      const idx = run.deck.findIndex((c) => c.uid === data);
      if (idx >= 0 && state.removeMode) {
        run.deck.splice(idx, 1);
        run.gold -= state.shop.removePrice;
        state.shop.removeUsed = true;
        state.removeMode = false;
        state.deckOpen = false;
        sfx.gold();
      }
      break;
    }
    case 'restHeal':
      run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
      sfx.heal();
      afterRoom();
      break;
    case 'restUpgrade': state.upgradeMode = true; break;
    case 'restBack': state.upgradeMode = false; break;
    case 'upgradeCard': {
      const card = run.deck.find((c) => c.uid === data);
      if (card && !card.plus) {
        card.plus = true;
        state.upgradeMode = false;
        sfx.heal();
        afterRoom();
      }
      break;
    }
    case 'eventChoice':
      state.eventResult = resolveEvent(run, state.event, data);
      sfx.click();
      break;
    case 'leaveRoom': afterRoom(); break;
    case 'deck':
      state.deckOpen = !state.deckOpen;
      if (!state.deckOpen) state.removeMode = false;
      break;
    case 'deckClose':
      state.deckOpen = false;
      state.removeMode = false;
      break;
    case 'digit':
      if (state.deckOpen) break;
      if (state.screen === 'battle') tryPlayCard(data);
      else if (state.screen === 'reward' && data < 3) dispatch('rewardCard', data);
      else if (state.screen === 'map') {
        const options = reachableNodes(run.map, run.currentNodeId)
          .slice().sort((a, b) => a.x - b.x);
        if (options[data]) enterRoom(options[data]);
      } else if (state.screen === 'event' && !state.eventResult) dispatch('eventChoice', data);
      break;
    case 'confirm':
      if (state.screen === 'title') dispatch('start', null);
      else if (state.screen === 'battle') dispatch('endTurn', null);
      else if (state.screen === 'end') dispatch('restart', null);
      break;
    case 'cancel':
      state.selected = null;
      state.deckOpen = false;
      state.removeMode = false;
      break;
    case 'mute':
      setMuted(!isMuted());
      announce(isMuted() ? 'Sound off.' : 'Sound on.');
      break;
    case 'background':
      if (state.selected !== null) state.selected = null;
      break;
    default: break;
  }
}

attachInput(canvas, state, dispatch);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;
  if (!params.get('shot')) state.t += dt;
  if (state.playerHurt > 0) state.playerHurt = Math.max(0, state.playerHurt - dt / 500);
  if (state.battle) {
    for (const enemy of state.battle.enemies) {
      enemy.flash = Math.max(0, enemy.flash - dt / 350);
      enemy.lunge = Math.max(0, enemy.lunge - dt / 420);
    }
    if (state.refreshFloaters) {
      for (const e of state.battle.events) e.born = now - 260;
    }
  }
  if (state.pendingEnd && now >= state.pendingEnd) {
    state.pendingEnd = 0;
    settleBattle();
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
