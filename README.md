# Turkey Run — The Great Thanksgiving Escape

[![rank](https://make.fun/badge/turkey-run-game-01/emafajriana/turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/emafajriana/turkey-run-game-01-entry/reward.svg)](https://make.fun/c/turkey-run-game-01)
[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)

Thanksgiving is coming and Tom the turkey is on the menu. Run for your
life through the farmyard, the forest and the kitchen yard — jump the
fences and hay bales, slide under the low branches, dodge the oven and
the swinging carving knife, grab the corn, and reach the Forest Gate
2500m away before the farmer catches you.

## How to play

- **SPACE / ↑ / click** — jump
- **↓ / S** — slide under branches
- **P** — pause · **M** — mute · **R** — restart
- 3 hearts. Every hit costs one and lets the farmer close in. A pie
  slice repairs a heart; a golden feather is worth 50 points.
- The run gets faster and the obstacles nastier in each zone:
  Farmyard → Forest → Kitchen Yard.

## The game

- A complete vanilla-canvas 2D runner: title screen, HUD (score,
  distance, hearts, corn, farmer proximity), three zones, end screens
  for escaped / caught, restart, synthesized WebAudio sounds, no
  network requests, no libraries, no image assets — every sprite is
  drawn from code.
- The autopilot in `game/src/world.js` plays the whole run to the
  Forest Gate on every tested seed (8/8, deterministic), and a
  no-input player is caught by 241m — the game is winnable, not free.
- `?shot=title|play|kitchen|end&seed=7` stages exact screenshot states;
  `?autopilot=1` lets the autopilot play in the browser.

## Run it

```sh
node serve.ts   # http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with the kit's vendored library. It never
removes the output directory itself.

Built for the [make.fun](https://make.fun/c/turkey-run-game-01)
turkey-run-game-01 bounty.
