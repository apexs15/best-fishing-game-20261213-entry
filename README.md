# Aurora Sky Angler

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/apexs15/best-fishing-game-20261213-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/apexs15/best-fishing-game-20261213-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty **Make the best fishing game**:
https://make.fun/bounty/best-fishing-game-20261213-1200

You fish a sea of **cloudwater** from the deck of a little airship, under
four different skies. **24 sky species** swim at three depths — puff minnows
and sky koi near the foam, aurora tetras and moon mantas in the mid-water,
storm eels, cloud whales and the legendary Aurora Dragonfish in the deep.
Every sixth catch, the **Sky Leviathan** takes the lure for a three-phase
tension fight.

## How it plays

- **Aim + cast** — mouse aims, hold click/Space to charge the cast, release
  in the gold band for a far cast that favours heavy fish.
- **Pick a depth** — W/S or 1/2/3 sinks the lure through shallow, mid and
  deep bands; species, sky and depth all change what bites.
- **Hook the bite** — click/Space inside the bite window.
- **Read the tension** — hold to reel, release to slacken, and keep the
  marker in the green SAFE zone: over-tension snaps the line, slack lets
  the fish escape. Rarer fish surge harder and narrow the zone.
- **Catch, count, spend** — every catch lands on a card (species, weight,
  rarity, coins, combo) and in the day log. Coins buy **rods** (wider safe
  zone, faster reel), **lures** (rarer species) and **bait** (faster bites,
  wider hook window) in the sky harbour shop, and fill the 24-species
  journal.

## Modes and skies

- **Endless Drift** — fish, collect, fight the Leviathan; weather shifts
  the sky as you play.
- **90s Blitz** — ninety seconds, double coins, combo pays.
- **Contract Run** — finish three harbour contracts (rare catches, total
  weight, sky tour, deep diver, combo captain…).

Skies (Q/E to switch): **Dawn Clouds**, **Aurora Night**, **Storm Reef**
(lightning stirs the deep ones) and **Sunset Stratosphere** — each with its
own species table, palette and mood.

Controls: mouse + keyboard, touch works too. P pause, B shop, J journal,
H help, M mute. Progress (coins, gear, journal, best day) saves locally.
All art is canvas-drawn and every sound is synthesized with WebAudio —
no assets, no network, no build step.

## Run it

Serve the game folder with any static server, for example:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` to `out/` and writes
`out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/main.js` — game loop, input, state machine
- `game/render.js` — screens and HUD painting
- `game/art.js` — skies, cloudwater sea, airship, angler, fish painters
- `game/species.js` — 24 species, 4 skies, gear, contracts, modes
- `game/engine.js` — pure rules: species rolls, tension fight, shop, contracts
- `game/audio.js` — synthesized WebAudio sounds
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit dossier library
- `screenshots/` — real renders of the game

## License

MIT — see [LICENSE](LICENSE).
