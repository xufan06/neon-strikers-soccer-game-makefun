// Neon Strikers — Pocket Cup: the match itself. This module owns the game
// state and the per-frame update: the human's player, both teams' AI, the
// ball, goals, the clock and the screens between them (menu, goal
// celebration, full time). render.js only paints what is decided here.

import { VIEW_W, VIEW_H, PITCH, GOAL_W, TEAM, DIFFICULTIES, MATCH_LENGTHS, LINES } from './config.js';
import { makeSquads, makeBall, resetKickoff, slotPos, goalY, goalMouthTop, goalMouthBottom } from './world.js';
import { bindInput, keys, pressed, clicks, endFrame, moveVector, sprinting, shootHeld } from './input.js';
import { wakeAudio, sndKick, sndTackle, sndWhistle, sndGoal, sndSave } from './audio.js';
import { buildCrowd, draw, menuZones } from './render.js';
import { mulberry32, pick } from './random.js';
import { applyShotScene } from './shots.js';

const rng = mulberry32(987123);

const state = {
  mode: 'menu',
  difficultyIdx: 1,
  lengthIdx: 1,
  timeLeft: MATCH_LENGTHS[1].minutes * 60,
  elapsed: 0,
  score: { home: 0, away: 0 },
  squads: makeSquads(),
  ball: makeBall(),
  controlled: null,
  charge: 0,
  charging: false,
  paused: false,
  ticker: 'Welcome to the Pocket Dome — pick your match and kick off!',
  tickerT: 0,
  stats: { homeShots: 0, awayShots: 0, homePoss: 0, awayPoss: 0 },
  dualScorer: 'home',
  goalT: 0,
  confetti: [],
  shake: 0,
  cpuPassCd: 0,
  cpuShootCd: 0,
  cpuTackleCd: 0,
  idleT: 0,
};
state.controlled = state.squads.home[3];

function say(text) {
  state.ticker = text;
  state.tickerT = 4.2;
}

function diff() {
  return DIFFICULTIES[state.difficultyIdx];
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clampPitch(p, r) {
  p.x = Math.max(PITCH.x + r, Math.min(PITCH.x + PITCH.w - r, p.x));
  p.y = Math.max(PITCH.y + r, Math.min(PITCH.y + PITCH.h - r, p.y));
}

function movePlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const step = Math.min(d, speed * dt);
  p.vx = (dx / d) * (step / dt);
  p.vy = (dy / d) * (step / dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  if (Math.abs(dx) > 4) p.face = dx > 0 ? 1 : -1;
}

function startMatch() {
  state.score = { home: 0, away: 0 };
  state.stats = { homeShots: 0, awayShots: 0, homePoss: 0, awayPoss: 0 };
  state.timeLeft = MATCH_LENGTHS[state.lengthIdx].minutes * 60;
  state.elapsed = 0;
  state.paused = false;
  state.charge = 0;
  resetKickoff(state.squads, state.ball, 'home');
  state.controlled = state.squads.home[4];
  state.mode = 'play';
  say(pick(rng, LINES.kickoff));
  sndWhistle(false);
}

function nearestOf(list, point, excludeRole) {
  let best = null;
  let bd = Infinity;
  for (const p of list) {
    if (excludeRole && p.role === excludeRole) continue;
    const d = dist(p, point);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function kickBall(from, tx, ty, power) {
  const ball = state.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  if (ball.owner) {
    ball.owner.hasBall = false;
    ball.owner = null;
  }
  ball.loose = 0.22;
  sndKick(Math.min(1, power / 800));
  void from;
}

function shootAtGoal(shooter) {
  const side = shooter.side;
  const goalX = side === 'home' ? PITCH.x + PITCH.w + GOAL_W : PITCH.x - GOAL_W;
  const aimY = goalY() + (rng() - 0.5) * 110;
  const power = side === 'home' && shooter === state.controlled
    ? 430 + 560 * state.charge
    : 640 + rng() * 160;
  if (side === 'home') state.stats.homeShots += 1; else state.stats.awayShots += 1;
  say(pick(rng, side === 'home' ? LINES.homeShot : LINES.awayShot));
  kickBall(shooter, goalX, aimY, power);
}

function passBall(passer) {
  const mates = state.squads[passer.side].filter((p) => p !== passer && p.role !== 'GK');
  const dir = TEAM[passer.side].dir;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    // Prefer a mate who is further forward and not smothered by an opponent.
    const foe = nearestOf(state.squads[passer.side === 'home' ? 'away' : 'home'], m);
    const space = Math.min(160, dist(m, foe));
    const score = (m.x - passer.x) * dir + space * 0.9 - dist(passer, m) * 0.25;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  if (!best) return;
  const err = passer.side === 'away' ? diff().passError : 10;
  kickBall(passer, best.x + best.vx * 0.22 + (rng() - 0.5) * err, best.y + best.vy * 0.22 + (rng() - 0.5) * err, 470);
}

function tryTackle(tackler, carrier) {
  if (tackler.tackleCd > 0 || tackler.stun > 0) return false;
  if (dist(tackler, carrier) > 40) return false;
  tackler.tackleCd = 0.9;
  carrier.stun = 0.55;
  const ball = state.ball;
  carrier.hasBall = false;
  ball.owner = null;
  ball.vx = tackler.face * 130 + (rng() - 0.5) * 90;
  ball.vy = (rng() - 0.5) * 160;
  ball.loose = 0.3;
  sndTackle();
  say(pick(rng, LINES.tackle));
  return true;
}

function humanUpdate(dt) {
  const me = state.controlled;
  const ball = state.ball;
  // Switching: K cycles to the next-nearest outfield player; the game also
  // auto-switches to the closest home player when the ball changes hands.
  if (pressed.has('KeyK')) {
    const mates = state.squads.home.filter((p) => p.role !== 'GK')
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    const idx = mates.indexOf(me);
    state.controlled = mates[(idx + 1) % mates.length];
  }
  if (!me || me.stun > 0) return;
  const mv = moveVector();
  const spd = me.speed * (sprinting() ? 1.42 : 1) * (ball.owner === me ? 0.94 : 1);
  if (mv.x !== 0 || mv.y !== 0) {
    me.x += mv.x * spd * dt;
    me.y += mv.y * spd * dt;
    me.face = mv.x !== 0 ? Math.sign(mv.x) : me.face;
    me.vx = mv.x * spd;
    me.vy = mv.y * spd;
  } else {
    me.vx = 0;
    me.vy = 0;
  }
  clampPitch(me, 14);

  if (ball.owner === me) {
    if (shootHeld()) {
      state.charging = true;
      state.charge = Math.min(1, state.charge + dt * 1.5);
    } else if (state.charging) {
      state.charging = false;
      shootAtGoal(me);
      state.charge = 0;
    }
    if (pressed.has('KeyJ')) passBall(me);
  } else {
    state.charging = false;
    state.charge = 0;
    if (pressed.has('Space') && ball.owner && ball.owner.side === 'away') {
      tryTackle(me, ball.owner);
    }
  }
}

function aiUpdate(dt) {
  const ball = state.ball;
  const d = diff();
  for (const p of state.squads.all) {
    if (p.tackleCd > 0) p.tackleCd -= dt;
    if (p.stun > 0) { p.stun -= dt; continue; }
    if (p === state.controlled && p.side === 'home') continue;
    if (ball.owner === p) {
      carrierAI(p, dt);
      continue;
    }
    if (p.role === 'GK') {
      keeperAI(p, dt);
      continue;
    }
    // Pressing: the nearest outfielder of the defending side chases the
    // carrier; everyone else holds a formation slot leaning to the ball.
    const foe = ball.owner && ball.owner.side !== p.side ? ball.owner : null;
    const mates = state.squads[p.side].filter((q) => q.role !== 'GK' && q !== p);
    const isPresser = foe && nearestOf([...mates, p], foe, null) === p;
    if (isPresser) {
      const sp = p.speed * (p.side === 'away' ? d.cpuSpeed : 1);
      movePlayer(p, foe.x, foe.y, sp, dt);
      if (p.side === 'away' && state.cpuTackleCd <= 0 && dist(p, foe) < 38) {
        if (tryTackle(p, foe)) state.cpuTackleCd = d.tackleDelay + 0.55;
      }
    } else if (!ball.owner && dist(p, ball) < 130 && nearestOf(state.squads[p.side], ball) === p) {
      movePlayer(p, ball.x, ball.y, p.speed * 0.96, dt);
    } else {
      const home = slotPos(p.side, p.slot, ball.x);
      movePlayer(p, home.x, home.y, p.speed * 0.72, dt);
    }
    clampPitch(p, 14);
  }
  if (state.cpuPassCd > 0) state.cpuPassCd -= dt;
  if (state.cpuShootCd > 0) state.cpuShootCd -= dt;
  if (state.cpuTackleCd > 0) state.cpuTackleCd -= dt;
}

function carrierAI(p, dt) {
  const d = diff();
  const dir = TEAM[p.side].dir;
  const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const gy = goalY();
  const sp = p.speed * (p.side === 'away' ? d.cpuSpeed : 0.98);
  // Dribble at the goal, bending away from the nearest challenger.
  const foe = nearestOf(state.squads[p.side === 'home' ? 'away' : 'home'], p);
  let ty = gy + Math.sin(state.elapsed * 1.7 + p.index) * 60;
  if (foe && dist(p, foe) < 90) ty += (p.y < foe.y ? -70 : 70);
  movePlayer(p, goalX, ty, sp, dt);
  clampPitch(p, 14);
  const distGoal = Math.abs(goalX - p.x);
  if (p.side === 'away') {
    if (distGoal < d.shootRange && state.cpuShootCd <= 0) {
      shootAtGoal(p);
      state.cpuShootCd = 1.6;
    } else if (foe && dist(p, foe) < 58 && state.cpuPassCd <= 0) {
      passBall(p);
      state.cpuPassCd = 1.1;
    }
  } else {
    // Home AI carrier (after a kick-off or a loose claim) simply advances
    // and lays the ball off; control returns to the human on the claim.
    if (distGoal < 240) shootAtGoal(p);
  }
}

function keeperAI(p, dt) {
  const ball = state.ball;
  const d = diff();
  const gkSpeed = p.speed * (p.side === 'away' ? d.gkSpeed : 1);
  const lineX = p.side === 'home' ? PITCH.x + 26 : PITCH.x + PITCH.w - 26;
  let targetY = Math.max(goalMouthTop() + 12, Math.min(goalMouthBottom() - 12, ball.y));
  let targetX = lineX;
  // Rush a loose ball that dribbles into the box.
  if (!ball.owner && Math.abs(ball.x - lineX) < 95 && Math.abs(ball.y - goalY()) < 130) {
    targetX = ball.x;
    targetY = ball.y;
  }
  movePlayer(p, targetX, targetY, gkSpeed, dt);
  // A claim by the keeper clears the ball upfield.
  if (ball.owner === p) {
    const mid = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h * (rng() < 0.5 ? 0.3 : 0.7) };
    kickBall(p, mid.x, mid.y, 620);
  }
}

function ballUpdate(dt) {
  const ball = state.ball;
  if (ball.loose > 0) ball.loose -= dt;
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.face * 17;
    ball.y = o.y + 6;
    ball.vx = 0;
    ball.vy = 0;
    if (o.side === 'home') state.stats.homePoss += dt; else state.stats.awayPoss += dt;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= Math.pow(0.12, dt);
  ball.vy *= Math.pow(0.12, dt);

  // Goalkeepers' saves: a fast ball close to a keeper is parried away.
  for (const p of state.squads.all) {
    if (p.role !== 'GK') continue;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 240 && dist(p, ball) < 30) {
      ball.vx = -ball.vx * 0.45 + (rng() - 0.5) * 160;
      ball.vy = (ball.vy > 0 ? 1 : -1) * (190 + rng() * 130);
      ball.loose = 0.25;
      sndSave();
      say(pick(rng, LINES.save));
    }
  }
  // Claim a slow loose ball.
  if (ball.loose <= 0 && Math.hypot(ball.vx, ball.vy) < 300) {
    const claimer = nearestOf(state.squads.all, ball);
    if (claimer && dist(claimer, ball) < 22 && claimer.stun <= 0) {
      ball.owner = claimer;
      claimer.hasBall = true;
      if (claimer.side === 'home' && state.mode === 'play') {
        state.controlled = nearestOf(state.squads.home.filter((p) => p.role !== 'GK'), ball) || claimer;
      }
    }
  }
  // Goals and boundaries.
  const inMouth = ball.y > goalMouthTop() && ball.y < goalMouthBottom();
  if (ball.x < PITCH.x - GOAL_W + 4 && inMouth) return onGoal('away');
  if (ball.x > PITCH.x + PITCH.w + GOAL_W - 4 && inMouth) return onGoal('home');
  if (ball.x < PITCH.x + 8) { ball.x = PITCH.x + 8; ball.vx = Math.abs(ball.vx) * 0.5; }
  if (ball.x > PITCH.x + PITCH.w - 8) { ball.x = PITCH.x + PITCH.w - 8; ball.vx = -Math.abs(ball.vx) * 0.5; }
  if (ball.y < PITCH.y + 8) { ball.y = PITCH.y + 8; ball.vy = Math.abs(ball.vy) * 0.5; }
  if (ball.y > PITCH.y + PITCH.h - 8) { ball.y = PITCH.y + PITCH.h - 8; ball.vy = -Math.abs(ball.vy) * 0.5; }
  return undefined;
}

function onGoal(side) {
  state.score[side] += 1;
  state.dualScorer = side;
  state.mode = 'goal';
  state.goalT = 2.6;
  state.shake = 1;
  say(pick(rng, side === 'home' ? LINES.homeGoal : LINES.awayGoal));
  sndGoal();
  const colors = ['#19d3e6', '#ff5d7e', '#ffd94d', '#ffffff'];
  for (let i = 0; i < 130; i += 1) {
    state.confetti.push({
      x: rng() * VIEW_W,
      y: -20 - rng() * 220,
      vy: 120 + rng() * 190,
      color: colors[Math.floor(rng() * colors.length)],
    });
  }
}

function goalUpdate(dt) {
  state.goalT -= dt;
  state.shake = Math.max(0, state.shake - dt * 1.6);
  for (const c of state.confetti) c.y += c.vy * dt;
  state.confetti = state.confetti.filter((c) => c.y < VIEW_H + 24);
  if (state.goalT <= 0) {
    state.confetti = [];
    if (state.timeLeft <= 0) {
      finishMatch();
    } else {
      resetKickoff(state.squads, state.ball, state.dualScorer === 'home' ? 'away' : 'home');
      state.controlled = nearestOf(state.squads.home.filter((p) => p.role !== 'GK'), state.ball);
      state.mode = 'play';
    }
  }
}

function finishMatch() {
  state.mode = 'fulltime';
  say(pick(rng, LINES.fulltime));
  sndWhistle(true);
}

function menuUpdate() {
  for (const c of clicks) {
    for (const z of menuZones()) {
      if (c.x >= z.x && c.x <= z.x + z.w && c.y >= z.y && c.y <= z.y + z.h) {
        wakeAudio();
        if (z.kind === 'difficulty') state.difficultyIdx = z.idx;
        if (z.kind === 'length') state.lengthIdx = z.idx;
        if (z.kind === 'start') startMatch();
      }
    }
  }
  if (pressed.has('Digit1')) { state.difficultyIdx = 0; state.lengthIdx = 0; }
  if (pressed.has('Digit2')) { state.difficultyIdx = 1; state.lengthIdx = 1; }
  if (pressed.has('Digit3')) { state.difficultyIdx = 2; state.lengthIdx = 2; }
  if (pressed.has('Enter') || pressed.has('Space')) startMatch();
}

function playUpdate(dt) {
  if (pressed.has('KeyP')) state.paused = !state.paused;
  if (state.paused) return;
  state.timeLeft -= dt;
  state.elapsed += dt;
  if (state.tickerT > 0) state.tickerT -= dt;
  state.idleT += dt;
  if (state.idleT > 7 && state.tickerT <= 0) {
    state.idleT = 0;
    say(pick(rng, LINES.idle));
  }
  humanUpdate(dt);
  aiUpdate(dt);
  ballUpdate(dt);
  if (state.timeLeft <= 0 && state.mode === 'play' && !state.ball.owner) finishMatch();
  else if (state.timeLeft <= 0 && state.mode === 'play') {
    state.timeLeft = 0;
    // Play on until the attack ends: finish as soon as the ball is loose
    // or changes to the defending side — handled by the check above once
    // possession breaks; simplest robust rule: finish now if the carrier
    // is not through on goal.
    const carrier = state.ball.owner;
    if (!carrier || Math.abs(carrier.x - (PITCH.x + PITCH.w / 2)) < PITCH.w * 0.38) finishMatch();
  }
}

function fulltimeUpdate() {
  if (pressed.has('KeyR')) startMatch();
  if (pressed.has('KeyM')) state.mode = 'menu';
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  if (state.mode === 'menu') menuUpdate();
  else if (state.mode === 'play') playUpdate(dt);
  else if (state.mode === 'goal') goalUpdate(dt);
  else if (state.mode === 'fulltime') fulltimeUpdate();
  draw(ctx, state);
  endFrame();
  requestAnimationFrame(frame);
}

function boot() {
  buildCrowd();
  const canvas = document.getElementById('game');
  bindInput(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') || 7);
    applyShotScene(state, shot, seed);
    const ctx = canvas.getContext('2d');
    draw(ctx, state);
    return;
  }
  resetKickoff(state.squads, state.ball, 'home');
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}

export { state };
void keys;
void VIEW_W;
void VIEW_H;
