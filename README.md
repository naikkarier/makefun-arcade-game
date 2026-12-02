# Neon Shardfall

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/naikkarier/makefun-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/naikkarier/makefun-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

A neon arena arcade game for the make.fun bounty "Make the best arcade game". One rule, learned in ten seconds: gather every cyan shard in the wave while red hunters, magenta spinners and orange dashers try to touch you. Scoring pays for risk: skim past a hunter for a near-miss bonus, grab a shard beside danger for a risk bonus, and chain both to raise the score multiplier up to x5. Each wave adds more hunters, faster patterns and new hunter types. Three lives, instant restart, and every death names the hunter that caught you.

## Play

Open `game/index.html` in a desktop browser, or run `node serve.ts` and open http://localhost:8080.

- WASD or arrow keys: move (the ship answers in the same frame)
- Mouse: hold to steer toward the pointer
- Space or Shift: dash, with a short cooldown shown on the HUD
- P: pause, M: mute the synth sound effects
- R or Enter: instant restart after game over

## How it is built

Vanilla JavaScript on canvas, no libraries, no network requests, no audio files. All sound effects are small WebAudio synths. The source is split into files with one job each under `game/src/`: `config.js` (arena size, speeds, scoring values), `random.js` (seeded random for repeatable waves), `input.js` (keyboard and mouse, same-frame answers), `audio.js` (synth effects), `waves.js` (wave patterns and hunter counts per wave), `entities.js` (player, shards, hunters, particles), `scoring.js` (near-miss and risk bonuses, multiplier), `render.js` (drawing, HUD with score, lives and wave, game over screen), `shots.js` (staged scenes for screenshots), `game.js` (state machine and main loop), `main.js` (boot).

## Hand in

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See LICENSE.
