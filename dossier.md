# VOIDLIGHT — Dossier

Entry for make.fun bounty **"Make the best space exploration game"**
(`best-space-exploration-game-20261204-1200`), by dickynuroctavian.
Deadline: 19:00 WIB, Monday 7 December 2026 (12:00 UTC).

## 1. Concept

A complete, original deep-space exploration game that plays offline in a
desktop browser from static files. You are the pilot of the survey ship
**SSV Aurora** in Sector Kepler-442. Six uncharted planets, two anomaly
sites, four resources, one fuel gauge. No copy of any commercial game:
names, art, sounds and mechanics are original; every visual is drawn in
code on a `<canvas>`, every sound is a generated WebAudio bleep.

## 2. How it plays

| Input | Action |
|---|---|
| WASD / Arrow keys | Thrust (ship rotates toward thrust) |
| Click on space | Autopilot — fly to that point |
| Hold E near a planet/site | Survey + mine (progress ring, ~2.2 s) |
| Space | Brake |
| P | Pause · M mute · R restart |

**Loop:** launch → fly to a planet → hold E to survey it and mine its
resource → watch the discovery log fill and the survey bar climb → scoop
drifting xenocrystals on the way → find the two anomaly sites → survey all
6 planets to win. Fuel drains with speed and time; crashing into a planet
damages the hull. Running out of fuel or hull ends the mission (R restarts).

**Win condition:** all 6 planets surveyed. Final screen reports cargo totals.

## 3. The world

World map 2900×1750, camera follows the ship, minimap bottom-right.

Planets (resource in brackets):

1. **Aurelia** — golden gas giant (Helium-3, 42 kg)
2. **Kestrel-9** — rust-red desert world (Titanium, 30 t)
3. **Thalea** — ringed ocean world (Water Ice, 36 t)
4. **Vexhara** — violet crystal world (Xenocrystal, 24 shards)
5. **Nordlys** — frozen aurora world (Water Ice, 28 t)
6. **Pyralis** — pink volcanic ringed world (Helium-3, 38 kg)

Anomaly sites: derelict station **“Halcyon”** (star chart + warning) and
**The Whisper Signal** (a repeating countdown from deep space). Plus 26
drift xenocrystals in the asteroid field, collectable by flying over them.

## 4. HUD / discovery log

- Top-left: ship name, four resource counters (Helium-3, Titanium,
  Xenocrystal, Water Ice), Fuel / Hull / Survey bars, current objective.
- Top-right: timestamped **Discovery Log** (T+mm:ss) — launch, surveys,
  mines, anomalies, crystal scoops — and the control hints.
- Bottom-right: live sector minimap (planets, anomalies, ship).
- Toasts announce each haul; a mission-complete screen summarises cargo.

## 5. Source outline

- `game/index.html` (~2.5 KB) — layout: canvas, HUD panels, title screen,
  win screen, discovery-log list.
- `game/style.css` (~3.8 KB) — dark glass HUD, gold/cyan accent, responsive.
- `game/game.js` (~20 KB, ~600 lines) — everything else:
  - seeded RNG (`mulberry32(442)`) for a reproducible starfield/asteroids;
  - world data: 6 planets, 2 sites, resources, starfield;
  - game state: ship physics (thrust, drag, autopilot, brake), fuel/hull,
    resources, surveyed/mined/siteFound sets, discovery log;
  - input: keyboard + click autopilot; mining progress + collision;
  - rendering: nebula gradients, twinkling stars, gradient planets with
    bands/rings, mining range ring + progress arc, ship with thruster flame,
    minimap, pause overlay;
  - sound: generated WebAudio bleeps (no audio files);
  - `?scene=` presets (title / orbit / harvest / complete) that set a
    starting state reachable in normal play, used only to make the
    screenshots reproducible.
- `main.ts` (Node 22, stdlib only) — copies `game/`, `screenshots/`,
  `dossier.md`, `README.md`, `LICENSE` to `MAKEFUN_OUTPUT_DIR`
  (default `/output`) and fails (exit 1) if `game/index.html` is missing,
  if there are not 3–4 screenshots, or if the HTML references an external URL.

## 6. Screenshots

4 real renders of this game's own code, 1280×800, headless Chromium
(Playwright), in `screenshots/`:

1. `shot-1-title.png` — title screen over the sector.
2. `shot-2-orbit.png` — flying toward Kestrel-9, log open.
3. `shot-3-harvest.png` — mining Kestrel-9 in progress (progress ring, resources rising).
4. `shot-4-complete.png` — mission complete: all 6 surveyed, full log, cargo summary.

## 7. Originality & limits

Original idea, names, art and sounds. No third-party assets, no network
requests at runtime, no copyrighted material. Works from `file://` or any
static server. Known limit: the kit's `vendor/makefun-game.ts` could not be
included — the downloaded kit archive failed an execution-risk check in this
environment and was not extracted (see HANDOFF.md); `main.ts` therefore
copies the game/screenshots/dossier directly instead of going through the
vendor module. The parent agent should extract the kit itself and wire
`vendor/makefun-game.ts` in before submitting if the rules require it.
