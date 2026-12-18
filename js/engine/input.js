// Keyboard + mouse state, shared by reference (no per-frame allocation).
// Coordinates are mapped into the game's logical 960x540 space.
import { W, H } from '../config.js';
import { audio } from './audio.js';

export const keys = {};
export const mouse = { x: 0, y: 0 };

export function attachInput(canvas, { onKey, onClick }) {
  const toGame = e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * W / r.width;
    mouse.y = (e.clientY - r.top) * H / r.height;
  };
  addEventListener('keydown', e => {
    audio.unlock(); keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    onKey(e);
  });
  addEventListener('keyup', e => keys[e.code] = false);
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', e => { audio.unlock(); toGame(e); onClick(); });
}
