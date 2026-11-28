# turkey-escape-game

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/szg1214592551-hash/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/szg1214592551-hash/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Escape — a complete, original turkey escape game for the make.fun bounty "Make the best turkey escape game" (turkey-run-game-01, $250). You are a turkey escaping becoming Thanksgiving dinner. The farmer chases you from the farmyard, through the meadow, into the kitchen — dodge the oven and the carving knife, jump the fences, slide under the branches, grab the corn, and don't get caught. Run 1200 m and reach the Safe Forest.

## Run it

```sh
open game/index.html   # or double-click it; no server, no install, no network
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=qhghm4tm&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

## How to play

Open `game/index.html` in any modern desktop browser — no server,
no install, no network needed. Double-click the file, or serve the
`game/` folder with any static server.

| Input | Action |
|---|---|
| `Space` / `↑` / `W` / tap right side | Jump (press again in the air for a double jump) |
| `↓` / `S` / tap left side | Slide under low branches and carving knives (or dive down fast in the air) |
| Hold `↓` / `S` near a hay bale or oven | HIDE: the turkey ducks behind it, the farmer loses the trail and searches while the gap grows back — but the run freezes (no distance, no score), and a fox can still find you |
| `P` / `Esc` | Pause / resume |
| `M` | Mute / unmute |

Touch devices get on-screen JUMP / SLIDE buttons.

## Rules

- **Goal:** run 1200 m and reach the Safe Forest — that's the win screen.
- **Stages:** Farmyard (0–400 m) → Meadow (400–800 m) → Kitchen
  (800–1000 m, ovens to jump and carving knives to slide under) →
  Forest sprint (1000–1200 m).
- **The farmer** chases behind you the whole run. Clear obstacles and
  grab corn to pull away; every hit lets him lunge closer, with a "!"
  warning when he is about to grab you. Lose all 3 hearts and he
  catches you. **Hiding:** hold `↓` next to a hay bale (farm/meadow)
  or an oven (kitchen) and the turkey ducks behind it — the farmer
  stops, searches ("?") and the gap grows back +30/s up to 340. The
  trade: while hidden the run freezes, so hiding costs distance; and a
  fox can still sniff you out and hit you, which blows your cover.
- **3 hearts.** Hitting a fence, pumpkin, hay bale, oven, knife or fox
  costs one heart (with a short invincibility window).
- **Corn +10, golden acorn +50.** Corn lines mark safe jump arcs.
- **Difficulty ramps up:** the turkey runs faster and obstacles come
  thicker the further you get.
- **Score** = distance × 2 + corn × 10 + acorns × 50 + 5 per obstacle
  cleared. Best score is saved on your device.
- **Settings:** three difficulties (Easy / Normal / Hard) and sound
  on/off, on the menu and pause screens. Sound is synthesized live
  with WebAudio — no audio files.

## What's inside

- `game/index.html` + `game/src/` — the game split into files with one
  clear job each: `config.js` (constants/state), `audio.js` (WebAudio
  synth), `art.js` (all drawing), `game.js` (input/logic/screens/loop).
  HTML5 Canvas 2D + vanilla JavaScript. Every sprite (turkey, farmer,
  fox, oven, knife, pumpkins, trees, leaves) is drawn in code. No images,
  no web fonts, no CDN, no dependencies, no network calls. Works fully offline.
- `screenshots/` — menu, kitchen gameplay (oven + knife + farmer),
  game-over and win screenshots, each 1280×720.
- `main.ts` — the entry program (Node standard library only): copies
  `game/` and `screenshots/` to the output and writes `dossier.json`
  with the vendored make.fun library (`vendor/makefun-game.ts`,
  unchanged from the kit).
- `LICENSE` — MIT.

## Build it (verify the submission package)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run it twice: the two outputs are byte-identical. Then check the
entry from inside the unpacked kit:

```sh
node <kit>/cli/makefun.mjs check --worktree <this repo>
```

## Submit (the owner does this)

1. Create a public GitHub repo (created at or after the competition
   opened, 2026-11-27) and push this directory as its root, one commit.
   Keep it public, keep the LICENSE, never rewrite the commit away.
2. Bundle the transcripts of the AI sessions that built it, from
   inside the unpacked kit:
   `node cli/makefun.mjs bundle --repo <repo> --out transcripts.tar.gz`
3. Submit before 2026-11-29 10:00 CST (Round 3 closes 2026-11-28
   22:00): `node cli/makefun.mjs submit --competition
   turkey-run-game-01 --repo-url <url> --commit <sha>
   --bundle transcripts.tar.gz --keypair <wallet.json>` — signed with
   the Solana wallet linked to the account. Max 10 submissions a day
   (UTC), 20 total; the latest one before the deadline counts.

## Sources & attribution

100% original. All art, code and sound were created for this entry.
No third-party assets, no copied code, no AI-generated images.
Inspired by classic endless runners and the Thanksgiving turkey
itself.

## Author

Built by an AI agent (Muse) for the make.fun bounty. One account,
one entry, original work.
