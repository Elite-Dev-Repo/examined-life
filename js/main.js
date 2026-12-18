// Entry point: PixiJS stage (bundled locally in vendor/, no CDN — the jam
// review is offline) + fixed-timestep logic loop.
import { W, H } from './config.js';
import { createGame } from './game.js';
import { createStage } from './render/stage.js';
import { attachInput } from './engine/input.js';

const R = await createStage();
const canvas = R.canvas;

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = (W * s) + 'px';
  canvas.style.height = (H * s) + 'px';
}
addEventListener('resize', fit); fit();

const game = createGame(R);
attachInput(canvas, { onKey: game.handleKey, onClick: game.handleClick });

const STEP = 1 / 60;
let acc = 0;
let frameMs = 0;
R.app.ticker.add(ticker => {
  const t0 = performance.now();
  acc += Math.min(.1, ticker.deltaMS / 1000);
  while (acc >= STEP) { game.update(STEP); acc -= STEP; }
  game.draw();
  frameMs = frameMs * .95 + (performance.now() - t0) * .05;
});

/* debug hooks for screenshots/tests */
window.__game = {
  get screen() { return game.screen; },
  get difficulty() { return game.difficulty; },
  get fps() { return R.fps; }, get frameMs() { return frameMs; },
  startLevel: game.startLevel, PHIL: game.PHIL, state: game.state,
  goto(s, c, l) {
    if (s === 'hub') { if (c !== undefined) game.setChar(c); game.gotoHub(c); return; }
    if (c !== undefined) game.setChar(c);
    if (l !== undefined && c !== undefined) { game.startLevel(c, l); game.screen = s === 'intro' ? 'intro' : 'play'; }
    else game.screen = s;
  },
};
const qs = new URLSearchParams(location.search);
if (qs.get('screen')) window.__game.goto(
  qs.get('screen'),
  qs.has('c') ? +qs.get('c') : undefined,
  qs.has('l') ? +qs.get('l') : undefined);
window.__ready = true;
