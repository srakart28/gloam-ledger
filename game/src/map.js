// map.js — the branching room map: 12 rows of rooms, boss on top.
// The player picks one reachable room at a time; the road not taken is
// gone, which is what makes a run a run. Room kinds: battle, elite,
// rest, event, shop, treasure, boss.

import { TUNING } from './config.js';

export const ROOM_KINDS = {
  battle: { name: 'Battle', icon: 'sword', color: '#e5534b' },
  elite: { name: 'Elite', icon: 'skull', color: '#ff7a3c' },
  rest: { name: 'Rest', icon: 'flame', color: '#7fd08a' },
  event: { name: 'Event', icon: 'spiral', color: '#a678e8' },
  shop: { name: 'Shop', icon: 'coin', color: '#e9b44c' },
  treasure: { name: 'Treasure', icon: 'chest', color: '#4cc3c9' },
  boss: { name: 'The Drowned Bell', icon: 'bell', color: '#ffd97a' },
};

function roomKindFor(rng, row, rows) {
  if (row === 0) return 'battle';
  if (row === rows - 2) return rng.chance(0.7) ? 'rest' : 'battle';
  if (row === Math.floor(rows / 2)) return rng.chance(0.5) ? 'treasure' : 'battle';
  return rng.weighted([
    ['battle', 46],
    ['elite', row >= 3 ? 13 : 0],
    ['rest', 12],
    ['event', 16],
    ['shop', 9],
    ['treasure', 4],
  ]);
}

export function generateMap(rng) {
  const rows = TUNING.mapRows;
  const cols = TUNING.mapCols;
  const nodes = [];
  const byRow = [];
  let id = 0;
  for (let row = 0; row < rows; row++) {
    const isBoss = row === rows - 1;
    const count = isBoss ? 1 : rng.int(2, 4);
    const chosenCols = isBoss
      ? [Math.floor(cols / 2)]
      : rng.shuffle([...Array(cols).keys()]).slice(0, count).sort((a, b) => a - b);
    const rowNodes = chosenCols.map((col) => {
      const node = {
        id: id++,
        row,
        col,
        kind: isBoss ? 'boss' : roomKindFor(rng, row, rows),
        next: [],
        visited: false,
        // Jittered grid position, normalised 0..1; render scales it.
        x: (col + 0.5) / cols + (rng.next() - 0.5) * 0.05,
        y: row / (rows - 1),
      };
      nodes.push(node);
      return node;
    });
    byRow.push(rowNodes);
  }
  // Edges: each node links to the 1-2 nearest nodes in the row above;
  // then guarantee every node above has at least one incoming edge.
  for (let row = 0; row < rows - 1; row++) {
    for (const node of byRow[row]) {
      const above = byRow[row + 1]
        .slice()
        .sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(above[0].id);
      if (above[1] && rng.chance(0.45) && Math.abs(above[1].col - node.col) <= 2) {
        node.next.push(above[1].id);
      }
    }
    for (const up of byRow[row + 1]) {
      const hasIncoming = byRow[row].some((n) => n.next.includes(up.id));
      if (!hasIncoming) {
        const nearest = byRow[row]
          .slice()
          .sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return { nodes, byRow, rows };
}

export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.byRow[0];
  const current = map.nodes[currentId];
  return current.next.map((id) => map.nodes[id]);
}
