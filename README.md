# Pebble & Lantern — Curling Nights

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/WQLMr/curling-lantern-1229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/WQLMr/curling-lantern-1229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling game for a desktop browser: a lantern-lit sheet seen from
above, Ember (orange) against Aurora (teal), eight stones each per end,
hammer, sweeping with a visible brush trail, and a skip who reads the house.

## Play

Serve the folder statically and open `game/index.html`, or from the repo root:

```sh
node serve.ts        # then open http://localhost:8080
```

No network requests, no assets, no build step. Sound is synthesized.

## Controls

- **Mouse / ← →** — aim (the dotted line predicts the curl; the ghost ring is
  where the stone would rest)
- **Hold SPACE or mouse, release** — charge power and throw. Power sweeps up
  and eases back down, so timing the release is the skill. ↑ / ↓ presets power.
- **Q / E or mouse wheel** — set the curl (spin) before throwing
- **Hold SPACE or mouse while sliding** — sweep: the stone runs farther and
  curls less, while the brush leaves a polished trail in the ice. Watch the
  stamina meter.
- **1 / 2 / 3 / 4** on the title screen — Club AI, Pro AI, two players, ends
- **H** help · **P** pause · **M** mute · **R** restart

## Rules as implemented

- Teams alternate throwing 8 stones each; the team without the hammer opens.
- Only the team with the stone closest to the button scores — one point per
  stone closer than the opponent's best. Gold-ringed stones are counting.
- Score and you hand over the hammer; blank the end and you keep it.
- A stone stopping short of the far hog line (without touching another) is
  removed; stones through the back or off the sides are out.
- Tied after the last end? An extra end decides it.
- Physics: ice friction, late-biting curl, granite collisions with spin
  transfer, and sweeping that cuts drag and curl.

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`)
  - `config.js` tuning and palette · `world.js` rules, physics and the AI skip
  - `render.js` all drawing · `main.js` input, sound, loop · `shots.js`
    screenshot scenes (`?shot=action|aim|score|title`)
- `main.ts` — hands the game and screenshots in as a dossier (Node 22)
- `vendor/makefun-game.ts` — copied from the kit unchanged
- `screenshots/` — real renders of the game's own code

MIT licensed; original art, names and sound.
