# Neon Strikers — Pocket Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xufan06/neon-strikers-soccer-game-makefun/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xufan06/neon-strikers-soccer-game-makefun/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original five-a-side arcade football game for the make.fun bounty
**“Make the best soccer game”** — see the bounty page:
https://make.fun/bounty/best-soccer-game-20261207-1600

The cyan Neon Strikers host rose-shirted Rose City at the floodlit Pocket
Dome, in front of a dot-matrix crowd. Pick a difficulty and a match length,
then play the whole side: the game auto-switches you to the teammate
nearest the ball (gold ring), or switch by hand. Dribble with real ball
physics, charge a shot, thread a pass to the best-placed teammate, sprint,
and slide-tackle to win it back. Rose City hold a formation that leans
towards the ball, press the carrier, pass under pressure and shoot from
range; both goalkeepers track the ball, rush loose balls in the box and
parry hard shots. Goals bring confetti, a screen shake and a commentary
line; the side that conceded restarts from the centre. At full time the
game shows the result with shots and possession stats, and offers a
rematch. Every sound — kicks, tackles, whistles, the goal arpeggio — is
synthesised with WebAudio; there are no audio files and no network
requests anywhere.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` from any static server. The game is plain static
files under `game/` and makes no network requests.

- **W A S D / arrow keys** — move
- **SHIFT** — sprint
- **SPACE** — hold to charge a shot, release to shoot; tap to slide-tackle when defending
- **J** — pass to the best-placed teammate
- **K** — switch controlled player
- **P** — pause · **R** — rematch at full time · **M** — main menu

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output and writes `dossier.json` with the vendored library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/config.js` — pitch geometry, teams, difficulties, formations, commentary
- `game/src/world.js` — squads, formation slots, the ball, kick-off resets
- `game/src/main.js` — the match: human control, team AI, keepers, goals, the clock
- `game/src/render.js` — canvas drawing: pitch, crowd, HUD, menu and end screens
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, generated WebAudio sounds
- `game/src/shots.js` — deterministic `?shot=menu|play|goal|end` scenes used to take the screenshots
- `screenshots/` — real renders of the game, taken from its `?shot=` scenes

## License

MIT — see `LICENSE`.
