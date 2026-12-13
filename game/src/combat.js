// combat.js — the battle engine: Ember, hand, piles, intents, statuses.
// Pure state transitions (no canvas here) so the whole loop is testable
// headless. Every visible effect is also pushed to battle.events, which
// the renderer turns into floating damage numbers and shakes.

import { TUNING } from './config.js';
import { CARDS, cardCost, cardOps, needsTarget } from './cards.js';
import { ENEMIES } from './enemies.js';

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

function makeEnemy(rng, id) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]);
  return {
    id, name: def.name, art: def.art, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, guard: 0, burn: 0, weak: 0, exposed: 0, strength: 0,
    patternIndex: rng.int(0, def.pattern.length - 1),
    intent: null, stolen: 0, flash: 0, lunge: 0,
  };
}

function rollIntent(battle, enemy) {
  const def = ENEMIES[enemy.id];
  enemy.intent = def.pattern[enemy.patternIndex % def.pattern.length];
  enemy.patternIndex += 1;
  // A summoner with a full room attacks instead of summoning forever.
  if (enemy.intent.kind === 'summon' && battle.enemies.filter((e) => e.hp > 0).length >= 3) {
    enemy.intent = { kind: 'attack', dmg: 9, hits: 1 };
  }
}

export function startBattle(run, rng, enemyIds, kind) {
  const battle = {
    kind, rng, turn: 0, over: false, won: false,
    enemies: enemyIds.map((id) => makeEnemy(rng, id)),
    drawPile: rng.shuffle(run.deck.slice()),
    hand: [], discardPile: [], exhaustPile: [],
    ember: 0, maxEmber: TUNING.emberPerTurn + (hasRelic(run, 'ember_heart') ? 1 : 0),
    guard: hasRelic(run, 'stone_abacus') ? 8 : 0,
    strength: hasRelic(run, 'iron_spine') ? 1 : 0,
    weak: 0, burn: 0,
    powers: { furnace: 0, current: 0, cornerstone: 0 },
    firstCardFree: hasRelic(run, 'tide_pearl'),
    events: [], log: [],
    cardsPlayed: 0, damageDealt: 0, damageTaken: 0,
  };
  for (const enemy of battle.enemies) rollIntent(battle, enemy);
  if (hasRelic(run, 'bell_rope')) {
    for (const enemy of battle.enemies) applyBurn(run, battle, enemy, 2);
  }
  startPlayerTurn(run, battle);
  return battle;
}

function event(battle, target, text, color, big = false) {
  battle.events.push({ target, text, color, big, born: performance.now() });
}

export function drawCards(run, battle, n) {
  for (let i = 0; i < n; i++) {
    if (battle.hand.length >= TUNING.handLimit) return;
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = battle.rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      battle.log.push('Discard shuffled into deck.');
    }
    battle.hand.push(battle.drawPile.pop());
  }
}

function startPlayerTurn(run, battle) {
  battle.turn += 1;
  battle.ember = battle.maxEmber;
  battle.firstCardFree = hasRelic(run, 'tide_pearl');
  if (!hasRelic(run, 'wax_seal')) battle.guard = battle.turn === 1 ? battle.guard : 0;
  else if (battle.turn > 1) battle.guard = Math.floor(battle.guard / 2);
  // Player Burn ticks at the start of the clerk's turn.
  if (battle.burn > 0) {
    hurtPlayer(run, battle, battle.burn, 'burn');
    battle.burn = Math.max(0, battle.burn - 1);
    if (checkEnd(run, battle)) return;
  }
  if (battle.powers.furnace > 0) {
    for (const enemy of battle.enemies) {
      if (enemy.hp > 0) applyBurn(run, battle, enemy, battle.powers.furnace);
    }
  }
  if (battle.powers.cornerstone > 0) battle.guard += battle.powers.cornerstone;
  let draw = TUNING.drawPerTurn + battle.powers.current;
  if (battle.turn === 1 && hasRelic(run, 'brass_bookmark')) draw += 2;
  drawCards(run, battle, draw);
}

export function effectiveCost(run, battle, instance) {
  if (battle.firstCardFree) return 0;
  return cardCost(instance);
}

export function canPlay(run, battle, instance) {
  return !battle.over && battle.ember >= effectiveCost(run, battle, instance);
}

function applyBurn(run, battle, enemy, n) {
  const amount = n + (hasRelic(run, 'inkwell') ? 1 : 0);
  enemy.burn += amount;
  event(battle, enemy, `Burn ${amount}`, '#ff7a3c');
}

function damageEnemy(run, battle, enemy, raw, source = 'card') {
  if (enemy.hp <= 0) return 0;
  let dmg = raw;
  if (source === 'card') {
    dmg += battle.strength;
    if (battle.weak > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (enemy.exposed > 0 && source !== 'burn') dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.guard, dmg);
  enemy.guard -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  battle.damageDealt += dealt;
  if (dealt > 0) event(battle, enemy, `${dealt}`, source === 'burn' ? '#ff7a3c' : '#ffd97a', dealt >= 14);
  else if (blocked > 0) event(battle, enemy, 'Blocked', '#9db2d9');
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    event(battle, enemy, 'Slain!', '#e5534b', true);
    if (enemy.stolen > 0) {
      run.gold += enemy.stolen;
      battle.log.push(`Recovered ${enemy.stolen} stolen gold.`);
      enemy.stolen = 0;
    }
  }
  return dealt;
}

function hurtPlayer(run, battle, raw, source = 'attack') {
  let dmg = raw;
  if (source === 'attack') {
    const blocked = Math.min(battle.guard, dmg);
    battle.guard -= blocked;
    dmg -= blocked;
    if (blocked > 0 && dmg === 0) event(battle, 'player', 'Blocked', '#9db2d9');
  }
  if (dmg > 0) {
    run.hp -= dmg;
    battle.damageTaken += dmg;
    event(battle, 'player', `-${dmg}`, '#e5534b', dmg >= 12);
  }
  return dmg;
}

export function playCard(run, battle, handIndex, targetIndex = -1) {
  const instance = battle.hand[handIndex];
  if (!instance || !canPlay(run, battle, instance)) return false;
  const living = battle.enemies.filter((e) => e.hp > 0);
  let target = battle.enemies[targetIndex];
  if (needsTarget(instance) && (!target || target.hp <= 0)) target = living[0];
  battle.ember -= effectiveCost(run, battle, instance);
  battle.firstCardFree = false;
  battle.hand.splice(handIndex, 1);
  battle.cardsPlayed += 1;
  const def = CARDS[instance.id];
  battle.log.push(`Played ${def.name}${instance.plus ? '+' : ''}.`);
  for (const op of cardOps(instance)) {
    resolveOp(run, battle, op, target);
    if (battle.over) break;
  }
  if (def.exhaust) battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);
  checkEnd(run, battle);
  return true;
}

function resolveOp(run, battle, op, target) {
  const [kind, a, b] = op;
  const living = () => battle.enemies.filter((e) => e.hp > 0);
  switch (kind) {
    case 'dmg': if (target) damageEnemy(run, battle, target, a); break;
    case 'dmgHits': for (let i = 0; i < b; i++) if (target && target.hp > 0) damageEnemy(run, battle, target, a); break;
    case 'dmgAll': for (const e of living()) damageEnemy(run, battle, e, a); break;
    case 'block': battle.guard += a; event(battle, 'player', `+${a} Guard`, '#9db2d9'); break;
    case 'draw': drawCards(run, battle, a); break;
    case 'burn': if (target) applyBurn(run, battle, target, a); break;
    case 'burnAll': for (const e of living()) applyBurn(run, battle, e, a); break;
    case 'weak': if (target) { target.weak += a; event(battle, target, `Weak ${a}`, '#a678e8'); } break;
    case 'weakAll': for (const e of living()) { e.weak += a; event(battle, e, `Weak ${a}`, '#a678e8'); } break;
    case 'exposed': if (target) { target.exposed += a; event(battle, target, `Exposed ${a}`, '#e9b44c'); } break;
    case 'strength': battle.strength += a; event(battle, 'player', `+${a} Strength`, '#ffd97a'); break;
    case 'ember': battle.ember += a; event(battle, 'player', `+${a} Ember`, '#ffc46b'); break;
    case 'heal': run.hp = Math.min(run.maxHp, run.hp + a); event(battle, 'player', `+${a} HP`, '#7fd08a'); break;
    case 'gold': run.gold += a; event(battle, 'player', `+${a} gold`, '#e9b44c'); break;
    case 'sift': {
      for (let i = 0; i < a && battle.hand.length > 0; i++) {
        const idx = Math.floor(battle.rng.next() * battle.hand.length);
        battle.discardPile.push(battle.hand.splice(idx, 1)[0]);
      }
      drawCards(run, battle, b);
      break;
    }
    case 'guardSlam': if (target) damageEnemy(run, battle, target, battle.guard); break;
    case 'burnBurst': if (target) damageEnemy(run, battle, target, a * target.burn); break;
    case 'selfDmg': hurtPlayer(run, battle, a, 'self'); break;
    case 'power': battle.powers[a] += b; event(battle, 'player', 'Power!', '#a678e8', true); break;
    default: break;
  }
}

export function usePotion(run, battle, potionIndex) {
  const id = run.potions[potionIndex];
  if (!id || battle.over) return false;
  run.potions.splice(potionIndex, 1);
  if (id === 'fire_flask') for (const e of battle.enemies.filter((x) => x.hp > 0)) damageEnemy(run, battle, e, 12, 'potion');
  if (id === 'ember_tonic') battle.ember += 2;
  if (id === 'mending') run.hp = Math.min(run.maxHp, run.hp + 14);
  if (id === 'guard_oil') battle.guard += 14;
  battle.log.push(`Drank a potion.`);
  checkEnd(run, battle);
  return true;
}

export function endTurn(run, battle) {
  if (battle.over) return;
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  // Enemies act on the intents the player has been reading all turn.
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burn > 0) {
      damageEnemy(run, battle, enemy, enemy.burn, 'burn');
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) { if (checkEnd(run, battle)) return; continue; }
    }
    enemy.guard = 0;
    enemy.lunge = 1;
    const intent = enemy.intent;
    if (intent.kind === 'attack') {
      for (let h = 0; h < intent.hits; h++) {
        let dmg = intent.dmg + enemy.strength;
        if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
        hurtPlayer(run, battle, dmg);
        if (run.hp <= 0) { checkEnd(run, battle); return; }
      }
    } else if (intent.kind === 'guard') {
      enemy.guard += intent.n;
      event(battle, enemy, `+${intent.n} Guard`, '#9db2d9');
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.str;
      event(battle, enemy, `+${intent.str} Strength`, '#ffd97a');
    } else if (intent.kind === 'debuff') {
      battle.weak += intent.weak;
      event(battle, 'player', `Weak ${intent.weak}`, '#a678e8');
    } else if (intent.kind === 'burn') {
      battle.burn += intent.n;
      event(battle, 'player', `Burn ${intent.n}`, '#ff7a3c');
    } else if (intent.kind === 'steal') {
      const taken = Math.min(run.gold, intent.n);
      run.gold -= taken;
      enemy.stolen += taken;
      event(battle, 'player', `-${taken} gold`, '#e9b44c');
    } else if (intent.kind === 'summon') {
      const child = makeEnemy(battle.rng, intent.id);
      rollIntent(battle, child);
      battle.enemies.push(child);
      event(battle, child, 'Summoned!', '#a678e8');
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.exposed > 0) enemy.exposed -= 1;
    rollIntent(battle, enemy);
  }
  if (battle.weak > 0) battle.weak -= 1;
  if (checkEnd(run, battle)) return;
  startPlayerTurn(run, battle);
}

export function checkEnd(run, battle) {
  if (battle.over) return true;
  if (run.hp <= 0) {
    run.hp = 0;
    battle.over = true;
    battle.won = false;
    return true;
  }
  if (battle.enemies.every((e) => e.hp <= 0)) {
    battle.over = true;
    battle.won = true;
    return true;
  }
  return false;
}
