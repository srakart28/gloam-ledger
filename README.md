# Gloam Ledger

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/srakart28/gloam-ledger/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/srakart28/gloam-ledger/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entry for the make.fun bounty **"Make the best roguelike deckbuilder game"**:
https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

You are the last clerk of a drowned archive, climbing a flooded bell-tower
to ring the great ledger shut. A complete roguelike deckbuilder in the
browser: a **branching map of 12 floors** (battles, elites, rest shelves,
events, a shop, treasure, and the boss at the top), turn-based card combat
where **every enemy shows its intent** before it acts, an **Ember** counter
to spend, a **hand** drawn from your **deck** each turn, and a deck that
grows by one card after every victory — or doesn't, if you skip.

## The run

- **Map** — pick one reachable room at a time; the road not taken is gone.
  HP carries between rooms. Death ends the run; the Drowned Bell ends it
  the other way.
- **Combat** — 3 Ember a turn, draw 5, Guard absorbs damage, and statuses
  (Burn, Weak, Exposed, Strength) reward planning around intents.
- **Deckbuilding** — 28 cards in three schools that combine into plans:
  Ember stacks Burn then bursts it, Tide draws and sifts to the right card,
  Stone turns Guard into damage. Upgrades (+), relics that bend the rules,
  potions, gold, a shop with card removal, rest shelves, strange events.

## How to play

Open `game/index.html` in a desktop browser (offline, no build step), or
run `node serve.ts` and visit the printed address.

- **Click a card** (or press **1–9**) — play it; targeted cards then ask
  for an enemy click when several are standing
- **Space / End Turn** — end your turn and let the intents land
- **Click a lit room** (or **1–4**) — climb; **D** views your deck,
  **M** mutes, **Esc** cancels

## Layout

- `game/index.html` + `game/src/*.js` — the game, one job per file:
  `config` (tuning/palette), `random` (seeded RNG), `cards` (pool, relics,
  potions as data), `enemies` (pests and intent patterns), `map` (branching
  rooms), `combat` (the battle engine), `run` (rewards, shop, events),
  `art` (vector figures and icons), `render` (every screen + hitboxes),
  `input`, `audio` (synthesised cues, no files), `shots` (deterministic
  screenshot scenes), `main` (boot and actions).
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `serve.ts` — tiny local static server for development.
- `screenshots/` — four real renders (`?shot=battle|map|reward|boss&seed=1`).

MIT licensed; see `LICENSE`.
