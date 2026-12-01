# Kebun Atap — Rooftop Garden

[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/madebyritsu/kebun-atap/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/madebyritsu/kebun-atap/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cozy 2.5D rooftop garden game for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty on [make.fun](https://make.fun). Plant seeds, water the beds, harvest ripe crops — and keep the garden alive across four full seasons on a city rooftop.

## How to play

- **Plant** with the Trowel or Seeds (keys `2` / `4`), **water** with the Watering Can (`1`), **harvest** ripe crops with the Shears (`3`), and shelter a bed from the winter frost with the Cloche (`5`).
- Click a bed to use the selected tool on it. Press `Enter` for the next day, `R` to restart, `M` to mute.
- Crops grow through four stages — Seed, Sprout, Blooming, Ripe. Wet soil grows twice as fast; dry soil half as fast. Rain fills the water barrel and wets every bed for free.
- Seasons turn every 7 days. Each season rewards its own crop: Strawberry in Spring, Tomato and Sunflower in Summer, Pumpkin in Autumn, Frost Kale in Winter. Out-of-season crops freeze in winter unless they sit under a glass cloche.
- Your best harvest is saved in `localStorage`.

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

100% offline, zero dependencies, desktop keyboard + mouse. All art is procedural pixel art drawn on canvas; all sound is synthesized with the Web Audio API.

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  - `config.js` — geometry, season palettes, crop catalogue, tools
  - `random.js` — deterministic seeded RNG
  - `audio.js` — synthesized Web Audio sound effects
  - `state.js` — beds, crops, growth, days, seasons, saving
  - `world.js` — the isometric rooftop: sky, city, slab, deck, beds, gardener
  - `render.js` — 2x upscale + full-resolution HUD (season calendar, water, inventory, hotbar)
  - `input.js` — mouse + keyboard
  - `shots.js` — deterministic screenshot presets (`?shot=spring|summer|autumn|winter`)
  - `main.js` — boot and main loop
- `screenshots/` — four renders of the game's own code, one per season.
- `shots.json` — the screenshot list and their query strings.

## License

MIT — see [LICENSE](LICENSE).
