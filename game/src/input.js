// Keyboard and mouse state for the match. The game polls `keys` each frame
// for movement, and queues discrete presses (pass, switch, pause, menu
// choices) so a tap is never lost between frames.

export const keys = new Set();
export const pressed = new Set();
export const clicks = [];

const WATCHED = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK', 'KeyP',
  'KeyR', 'KeyM', 'Enter', 'Digit1', 'Digit2', 'Digit3',
]);

export function bindInput(canvas) {
  window.addEventListener('keydown', (ev) => {
    if (WATCHED.has(ev.code)) ev.preventDefault();
    if (!ev.repeat) pressed.add(ev.code);
    keys.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    });
  });
}

// Called at the end of every frame: a press counts for exactly one frame.
export function endFrame() {
  pressed.clear();
  clicks.length = 0;
}

export function moveVector() {
  let x = 0;
  let y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    const inv = Math.SQRT1_2;
    x *= inv;
    y *= inv;
  }
  return { x, y };
}

export function sprinting() {
  return keys.has('ShiftLeft') || keys.has('ShiftRight');
}

export function shootHeld() {
  return keys.has('Space');
}
