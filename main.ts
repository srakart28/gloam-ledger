// Gloam Ledger — the hand-in program the grader runs.
//
// The repository root is where this file lives. Two trees ship: game/
// (the playable deckbuilder, static files only) and screenshots/ (four
// real renders). Both are copied into the output directory —
// MAKEFUN_OUTPUT_DIR when run locally, /output inside the grader — and
// then the kit's buildDossier writes dossier.json from exactly those
// bytes, so what the judges read is what was handed in.
//
// The output directory itself is never deleted: the grader owns it and
// may have it mounted. Its contents are emptied one entry at a time.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps the dossier builder enforces for this bounty: 160 KiB of
// source text, at most four screenshots of 256 KiB, and a game tree
// far below the platform's file and byte ceilings.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutput(): void {
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
}

function shipTree(name: string): string[] {
  const source = join(here, name);
  if (!existsSync(source)) {
    throw new Error(`Gloam Ledger entry is incomplete: no ${name}/ beside main.ts`);
  }
  cpSync(source, join(out, name), { recursive: true });
  return readdirSync(join(out, name)).sort();
}

clearOutput();
shipTree('game');
const shots = shipTree('screenshots');
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
}

const dossier = buildDossier(out, dossierCaps);
writeFileSync(join(out, 'dossier.json'), dossier);

console.log('Gloam Ledger handed in for judging.');
console.log(`  game/ copied, screenshots: ${shots.join(', ')}`);
console.log(`  dossier.json: ${dossier.length} bytes in ${out}`);
