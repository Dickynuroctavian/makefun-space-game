# VOIDLIGHT — Deep Space Exploration

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dickynuroctavian/makefun-space-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dickynuroctavian/makefun-space-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

Entry for the [make.fun](https://make.fun) bounty
**"Make the best space exploration game"**
([competition page](https://make.fun/bounty/best-space-exploration-game-20261204-1200)).

## The game

**VOIDLIGHT** — pilot the survey ship **SSV Aurora** across Sector Kepler-442,
a fully original, offline, static browser game (Canvas 2D, no network, no
external assets — all art is drawn in code, all sounds are generated with
WebAudio).

- **Ship:** fly with WASD / arrow keys, click anywhere for autopilot, Space to brake.
- **6 planets to survey:** Aurelia, Kestrel-9, Thalea, Vexhara, Nordlys, Pyralis —
  each with its own resource (Helium-3, Titanium, Xenocrystal, Water Ice).
- **Resources:** hold **E** near a planet to survey it and mine its resource;
  scoop drifting xenocrystals from the asteroid field.
- **Discovery log:** every survey, mine and anomaly is timestamped in the log
  (top-right), plus 2 anomaly sites — the derelict station *Halcyon* and the
  Whisper Signal.
- **Stakes:** fuel drains as you fly, hull takes damage if you crash into a
  planet. Survey all 6 planets to complete the mission.

## How to play

Open `game/index.html` in a desktop browser (Chrome) — double-click it, or:

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000/
```

No build step, no server required, no internet required.

## How it works

`main.ts` (Node 22, standard library only, from the kit starter) copies
`game/` + `screenshots/` to the grader's output directory and writes
`dossier.json` via `buildDossier` from `vendor/makefun-game.ts` (copied
unchanged from the kit).

Run it locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of this game's own code,
taken in headless Firefox (Playwright) at 1280×800 as JPEGs. The `?scene=` query
parameter only selects a starting state that is reachable in normal play
(title / orbit / harvest / complete) so the shots are reproducible.

## Files

- `game/index.html`, `game/style.css`, `game/game.js` — the playable game
- `screenshots/` — 4 real renders of the game (JPEG, 1280×800, each <256 KiB)
- `vendor/makefun-game.ts` — dossier library, copied unchanged from the kit
- `serve.ts` / `shots.json` — kit static server + screenshot presets
- `dossier.md` — design dossier: mechanics, world, source outline (repo doc, not part of grader output)
- `transcripts/` — build-session notes
- `main.ts` — entry program (Node 22, stdlib only)

## License

MIT — see [LICENSE](LICENSE).
