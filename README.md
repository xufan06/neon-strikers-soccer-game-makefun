# ⚽ Neon Strikers — Pocket Cup

**A five-a-side arcade football game that runs entirely in your browser.**
No installs, no downloads, no network requests — just you, the cyan Neon
Strikers, and Rose City under the floodlights of the Pocket Dome.

### ▶️ [Play online now](https://xufan06.github.io/neon-strikers-soccer-game-makefun/game/)

![Match in play](screenshots/2-play.jpg)

Pick a difficulty and a match length, then play the whole side: the game
auto-switches you to the teammate nearest the ball (gold ring), or switch
by hand. Dribble with real ball physics, charge up a shot, thread a pass
to the best-placed teammate, sprint down the flank, and slide-tackle to
win it back.

Rose City are no pushovers — they hold a formation that leans towards the
ball, press the carrier, pass under pressure and shoot from range. Both
goalkeepers track the ball, rush loose balls in the box and parry hard
shots.

![GOAL!](screenshots/3-goal.jpg)

Goals bring confetti, a screen shake and a commentary line; the side that
conceded restarts from the centre. At full time you get the result with
shots and possession stats — and a rematch button. Every sound (kicks,
tackles, whistles, the goal arpeggio) is synthesised live with WebAudio;
there are no audio files.

## ▶️ Play

Play online: https://xufan06.github.io/neon-strikers-soccer-game-makefun/game/

Or run it locally:

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve the `game/` folder with any static server, or open
`game/index.html` directly. The game is plain static files and makes no
network requests, so it works fully offline.

## 🎮 Controls

| Key | Action |
| --- | --- |
| **W A S D** / arrow keys | Move |
| **SHIFT** | Sprint |
| **SPACE** (hold) | Charge a shot, release to shoot |
| **SPACE** (tap, defending) | Slide-tackle |
| **J** | Pass to the best-placed teammate |
| **K** | Switch controlled player |
| **P** | Pause |
| **R** | Rematch at full time |
| **M** | Main menu |

## ✨ Features

- **Full 5v5 matches** — difficulty and match-length options, kick-off
  resets, full-time stats and rematches
- **Team AI** — formation play that shifts with the ball, pressing,
  passing under pressure, long-range shots
- **Goalkeepers that actually keep goal** — ball tracking, rushing loose
  balls, parrying power shots
- **Ball physics** — dribbling, charged shots, deflections
- **Matchday atmosphere** — dot-matrix crowd, live commentary lines,
  confetti and screen shake on goals
- **Synthesised sound** — every effect generated with WebAudio, zero
  audio assets
- **Zero dependencies** — plain HTML/CSS/JavaScript under `game/`,
  fully offline

## 🗂️ Project layout

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/config.js` — pitch geometry, teams, difficulties, formations, commentary
- `game/src/world.js` — squads, formation slots, the ball, kick-off resets
- `game/src/main.js` — the match: human control, team AI, keepers, goals, the clock
- `game/src/render.js` — canvas drawing: pitch, crowd, HUD, menu and end screens
- `game/src/input.js`, `game/src/audio.js` — keyboard input, generated WebAudio sounds
- `game/src/shots.js` — deterministic `?shot=menu|play|goal|end` scenes used for screenshots
- `screenshots/` — real renders of the game
- `serve.ts` — tiny static server for local play

## 📄 License

MIT — see `LICENSE`.

---

*Originally built for a make.fun game bounty; now maintained as a
standalone browser game. If you enjoyed a match, a ⭐ helps other
players find it.*
