# saltline-post-flight

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/jackrichies/saltline-post-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/jackrichies/saltline-post-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**SALTLINE POST** — a bright-noon mail flight over a turquoise river delta and
white salt flats. One giant coral-red mail plane, **14 named islands**,
**7 letter-rings**, **9 ballast bags**, **3 sorties**, and **Runway 27** to
come home to.

## The ballast ledger

Your plane carries 9 sandbags, and the ledger on the left of the screen keeps
count. Press **B** (or click **DROP**) and a bag falls — permanently, for the
whole sortie. Every bag gone lowers your stall speed and adds climb, so the
high rings get easier; but it also adds crosswind drift and landing wobble,
so the light plane that climbed so sweetly arrives at Runway 27 drifting
sideways. There is no way to take a drop back. Spend the ledger well.

## Fly it

Open `game/index.html` in a desktop browser — static files, no network, no
build step. Or serve the folder with any static HTTP server.

- **Sorties:** 1 Calm Delivery · 2 Shear Crossing (4 wind-shear columns) ·
  3 Heavy-Fuel Long Leg (high rings, thin fuel)
- **Controls:** arrow keys / A D turn and pitch · W/S throttle · B drop
  ballast · C cockpit view · mouse steers · P pause · R restart · M mute
- **The job:** fly the 7 letter-rings in order (the rack and bearing arrow
  keep you honest), mind fuel burn, hull scrapes on ring rims and treetops,
  then land gently on the centreline of Runway 27 for a graded delivery
  ledger — letters, centreline, touchdown, ballast kept, fuel and hull left.

Chase view and cockpit view (lit round gauges, artificial horizon), a delta
chart with all 14 islands, wind-shear warnings, stall behaviour, and
synthesised engine/chime/thunk audio on first click or keypress.

## Structure

`game/src/` splits one job per file: `world-data.js` (the seeded delta),
`missions.js` (3 sorties), `flight-model.js` (throttle, stall, fuel, hull,
ballast, landing grade — no DOM), `terrain-render.js`, `aircraft-render.js`,
`hud-instruments.js`, `screens.js`, `input-controls.js`, `audio-synth.js`,
`main.js` (loop, particles, staged screenshot states).

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
