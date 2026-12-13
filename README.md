# best-fishing-game-entry

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/GBNK619/best-fishing-game-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/GBNK619/best-fishing-game-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Tideledger — 18 species, 4 spots, 3 baits, one dawn-to-dusk day, every cast counted

A complete original fishing game in vanilla HTML/CSS/JavaScript. One day, fourteen
casts, dawn to dusk: pick a spot and bait, charge the cast, land in the gold ring,
wait for the splash, hook on the **!**, then fight the line-tension minigame without
snapping it. Every catch is weighed, valued, and written into the collection log.

## Features

- **18 fish species** across common / uncommon / rare / legendary tiers, each with its
  own colors, pattern (stripes, spots, bands, fins), weight range, coin value, and
  preferred spot, bait, and depth — from Silver Minnow to the Dusk Leviathan.
- **4 fishing spots**: Reed Shallows, Stone Pier, Mangrove Shade, and the Deep
  Channel (locked until you log 6 species or hold 150 coins).
- **3 baits** with stock counts: Bread Crumb, River Shrimp, and the rare-boosting
  Glow Lure. Buy more in the shop; sell your basket; upgrade your line twice.
- **Cast mechanics**: aim with mouse or arrow keys, hold to charge the power meter,
  release to throw. Landing in the dashed gold ring boosts rare fish.
- **Bite timing**: press too early and you scare it; too late and it slips the hook.
- **Reel fight**: hold to reel, release to ease tension. Fish surge with a warning;
  full tension held too long snaps the line.
- **Counted HUD, always visible**: casts left, fish caught, total kg, coins, and
  species logged out of 18. The sky, sun, and water shift dawn → noon → golden → dusk.
- **Collection log** with per-species count and best weight; uncaught species show
  as `???` with a hint of where to try.
- **Dusk summary** with grade (S/A/B/C), totals, best fish, and the full species grid.
- Synthesized WebAudio sound (cast, splash, bite, reel, catch) — no audio files.
- Seeded RNG (mulberry32): the seed is shown on screen, `?seed=N` replays a day.

## How to play

| Input | Action |
|---|---|
| `1`–`4` / click | Choose fishing spot |
| `Q` `W` `E` / click | Choose bait |
| Mouse / `←` `→` `↑` `↓` | Aim the cast |
| Hold `Space` / mouse, release | Charge power, then cast |
| `Space` / click on `!` | Hook the fish |
| Hold / release `Space` or mouse | Reel in / ease tension |
| `H` | Help overlay |
| `M` | Mute |
| `R` | Restart the day |

You get 14 casts. Sell fish from the basket to fund better bait and a stronger
line, and try to fill all 18 log entries before dusk.

## How to run

No build step and no dependencies. Open `game/index.html` in any modern browser
(it works from `file://`), or serve the folder with any static file server.
The design is a fixed 1280×800 stage that scales to fit the window, fully offline.

## Screenshot poses

Deterministic states for screenshots, each holding its exact frame:

- `game/index.html?shot=start&seed=7` — dawn cover: leaping Golden Koi, counted HUD, log
- `game/index.html?shot=play&seed=7` — noon reel fight, tension in the red, surge warning
- `game/index.html?shot=return&seed=7` — golden-hour legendary catch card
- `game/index.html?shot=end&seed=7` — dusk summary, grade, and species grid

## Tech

Vanilla JavaScript with classic scripts (no modules, so `file://` works):
`game/src/data.js` (species/spots/baits), `game/src/audio.js` (WebAudio synth),
`game/src/render.js` (canvas scene and fish drawing), `game/src/main.js`
(state, input, loop, poses, panels). No external assets of any kind — every
fish, reed, and ripple is drawn in code. MIT licensed; see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=7f0qee22&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
