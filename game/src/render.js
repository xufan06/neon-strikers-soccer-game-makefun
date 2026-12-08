// Canvas drawing for Neon Strikers: the floodlit striped pitch and its
// dot-matrix crowd, the players and ball, the HUD (score, clock, charge
// meter, commentary ticker), and the menu / goal / full-time screens.
// Nothing here decides anything; it only paints the state main.js keeps.

import { VIEW_W, VIEW_H, PITCH, GOAL_W, CENTRE_R, TEAM, DIFFICULTIES, MATCH_LENGTHS } from './config.js';
import { mulberry32 } from './random.js';

// The crowd is a fixed dot pattern generated once from a seed: heads in
// muted colours that stay identical between frames and screenshots.
let crowdDots = null;
export function buildCrowd() {
  const rng = mulberry32(20261208);
  crowdDots = [];
  const tones = ['#31435f', '#3d5474', '#2a3a52', '#46586f', '#5a4a68', '#6b5a4a'];
  for (let i = 0; i < 2600; i += 1) {
    const band = rng();
    const inPitch = false;
    void inPitch;
    let x;
    let y;
    if (band < 0.42) { x = rng() * VIEW_W; y = rng() * 84; }
    else if (band < 0.84) { x = rng() * VIEW_W; y = VIEW_H - 84 + rng() * 84; }
    else if (band < 0.92) { x = rng() * 64; y = 84 + rng() * (VIEW_H - 168); }
    else { x = VIEW_W - 64 + rng() * 64; y = 84 + rng() * (VIEW_H - 168); }
    crowdDots.push({ x, y, c: tones[Math.floor(rng() * tones.length)], r: 1.6 + rng() * 1.7 });
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function menuZones() {
  const zones = [];
  DIFFICULTIES.forEach((d, i) => {
    zones.push({ kind: 'difficulty', idx: i, x: 340 + i * 210, y: 402, w: 190, h: 54 });
  });
  MATCH_LENGTHS.forEach((m, i) => {
    zones.push({ kind: 'length', idx: i, x: 340 + i * 210, y: 516, w: 190, h: 54 });
  });
  zones.push({ kind: 'start', idx: 0, x: 490, y: 616, w: 300, h: 64 });
  return zones;
}

function drawPitch(ctx, state) {
  // Surround and crowd.
  ctx.fillStyle = '#0b1526';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const d of crowdDots) {
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight glow in the corners.
  for (const [gx, gy] of [[70, 60], [VIEW_W - 70, 60], [70, VIEW_H - 60], [VIEW_W - 70, VIEW_H - 60]]) {
    const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, 190);
    g.addColorStop(0, 'rgba(255,244,190,0.30)');
    g.addColorStop(1, 'rgba(255,244,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(gx - 190, gy - 190, 380, 380);
  }
  // Striped grass: vertical mowing bands.
  const bands = 12;
  for (let i = 0; i < bands; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#278a43';
    ctx.fillRect(PITCH.x + (PITCH.w / bands) * i, PITCH.y, PITCH.w / bands + 1, PITCH.h);
  }
  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, CENTRE_R, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty boxes and goals.
  for (const s of [0, 1]) {
    const gx = s === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const inward = s === 0 ? 1 : -1;
    ctx.strokeRect(
      Math.min(gx, gx + inward * 128),
      PITCH.y + PITCH.h / 2 - 128,
      128, 256,
    );
    ctx.fillStyle = '#e8f4ff';
    ctx.fillRect(
      Math.min(gx, gx - inward * GOAL_W) - (s === 0 ? GOAL_W : 0) + (s === 0 ? 0 : 0),
      PITCH.y + PITCH.h / 2 - 84,
      GOAL_W, 168,
    );
    ctx.strokeStyle = '#9fb6c9';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      s === 0 ? gx - GOAL_W : gx,
      PITCH.y + PITCH.h / 2 - 84,
      GOAL_W, 168,
    );
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
  }
  void state;
}

function drawPlayer(ctx, p, isControlled) {
  const t = TEAM[p.side];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 17, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Legs (simple stride), shorts, shirt, head.
  ctx.fillStyle = '#14202c';
  const stride = Math.sin((p.x + p.y) * 0.11) * (Math.abs(p.vx) + Math.abs(p.vy) > 12 ? 4 : 0);
  ctx.fillRect(p.x - 7, p.y + 4, 5, 10 + stride * 0.4);
  ctx.fillRect(p.x + 2, p.y + 4, 5, 10 - stride * 0.4);
  ctx.fillStyle = t.shorts;
  rr(ctx, p.x - 8, p.y - 1, 16, 8, 3);
  ctx.fill();
  ctx.fillStyle = p.role === 'GK' ? '#ffd94d' : t.shirt;
  rr(ctx, p.x - 10, p.y - 13, 20, 14, 5);
  ctx.fill();
  ctx.fillStyle = t.trim;
  ctx.fillRect(p.x - 10, p.y - 4, 20, 3);
  ctx.fillStyle = t.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 18, 6, 0, Math.PI * 2);
  ctx.fill();
  if (p.stun > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', p.x, p.y - 30);
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 8, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, state) {
  // Scoreboard pill, top centre.
  rr(ctx, VIEW_W / 2 - 210, 18, 420, 56, 14);
  ctx.fillStyle = 'rgba(6,16,30,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAM.home.shirt;
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText(TEAM.home.short, VIEW_W / 2 - 128, 54);
  ctx.fillStyle = TEAM.away.shirt;
  ctx.fillText(TEAM.away.short, VIEW_W / 2 + 128, 54);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, VIEW_W / 2, 56);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = state.timeLeft <= 10 && state.mode === 'play' ? '#ff7070' : '#ffd94d';
  ctx.fillText(fmtClock(state.timeLeft), VIEW_W / 2 + 62, 54);
  ctx.fillStyle = '#9fb6c9';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(DIFFICULTIES[state.difficultyIdx].label, VIEW_W / 2 - 196, 54);

  // Charge meter while the shot is being wound up.
  if (state.charge > 0) {
    rr(ctx, VIEW_W / 2 - 110, VIEW_H - 66, 220, 16, 8);
    ctx.fillStyle = 'rgba(6,16,30,0.8)';
    ctx.fill();
    rr(ctx, VIEW_W / 2 - 106, VIEW_H - 62, 212 * Math.min(1, state.charge), 8, 4);
    ctx.fillStyle = state.charge >= 1 ? '#ff5d5d' : '#ffd94d';
    ctx.fill();
  }
  // Commentary ticker along the bottom.
  rr(ctx, 240, VIEW_H - 40, 800, 30, 9);
  ctx.fillStyle = 'rgba(6,16,30,0.78)';
  ctx.fill();
  ctx.fillStyle = '#dcebf7';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.ticker, VIEW_W / 2, VIEW_H - 20);
  // Controls reminder, small, bottom-left of the surround.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(220,235,247,0.65)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD move · SHIFT sprint · SPACE shoot/tackle · J pass · K switch · P pause', 14, VIEW_H - 18);
}

function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#19d3e6';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText('NEON STRIKERS', VIEW_W / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('— POCKET CUP —', VIEW_W / 2, 268);
  ctx.fillStyle = '#dcebf7';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Five-a-side arcade football. Beat Rose City before the clock runs out.', VIEW_W / 2, 310);

  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#9fb6c9';
  ctx.fillText('DIFFICULTY', VIEW_W / 2, 388);
  ctx.fillText('MATCH LENGTH', VIEW_W / 2, 502);
  for (const z of menuZones()) {
    const active = (z.kind === 'difficulty' && state.difficultyIdx === z.idx)
      || (z.kind === 'length' && state.lengthIdx === z.idx);
    rr(ctx, z.x, z.y, z.w, z.h, 12);
    if (z.kind === 'start') {
      ctx.fillStyle = '#ffd94d';
      ctx.fill();
      ctx.fillStyle = '#14202c';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('KICK OFF', z.x + z.w / 2, z.y + 41);
    } else {
      ctx.fillStyle = active ? '#19d3e6' : 'rgba(20,36,56,0.95)';
      ctx.fill();
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = active ? '#06222a' : '#dcebf7';
      ctx.font = 'bold 19px system-ui, sans-serif';
      const label = z.kind === 'difficulty' ? DIFFICULTIES[z.idx].label : MATCH_LENGTHS[z.idx].label;
      ctx.fillText(label, z.x + z.w / 2, z.y + 35);
    }
  }
  ctx.fillStyle = 'rgba(220,235,247,0.8)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click a choice or press 1 / 2 / 3 · ENTER to kick off', VIEW_W / 2, 736);
}

function drawGoalBanner(ctx, state) {
  const scorer = TEAM[state.goalScorer] || TEAM.home;
  ctx.fillStyle = 'rgba(4,10,22,0.45)';
  ctx.fillRect(0, 300, VIEW_W, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = scorer.shirt;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOAL!', VIEW_W / 2, 380);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${scorer.name}  ·  ${state.score.home} - ${state.score.away}`, VIEW_W / 2, 424);
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, 6, 9);
  }
}

function drawFulltime(ctx, state) {
  ctx.fillStyle = 'rgba(4,10,22,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, 240);
  const result = state.score.home > state.score.away
    ? 'NEON STRIKERS WIN THE POCKET CUP!'
    : state.score.home < state.score.away
      ? 'ROSE CITY TAKE THE CUP — REMATCH?'
      : 'HONOURS EVEN — A DRAW AT THE DOME';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(result, VIEW_W / 2, 296);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, VIEW_W / 2, 380);
  const totalPoss = state.stats.homePoss + state.stats.awayPoss || 1;
  const homePoss = Math.round((state.stats.homePoss / totalPoss) * 100);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#dcebf7';
  ctx.fillText(`Shots  NEON ${state.stats.homeShots} · ROSE ${state.stats.awayShots}`, VIEW_W / 2, 448);
  ctx.fillText(`Possession  NEON ${homePoss}% · ROSE ${100 - homePoss}%`, VIEW_W / 2, 484);
  ctx.fillStyle = '#19d3e6';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Press R for a rematch · M for the main menu', VIEW_W / 2, 560);
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 7;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawPitch(ctx, state);
  const sorted = [...state.squads.all].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === state.controlled && state.mode !== 'menu');
  drawBall(ctx, state.ball);
  drawConfetti(ctx, state);
  ctx.restore();

  if (state.mode === 'menu') {
    drawMenu(ctx, state);
    return;
  }
  drawHud(ctx, state);
  if (state.mode === 'goal') drawGoalBanner(ctx, state);
  if (state.mode === 'fulltime') drawFulltime(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(4,10,22,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  }
}
