// World construction: the pitch geometry helpers, the two squads built
// from the formation table, and the ball. Movement and decisions live in
// main.js; this file only answers "where is everything at kick-off" and
// "where is a player's home slot right now".

import { PITCH, FORMATION, TEAM } from './config.js';

export function goalY() {
  return PITCH.y + PITCH.h / 2;
}

export function goalMouthTop() {
  return goalY() - 84;
}

export function goalMouthBottom() {
  return goalY() + 84;
}

// A formation slot in pitch pixels for one side. fx runs from the side's
// own goal line towards the far one, so the away side is mirrored.
export function slotPos(side, slot, ballX) {
  const dir = TEAM[side].dir;
  // The whole block leans a little towards the ball: up to 9% of the pitch
  // width, so attacks pull defenders out and counter-attacks stretch play.
  const lean = ((ballX - (PITCH.x + PITCH.w / 2)) / PITCH.w) * 0.09;
  let fx = slot.fx + lean * dir;
  fx = Math.max(0.02, Math.min(0.97, fx));
  const x = dir === 1
    ? PITCH.x + fx * PITCH.w
    : PITCH.x + (1 - fx) * PITCH.w;
  const y = PITCH.y + slot.fy * PITCH.h;
  return { x, y };
}

function makePlayer(side, slot, index) {
  const home = slotPos(side, slot, PITCH.x + PITCH.w / 2);
  return {
    side,
    index,
    role: slot.role,
    slot,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    face: TEAM[side].dir, // -1 left, 1 right (for the kit lean in render)
    speed: slot.role === 'GK' ? 205 : 232 + (index % 3) * 9,
    hasBall: false,
    tackleCd: 0,
    stun: 0,
  };
}

export function makeSquads() {
  const home = FORMATION.map((slot, i) => makePlayer('home', slot, i));
  const away = FORMATION.map((slot, i) => makePlayer('away', slot, i));
  return { home, away, all: [...home, ...away] };
}

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    owner: null, // a player object while dribbled, null while loose
    loose: 0,    // seconds the ball must stay unclaimed after a kick
  };
}

export function resetKickoff(squads, ball, concedingSide) {
  for (const p of squads.all) {
    const home = slotPos(p.side, p.slot, PITCH.x + PITCH.w / 2);
    p.x = home.x;
    p.y = home.y;
    p.vx = 0;
    p.vy = 0;
    p.hasBall = false;
    p.stun = 0;
    p.tackleCd = 0;
  }
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.loose = 0;
  // The side that conceded restarts: its forward stands over the ball.
  const taker = squads[concedingSide].find((p) => p.role === 'FW');
  taker.x = ball.x - TEAM[concedingSide].dir * 16;
  taker.y = ball.y;
  ball.owner = taker;
  taker.hasBall = true;
}
