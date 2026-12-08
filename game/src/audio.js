// All sound is synthesised with WebAudio: short filtered blips for kicks
// and tackles, a two-tone whistle, and a rising arpeggio when a goal goes
// in. No audio files, nothing fetched. Browsers require a user gesture
// before audio may start, so the context wakes up on the first key or click.

let ctx = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sndKick(power) {
  tone(150 + power * 90, 0, 0.09, 'triangle', 0.16, 60);
}

export function sndTackle() {
  tone(90, 0, 0.12, 'sawtooth', 0.1, 45);
}

export function sndWhistle(long) {
  const n = long ? 3 : 2;
  for (let i = 0; i < n; i += 1) tone(2350, i * 0.14, 0.11, 'square', 0.05);
  if (long) tone(2350, n * 0.14, 0.34, 'square', 0.05);
}

export function sndGoal() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, i * 0.11, 0.24, 'triangle', 0.14));
}

export function sndSave() {
  tone(320, 0, 0.1, 'triangle', 0.12, 520);
}
