// Deterministic screenshot scenes. Loading the game with
// ?shot=menu|play|goal|end&seed=N poses a fixed scene and draws exactly
// one frame, so the screenshots in the hand-in are real renders of this
// code that anyone can reproduce — no live play, no randomness between
// runs (the pose uses its own seeded source).

import { PITCH, TEAM } from './config.js';
import { resetKickoff, slotPos } from './world.js';
import { mulberry32 } from './random.js';

function place(p, x, y, face) {
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  if (face) p.face = face;
}

function scatterToSlots(state, rng, spread) {
  for (const p of state.squads.all) {
    const home = slotPos(p.side, p.slot, state.ball.x);
    place(
      p,
      home.x + (rng() - 0.5) * spread,
      home.y + (rng() - 0.5) * spread * 0.7,
      TEAM[p.side].dir,
    );
  }
}

export function applyShotScene(state, name, seed) {
  const rng = mulberry32(seed * 7919 + 13);
  resetKickoff(state.squads, state.ball, 'home');
  state.difficultyIdx = 1;
  state.lengthIdx = 1;

  if (name === 'menu') {
    state.mode = 'menu';
    state.ball.x = PITCH.x + PITCH.w / 2;
    state.ball.y = PITCH.y + PITCH.h / 2;
    scatterToSlots(state, rng, 60);
    return;
  }

  if (name === 'play') {
    state.mode = 'play';
    state.timeLeft = 97;
    state.score = { home: 1, away: 0 };
    state.stats = { homeShots: 4, awayShots: 2, homePoss: 65, awayPoss: 41 };
    state.ticker = 'Neon probing down the flanks…';
    // A home attack in full flow: the forward carries the ball at the box,
    // the midfielder backs him up, rose defenders close in.
    const fw = state.squads.home.find((p) => p.role === 'FW');
    const mf = state.squads.home.find((p) => p.role === 'MF');
    place(fw, PITCH.x + PITCH.w * 0.78, PITCH.y + PITCH.h * 0.44, 1);
    place(mf, PITCH.x + PITCH.w * 0.58, PITCH.y + PITCH.h * 0.58, 1);
    scatterToSlots(state, rng, 90);
    place(fw, PITCH.x + PITCH.w * 0.78, PITCH.y + PITCH.h * 0.44, 1);
    place(mf, PITCH.x + PITCH.w * 0.58, PITCH.y + PITCH.h * 0.58, 1);
    state.ball.owner = fw;
    fw.hasBall = true;
    state.ball.x = fw.x + 17;
    state.ball.y = fw.y + 6;
    state.controlled = fw;
    state.charge = 0.55;
    return;
  }

  if (name === 'goal') {
    state.mode = 'goal';
    state.timeLeft = 74;
    state.score = { home: 2, away: 1 };
    state.stats = { homeShots: 6, awayShots: 3, homePoss: 88, awayPoss: 55 };
    state.dualScorer = 'home';
    state.ticker = 'GOAL! The Strikers light up the dome!';
    scatterToSlots(state, rng, 150);
    state.ball.owner = null;
    state.ball.x = PITCH.x + PITCH.w - 6;
    state.ball.y = PITCH.y + PITCH.h / 2 + 18;
    const colors = ['#19d3e6', '#ff5d7e', '#ffd94d', '#ffffff'];
    state.confetti = [];
    for (let i = 0; i < 130; i += 1) {
      state.confetti.push({
        x: rng() * 1280,
        y: rng() * 620,
        vy: 0,
        color: colors[Math.floor(rng() * colors.length)],
      });
    }
    return;
  }

  // 'end': the full-time screen over the settled pitch.
  state.mode = 'fulltime';
  state.timeLeft = 0;
  state.score = { home: 2, away: 1 };
  state.stats = { homeShots: 7, awayShots: 4, homePoss: 112, awayPoss: 78 };
  state.ticker = 'The whistle blows — that is full time!';
  scatterToSlots(state, rng, 120);
  state.ball.owner = null;
  state.ball.x = PITCH.x + PITCH.w / 2;
  state.ball.y = PITCH.y + PITCH.h / 2;
}
