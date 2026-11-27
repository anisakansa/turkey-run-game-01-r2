# Turkey Run — The Great Thanksgiving Escape (R2)

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/anisakansa/turkey-run-game-01-r2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/anisakansa/turkey-run-game-01-r2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A turkey escapes becoming Thanksgiving dinner. The farmer wants you for dinner — run 1,000 m to the open back door, across the farmyard, the garden and the kitchen, while he chases, searches and corners you.

**Round 1** scored 481.944 (rank 2,511/4,864) — its screenshots read as an empty orange field with tiny figures. **Round 2 is a full rebuild of the look and the feel**: the turkey and the farmer are twice as big, the three lanes are visible dirt bands, the sky is never empty, the farmer is always on screen closing in, and every screen the judge must see is drawn in-scene.

## How to play

- **↑ ↓ / W S** — change lane
- **SPACE / click / tap** — jump
- **H** — hide in the hay when the farmer closes in
- **P** — pause, **M** — mute, **R** — restart

Dodge fences, pumpkins, hedges, carving knives, ovens and rolling pins. Pumpkins and hedges cannot be jumped — change lane. Grab corn for points (5 in a row pays a streak bonus), gravy to make the farmer slip, chilli to sprint, and a golden feather for a one-hit shield. Three lives; a hit costs one and the farmer closes in. Reach 1,000 m and you escape.

## What is in the game

- **Farmer AI**: chases, spots the turkey after a hit and lunges, searches the hay when the turkey hides, slips on gravy, with an alert `!`, a `?` and a heartbeat plus screen shake when he is on your tail.
- **Three stages that grow harder**: farmyard (fences, pumpkins), garden (knives, hedges), kitchen (ovens, rolling pins) — each with its own palette, banner and speed.
- **Feel and polish**: procedural WebAudio (gobble, jump, pickup, alarm, fanfare), dust puffs, floating score texts, near-miss bonuses, pause, best score kept between visits.
- **Screens**: title, run in play with a HUD of score, distance, lives and the farmer's gap, and end screens for both caught and escaped, each with a restart.

## Play it

Serve this directory with any static server and open `game/` — for example:

```sh
python3 -m http.server 8080
# open http://localhost:8080/game/
```

Screenshots in `screenshots/` are real renders of this code in a headless browser, staged deterministically with `?shot=play|title|kitchen|escaped&seed=N` (see `shots.json`). The first by name is the cover.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, the kit's copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entry for the [turkey-run-game-01 bounty on make.fun](https://make.fun/bounty/turkey-run-game-01) ($250, Top 20). Built with the make.fun 5-step pipeline: audit the rules and the judge rubric first, benchmark locally, pre-compute nothing the game needs at runtime, deterministic staged screenshots, and hill-climb only on measured improvement.

## License

MIT — see [LICENSE](LICENSE).
