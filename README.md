[![Lumen Rooftop](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/nemesisbug/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/nemesisbug/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Lumen Rooftop — a moonlit rooftop garden

A complete, original gardening game that runs offline in a desktop browser
from static files under `game/`. You are Wren, keeper of the Seed Library,
tending a rooftop garden above a sleeping city by moonlight.

## How to play

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No network requests, no build step.

- **Plant** — click a seed packet in the Seed Library, then click a bed.
  Six crops ripen on different schedules: Moonradish (2 nights) up to
  Glowmelon (7 nights). Cloudbeans regrow after picking.
- **Water** — the watering can (key `2`) keeps the soil damp. Soil moisture
  carries between nights; two dry nights in a row wilts a plant.
- **Harvest** — the basket (key `3`) picks READY crops for coins.
- **End the Night** — `Space` advances to the next night; crops grow
  overnight, faster under a full moon.
- **The season** — 28 nights in the Moon of First Rain. Day 14 is the Moon
  Festival: Starberries pay double and growth doubles. Weather matters:
  drizzle waters the beds for free, wind dries them fast.
- **Goals** — the Seed Library sets four goals (first harvest, Festival
  starberries, season earnings, a full 24-plot bed), each paying coins.

The real choice: plant a quick Moonradish for cash now, or hold the bed for
a Starberry that pays double at the Festival? Water carries between days,
so a thirsty bed tonight is a wilted plant tomorrow.

## Layout

- `game/index.html` — the page (one canvas, no external files)
- `game/src/config.js` — crops, season, weather, goals (all the tuning)
- `game/src/rng.js` — deterministic seeded random (replayable gardens)
- `game/src/state.js` — the garden: plots, seeds, water, days, coins, goals
- `game/src/render.js` — everything drawn: sky, beds, crops, panels, calendar
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — sounds synthesized with Web Audio (no audio files)
- `game/src/shots.js` — the four screenshot scenes (real rules, scripted play)
- `game/src/main.js` — bootstrap and game loop
- `main.ts` — the hand-in program (writes `dossier.json` via `vendor/makefun-game.ts`)
- `screenshots/` — four real renders of the game's own code in a browser

## Screenshots

The cover (`1-cover.jpg`) is Night 13, the eve of the Moon Festival: beds
at every growth stage, the watering can in hand, seed and harvest
inventories, and the season calendar on screen. `2-plant.jpg` is the first
sowing, `3-harvest.jpg` a full basket on Night 16, `4-festival.jpg` the
full-moon Festival itself.

## Why moonlight

Most garden games are sunny allotments. This one is a rooftop after dark:
the moon is the calendar (new to full across the 28 nights), the Festival
is the season's hinge, and the light is lanterns and glowing fruit. The
palette is indigo and brass; the crops are invented (Moonradish, Starberry,
Glowmelon) so nothing copies a commercial game.
