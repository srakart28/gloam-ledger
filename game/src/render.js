// render.js — every screen of the game drawn on one canvas: title, the
// room map, battle (hand, Ember, intents, piles), card rewards, shop,
// rest, events, treasure, deck view, and the run's end. While drawing it
// registers hitboxes into state.hits for input.js to resolve clicks.

import { W, H, PALETTE, SCHOOLS, RARITY } from './config.js';
import { CARDS, RELICS, POTIONS, cardText, cardCost } from './cards.js';
import { intentLabel, intentIcon } from './enemies.js';
import { ROOM_KINDS, reachableNodes } from './map.js';
import { effectiveCost, canPlay } from './combat.js';
import { rr, text, wrapText, icon, backdrop, clerkFigure, enemyFigure } from './art.js';

export const PLAYER_POS = { x: 238, ground: 444 };
export function enemyPos(index, count, boss = false) {
  if (boss) return { x: 920, ground: 444, scale: 1.15 };
  const spacing = count === 1 ? 0 : count === 2 ? 250 : 215;
  const startX = count === 1 ? 920 : count === 2 ? 795 : 700;
  return { x: startX + index * spacing, ground: 444, scale: count >= 3 ? 0.92 : 1.08 };
}

function hit(state, x, y, w, h, action, data = null) {
  state.hits.push({ x, y, w, h, action, data });
}

function panel(ctx, x, y, w, h, fill = 'rgba(18,24,42,0.92)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
}

function button(ctx, state, x, y, w, h, label, action, data = null, opts = {}) {
  const hover = state.hover.x >= x && state.hover.x <= x + w
    && state.hover.y >= y && state.hover.y <= y + h;
  ctx.fillStyle = opts.disabled ? '#2a3049' : hover ? '#8a5a1d' : '#5c431a';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#454d6b' : PALETTE.gold;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 21,
    opts.disabled ? PALETTE.textDim : '#ffe9b8', 'center', '700');
  if (!opts.disabled) hit(state, x, y, w, h, action, data);
  return hover;
}

export function drawCard(ctx, instance, x, y, w, h, opts = {}) {
  const def = CARDS[instance.id];
  const school = SCHOOLS[def.school];
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.angle) ctx.rotate(opts.angle);
  ctx.translate(-w / 2, -h / 2);
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, 4, 7, w, h, 14); ctx.fill();
  }
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, school.dark);
  grad.addColorStop(0.42, '#1c2438');
  grad.addColorStop(1, '#141b2e');
  ctx.fillStyle = grad;
  rr(ctx, 0, 0, w, h, 14); ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe9b8' : school.color;
  ctx.lineWidth = opts.selected ? 5 : 3;
  rr(ctx, 0, 0, w, h, 14); ctx.stroke();
  // Name banner.
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  rr(ctx, 7, 7, w - 14, 34, 8); ctx.fill();
  const nameSize = def.name.length > 14 ? 14.5 : def.name.length > 11 ? 16.5 : 19;
  text(ctx, def.name + (instance.plus ? '+' : ''), w / 2 + 20, 25, nameSize, PALETTE.text, 'center', '700');
  // Cost orb.
  const cost = opts.cost !== undefined ? opts.cost : def.cost;
  const orb = ctx.createRadialGradient(w * 0.13, 22, 2, w * 0.13, 24, 22);
  orb.addColorStop(0, '#ffd97a');
  orb.addColorStop(1, '#b45a1d');
  ctx.fillStyle = opts.unplayable ? '#4a4f63' : orb;
  ctx.beginPath(); ctx.arc(24, 24, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(24, 24, 20, 0, Math.PI * 2); ctx.stroke();
  text(ctx, `${cost}`, 24, 25, 24, '#fff6dd', 'center', '800');
  // Art window with the school motif.
  const artY = 45;
  const artH = h * 0.30;
  const artGrad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  artGrad.addColorStop(0, school.color + '55');
  artGrad.addColorStop(1, 'rgba(10,14,26,0.9)');
  ctx.fillStyle = artGrad;
  rr(ctx, 10, artY, w - 20, artH, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(232,220,192,0.35)'; ctx.lineWidth = 1.5;
  rr(ctx, 10, artY, w - 20, artH, 9); ctx.stroke();
  icon(ctx, def.art, w / 2, artY + artH / 2, Math.min(64, artH * 0.92), school.color);
  // Type ribbon + rarity gem.
  const ribbonY = artY + artH + 11;
  text(ctx, `${school.name} ${def.type}`, w / 2, ribbonY, 14, PALETTE.parchmentDim, 'center', '700');
  ctx.fillStyle = RARITY[def.rarity].color;
  ctx.save();
  ctx.translate(w - 20, ribbonY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  // Rules text, big enough to read when the sheet shrinks it.
  wrapText(ctx, cardText(instance), w / 2, ribbonY + 21, w - 26, 19, 17, PALETTE.text);
  if (opts.unplayable) {
    ctx.fillStyle = 'rgba(8,10,18,0.45)';
    rr(ctx, 0, 0, w, h, 14); ctx.fill();
  }
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, maxHp, guard = 0) {
  ctx.fillStyle = 'rgba(8,10,18,0.8)';
  rr(ctx, x, y, w, 20, 7); ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.35 ? '#c23b34' : '#e5534b';
  if (frac > 0) { rr(ctx, x + 2, y + 2, (w - 4) * frac, 16, 5); ctx.fill(); }
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + 11, 15, '#fff', 'center', '800');
  if (guard > 0) {
    ctx.fillStyle = '#31456e';
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.stone; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - 4, y + 10, 17, 0, Math.PI * 2); ctx.stroke();
    text(ctx, `${guard}`, x - 4, y + 11, 15, '#fff', 'center', '800');
  }
}

function statusChips(ctx, x, y, chips) {
  let cx = x;
  for (const chip of chips) {
    if (!chip.n) continue;
    const label = `${chip.label} ${chip.n}`;
    ctx.font = '700 14px Georgia, serif';
    const w = ctx.measureText(label).width + 34;
    ctx.fillStyle = 'rgba(8,10,18,0.82)';
    rr(ctx, cx, y, w, 24, 8); ctx.fill();
    ctx.strokeStyle = chip.color; ctx.lineWidth = 1.5;
    rr(ctx, cx, y, w, 24, 8); ctx.stroke();
    icon(ctx, chip.icon, cx + 14, y + 12, 16, chip.color);
    text(ctx, label, cx + 26, y + 13, 14, PALETTE.text, 'left', '700');
    cx += w + 6;
  }
  return cx;
}

function drawHud(ctx, state) {
  const { run } = state;
  ctx.fillStyle = 'rgba(9,12,22,0.92)';
  ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  icon(ctx, 'bell', 34, 27, 30, PALETTE.gold);
  text(ctx, 'GLOAM LEDGER', 56, 28, 20, PALETTE.parchment, 'left', '800');
  // HP, gold, deck.
  icon(ctx, 'heart', 268, 27, 24, PALETTE.blood);
  text(ctx, `${run.hp}/${run.maxHp}`, 288, 28, 20, PALETTE.text, 'left', '800');
  icon(ctx, 'coin', 386, 27, 24, PALETTE.gold);
  text(ctx, `${run.gold}`, 406, 28, 20, PALETTE.text, 'left', '800');
  const row = run.currentNodeId === null ? 0 : run.map.nodes[run.currentNodeId].row + 1;
  text(ctx, `Floor ${row} / ${run.map.rows}`, 478, 28, 18, PALETTE.textDim, 'left', '700');
  // Relics.
  run.relics.slice(0, 10).forEach((id, i) => {
    const x = 640 + i * 40;
    ctx.fillStyle = 'rgba(27,35,56,0.95)';
    ctx.beginPath(); ctx.arc(x, 27, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, 27, 17, 0, Math.PI * 2); ctx.stroke();
    icon(ctx, RELICS[id].icon, x, 27, 22, PALETTE.gold);
  });
  // Potions (clickable in battle).
  run.potions.forEach((id, i) => {
    const x = 1064 + i * 44;
    ctx.fillStyle = 'rgba(27,35,56,0.95)';
    rr(ctx, x - 18, 9, 36, 36, 9); ctx.fill();
    ctx.strokeStyle = PALETTE.tide; ctx.lineWidth = 1.5;
    rr(ctx, x - 18, 9, 36, 36, 9); ctx.stroke();
    icon(ctx, POTIONS[id].icon, x, 27, 24, PALETTE.tide);
    if (state.screen === 'battle') hit(state, x - 18, 9, 36, 36, 'potion', i);
  });
  button(ctx, state, 1156, 9, 112, 36, `Deck ${run.deck.length}`, 'deck', null, { size: 17 });
}

function drawFloaters(ctx, state) {
  const battle = state.battle;
  if (!battle) return;
  const now = performance.now();
  battle.events = battle.events.filter((e) => now - e.born < 1500);
  const perTarget = new Map();
  for (const e of battle.events) {
    const key = e.target === 'player' ? 'player' : battle.enemies.indexOf(e.target);
    const slot = perTarget.get(key) || 0;
    perTarget.set(key, slot + 1);
    let x; let y;
    if (e.target === 'player') { x = PLAYER_POS.x + 96; y = 292; }
    else {
      const idx = battle.enemies.indexOf(e.target);
      const pos = enemyPos(idx, battle.enemies.length, e.target.boss);
      x = pos.x + 86; y = pos.ground - (e.target.boss ? 252 : 235) * pos.scale;
    }
    const age = (now - e.born) / 1500;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age * age);
    const rise = age * 56;
    ctx.font = `800 ${e.big ? 40 : 27}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(5,6,12,0.85)';
    const label = e.text;
    ctx.strokeText(label, x, y - slot * 34 - rise);
    ctx.fillStyle = e.color;
    ctx.fillText(label, x, y - slot * 34 - rise);
    ctx.restore();
  }
}


function titleStrip(ctx, cx, y, w) {
  ctx.fillStyle = 'rgba(9,12,22,0.72)';
  rr(ctx, cx - w / 2, y - 30, w, 86, 16); ctx.fill();
}

function drawBattle(ctx, state) {
  const { run, battle } = state;
  const mood = battle.enemies.some((e) => e.boss) ? 'boss' : 'battle';
  backdrop(ctx, state.t, mood);
  // Title strip on the cover-worthy first battle frame is drawn by shots;
  // in game the room name sits under the HUD.
  if (!state.shotTitle) {
    text(ctx, battle.kind === 'boss' ? 'THE DROWNED BELL'
      : battle.kind === 'elite' ? 'ELITE — the archive fights back' : 'Battle',
    W / 2, 82, 24, PALETTE.parchment, 'center', '800');
  }

  clerkFigure(ctx, PLAYER_POS.x, PLAYER_POS.ground, state.t, state.playerHurt || 0);
  text(ctx, 'The Clerk', PLAYER_POS.x, PLAYER_POS.ground + 26, 18, PALETTE.parchment, 'center', '700');
  hpBar(ctx, PLAYER_POS.x - 78, PLAYER_POS.ground + 38, 156, run.hp, run.maxHp, battle.guard);
  statusChips(ctx, PLAYER_POS.x - 78, PLAYER_POS.ground + 64, [
    { label: 'Burn', n: battle.burn, icon: 'flame', color: PALETTE.ember },
    { label: 'Weak', n: battle.weak, icon: 'spiral', color: PALETTE.violet },
    { label: 'Str', n: battle.strength, icon: 'arrow-up', color: PALETTE.gold },
  ]);
  const powerNames = [];
  if (battle.powers.furnace) powerNames.push(`Furnace Heart ${battle.powers.furnace}`);
  if (battle.powers.current) powerNames.push('Deep Current');
  if (battle.powers.cornerstone) powerNames.push(`Cornerstone ${battle.powers.cornerstone}`);
  if (powerNames.length) {
    text(ctx, powerNames.join(' · '), PLAYER_POS.x, 150, 16, PALETTE.violet, 'center', '700');
  }

  battle.enemies.forEach((enemy, i) => {
    const pos = enemyPos(i, battle.enemies.length, enemy.boss);
    if (enemy.hp <= 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      enemyFigure(ctx, enemy.art, pos.x, pos.ground + 26, pos.scale * 0.8, state.t, 0, 0);
      ctx.restore();
      text(ctx, 'slain', pos.x, pos.ground + 34, 16, PALETTE.textDim, 'center', '700');
      return;
    }
    enemyFigure(ctx, enemy.art, pos.x, pos.ground, pos.scale, state.t, enemy.flash, enemy.lunge);
    const topY = pos.ground - (enemy.boss ? 292 : 222) * pos.scale;
    // Intent badge: what it will do, readable before the hit.
    const label = intentLabel(enemy.intent, enemy);
    ctx.font = '800 21px Georgia, serif';
    const badgeW = ctx.measureText(label).width + 58;
    const danger = enemy.intent.kind === 'attack';
    ctx.fillStyle = danger ? 'rgba(94,26,22,0.94)' : 'rgba(24,32,54,0.94)';
    rr(ctx, pos.x - badgeW / 2, topY - 30, badgeW, 40, 12); ctx.fill();
    ctx.strokeStyle = danger ? PALETTE.blood : PALETTE.panelEdge;
    ctx.lineWidth = 2.5;
    rr(ctx, pos.x - badgeW / 2, topY - 30, badgeW, 40, 12); ctx.stroke();
    icon(ctx, intentIcon(enemy.intent), pos.x - badgeW / 2 + 22, topY - 10, 26,
      danger ? '#ffb3ab' : PALETTE.parchment);
    text(ctx, label, pos.x - badgeW / 2 + 42, topY - 9, 21, '#fff', 'left', '800');
    text(ctx, enemy.name, pos.x, pos.ground + 26, 18,
      enemy.elite || enemy.boss ? PALETTE.gold : PALETTE.parchment, 'center', '700');
    hpBar(ctx, pos.x - 78, pos.ground + 38, 156, enemy.hp, enemy.maxHp, enemy.guard);
    statusChips(ctx, pos.x - 78, pos.ground + 64, [
      { label: 'Burn', n: enemy.burn, icon: 'flame', color: PALETTE.ember },
      { label: 'Weak', n: enemy.weak, icon: 'spiral', color: PALETTE.violet },
      { label: 'Exposed', n: enemy.exposed, icon: 'quill', color: PALETTE.gold },
      { label: 'Str', n: enemy.strength, icon: 'arrow-up', color: PALETTE.gold },
    ]);
    if (state.selected !== null) {
      ctx.strokeStyle = `rgba(255,233,184,${0.65 + Math.sin(state.t / 160) * 0.3})`;
      ctx.lineWidth = 4;
      rr(ctx, pos.x - 92, topY - 42, 184, pos.ground - topY + 52, 18); ctx.stroke();
    }
    hit(state, pos.x - 92, topY - 42, 184, pos.ground - topY + 110, 'enemy', i);
  });

  drawFloaters(ctx, state);

  // Ember counter: a great lantern-orb, bottom left.
  const emberX = 92; const emberY = 622;
  const orbGrad = ctx.createRadialGradient(emberX, emberY - 8, 4, emberX, emberY, 56);
  orbGrad.addColorStop(0, '#ffe1a0');
  orbGrad.addColorStop(0.55, '#ff8a3c');
  orbGrad.addColorStop(1, '#8a3a10');
  ctx.fillStyle = orbGrad;
  ctx.beginPath(); ctx.arc(emberX, emberY, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(emberX, emberY, 52, 0, Math.PI * 2); ctx.stroke();
  icon(ctx, 'flame', emberX, emberY - 20, 30, '#fff3d6');
  text(ctx, `${battle.ember}/${battle.maxEmber}`, emberX, emberY + 18, 30, '#fff', 'center', '800');
  text(ctx, 'EMBER', emberX, emberY + 66, 15, PALETTE.emberHot, 'center', '800');

  // Draw / discard / exhaust piles with counts: the deck, made visible.
  const pile = (x, count, label, color) => {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i === 2 ? '#232f4f' : '#182238';
      rr(ctx, x + i * 4, 586 - i * 4, 62, 88, 9); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      rr(ctx, x + i * 4, 586 - i * 4, 62, 88, 9); ctx.stroke();
    }
    icon(ctx, 'bell', x + 39, 624, 34, color);
    text(ctx, `${count}`, x + 39, 656, 24, '#fff', 'center', '800');
    text(ctx, label, x + 39, 692, 14, PALETTE.textDim, 'center', '700');
  };
  pile(168, battle.drawPile.length, 'DRAW PILE', PALETTE.tide);
  pile(1036, battle.discardPile.length, 'DISCARD', PALETTE.parchmentDim);
  if (battle.exhaustPile.length) {
    text(ctx, `Exhausted ${battle.exhaustPile.length}`, 1075, 566, 15, PALETTE.violet, 'center', '700');
  }

  // The hand, fanned along the bottom.
  const hand = battle.hand;
  const cardW = 148; const cardH = 204;
  const spacing = hand.length <= 5 ? 146 : Math.min(146, 716 / (hand.length - 1));
  const totalW = spacing * (hand.length - 1) + cardW;
  const startX = W / 2 - totalW / 2;
  hand.forEach((instance, i) => {
    const cx = startX + i * spacing;
    const hovered = state.hover.x >= cx && state.hover.x <= cx + cardW
      && state.hover.y >= 500 && state.selected === null;
    const selected = state.selected === i;
    const lift = selected ? 64 : hovered ? 40 : 0;
    const angle = (i - (hand.length - 1) / 2) * 0.035;
    const y = H - cardH + 16 - lift + Math.abs(i - (hand.length - 1) / 2) * 6;
    drawCard(ctx, instance, cx, y, cardW, cardH, {
      angle, selected,
      cost: effectiveCost(run, battle, instance),
      unplayable: !canPlay(run, battle, instance),
    });
    hit(state, cx, y, cardW, cardH, 'card', i);
  });

  if (state.selected !== null) {
    panel(ctx, W / 2 - 230, 108, 460, 44, 'rgba(94,64,15,0.95)');
    text(ctx, 'Choose a target — click an enemy (Esc to cancel)',
      W / 2, 131, 19, '#ffe9b8', 'center', '700');
  } else if (state.message) {
    text(ctx, state.message, W / 2, 112, 18, PALETTE.parchmentDim, 'center', '600');
  }

  button(ctx, state, 1120, 470, 138, 62, 'End Turn', 'endTurn', null, { size: 22 });
  text(ctx, `Turn ${battle.turn}`, 1189, 452, 16, PALETTE.textDim, 'center', '700');
}

function drawMap(ctx, state) {
  const { run } = state;
  backdrop(ctx, state.t, 'map');
  titleStrip(ctx, 430, 92, 560);
  text(ctx, 'THE FLOODED TOWER', 430, 92, 30, PALETTE.parchment, 'center', '800');
  text(ctx, 'Choose a room — the Drowned Bell waits at the top.', 430, 122, 17, PALETTE.textDim, 'center', '600');
  const mapX = 120; const mapW = 620; const mapTop = 162; const mapH = 508;
  panel(ctx, mapX - 24, mapTop - 18, mapW + 48, mapH + 44, 'rgba(13,18,34,0.88)');
  const posOf = (node) => ({
    x: mapX + node.x * mapW,
    y: mapTop + mapH - node.y * mapH,
  });
  const reachable = new Set(reachableNodes(run.map, run.currentNodeId).map((n) => n.id));
  // Edges first, taken path lit gold.
  for (const node of run.map.nodes) {
    for (const nextId of node.next) {
      const a = posOf(node);
      const b = posOf(run.map.nodes[nextId]);
      const taken = node.visited && run.map.nodes[nextId].visited;
      const open = reachable.has(nextId) && (run.currentNodeId === node.id);
      ctx.strokeStyle = taken ? PALETTE.gold : open ? 'rgba(255,233,184,0.85)' : 'rgba(120,135,175,0.4)';
      ctx.lineWidth = taken || open ? 4 : 2;
      ctx.setLineDash(taken || open ? [] : [5, 7]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of run.map.nodes) {
    const { x, y } = posOf(node);
    const kind = ROOM_KINDS[node.kind];
    const isReachable = reachable.has(node.id);
    const isCurrent = run.currentNodeId === node.id;
    const r = node.kind === 'boss' ? 31 : 21;
    if (isReachable) {
      ctx.fillStyle = `rgba(255,217,122,${0.22 + Math.sin(state.t / 240) * 0.1})`;
      ctx.beginPath(); ctx.arc(x, y, r + 13, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = node.visited ? '#3a2f14' : '#1b2338';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isCurrent ? '#fff' : isReachable ? '#ffe9b8' : kind.color;
    ctx.lineWidth = isCurrent || isReachable ? 4 : 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    icon(ctx, kind.icon, x, y, node.kind === 'boss' ? 42 : 27,
      node.visited && !isCurrent ? PALETTE.parchmentDim : kind.color);
    if (isReachable) hit(state, x - r - 6, y - r - 6, (r + 6) * 2, (r + 6) * 2, 'room', node.id);
  }
  // Legend + run summary on the right.
  const lx = 830;
  panel(ctx, lx, 132, 400, 540);
  text(ctx, 'ROOMS', lx + 200, 166, 22, PALETTE.parchment, 'center', '800');
  Object.entries(ROOM_KINDS).forEach(([key, kind], i) => {
    const y = 206 + i * 42;
    ctx.fillStyle = '#1b2338';
    ctx.beginPath(); ctx.arc(lx + 52, y, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = kind.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(lx + 52, y, 19, 0, Math.PI * 2); ctx.stroke();
    icon(ctx, kind.icon, lx + 52, y, 24, kind.color);
    const notes = {
      battle: 'Battle — win cards & gold', elite: 'Elite — win a relic',
      rest: 'Rest — heal or upgrade', event: 'Event — a strange choice',
      shop: 'Shop — spend gold', treasure: 'Treasure — gold & a relic',
      boss: 'Boss — ring it shut, or drown',
    };
    text(ctx, notes[key], lx + 86, y + 1, 18, PALETTE.text, 'left', '600');
  });
  const sy = 206 + 7 * 42 + 16;
  text(ctx, `Deck ${run.deck.length} cards · ${run.relics.length} relics · ${run.roomsCleared} rooms cleared`,
    lx + 200, sy, 17, PALETTE.parchmentDim, 'center', '700');
  if (run.relics.length) {
    wrapText(ctx, run.relics.map((id) => RELICS[id].name).join(' · '),
      lx + 200, sy + 30, 360, 22, 15, PALETTE.gold);
  }
}

function deckListPanel(ctx, state, x, y, w, h, title) {
  const { run } = state;
  panel(ctx, x, y, w, h);
  text(ctx, title, x + w / 2, y + 30, 21, PALETTE.parchment, 'center', '800');
  const counts = new Map();
  for (const c of run.deck) {
    const key = c.id + (c.plus ? '+' : '');
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const lines = [...counts.entries()]
    .sort((a, b) => CARDS[a[0].replace('+', '')].cost - CARDS[b[0].replace('+', '')].cost)
    .map(([key, n]) => {
      const plus = key.endsWith('+');
      const def = CARDS[plus ? key.slice(0, -1) : key];
      return { label: `${def.name}${plus ? '+' : ''}`, n, cost: def.cost, color: SCHOOLS[def.school].color };
    });
  lines.slice(0, 17).forEach((line, i) => {
    const ly = y + 66 + i * 27;
    ctx.fillStyle = '#8a3a10';
    ctx.beginPath(); ctx.arc(x + 30, ly, 12, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${line.cost}`, x + 30, ly + 1, 14, '#fff', 'center', '800');
    text(ctx, line.label, x + 52, ly + 1, 17, PALETTE.text, 'left', '600');
    if (line.n > 1) text(ctx, `×${line.n}`, x + w - 26, ly + 1, 17, line.color, 'right', '800');
  });
  text(ctx, `${run.deck.length} cards in deck`, x + w / 2, y + h - 24, 16, PALETTE.textDim, 'center', '700');
}

function drawReward(ctx, state) {
  const { reward } = state;
  backdrop(ctx, state.t, 'reward');
  titleStrip(ctx, 470, 104, 720);
  text(ctx, 'VICTORY — CHOOSE A CARD', 470, 104, 34, PALETTE.parchment, 'center', '800');
  const extras = [`+${reward.gold} gold`];
  if (reward.potion) extras.push(`potion: ${POTIONS[reward.potion].name}`);
  if (reward.relic) extras.push(`relic: ${RELICS[reward.relic].name}`);
  text(ctx, extras.join('   ·   '), 470, 142, 20, PALETTE.gold, 'center', '700');
  reward.cards.forEach((card, i) => {
    const x = 92 + i * 262;
    const hovered = state.hover.x >= x && state.hover.x <= x + 228 && state.hover.y >= 190;
    drawCard(ctx, card, x, hovered ? 172 : 190, 228, 322, { selected: hovered });
    hit(state, x, 172, 228, 340, 'rewardCard', i);
    text(ctx, `${i + 1}`, x + 114, 540, 17, PALETTE.textDim, 'center', '800');
  });
  button(ctx, state, 330, 576, 280, 58, 'Skip — take none', 'rewardSkip');
  deckListPanel(ctx, state, 906, 96, 330, 560, 'YOUR DECK');
}

function drawShop(ctx, state) {
  const { run, shop } = state;
  backdrop(ctx, state.t, 'shop');
  titleStrip(ctx, W / 2, 100, 620);
  text(ctx, 'THE DROWNED STALL', W / 2, 100, 34, PALETTE.parchment, 'center', '800');
  text(ctx, '"Everything must go. The water insists."', W / 2, 136, 18, PALETTE.textDim, 'center', '600');
  shop.cards.forEach((entry, i) => {
    const x = 70 + i * 228;
    if (entry.sold) {
      panel(ctx, x, 176, 196, 278);
      text(ctx, 'SOLD', x + 98, 315, 28, PALETTE.textDim, 'center', '800');
    } else {
      drawCard(ctx, entry.card, x, 176, 196, 278, {});
      const afford = run.gold >= entry.price;
      button(ctx, state, x + 28, 466, 140, 46, `${entry.price} gold`, 'buyCard', i,
        { disabled: !afford, size: 19 });
    }
  });
  const bx = 1006;
  panel(ctx, bx, 176, 224, 336);
  if (shop.relic && !shop.relic.sold) {
    icon(ctx, RELICS[shop.relic.id].icon, bx + 112, 226, 52, PALETTE.gold);
    text(ctx, RELICS[shop.relic.id].name, bx + 112, 272, 19, PALETTE.text, 'center', '700');
    wrapText(ctx, RELICS[shop.relic.id].text, bx + 112, 300, 196, 21, 16, PALETTE.textDim);
    button(ctx, state, bx + 42, 352, 140, 44, `${shop.relic.price} gold`, 'buyRelic', null,
      { disabled: run.gold < shop.relic.price, size: 18 });
  } else {
    text(ctx, shop.relic ? 'Relic sold' : 'No relic', bx + 112, 250, 18, PALETTE.textDim, 'center', '700');
  }
  if (!shop.potion.sold) {
    icon(ctx, POTIONS[shop.potion.id].icon, bx + 112, 436, 36, PALETTE.tide);
    text(ctx, POTIONS[shop.potion.id].name, bx + 112, 466, 17, PALETTE.text, 'center', '700');
    button(ctx, state, bx + 42, 484, 140, 40, `${shop.potion.price} gold`, 'buyPotion', null,
      { disabled: run.gold < shop.potion.price, size: 17 });
  }
  button(ctx, state, 300, 576, 330, 58,
    shop.removeUsed ? 'Card removal used' : `Remove a card — ${shop.removePrice} gold`,
    'shopRemove', null, { disabled: shop.removeUsed || run.gold < shop.removePrice, size: 19 });
  button(ctx, state, 680, 576, 300, 58, 'Leave the stall', 'leaveRoom');
}

function drawRest(ctx, state) {
  backdrop(ctx, state.t, 'rest');
  titleStrip(ctx, W / 2, 110, 640);
  text(ctx, 'A DRY SHELF', W / 2, 110, 36, PALETTE.parchment, 'center', '800');
  text(ctx, 'For once, the pages here are only damp. Rest, or sharpen a card.',
    W / 2, 150, 19, PALETTE.textDim, 'center', '600');
  if (state.upgradeMode) {
    text(ctx, 'Choose a card to upgrade (+)', W / 2, 196, 22, PALETTE.gold, 'center', '700');
    const plain = state.run.deck.filter((c) => !c.plus);
    plain.slice(0, 14).forEach((card, i) => {
      const x = 90 + (i % 7) * 164;
      const y = 230 + Math.floor(i / 7) * 238;
      drawCard(ctx, card, x, y, 148, 208, {});
      hit(state, x, y, 148, 208, 'upgradeCard', card.uid);
    });
    button(ctx, state, 520, 646, 240, 50, 'Back', 'restBack');
    return;
  }
  const heal = Math.floor(state.run.maxHp * 0.3);
  panel(ctx, 250, 230, 340, 300);
  icon(ctx, 'flame', 420, 320, 84, PALETTE.ember);
  text(ctx, 'Rest by the lantern', 420, 396, 24, PALETTE.text, 'center', '800');
  text(ctx, `Heal ${heal} HP`, 420, 432, 20, PALETTE.heal, 'center', '700');
  button(ctx, state, 330, 466, 180, 50, 'Rest', 'restHeal');
  panel(ctx, 690, 230, 340, 300);
  icon(ctx, 'quill', 860, 320, 84, PALETTE.gold);
  text(ctx, 'Annotate a card', 860, 396, 24, PALETTE.text, 'center', '800');
  text(ctx, 'Upgrade one card (+)', 860, 432, 20, PALETTE.gold, 'center', '700');
  button(ctx, state, 770, 466, 180, 50, 'Annotate', 'restUpgrade');
}

function drawEvent(ctx, state) {
  const { event } = state;
  backdrop(ctx, state.t, 'event');
  panel(ctx, 300, 110, 680, 500);
  icon(ctx, event.art, W / 2, 196, 92, PALETTE.violet);
  text(ctx, event.title, W / 2, 272, 32, PALETTE.parchment, 'center', '800');
  wrapText(ctx, event.text, W / 2, 316, 580, 27, 19, PALETTE.text);
  if (state.eventResult) {
    wrapText(ctx, state.eventResult, W / 2, 420, 580, 27, 20, PALETTE.gold);
    button(ctx, state, 500, 510, 280, 56, 'Climb on', 'leaveRoom');
  } else {
    event.choices.forEach((choice, i) => {
      const y = 400 + i * 68;
      const hover = state.hover.x >= 380 && state.hover.x <= 900
        && state.hover.y >= y && state.hover.y <= y + 56;
      ctx.fillStyle = hover ? '#2c3a5f' : '#1b2338';
      rr(ctx, 380, y, 520, 56, 12); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
      rr(ctx, 380, y, 520, 56, 12); ctx.stroke();
      text(ctx, choice.label, 404, y + 29, 20, PALETTE.text, 'left', '700');
      text(ctx, choice.detail, 876, y + 29, 16, PALETTE.textDim, 'right', '600');
      hit(state, 380, y, 520, 56, 'eventChoice', i);
    });
  }
}

function drawTreasure(ctx, state) {
  backdrop(ctx, state.t, 'treasure');
  titleStrip(ctx, W / 2, 150, 420);
  text(ctx, 'TREASURE', W / 2, 150, 38, PALETTE.parchment, 'center', '800');
  icon(ctx, 'chest', W / 2, 320, 220, PALETTE.tide);
  const { treasure } = state;
  text(ctx, `+${treasure.gold} gold`, W / 2, 470, 28, PALETTE.gold, 'center', '800');
  if (treasure.relic) {
    text(ctx, `Relic: ${RELICS[treasure.relic].name} — ${RELICS[treasure.relic].text}`,
      W / 2, 514, 20, PALETTE.text, 'center', '700');
  }
  button(ctx, state, 500, 570, 280, 58, 'Climb on', 'leaveRoom');
}

function drawTitle(ctx, state) {
  backdrop(ctx, state.t, 'boss');
  clerkFigure(ctx, 300, 520, state.t);
  enemyFigure(ctx, 'bell', 980, 520, 1.35, state.t);
  text(ctx, 'GLOAM LEDGER', W / 2, 150, 84, PALETTE.parchment, 'center', '800');
  text(ctx, 'a roguelike deckbuilder', W / 2, 208, 28, PALETTE.gold, 'center', '700');
  wrapText(ctx,
    'You are the last clerk of a drowned archive. Climb 12 floors of rooms, '
    + 'play cards against pests whose intents you can read, grow your deck, '
    + 'and ring the Drowned Bell shut — or join the catalogue.',
    W / 2, 262, 760, 30, 20, PALETTE.text);
  panel(ctx, 390, 356, 500, 168, 'rgba(13,18,34,0.88)');
  const lines = [
    'Click a card to play it · 1–9 also works',
    'Enemies show their intent — plan around it',
    'Space / End Turn when your Ember is spent',
    'Pick rooms on the map · D views your deck',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 392 + i * 34, 18, PALETTE.parchmentDim, 'center', '600'));
  button(ctx, state, 500, 556, 280, 66, 'Begin the climb', 'start', null, { size: 25 });
  text(ctx, `seed ${state.seed}`, W / 2, 652, 15, PALETTE.textDim, 'center', '600');
}

function drawEnd(ctx, state) {
  const { run } = state;
  backdrop(ctx, state.t, run.won ? 'reward' : 'boss');
  if (run.won) enemyFigure(ctx, 'bell', W / 2, 470, 1.2, state.t);
  else clerkFigure(ctx, W / 2, 500, state.t, 1);
  text(ctx, run.won ? 'THE BELL IS SHUT' : 'CATALOGUED', W / 2, 140, 62,
    run.won ? PALETTE.gold : PALETTE.blood, 'center', '800');
  text(ctx, run.won
    ? 'The ledger closes. The water, for once, waits outside.'
    : 'The archive gains one more clerk, shelved under G.',
  W / 2, 192, 21, PALETTE.text, 'center', '600');
  panel(ctx, 440, 500, 400, 118);
  text(ctx, `Rooms cleared ${run.roomsCleared} · Battles won ${run.battlesWon}`,
    W / 2, 534, 19, PALETTE.text, 'center', '700');
  text(ctx, `Deck ${run.deck.length} cards · Relics ${run.relics.length} · Gold ${run.gold}`,
    W / 2, 568, 19, PALETTE.text, 'center', '700');
  text(ctx, `seed ${run.seed}`, W / 2, 598, 15, PALETTE.textDim, 'center', '600');
  button(ctx, state, 500, 640, 280, 58, 'Climb again', 'restart', null, { size: 23 });
}

function drawDeckOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,14,0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${state.run.deck.length} cards`, W / 2, 92, 30, PALETTE.parchment, 'center', '800');
  const sorted = state.run.deck.slice().sort((a, b) => cardCost(a) - cardCost(b));
  sorted.slice(0, 24).forEach((card, i) => {
    const x = 66 + (i % 8) * 148;
    const y = 126 + Math.floor(i / 8) * 196;
    drawCard(ctx, card, x, y, 134, 188, { shadow: false });
    if (state.removeMode) hit(state, x, y, 134, 188, 'removeCard', card.uid);
  });
  if (state.run.relics.length) {
    const label = state.run.relics
      .map((id) => `${RELICS[id].name}: ${RELICS[id].text}`).join('   ·   ');
    wrapText(ctx, label, W / 2, 660, 1120, 22, 15, PALETTE.gold);
  }
  button(ctx, state, 1120, 66, 110, 44, state.removeMode ? 'Cancel' : 'Close', 'deckClose', null, { size: 17 });
  if (state.removeMode) {
    text(ctx, 'Choose a card to remove from your deck', W / 2, 630, 20, PALETTE.blood, 'center', '800');
  }
}

export function render(ctx, state) {
  state.hits = [];
  ctx.clearRect(0, 0, W, H);
  switch (state.screen) {
    case 'title': drawTitle(ctx, state); break;
    case 'map': drawMap(ctx, state); break;
    case 'battle': drawBattle(ctx, state); break;
    case 'reward': drawReward(ctx, state); break;
    case 'shop': drawShop(ctx, state); break;
    case 'rest': drawRest(ctx, state); break;
    case 'event': drawEvent(ctx, state); break;
    case 'treasure': drawTreasure(ctx, state); break;
    case 'end': drawEnd(ctx, state); break;
    default: drawTitle(ctx, state);
  }
  if (state.screen !== 'title' && state.screen !== 'end') drawHud(ctx, state);
  if (state.deckOpen) drawDeckOverlay(ctx, state);
  if (state.shotTitle) {
    // Screenshot cover strip: name the game over the live battle.
    ctx.fillStyle = 'rgba(9,12,22,0.78)';
    ctx.fillRect(0, 54, W, 58);
    text(ctx, 'GLOAM LEDGER', W / 2, 84, 38, PALETTE.parchment, 'center', '800');
    text(ctx, 'a roguelike deckbuilder — read the intents, spend the Ember, climb',
      W / 2, 104, 16, PALETTE.gold, 'center', '700');
  }
}
