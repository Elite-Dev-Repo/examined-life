// Game state, level logic and screens — rendered with PixiJS (render/stage.js
// + render/sprites.js). Data, audio, input and sponsor hooks in own modules.
import { W, H } from './config.js';
import { PHIL } from './data/philosophers.js';
import { TEACH, TEASERS } from './data/teaching.js';
import { audio, sfx } from './engine/audio.js';
import { keys, mouse } from './engine/input.js';
import { assets } from './engine/assets.js';
import { ParticlePool } from './engine/pool.js';
import { BOSS_KEYS, BOSS_NAMES } from './render/sprites.js';

const PARCH = '#f5eeda', LIME = '#a3e635', GOLD = '#d4a94e', DIM = '#c9d4b8', RED = '#f87171';
const hex = css => parseInt(css.slice(1), 16);

/* Difficulty: Story (gentle), Examined (default, hard), Socratic (brutal). */
export const DIFFS = {
  story:    { label:'STORY',    mult:1, timer:1.5,  foeSp:.7,  foes:-1, orbs:3,  followers:3, quizT:35, needle:.5,  zone:.085, hits:5, bossRate:3.6 },
  examined: { label:'EXAMINED', mult:2, timer:1,    foeSp:1.15,foes:0,  orbs:5,  followers:4, quizT:20, needle:.82, zone:.052, hits:6, bossRate:2.5 },
  socratic: { label:'SOCRATIC', mult:3, timer:.8,   foeSp:1.45,foes:1,  orbs:6,  followers:5, quizT:12, needle:1.05,zone:.04,  hits:7, bossRate:1.8 },
};

/* Extra harder debate questions appended to each quiz level (5 total). */
const EXTRA_Q = {
  '0-1': [["Thales fell into a well while…",["Digging for water","Gazing at the stars","Fleeing Persians","Measuring a shadow"],1,"A servant girl laughed: he knew the heavens, not the ground."],
          ["Thales founded the school of…",["Elea","Miletus","Croton","Abdera"],1,"The Milesians sought natural, not mythic, explanations."]],
  '1-3': [["For Plato, a chair you sit on is…",["The Form of Chair","A copy of the Form","More real than the Form","An illusion of the gods"],1,"Particulars imitate eternal Forms."],
          ["The cave prisoners take shadows for…",["Dreams","Reality itself","The Forms","Punishment"],1,"They have never seen anything else."]],
  '2-0': [["Socrates compared himself to a…",["Lion","Gadfly","Shepherd","Stone"],1,"Stinging Athens awake."],
          ["For Socrates, virtue is…",["Wealth","Knowledge","Strength","Luck"],1,"No one does wrong willingly; they mistake the good."]],
  '2-3': [["How many jurors judged Socrates?",["51","501","1001","12"],1,"501 citizens, a narrow guilty verdict."],
          ["Socrates drank…",["Wine","Hemlock","Vinegar","Seawater"],1,"Calmly, discussing the soul to the end."]],
  '3-1': [["In a syllogism, the middle term…",["Appears in the conclusion","Links both premises","Is always 'man'","Proves itself"],1,"It connects major and minor, then vanishes."],
          ["A valid argument can still have…",["True premises only","A false conclusion if premises are false","No conclusion","Three conclusions"],1,"Validity is form; soundness needs true premises."]],
  '4-2': [["Beauvoir's waiter in bad faith…",["Works too slowly","Plays at being a waiter as a thing","Refuses tips","Dreams of Paris"],1,"He performs the role to deny his freedom."],
          ["Beauvoir's lifelong partner in philosophy was…",["Camus","Sartre","Merleau-Ponty","Lévi-Strauss"],1,"Jean-Paul Sartre — though her ideas were her own."]],
  '5-0': [["Russell's type theory was built to avoid…",["Infinity","Self-reference paradoxes","Geometry","Theology"],1,"Sets cannot simply contain themselves."],
          ["Russell won the Nobel Prize in…",["Physics","Literature","Peace","Economics"],1,"Literature, 1950, for his varied writings."]],
};
const DECOYS = {
  '0-3':['Square the circle','Assume the conclusion'],
  '1-4':['Pure opinion','The cave wall'],
  '3-0':['Essence of essence','Pure nothing'],
  '3-3':['Accidental cause','Imaginary cause'],
};

export function createGame(R) {
  const particles = new ParticlePool(220);
  let screen = 'title', paused = false, helpOpen = false, helpUsed = false; const buttons = [];
  let selChar = 0, selLevel = 0, score = 0, totalScore = 0, timeLeft = 0, elapsed = 0, msg = '', msgT = 0;
  let difficulty = 'examined';
  try { difficulty = localStorage.getItem('examined-life-diff') || 'examined'; } catch (e) {}
  if (!DIFFS[difficulty]) difficulty = 'examined';
  const D = () => DIFFS[difficulty];
  let unlocked = {}; try { unlocked = JSON.parse(localStorage.getItem('examined-life') || '{}'); } catch (e) {}
  function save() { try { localStorage.setItem('examined-life', JSON.stringify(unlocked)); } catch (e) {} }
  function isUnlocked(c, l) { return l === 0 || unlocked[c + '-' + l]; }
  let P = null, L = null;
  /* Open world: smooth camera (lerp + lookahead), connected hub world. */
  const cam = { x: 0, y: 0, shake: 0 };
  const ZONES = ['Miletus Shore', 'The Cave · Athens', 'The Agora', 'Lyceum Garden', 'Paris', 'London'];
  const ZONE_W = 960, HUB_W = ZONE_W * 6;
  const hub = { x: 480, y: 470, vx: 0, vy: 0, face: 1, run: 0, onGround: true, coyote: 0, jumpBuf: 0, squash: 0 };
  const wanderers = Array.from({ length: 18 }, (_, i) => ({
    x: 200 + i * 310, y: 470, dir: i % 2 ? 1 : -1, sp: 26 + (i * 13) % 30,
    kind: i % 4, min: Math.floor(i / 3) * ZONE_W + 90, max: Math.floor(i / 3) * ZONE_W + ZONE_W - 90, ph: i * 1.7 }));
  let fade = 0, prevScreen = 'title';
  function zoneCenter(i) { return i * ZONE_W + ZONE_W / 2; }
  function gotoHub(zone) {
    if (zone !== undefined) { hub.x = zoneCenter(zone) - 118; hub.y = 470; hub.vx = hub.vy = 0; hub.face = 1; }
    cam.x = Math.max(0, Math.min(HUB_W - W, hub.x - W / 2)); cam.y = 0;
    screen = 'hub';
  }
  function camFollow(dt, tx, ty, worldW, worldH, face) {
    const gx = Math.max(0, Math.min(Math.max(0, worldW - W), tx - W / 2 + (face || 0) * 90));
    const gy = Math.max(0, Math.min(Math.max(0, worldH - H), ty - H / 2));
    const k = 1 - Math.exp(-dt * 5.2);
    cam.x += (gx - cam.x) * k; cam.y += (gy - cam.y) * k;
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 2.4);
  }
  function camOffset() {
    const sh = cam.shake * cam.shake * 7;
    return [cam.x + (sh ? (Math.random() - .5) * sh : 0), cam.y + (sh ? (Math.random() - .5) * sh : 0)];
  }
  function flash(t) { msg = t; msgT = 2.2; }
  function slug(ph) { return ph.name.toLowerCase().replace(/[^a-z]+/g, '-'); }
  function speak(key) { if (audio.on) assets.voice(key); }
  function backdropFor(ph) { return assets.artFirst([slug(ph) + '-backdrop', 'backdrop']); }
  function addScore(n) { score += n * D().mult; }

  function handleKey(e) {
    if (e.code === 'KeyM') { flash(audio.toggle() ? 'Sound on' : 'Sound off'); if (!audio.on) assets.stopVoice(); }
    if (screen === 'play' && (e.code === 'KeyH' || e.code === 'Slash')) { toggleHelp(); return; }
    if (helpOpen && (e.code === 'Escape' || e.code === 'Enter')) { helpOpen = false; return; }
    if (e.code === 'KeyP' || e.code === 'Escape') { if (screen === 'play') paused = !paused; }
    if (screen === 'intro' && (e.code === 'Enter' || e.code === 'Space')) { screen = 'play'; sfx.click(); return; }
    if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { if (P) P.jumpBuf = .12; hub.jumpBuf = .12; }
    if (screen === 'hub' && (e.code === 'KeyE' || e.code === 'Enter')) enterZone();
    if (screen === 'play' && !paused && !helpOpen && L) {
      if (L.type === 'quiz' && ['Digit1','Digit2','Digit3','Digit4'].includes(e.code)) answerQuiz(+e.code.slice(-1) - 1);
      if (L.type === 'balance' && e.code === 'Space') balanceHit();
    }
    if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) { screen = 'select'; sfx.click(); }
  }
  function toggleHelp() {
    if (!helpOpen && !helpUsed) { helpUsed = true; if (difficulty !== 'story') score = Math.max(0, score - 50 * D().mult); }
    helpOpen = !helpOpen; sfx.click();
  }
  function handleClick() {
    for (const b of buttons) if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) { sfx.click(); b.fn(); return; }
    if (screen === 'play' && !paused && !helpOpen && L && L.type === 'order') clickOrder(mouse.x, mouse.y);
  }
  function btn(x, y, w, h, label, fn, opts = {}) {
    buttons.push({ x, y, w, h, fn });
    const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    const col = opts.color || LIME;
    // Flat minimal button: solid fill, thin border, no shadow/gloss.
    // Hover fills with the (light) theme colour -> dark text; resting is
    // near-black -> parchment text. Both pairings are high contrast.
    const lift = hov && !opts.disabled ? 2 : 0;
    R.uiG.roundRect(x - lift, y - lift, w + lift * 2, h + lift * 2, 8).fill({ color: opts.disabled ? 0x1a2016 : hov ? hex(col) : 0x111711, alpha: .97 });
    R.uiG.roundRect(x - lift, y - lift, w + lift * 2, h + lift * 2, 8).stroke({ color: opts.disabled ? 0x46523c : hex(col), width: 1 });
    R.text(label, x + w / 2, y + h / 2 + 1, opts.small ? 14.5 : 17, opts.disabled ? '#9aa58c' : hov ? '#141a10' : PARCH, 'center', '700');
  }
  function panel(x, y, w, h, alpha = .9) {
    // Solid flat panel so light text always sits on near-black.
    R.uiG.roundRect(x, y, w, h, 10).fill({ color: 0x0d120c, alpha: Math.max(alpha, .9) });
    R.uiG.roundRect(x, y, w, h, 10).stroke({ color: 0x46523c, width: 1, alpha: .9 });
  }
  // Small solid backing pill for free-floating labels over scenery.
  function labelPill(str, x, y, size = 13) {
    const w = str.length * size * .58 + 28;
    R.uiG.roundRect(x - w / 2, y - size * .95, w, size * 1.9, 8).fill({ color: 0x0d120c, alpha: .92 });
  }

  /* ============ LEVELS ============ */
  function seeded(seed) { let s = seed * 9973 + 12345; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
  function startLevel(c, l) {
    selChar = c; selLevel = l; const ph = PHIL[c], def = ph.levels[l], d = D();
    screen = 'intro'; paused = false; helpOpen = false; helpUsed = false;
    if (l === 0) speak(slug(ph) + '-intro'); else if (l === 4) speak(slug(ph) + '-boss');
    L = { type: def.type, def, ph, orbs: [], plats: [], foes: [], followers: [], spikes: [], shots: [],
          got: 0, need: 0, qi: 0, orderIdx: 0, items: [], hits: 0, needle: 0, ndir: 1, zone: .5,
          feedback: '', fbT: 0, done: false, combo: 0, comboT: 0, boss: null, quizT: d.quizT, questions: null };
    P = { x: 90, y: 470, vx: 0, vy: 0, face: 1, run: 0, onGround: false, hearts: ph.name === 'ARISTOTLE' ? 4 : 3, inv: 0, dash: 0, coyote: 0, jumpBuf: 0, squash: 0 };
    score = 0;
    const base = { quiz: 150, order: 110, balance: 75, dodge: 115, platform: 155, guide: 175 }[def.type];
    timeLeft = Math.round(base * d.timer); if (ph.name === 'BERTRAND RUSSELL') timeLeft += 20;
    const rnd = seeded(c * 10 + l + 3);
    L.worldW = (def.type === 'platform' || def.type === 'guide') ? 2880 : def.type === 'dodge' ? 1920 : W;
    L.worldH = def.type === 'dodge' ? 810 : H;
    if (l === 4) L.boss = { x: L.worldW - 340, baseX: L.worldW - 340, y: 170, t: 1.2, phase: 1, name: BOSS_NAMES[c], key: BOSS_KEYS[c] };
    if (def.type === 'platform' || def.type === 'guide') {
      L.plats = [{ x: 0, y: 470, w: L.worldW, h: 70 }];
      let px = 140, py = 400;
      while (px < L.worldW - 300) {
        py = Math.max(298, Math.min(428, py + (rnd() - .5) * 130));
        const pw = 92 + rnd() * 70;
        L.plats.push({ x: px, y: py, w: pw, h: 16, hidden: ph.name !== 'PLATO' && ph.name !== 'SIMONE DE BEAUVOIR' && rnd() < .22 });
        px += pw + 52 + rnd() * 44;
      }
      const idx = L.plats.map((_, i) => i).slice(1);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
      L.need = def.type === 'guide' ? d.followers : d.orbs;
      if (def.type === 'platform')
        for (let i = 0; i < L.need; i++) {
          const target = 360 + i * ((L.worldW - 760) / Math.max(1, L.need - 1 || 1));
          let pl = L.plats[1], bd = 1e9;
          for (const q of L.plats.slice(1)) { const dd = Math.abs(q.x + q.w / 2 - target); if (dd < bd) { bd = dd; pl = q; } }
          L.orbs.push({ x: pl.x + pl.w / 2, y: pl.y - 36, taken: false });
        }
      L.gate = { x: L.worldW - 130, y: 470 };
      const nFoes = Math.max(1, 3 + d.foes + (l === 4 ? 1 : 0));
      for (let i = 0; i < nFoes; i++) {
        const fx = 420 + i * ((L.worldW - 800) / nFoes) + rnd() * 90;
        L.foes.push({ x: fx, y: 470, min: fx - 170, max: fx + 170, dir: 1, sp: (72 + rnd() * 42) * d.foeSp, kind: i % 3 });
      }
      const nSpikes = difficulty === 'story' ? 1 : difficulty === 'examined' ? 3 : 4;
      for (let i = 0; i < nSpikes; i++) L.spikes.push({ x: 520 + i * ((L.worldW - 1000) / Math.max(1, nSpikes)) + rnd() * 120, w: 48 });
      if (def.type === 'guide')
        for (let i = 0; i < L.need; i++) L.followers.push({ x: 340 + i * ((L.worldW - 900) / L.need) + rnd() * 80, y: 470, state: 'wait', face: 1 });
    }
    if (def.type === 'dodge') {
      L.need = difficulty === 'story' ? 8 : difficulty === 'examined' ? 10 : 12;
      for (let i = 0; i < L.need; i++) L.orbs.push({ x: 120 + rnd() * (L.worldW - 240), y: 130 + rnd() * (L.worldH - 260), taken: false });
      const nFall = Math.max(3, 6 + d.foes * 2);
      for (let i = 0; i < nFall; i++) L.foes.push({ x: rnd() * L.worldW, y: -rnd() * 420, vy: (150 + rnd() * 120) * d.foeSp, r: 15, kind: i % 3, chase: false });
      const nChase = difficulty === 'story' ? 1 : 2;
      for (let i = 0; i < nChase; i++) L.foes.push({ x: 300 + i * (L.worldW - 600), y: 200, vy: 0, r: 16, kind: (i + 1) % 3, chase: true, sp: 98 * d.foeSp });
      P.x = L.worldW / 2; P.y = L.worldH - 110;
    }
    if (def.type === 'order') {
      const items = def.items.map((t, i) => ({ t, i, decoy: false }));
      for (const t of (DECOYS[c + '-' + l] || [])) items.push({ t, i: -1, decoy: true });
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      const rowH = Math.min(52, 360 / items.length);
      L.items = items.map((it, i) => ({ ...it, x: 480, y: 138 + i * rowH, w: 470, h: rowH - 8, done: false, shake: 0 }));
      L.need = def.items.length;
    }
    if (def.type === 'quiz') {
      L.questions = def.q.concat(EXTRA_Q[c + '-' + l] || []);
      L.need = L.questions.length; L.quizT = d.quizT;
    }
    if (def.type === 'balance') { L.need = d.hits; L.zone = .28 + rnd() * .44; }
    cam.x = Math.max(0, Math.min(Math.max(0, L.worldW - W), P.x - W / 2)); cam.y = Math.max(0, Math.min(Math.max(0, L.worldH - H), P.y - H / 2)); cam.shake = 0;
  }
  function objText() {
    const d = D();
    return L.def.obj
      .replace(/Collect \d+/, 'Collect ' + L.need)
      .replace(/Lead \d+/, 'Lead ' + L.need)
      .replace(/Answer \d+/, 'Answer ' + L.need)
      .replace(/, \d+ times/, ', ' + L.need + ' times');
  }
  function winLevel() {
    if (L.done) return; L.done = true;
    addScore(Math.max(0, Math.round(timeLeft)) + P.hearts * 50); totalScore += score;
    unlocked[selChar + '-' + (selLevel + 1)] = true; if (selLevel === 4) unlocked[selChar + '-done'] = true; save(); sfx.gate();
    particles.burst(P.x, P.y - 60, L.ph.color, 40);
    if (selLevel === 4) speak(slug(L.ph) + '-win'); hub.x = zoneCenter(selChar) - 118; screen = 'complete';
  }
  function loseLevel(why) { if (L.done) return; L.done = true; L.loseWhy = why; sfx.bad(); screen = 'failed'; }
  function hurt(knock) {
    if (P.inv > 0 || L.done) return;
    P.hearts--; P.inv = 1.0; L.combo = 0; sfx.hurt();
    particles.burst(P.x, P.y - 44, '#f87171', 14);
    if (knock) { P.vx = knock * 260; P.vy = -260; if (L.boss) cam.shake = Math.min(1, cam.shake + .55); }
    flash('Ouch! Hearts: ' + P.hearts);
    if (P.hearts <= 0) loseLevel('Your argument collapsed under the blows.');
  }
  function answerQuiz(i) {
    const q = L.questions[L.qi]; if (L.fbT > 0) return;
    if (i === q[2]) { addScore(150); L.feedback = 'Correct. ' + q[3]; sfx.good(); L.got++; particles.burst(480, 300, L.ph.color, 18); }
    else { P.hearts--; L.feedback = 'Not quite — the answer is "' + q[1][q[2]] + '". ' + q[3]; sfx.bad(); if (P.hearts <= 0) { loseLevel('Refuted too often. The elenchus wins.'); return; } }
    L.fbT = 1.7; L.qi++; L.quizT = D().quizT * (L.boss && L.qi >= L.need / 2 ? .75 : 1);
  }
  function clickOrder(x, y) {
    for (const it of L.items) {
      if (it.done) continue;
      if (x >= it.x - it.w / 2 && x <= it.x + it.w / 2 && y >= it.y - it.h / 2 && y <= it.y + it.h / 2) {
        if (!it.decoy && it.i === L.orderIdx) { it.done = true; L.orderIdx++; L.got++; addScore(120); sfx.orb(); particles.burst(it.x, it.y, L.ph.color, 12); if (L.got >= L.need) winLevel(); }
        else { it.shake = .4; P.hearts--; sfx.bad();
          L.feedback = it.decoy ? '"' + it.t + '" is a decoy — it is not part of this at all. Next is "' + L.def.items[L.orderIdx] + '". Press H to re-read the teaching.'
                                 : 'Out of order. Next comes "' + L.def.items[L.orderIdx] + '" — press H to re-read why.';
          L.fbT = 3.2; flash(it.decoy ? 'A decoy!' : 'Out of order!');
          if (P.hearts <= 0) loseLevel('The proof fell apart.'); }
        return;
      }
    }
  }
  function balanceHit() {
    const d = Math.abs(L.needle - L.zone), half = D().zone;
    if (d < half) { L.hits++; L.got = L.hits; addScore(120); sfx.good(); flash('The mean! ' + L.hits + '/' + L.need); particles.burst(W / 2, 330, L.ph.color, 16); L.zone = .18 + Math.random() * .64; if (L.hits >= L.need) winLevel(); }
    else { P.hearts--; sfx.bad(); flash(d < half * 2.4 ? 'Close — too much or too little.' : 'Far from the mean!'); if (P.hearts <= 0) loseLevel('Excess and deficiency undid you.'); }
  }

  function bossUpdate(dt) {
    const b = L.boss; if (!b) return;
    b.phase = L.got >= L.need / 2 ? 2 : 1;
    b.x = (b.baseX || 720) + Math.sin(elapsed * .55) * 130;
    b.y = (L.type === 'dodge' ? 210 : 186) + Math.sin(elapsed * 1.7) * 22;
    if (L.type === 'platform' || L.type === 'guide' || L.type === 'dodge') {
      b.t -= dt;
      if (b.t <= 0) {
        b.t = D().bossRate * (b.phase === 2 ? .62 : 1);
        const dx = P.x - b.x, dy = (P.y - 44) - b.y, m = Math.hypot(dx, dy) || 1, sp = b.phase === 2 ? 245 : 195;
        L.shots.push({ x: b.x, y: b.y + 30, vx: dx / m * sp, vy: dy / m * sp });
        if (b.phase === 2) L.shots.push({ x: b.x, y: b.y + 30, vx: dx / m * sp * .92 - 40, vy: dy / m * sp * .92 });
        sfx.bad();
      }
    }
    for (const s of L.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (Math.hypot(P.x - s.x, (P.y - 44) - s.y) < 27) { s.dead = true; hurt(Math.sign(P.x - s.x) || 1); }
    }
    L.shots = L.shots.filter(s => !s.dead && s.x > -30 && s.x < L.worldW + 30 && s.y > -60 && s.y < L.worldH + 30);
  }

  function nearZone() {
    for (let i = 0; i < 6; i++) if (Math.abs(hub.x - zoneCenter(i)) < 130) return i;
    return -1;
  }
  function enterZone() {
    const z = nearZone(); if (z < 0) return;
    selChar = z; screen = 'levels'; sfx.click();
  }
  function updateHub(dt) {
    const sp = 300, left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
    const target = (right ? sp : 0) - (left ? sp : 0);
    const accel = hub.onGround ? 2600 : 1700;
    hub.vx += Math.max(-accel * dt, Math.min(accel * dt, target - hub.vx));
    if (!target && hub.onGround) hub.vx *= Math.exp(-dt * 10);
    if (hub.vx) hub.face = Math.sign(hub.vx);
    if (hub.onGround) hub.coyote = .1; else hub.coyote -= dt;
    if (hub.jumpBuf > 0) hub.jumpBuf -= dt;
    if (hub.jumpBuf > 0 && hub.coyote > 0) { hub.vy = -680; hub.onGround = false; hub.coyote = 0; hub.jumpBuf = 0; hub.squash = -.35; sfx.jump(); }
    if (!(keys.Space || keys.ArrowUp || keys.KeyW) && hub.vy < -240) hub.vy = -240;
    hub.vy = Math.min(760, hub.vy + 1600 * dt);
    hub.x = Math.max(36, Math.min(HUB_W - 36, hub.x + hub.vx * dt));
    hub.y += hub.vy * dt;
    if (hub.y >= 470) { if (!hub.onGround && hub.vy > 300) { hub.squash = .45; particles.burst(hub.x, 468, '#c9d4b8', 7); } hub.y = 470; hub.vy = 0; hub.onGround = true; }
    else hub.onGround = false;
    if (hub.squash) hub.squash *= Math.exp(-dt * 9);
    hub.run = Math.abs(hub.vx) > 24 && hub.onGround ? hub.run + dt * (5 + Math.abs(hub.vx) / 26) : 0;
    if (Math.abs(hub.vx) > 200 && hub.onGround && Math.random() < dt * 14)
      particles.burst(hub.x - hub.face * 14, hub.y - 4, '#9aa58c', 1);
    for (const wn of wanderers) {
      wn.x += wn.dir * wn.sp * dt;
      if (wn.x < wn.min || wn.x > wn.max) wn.dir *= -1;
    }
    camFollow(dt, hub.x, hub.y - 60, HUB_W, H, hub.face);
  }
  function update(dt) {
    elapsed += dt; particles.update(dt); audio.tick(dt); if (msgT > 0) msgT -= dt;
    if (fade > 0) fade = Math.max(0, fade - dt * 2.6);
    if (screen === 'hub') { updateHub(dt); return; }
    if (screen !== 'play' || paused || helpOpen || !L) return;
    timeLeft -= dt; if (timeLeft <= 0) { timeLeft = 0; loseLevel('Time ran out. Even eternity has a deadline.'); return; }
    if (L.comboT > 0) { L.comboT -= dt; if (L.comboT <= 0) L.combo = 0; }
    if (L.fbT > 0) { L.fbT -= dt; if (L.fbT <= 0 && L.type === 'quiz' && L.qi >= L.questions.length) winLevel(); }
    if (L.type === 'quiz' && L.fbT <= 0 && L.qi < L.questions.length) {
      L.quizT -= dt;
      if (L.quizT <= 0) { P.hearts--; sfx.bad(); L.feedback = 'Silence! The answer was "' + L.questions[L.qi][1][L.questions[L.qi][2]] + '". ' + L.questions[L.qi][3];
        if (P.hearts <= 0) { loseLevel('Struck dumb before the jury.'); return; }
        L.fbT = 1.7; L.qi++; L.quizT = D().quizT; }
    }
    if (P.inv > 0) P.inv -= dt;
    bossUpdate(dt);
    const ph = L.ph;
    if (L.type === 'platform' || L.type === 'guide') {
      const sp = 292, left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
      if (P.inv < .82 || P.onGround) {
        const target = (right ? sp : 0) - (left ? sp : 0);
        const accel = P.onGround ? 2800 : 1750;
        P.vx += Math.max(-accel * dt, Math.min(accel * dt, target - P.vx));
        if (!target && P.onGround) P.vx *= Math.exp(-dt * 11);
      }
      if (Math.abs(P.vx) > 12) P.face = Math.sign(P.vx);
      if (ph.name === 'SIMONE DE BEAUVOIR' && (keys.ShiftLeft || keys.ShiftRight) && P.dash <= 0 && P.vx) { P.vx = P.face * 640; P.dash = 1.1; sfx.jump(); particles.burst(P.x, P.y - 30, ph.color, 10); }
      if (P.dash > 0) P.dash -= dt;
      const grav = ph.name === 'THALES' ? 1180 : 1600;
      if (P.onGround) P.coyote = .1; else P.coyote -= dt;
      if (P.jumpBuf > 0) P.jumpBuf -= dt;
      if (P.jumpBuf > 0 && P.coyote > 0) {
        P.vy = ph.name === 'THALES' ? -735 : -678; P.onGround = false; P.coyote = 0; P.jumpBuf = 0; P.squash = -.35; sfx.jump();
        particles.burst(P.x, P.y - 2, '#c9d4b8', 6);
      }
      if (!(keys.Space || keys.ArrowUp || keys.KeyW) && P.vy < -250) P.vy = -250; // variable jump height
      P.vy += grav * dt; if (P.vy > 760) P.vy = 760;
      const wasGround = P.onGround, fallV = P.vy;
      P.x += P.vx * dt; P.y += P.vy * dt; P.x = Math.max(24, Math.min(L.worldW - 24, P.x));
      const prevY = P.y - P.vy * dt; P.onGround = false;
      for (const pl of L.plats)
        if (P.x > pl.x - 8 && P.x < pl.x + pl.w + 8 && P.vy >= 0 && P.y >= pl.y && prevY <= pl.y + 18) { P.y = pl.y; P.vy = 0; P.onGround = true; }
      if (P.onGround && !wasGround && fallV > 320) { P.squash = .5; particles.burst(P.x, P.y - 2, '#c9d4b8', 8); }
      if (P.squash) P.squash *= Math.exp(-dt * 9);
      if (P.y > 560) { P.y = 470; P.vy = 0; hurt(); }
      P.run = Math.abs(P.vx) > 24 && P.onGround ? P.run + dt * (5 + Math.abs(P.vx) / 26) : 0;
      if (Math.abs(P.vx) > 230 && P.onGround && Math.random() < dt * 16)
        particles.burst(P.x - P.face * 14, P.y - 4, ph.color, 1);
      camFollow(dt, P.x, P.y - 70, L.worldW, L.worldH, P.face);
      for (const spk of L.spikes)
        if (P.onGround && P.y >= 470 && P.x > spk.x && P.x < spk.x + spk.w) hurt(P.x < spk.x + spk.w / 2 ? -1 : 1);
      for (const o of L.orbs) if (!o.taken && Math.hypot(P.x - o.x, (P.y - 44) - o.y) < 44) {
        o.taken = true; L.got++; L.combo++; L.comboT = 3; addScore(100 + (L.combo - 1) * 25); sfx.orb();
        particles.burst(o.x, o.y, ph.color, 14); flash('Idea gathered ' + L.got + '/' + L.need + (L.combo > 1 ? '  ·  combo x' + L.combo : ''));
      }
      for (const f of L.foes) {
        const dx = P.x - f.x;
        if (Math.abs(dx) < 205 && Math.abs(P.y - f.y) < 90) { f.dir = Math.sign(dx) || 1; f.x += f.dir * f.sp * 1.55 * dt; }
        else { f.x += f.dir * f.sp * dt; if (f.x < f.min || f.x > f.max) f.dir *= -1; }
        f.x = Math.max(30, Math.min(L.worldW - 30, f.x));
        if (Math.hypot(P.x - f.x, (P.y - 30) - (f.y - 22)) < 36) hurt(Math.sign(P.x - f.x) || 1);
      }
      if (L.type === 'guide') {
        let rescued = 0;
        for (const fo of L.followers) {
          if (fo.state === 'wait' && Math.hypot(P.x - fo.x, P.y - fo.y) < 48) { fo.state = 'follow'; flash('They follow you. Lead them to the gate — mind the blobs.'); sfx.orb(); }
          if (fo.state === 'follow') {
            const dx = P.x - fo.x;
            if (Math.abs(dx) > 780) { fo.x = P.x - P.face * 70; fo.y = 470; } // catch-up teleport, never stuck
            else if (Math.abs(dx) > 46) {
              const sp2 = Math.min(430, 235 + Math.abs(dx) * .55);
              fo.x += Math.sign(dx) * sp2 * dt; fo.face = Math.sign(dx);
            }
            fo.y += (470 - fo.y) * Math.min(1, dt * 6);
            if (Math.abs(fo.x - L.gate.x) < 48 && Math.abs(P.x - L.gate.x) < 340) { fo.state = 'saved'; addScore(150); sfx.good(); flash('One reaches the light!'); particles.burst(L.gate.x, 420, LIME, 18); }
          }
          if (fo.state === 'saved') rescued++;
        }
        L.got = rescued;
        if (rescued >= L.need) winLevel();
      } else if (L.got >= L.need && Math.abs(P.x - L.gate.x) < 46 && P.y > 400) winLevel();
    }
    if (L.type === 'dodge') {
      const sp = 330;
      let tx = ((keys.ArrowRight || keys.KeyD) ? sp : 0) - ((keys.ArrowLeft || keys.KeyA) ? sp : 0);
      let ty = ((keys.ArrowDown || keys.KeyS) ? sp : 0) - ((keys.ArrowUp || keys.KeyW) ? sp : 0);
      const m = Math.hypot(tx, ty); if (m > sp) { tx *= sp / m; ty *= sp / m; }
      const k2 = 1 - Math.exp(-dt * 9);
      P.vx += (tx - P.vx) * k2; P.vy += (ty - P.vy) * k2;
      P.x = Math.max(28, Math.min(L.worldW - 28, P.x + P.vx * dt));
      P.y = Math.max(110, Math.min(L.worldH - 24, P.y + P.vy * dt));
      if (Math.abs(P.vx) > 16) P.face = Math.sign(P.vx);
      P.run = Math.hypot(P.vx, P.vy) > 30 ? P.run + dt * (5 + Math.hypot(P.vx, P.vy) / 28) : 0;
      if (Math.hypot(P.vx, P.vy) > 240 && Math.random() < dt * 16)
        particles.burst(P.x - P.face * 12, P.y - 20, ph.color, 1);
      camFollow(dt, P.x, P.y - 40, L.worldW, L.worldH, P.face);
      for (const o of L.orbs) if (!o.taken && Math.hypot(P.x - o.x, (P.y - 44) - o.y) < 46) {
        o.taken = true; L.got++; L.combo++; L.comboT = 3; addScore(80 + (L.combo - 1) * 20); sfx.orb();
        particles.burst(o.x, o.y, ph.color, 14); if (L.got >= L.need) winLevel();
      }
      for (const f of L.foes) {
        if (f.chase) {
          const dx = P.x - f.x, dy = (P.y - 40) - f.y, mm = Math.hypot(dx, dy) || 1;
          f.x += dx / mm * f.sp * dt; f.y += dy / mm * f.sp * dt; f.dir = Math.sign(dx) || 1;
        } else { f.y += f.vy * dt; f.x += Math.sin(elapsed * 2.4 + f.r) * 34 * dt; if (f.y > L.worldH + 34) { f.y = -34; f.x = cam.x + Math.random() * W; } }
        if (Math.hypot(P.x - f.x, (P.y - 44) - f.y) < 38) hurt(Math.sign(P.x - f.x) || 1);
      }
    }
    if (L.type === 'balance') {
      const speed = D().needle * (L.boss && L.hits >= L.need / 2 ? 1.3 : 1);
      L.needle += L.ndir * dt * speed;
      if (L.needle > 1) { L.needle = 1; L.ndir = -1; } if (L.needle < 0) { L.needle = 0; L.ndir = 1; }
    }
    if (L.type === 'order') for (const it of L.items) if (it.shake > 0) it.shake -= dt;
  }

  /* ============ DRAW ============ */
  function charSprite(c, x, y, scale, run, flip, layer, squash) {
    const frame = run ? (Math.floor(run) % 2 ? 1 : 2) : 0;
    const bob = run ? 0 : Math.sin(elapsed * 2.2 + x * .01) * 2;
    const s = R.sprite(layer || 'world', `char${c}-${frame}`, x, y + bob, scale, { flip });
    if (squash) { s.scale.y = scale * (1 - squash * .22); s.scale.x = (flip ? -1 : 1) * scale * (1 + squash * .16); }
    return s;
  }
  function hud() {
    R.uiG.rect(0, 0, W, 54).fill({ color: 0x0d120c, alpha: .97 });
    R.uiG.rect(0, 54, W, 2).fill({ color: hex(L.ph.color), alpha: .7 });
    R.text(L.ph.name + ' · ' + (selLevel + 1) + '/5 — ' + L.def.t, 16, 27, 15.5, L.ph.color, 'left', '700');
    for (let i = 0; i < Math.max(0, P.hearts); i++) R.sprite('ui', 'heart', 512 + i * 30, 40, 1.05, {});
    R.text(L.got + '/' + L.need, 660, 27, 16, PARCH, 'center', '700');
    R.text('Score ' + score, 762, 27, 15, GOLD, 'center', '700');
    R.text(Math.ceil(timeLeft) + 's', 862, 27, 17, timeLeft < 20 ? RED : PARCH, 'center', '700');
    R.text(D().label, 916, 27, 10.5, DIM, 'center', '700');
    if (L.combo > 1) { labelPill('COMBO x' + L.combo, W / 2, 74, 16); R.text('COMBO x' + L.combo, W / 2, 74, 16, GOLD, 'center', '700'); }
    if (msgT > 0) { panel(W / 2 - 260, 84, 520, 34, .66); R.text(msg, W / 2, 101, 15.5, LIME, 'center', '700'); }
  }
  function drawGate() {
    const open = L.type === 'guide' || L.got >= L.need;
    const g = R.worldG, x = L.gate.x;
    if (open) g.circle(x, 424, 58 + Math.sin(elapsed * 4) * 6).fill({ color: 0xa3e635, alpha: .16 });
    g.roundRect(x - 34, 388, 68, 84, 30).fill({ color: open ? 0x365314 : 0x1c2416, alpha: .92 });
    g.roundRect(x - 34, 388, 68, 84, 30).stroke({ color: open ? 0xa3e635 : 0x6b7560, width: 5 });
    g.roundRect(x - 22, 402, 44, 70, 20).fill({ color: open ? 0xecfccb : 0x0d120a, alpha: open ? .85 : .9 });
    for (let i = 0; i < 5; i++) g.circle(x - 26 + i * 13, 392, 3).fill(open ? 0xd9f99d : 0x6b7560);
    labelPill(open ? 'EXIT' : 'LOCKED', x - cam.x, 372 - cam.y, 13); R.text(open ? 'EXIT' : 'LOCKED', x - cam.x, 372 - cam.y, 13, open ? LIME : DIM, 'center', '700');
  }
  function drawBoss() {
    if (!L.boss) return;
    const b = L.boss;
    const s = R.sprite('world', 'boss-' + b.key, b.x, b.y + 52, 1.55, { anchorY: 1 });
    s.rotation = Math.sin(elapsed * 1.4) * .045;
    const bn = b.name + (b.phase === 2 ? ' — ENRAGED' : '');
    labelPill(bn, b.x - cam.x, b.y - 66 - cam.y, 13); R.text(bn, b.x - cam.x, b.y - 66 - cam.y, 13, b.phase === 2 ? RED : GOLD, 'center', '700');
    for (const sh of L.shots) R.sprite('fx', 'spark', sh.x, sh.y, 2.1, { tint: 0xf87171, anchorY: .5 });
  }
  function drawParticles() {
    for (const p of particles.items) {
      if (p.life <= 0) continue;
      R.sprite('fx', 'spark', p.x, p.y, 1.1, { tint: hex(p.color.startsWith('#') ? p.color : '#ffffff'), alpha: Math.min(1, p.life * 2.4), anchorY: .5 });
    }
  }
  function minimapAndArrow() {
    if (L.worldW <= W && L.worldH <= H) return;
    const mw = 204, mx = W - mw - 14, my = 64;
    panel(mx - 6, my - 6, mw + 12, 26);
    R.uiG.roundRect(mx, my, mw, 12, 6).fill({ color: 0x1c2416, alpha: .95 });
    const dot = (wx, col, r) => R.uiG.circle(mx + mw * Math.max(0, Math.min(1, wx / L.worldW)), my + 6, r).fill(col);
    for (const o of L.orbs) if (!o.taken) dot(o.x, hex(L.ph.color), 3);
    for (const fo of L.followers) if (fo.state !== 'saved') dot(fo.x, 0xfbbf24, 3.4);
    if (L.gate) dot(L.gate.x, 0xa3e635, 4.4);
    if (L.boss) dot(L.boss.x, 0xf87171, 4);
    dot(P.x, 0xf5eeda, 4.6);
    // objective arrow when target is off-screen
    let tx = null, ty = 430;
    if (L.type === 'guide') {
      const waiting = L.followers.find(f => f.state === 'wait');
      const following = L.followers.some(f => f.state === 'follow');
      if (waiting && !following) { tx = waiting.x; ty = 400; } else if (L.gate) tx = L.gate.x;
    } else if (L.type === 'platform') {
      const o = L.orbs.find(o => !o.taken);
      if (o) { tx = o.x; ty = o.y; } else if (L.gate) tx = L.gate.x;
    } else if (L.type === 'dodge') {
      const o = L.orbs.find(o => !o.taken); if (o) { tx = o.x; ty = o.y; }
    }
    if (tx !== null) {
      const sx = tx - cam.x, sy = ty - cam.y;
      if (sx < 30 || sx > W - 30 || sy < 70 || sy > H - 60) {
        const ax = Math.max(36, Math.min(W - 36, sx)), ay = Math.max(86, Math.min(H - 76, sy));
        const ang = Math.atan2(sy - ay, sx - ax) || (sx < W / 2 ? Math.PI : 0);
        const pulse = 1 + Math.sin(elapsed * 5) * .15;
        R.uiG.circle(ax, ay, 17 * pulse).fill({ color: 0x0d120c, alpha: .92 });
        R.uiG.circle(ax, ay, 17 * pulse).stroke({ color: hex(L.ph.color), width: 1.4 });
        R.uiG.moveTo(ax + Math.cos(ang) * 11, ay + Math.sin(ang) * 11)
          .lineTo(ax + Math.cos(ang + 2.5) * 9, ay + Math.sin(ang + 2.5) * 9)
          .lineTo(ax + Math.cos(ang - 2.5) * 9, ay + Math.sin(ang - 2.5) * 9)
          .closePath().fill(hex(L.ph.color));
      }
    }
  }
  function drawPlay() {
    R.setBackdrop(backdropFor(L.ph));
    const scrolling = L.type === 'platform' || L.type === 'guide' || L.type === 'dodge';
    R.environment(selChar, selChar * 10 + selLevel, elapsed, scrolling ? cam.x : elapsed * 14,
      L.type === 'dodge' ? L.worldH - 50 : 470, scrolling ? L.worldW : W, scrolling ? L.worldH : H);
    drawParticles();
    if (L.type === 'platform' || L.type === 'guide') {
      for (const pl of L.plats) {
        if (pl.h > 20) continue; // ground strip drawn by environment
        const g = R.worldG;
        g.roundRect(pl.x, pl.y, pl.w, pl.h, 6).fill({ color: pl.hidden ? 0x2a3a1c : 0x5b4632, alpha: pl.hidden ? .55 : 1 });
        g.roundRect(pl.x, pl.y, pl.w, 7, 4).fill({ color: pl.hidden ? 0xa3e635 : 0x2fa84f, alpha: pl.hidden ? .5 : 1 });
        g.roundRect(pl.x, pl.y, pl.w, pl.h, 6).stroke({ color: pl.hidden ? 0xa3e635 : 0x3a2a1c, width: 1.6, alpha: pl.hidden ? .8 : 1 });
        for (let x = pl.x + 10; x < pl.x + pl.w - 6; x += 22) g.rect(x, pl.y + 9, 3, 5).fill({ color: 0x000000, alpha: .25 });
      }
      for (const spk of L.spikes) {
        const g = R.worldG;
        for (let x = spk.x; x < spk.x + spk.w; x += 12) {
          g.moveTo(x, 470).lineTo(x + 6, 446).lineTo(x + 12, 470).closePath().fill(0x9aa3ad);
          g.moveTo(x + 3, 470).lineTo(x + 6, 452).lineTo(x + 9, 470).closePath().fill(0xd7dde6);
        }
      }
      for (const o of L.orbs) if (!o.taken) {
        const p = 1.22 + Math.sin(elapsed * 4 + o.x) * .18;
        R.sprite('world', 'orb' + selChar, o.x, o.y + Math.sin(elapsed * 3 + o.x) * 4, p, { anchorY: .5 });
      }
      drawGate(); drawBoss();
      for (const f of L.foes) {
        const frame = Math.floor(elapsed * 7 + f.x * .05) % 2;
        R.sprite('world', `blob${f.kind}-${frame}`, f.x, f.y + 2, 1.35, { flip: f.dir < 0 });
      }
      if (L.type === 'guide') L.followers.forEach((fo, i) => {
        if (fo.state === 'saved') return;
        const frame = fo.state === 'follow' ? (Math.floor(elapsed * 9 + i) % 2 ? 1 : 2) : 0;
        R.sprite('world', `follower${i % 4}-${frame}`, fo.x, fo.y, 1.28, { flip: fo.face < 0, alpha: fo.state === 'wait' ? .88 : 1 });
        if (fo.state === 'wait') R.text('!', fo.x - cam.x, fo.y - 92 - cam.y + Math.sin(elapsed * 5 + i) * 4, 22, GOLD, 'center', '700');
      });
      if (!(P.inv > 0 && Math.floor(elapsed * 14) % 2 === 0)) charSprite(selChar, P.x, P.y, 1.42, P.run, P.face < 0, 'world', P.squash);
      panel(W / 2 - 330, 502, 660, 32, .6);
      R.text(objText() + (L.boss ? '  ·  Dodge ' + L.boss.name : ''), W / 2, 518, 14, PARCH, 'center', '600');
    }
    if (L.type === 'dodge') {
      R.worldG.roundRect(26, 64, L.worldW - 52, L.worldH - 94, 12).stroke({ color: 0xd4a94e, width: 1.2, alpha: .45 });
      for (const o of L.orbs) if (!o.taken)
        R.sprite('world', 'orb' + selChar, o.x, o.y + Math.sin(elapsed * 3 + o.x) * 4, 1.28 + Math.sin(elapsed * 4 + o.x) * .16, { anchorY: .5 });
      drawBoss();
      for (const f of L.foes) {
        const frame = Math.floor(elapsed * 8 + f.x * .05) % 2;
        R.sprite('world', `blob${f.kind}-${frame}`, f.x, f.y + 24, f.chase ? 1.55 : 1.35, { flip: (f.dir || 1) < 0, tint: f.chase ? 0xffc4c4 : 0xffffff });
        if (f.chase) R.text('!', f.x - cam.x, f.y - 30 - cam.y, 17, RED, 'center', '700');
      }
      if (!(P.inv > 0 && Math.floor(elapsed * 14) % 2 === 0)) charSprite(selChar, P.x, P.y, 1.42, P.run, P.face < 0, 'world', P.squash);
      panel(W / 2 - 330, 502, 660, 32, .6);
      R.text(objText() + '  ·  WASD / arrows — red blobs hunt you', W / 2, 518, 14, PARCH, 'center', '600');
    }
    if (L.type === 'quiz') {
      const q = L.questions[Math.min(L.qi, L.questions.length - 1)];
      charSprite(selChar, 138, 478, 2.05, 0, false);
      if (L.boss) { R.sprite('world', 'boss-' + L.boss.key, 822, 478, 2.0, {}); labelPill(L.boss.name, 822, 268, 13); R.text(L.boss.name, 822, 268, 13, GOLD, 'center', '700'); }
      else R.sprite('world', 'blob0-' + (Math.floor(elapsed * 6) % 2), 822, 478, 2.2, { flip: true });
      panel(238, 66, 484, 128, .8);
      R.text('THE DEBATE · ' + (Math.min(L.qi + 1, L.need)) + '/' + L.need, W / 2, 88, 14, GOLD, 'center', '700');
      R.wrap(q[0], W / 2, 126, 450, 27, 21, PARCH);
      // per-question timer bar
      const frac = Math.max(0, L.quizT / D().quizT);
      R.uiG.roundRect(288, 176, 384, 10, 5).fill({ color: 0x1c2416, alpha: .9 });
      R.uiG.roundRect(288, 176, 384 * frac, 10, 5).fill(frac < .3 ? 0xf87171 : 0xa3e635);
      q[1].forEach((opt, i) => {
        const faded = L.ph.name === 'SOCRATES' && i !== q[2] && i % 2 === 0;
        btn(278, 206 + i * 58, 404, 48, (i + 1) + '.  ' + opt, () => answerQuiz(i), { small: true, color: faded ? '#4a5540' : L.ph.color });
      });
      if (L.fbT > 0) { panel(130, 448, 700, 44, .8); R.wrap(L.feedback, W / 2, 470, 680, 22, 15.5, L.feedback.startsWith('Correct') ? LIME : '#fca5a5'); }
      else { panel(240, 456, 480, 32); R.text('Click an answer, or press 1–4 — the clock is arguing too', W / 2, 472, 14, DIM, 'center', '600'); }
    }
    if (L.type === 'order') {
      charSprite(selChar, 118, 478, 1.9, 0, false);
      if (L.boss) R.sprite('world', 'boss-' + L.boss.key, 842, 478, 1.9, {});
      labelPill('BUILD IT IN ORDER — beware decoys', W / 2, 82, 16); R.text('BUILD IT IN ORDER — beware decoys', W / 2, 82, 16, GOLD, 'center', '700');
      for (const it of L.items) {
        const sx = it.shake > 0 ? Math.sin(elapsed * 60) * 5 : 0;
        R.worldG.roundRect(it.x - it.w / 2 + sx, it.y - it.h / 2, it.w, it.h, 9)
          .fill({ color: it.done ? 0x365314 : 0xe8dfc8, alpha: it.done ? .92 : .96 });
        R.worldG.roundRect(it.x - it.w / 2 + sx, it.y - it.h / 2, it.w, it.h, 9)
          .stroke({ color: it.done ? 0xa3e635 : 0x8a6d2f, width: 1 });
        R.text((it.done ? '✓ ' : '') + it.t, it.x + sx, it.y, 17, it.done ? '#ecfccb' : '#2a2118', 'center', '700');
      }
      if (L.fbT > 0 && L.feedback) { panel(90, 452, 780, 44, .85); R.wrap(L.feedback, W / 2, 474, 760, 20, 14.5, '#fca5a5'); }
      else { panel(W / 2 - 330, 502, 660, 32, .6);
        R.text(objText() + '  ·  H = codex', W / 2, 518, 14, PARCH, 'center', '600'); }
    }
    if (L.type === 'balance') {
      if (L.boss) { R.sprite('world', 'boss-' + L.boss.key, 822, 470, 1.9, {}); labelPill(L.boss.name, 822, 262, 13); R.text(L.boss.name, 822, 262, 13, GOLD, 'center', '700'); }
      labelPill('HOLD THE MEAN', W / 2, 96, 18); R.text('HOLD THE MEAN', W / 2, 96, 18, GOLD, 'center', '700');
      // scales
      const g = R.worldG, cx = W / 2;
      g.rect(cx - 3, 150, 6, 190).fill(0xd4a94e);
      const tilt = (L.needle - L.zone) * .5;
      g.moveTo(cx - 190, 168 + tilt * 60).lineTo(cx + 190, 168 - tilt * 60).stroke({ color: 0xd4a94e, width: 5 });
      for (const sgn of [-1, 1]) {
        const px2 = cx + sgn * 190, py2 = 168 - sgn * tilt * 60;
        g.moveTo(px2, py2).lineTo(px2 - 42, py2 + 58).moveTo(px2, py2).lineTo(px2 + 42, py2 + 58).stroke({ color: 0xf5eeda, width: 2 });
        g.moveTo(px2 - 48, py2 + 58).lineTo(px2 + 48, py2 + 58).lineTo(px2 + 30, py2 + 80).lineTo(px2 - 30, py2 + 80).closePath().fill(0xb45309);
      }
      charSprite(selChar, cx, 356, 1.7, 0, false);
      const bx = 180, bw = 600, by = 404, half = D().zone;
      R.uiG.roundRect(bx, by, bw, 26, 13).fill(0x2a2118);
      R.uiG.rect(bx, by, bw * .16, 26).fill({ color: 0xf87171, alpha: .55 });
      R.uiG.rect(bx + bw * .84, by, bw * .16, 26).fill({ color: 0xf87171, alpha: .55 });
      R.uiG.rect(bx + bw * (L.zone - half), by, bw * half * 2, 26).fill(0xa3e635);
      const nx = bx + bw * L.needle;
      R.uiG.moveTo(nx, by - 14).lineTo(nx - 10, by - 34).lineTo(nx + 10, by - 34).closePath().fill(0xf5eeda);
      R.uiG.rect(nx - 2, by - 14, 4, 54).fill(0xf5eeda);
      panel(bx - 10, by + 36, bw + 20, 30);
      R.text('DEFICIENCY', bx + 56, by + 51, 13, '#fca5a5', 'center', '700');
      R.text('THE MEAN', bx + bw * L.zone, by + 51, 13, LIME, 'center', '700');
      R.text('EXCESS', bx + bw - 56, by + 51, 13, '#fca5a5', 'center', '700');
      btn(W / 2 - 110, 478, 220, 44, 'STRIKE  (SPACE)', balanceHit, { color: L.ph.color });
    }
    hud(); minimapAndArrow();
    btn(906, 62, 40, 36, '?', toggleHelp, { small: true, color: L.ph.color });
    if (helpOpen) drawCodex();
    if (paused) {
      R.uiG.rect(0, 0, W, H).fill({ color: 0x050804, alpha: .8 });
      R.text('PAUSED', W / 2, 176, 46, PARCH, 'center', '700');
      R.text('P / Esc to resume · M sound', W / 2, 220, 16, DIM, 'center', '600');
      btn(W / 2 - 120, 256, 240, 50, 'Resume', () => paused = false);
      btn(W / 2 - 120, 320, 240, 50, 'Restart level', () => { paused = false; startLevel(selChar, selLevel); screen = 'play'; });
      btn(W / 2 - 120, 384, 240, 50, 'Character select', () => { paused = false; screen = 'select'; });
    }
  }

  function drawTitle() {
    R.setBackdrop(assets.art('backdrop'));
    R.environment(3, 99, elapsed, 480 + Math.sin(elapsed * .3) * 60, 470);
    drawParticles();
    panel(150, 36, 660, 150, .62);
    R.text('✦  ✦  ✦', W / 2, 66, 17, GOLD, 'center', '700');
    R.text('THE EXAMINED LIFE', W / 2, 112, 54, PARCH, 'center', '700');
    R.text('Six philosophers. Thirty ideas. One unexamined life is not worth living.', W / 2, 156, 16.5, DIM, 'center', 'italic');
    panel(132, 400, 696, 30);
    PHIL.forEach((ph, i) => {
      const x = 205 + i * 112;
      charSprite(i, x, 392, 1.85, Math.sin(elapsed * 2 + i) > .6 ? elapsed * 9 + i : 0, false);
      R.text(ph.name.split(' ').pop(), x, 415, 12, ph.color, 'center', '700');
    });
    // difficulty select
    labelPill('DIFFICULTY', W / 2, 440, 12); R.text('DIFFICULTY', W / 2, 440, 12, GOLD, 'center', '700');
    Object.keys(DIFFS).forEach((key, i) => {
      const x = W / 2 - 252 + i * 172;
      btn(x, 452, 160, 38, (difficulty === key ? '◆ ' : '') + DIFFS[key].label, () => {
        difficulty = key; try { localStorage.setItem('examined-life-diff', key); } catch (e) {}
        flash(DIFFS[key].label + ' — score x' + DIFFS[key].mult);
      }, { small: true, color: difficulty === key ? GOLD : '#8a927c' });
    });
    panel(252, 507, 456, 30); R.text('Mouse + keyboard · M sound · P pause · Enter to begin', W / 2, 522, 13, DIM, 'center', '600');
    btn(W / 2 - 90, 196, 180, 44, 'BEGIN  →', () => screen = 'select');
    if (msgT > 0) { labelPill(msg, W / 2, 262, 15); R.text(msg, W / 2, 262, 15, LIME, 'center', '700'); }
  }
  function drawSelect() {
    R.setBackdrop(assets.art('backdrop'));
    R.environment(selChar, 55, elapsed, 480, 470);
    drawParticles();
    panel(230, 18, 500, 74, .66);
    R.text('CHOOSE YOUR PHILOSOPHER', W / 2, 46, 30, PARCH, 'center', '700');
    R.text('Choose who you walk as. Explore the world, meet each philosopher.', W / 2, 76, 14.5, DIM, 'center', '600');
    PHIL.forEach((ph, i) => {
      const x = 52 + i * 147, y = 108, w = 136, h = 312;
      const hov = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
      R.uiG.roundRect(x, y, w, h, 10).fill({ color: 0x0d120c, alpha: .95 });
      R.uiG.roundRect(x, y, w, h, 10).stroke({ color: hex(ph.color), width: hov ? 2 : 1, alpha: hov ? 1 : .7 });
      R.uiG.roundRect(x + 6, y + 6, w - 12, 128, 8).fill({ color: hex(ph.color), alpha: hov ? .16 : .09 });
      charSprite(i, x + w / 2, y + 128, hov ? 1.95 : 1.75, hov ? elapsed * 10 : 0, false, 'ui');
      const nm = ph.name.split(' ');
      if (nm.length > 1) R.text(nm.slice(0, -1).join(' '), x + w / 2, y + 148, 10.5, ph.color, 'center', '700');
      R.text(nm[nm.length - 1], x + w / 2, y + 166, 15.5, ph.color, 'center', '700');
      R.wrap(ph.dates, x + w / 2, y + 188, w - 14, 15, 10.5, DIM);
      R.wrap(ph.desc, x + w / 2, y + 228, w - 16, 15, 11, PARCH);
      const done = [0,1,2,3,4].filter(l => unlocked[i + '-' + (l + 1)]).length;
      R.text('●'.repeat(done) + '○'.repeat(5 - done), x + w / 2, y + 292, 13, GOLD, 'center', '700');
      buttons.push({ x, y, w, h, fn: () => { selChar = i; gotoHub(i); } });
      if (hov) selChar = i;
    });
    const ph = PHIL[selChar];
    panel(180, 432, 600, 36, .66);
    R.text(ph.ability, W / 2, 450, 15, ph.color, 'center', '700');
    btn(W / 2 - 110, 480, 220, 44, '← Title', () => screen = 'title', { small: true });
  }
  function drawLevels() {
    const ph = PHIL[selChar];
    R.setBackdrop(backdropFor(ph));
    R.environment(selChar, selChar * 10, elapsed, 300, 470);
    drawParticles();
    charSprite(selChar, 148, 392, 2.6, 0, false);
    R.sprite('world', 'boss-' + BOSS_KEYS[selChar], 148, 512, 1.25, { alpha: .95 });
    labelPill('Boss: ' + BOSS_NAMES[selChar], 148, 526, 11.5); R.text('Boss: ' + BOSS_NAMES[selChar], 148, 526, 11.5, GOLD, 'center', '700');
    panel(268, 30, 620, 150, .7);
    R.text(ph.name, 578, 66, 36, ph.color, 'center', '700');
    R.text(ph.dates, 578, 100, 15, DIM, 'center', '600');
    R.wrap(ph.desc, 578, 126, 580, 20, 14.5, PARCH);
    R.text(ph.ability, 578, 160, 14, GOLD, 'center', '700');
    ph.levels.forEach((lv, i) => {
      const y = 194 + i * 56, un = isUnlocked(selChar, i);
      btn(300, y, 556, 46, (un ? (i + 1) + '.  ' + lv.t + (i === 4 ? '   ⚔ BOSS' : '') : '🔒  ' + (i + 1) + '.  ' + lv.t),
        () => { if (un) startLevel(selChar, i); else flash('Finish the previous level first.'); },
        { small: true, color: ph.color, disabled: !un });
    });
    if (msgT > 0) { labelPill(msg, 578, 492, 15); R.text(msg, 578, 492, 15, '#fca5a5', 'center', '700'); }
    btn(300, 480, 200, 44, '← Back to world', () => gotoHub(selChar), { small: true });
    btn(512, 480, 200, 44, 'Switch walker', () => screen = 'select', { small: true });
  }
  // Teach-then-test: story/theory first, in plain language, before play.
  function teachPanel(x, y, w, top) {
    const t = TEACH[selChar][selLevel];
    let yy = y;
    for (const line of t.teach) { yy = R.wrapLeft(line, x, yy, w, 20, 14.5, PARCH, '400', top); yy += 6; }
    yy += 2;
    (top ? R.textTop : R.text)('WHAT YOU NEED TO KNOW', x, yy, 12.5, GOLD, 'left', '700'); yy += 22;
    yy = R.wrapLeft(t.know, x, yy, w, 20, 14.5, LIME, '600', top);
    return yy;
  }
  function drawIntro() {
    R.setBackdrop(backdropFor(L.ph));
    R.environment(selChar, selChar * 10 + selLevel, elapsed, 480, 470);
    drawParticles();
    if (L.boss) R.sprite('world', 'boss-' + L.boss.key, 872, 452, 1.7, {});
    charSprite(selChar, 92, 452, 2.0, 0, false);
    panel(150, 26, 700, 438, .88);
    R.text(L.ph.name + '  ·  LEVEL ' + (selLevel + 1) + ' OF 5' + (L.boss ? '  ·  BOSS: ' + L.boss.name : ''), 500, 52, 13.5, GOLD, 'center', '700');
    R.wrap(L.def.t, 500, 84, 660, 32, 30, PARCH);
    R.wrap(L.def.story, 500, 116, 640, 20, 14.5, DIM);
    const endY = teachPanel(182, 144, 636);
    const ctrl = { platform: 'A/D or \u2190/\u2192 move · SPACE jump' + (L.ph.name === 'SIMONE DE BEAUVOIR' ? ' · SHIFT freedom-dash' : ''),
      guide: 'A/D move · SPACE jump · walk to them, lead them to the gate',
      quiz: 'Click or press 1\u20134 · each question is timed · H re-reads this',
      order: 'Click in order · decoys cost a heart · H re-reads this',
      dodge: 'WASD / arrows · red blobs hunt you',
      balance: 'SPACE when the needle crosses the green' }[L.type];
    R.text('Objective: ' + objText(), 500, Math.max(endY + 12, 404), 14.5, PARCH, 'center', '700');
    R.text(ctrl + '  ·  ' + D().label + ' · ' + Math.ceil(timeLeft) + 's', 500, Math.max(endY + 34, 426), 12.5, DIM, 'center', '600');
    const replay = !!unlocked[selChar + '-' + (selLevel + 1)];
    btn(W / 2 - 130, 472, 260, 50, replay ? 'SKIP \u2192 PLAY (Enter)' : 'BEGIN (Enter)', () => screen = 'play', { color: L.ph.color });
  }
  // In-level codex: same teaching, timer paused while open.
  function drawCodex() {
    const g = R.topG;
    g.rect(0, 0, W, H).fill({ color: 0x050804, alpha: .86 });
    g.roundRect(130, 40, 700, 432, 10).fill({ color: 0x0d120c, alpha: 1 });
    g.roundRect(130, 40, 700, 432, 10).stroke({ color: 0x46523c, width: 1 });
    R.textTop('CODEX \u2014 ' + L.def.t, 500, 70, 22, PARCH, 'center', '700');
    R.textTop(L.ph.name + ' · timer paused' + (difficulty === 'story' ? '' : ' · first look cost 50 x' + D().mult), 500, 98, 13, GOLD, 'center', '700');
    teachPanel(182, 128, 636, true);
    const bx = W / 2 - 120, by = 484, bw = 240, bh = 46;
    buttons.push({ x: bx, y: by, w: bw, h: bh, fn: () => helpOpen = false });
    const hov = mouse.x >= bx && mouse.x <= bx + bw && mouse.y >= by && mouse.y <= by + bh;
    g.roundRect(bx, by, bw, bh, 8).fill({ color: hov ? hex(L.ph.color) : 0x111711, alpha: 1 });
    g.roundRect(bx, by, bw, bh, 8).stroke({ color: hex(L.ph.color), width: 1 });
    R.textTop('Back to the level (H)', W / 2, by + bh / 2 + 1, 15, hov ? '#141a10' : PARCH, 'center', '700');
  }
  function drawComplete() {
    R.setBackdrop(backdropFor(L.ph));
    R.environment(selChar, selChar * 10 + selLevel, elapsed, 480, 470);
    drawParticles();
    panel(220, 70, 520, 300, .72);
    R.text('✦', W / 2, 108, 32, GOLD, 'center', '700');
    R.text('LEVEL COMPLETE', W / 2, 152, 40, PARCH, 'center', '700');
    R.text(L.def.t, W / 2, 192, 19, L.ph.color, 'center', '700');
    charSprite(selChar, W / 2, 322, 1.9, elapsed * 10, false);
    R.text('Score ' + score + '   ·   Campaign total ' + totalScore, W / 2, 346, 17, PARCH, 'center', '700');
    const last = selLevel === 4, allDone = PHIL.every((_, i) => unlocked[i + '-done']);
    if (allDone) {
      labelPill('THE EXAMINED LIFE, COMPLETE. All six, all thirty ideas.', W / 2, 392, 16); R.text('THE EXAMINED LIFE, COMPLETE. All six, all thirty ideas.', W / 2, 392, 16, LIME, 'center', '700');
      btn(W / 2 - 140, 424, 280, 52, 'Play again', () => screen = 'select');
    } else if (last) {
      labelPill(L.ph.name + ' — life complete. Choose another philosopher.', W / 2, 392, 15.5); R.text(L.ph.name + ' — life complete. Choose another philosopher.', W / 2, 392, 15.5, LIME, 'center', '700');
      btn(W / 2 - 290, 424, 280, 52, 'Return to world', () => gotoHub(selChar));
      btn(W / 2 + 10, 424, 280, 52, 'Choose philosopher', () => screen = 'select', { small: true });
    } else {
      btn(W / 2 - 372, 424, 240, 52, 'Next level →', () => startLevel(selChar, selLevel + 1), { color: L.ph.color });
      btn(W / 2 - 120, 424, 240, 52, 'Return to world', () => gotoHub(selChar), { small: true });
      btn(W / 2 + 132, 424, 240, 52, 'Level select', () => screen = 'levels', { small: true });
    }
  }
  function drawFailed() {
    R.setBackdrop(backdropFor(L.ph));
    R.environment(selChar, selChar * 10 + selLevel, elapsed, 480, 470);
    if (L.boss) R.sprite('world', 'boss-' + L.boss.key, 790, 440, 2.0, {});
    panel(220, 84, 520, 290, .74);
    R.text('REFUTED', W / 2, 132, 46, '#fca5a5', 'center', '700');
    R.wrap(L.loseWhy || 'The argument collapsed.', W / 2, 182, 480, 26, 17, PARCH);
    charSprite(selChar, W / 2, 322, 1.7, 0, false);
    R.text('Every philosopher fails. The examined life continues.', W / 2, 348, 14.5, DIM, 'center', 'italic');
    btn(W / 2 - 372, 424, 240, 52, 'Try again', () => { startLevel(selChar, selLevel); screen = 'play'; }, { color: L.ph.color });
    btn(W / 2 - 120, 424, 240, 52, 'Return to world', () => gotoHub(selChar), { small: true });
    btn(W / 2 + 132, 424, 240, 52, 'Level select', () => screen = 'levels', { small: true });
  }

  /* ============ OPEN-WORLD HUB ============ */
  const ZONE_SKY = [['#0c2b3e','#155e75'],['#16200c','#3a4a16'],['#2b1d08','#7c4a12'],
                    ['#0d2812','#1e5c2e'],['#1b1030','#4c1d95'],['#2e1420','#7c2d4e']];
  const ZONE_GROUND = [0xc9a86a, 0x39412f, 0xd8c9a3, 0x2fa84f, 0x4b4458, 0x57424a];
  function drawHub() {
    R.setBackdrop(assets.art('backdrop'));
    const g = R.worldG;
    // six themed zones side by side, one connected world
    for (let z = 0; z < 6; z++) {
      const zx = z * ZONE_W;
      if (zx + ZONE_W < cam.x - 60 || zx > cam.x + W + 60) continue;
      const top = hex(ZONE_SKY[z][0]), bot = hex(ZONE_SKY[z][1]);
      for (let i = 0; i < 14; i++) {
        const f = i / 13;
        const r = ((top >> 16) & 255) + (((bot >> 16) & 255) - ((top >> 16) & 255)) * f;
        const gg = ((top >> 8) & 255) + (((bot >> 8) & 255) - ((top >> 8) & 255)) * f;
        const b = (top & 255) + ((bot & 255) - (top & 255)) * f;
        g.rect(zx, i * (H / 14), ZONE_W, H / 14 + 1).fill((r << 16) | (gg << 8) | b);
      }
      for (let i = 0; i < 46; i++)
        g.rect(zx + (i * 137.5 + z * 61) % ZONE_W, (i * 89.3) % 300, 2, 2)
          .fill({ color: 0xf5eeda, alpha: .10 + .28 * Math.abs(Math.sin(i * 3.7 + elapsed * .6)) });
      g.circle(zx + ZONE_W - 130, 92, 26).fill({ color: 0xf5eeda, alpha: .85 });
      g.circle(zx + ZONE_W - 130, 92, 42).fill({ color: 0xf5eeda, alpha: .12 });
      // hills + silhouettes
      g.moveTo(zx, 470);
      for (let x = 0; x <= ZONE_W; x += 60)
        g.lineTo(zx + x, 470 - 80 - Math.abs(Math.sin((zx + x + z * 300) * .007)) * 105);
      g.lineTo(zx + ZONE_W, 470).closePath().fill({ color: 0x0d120c, alpha: .38 });
      for (let i = 0; i < 5; i++) {
        const x = zx + 70 + i * 190 + ((z * 53 + i * 37) % 60), hgt = 130 + ((z * 71 + i * 43) % 120);
        g.rect(x, 470 - hgt, 34, hgt).fill({ color: 0x0d120c, alpha: .45 });
        g.rect(x - 5, 470 - hgt - 10, 44, 12).fill({ color: 0x0d120c, alpha: .5 });
        g.rect(x + 8, 470 - hgt + 26, 7, 10).fill({ color: 0xfde68a, alpha: .55 + .35 * Math.abs(Math.sin(elapsed * .9 + z + i)) });
      }
      if (z === 1) for (let i = 0; i < 11; i++) { // cave stalactites
        const x = zx + i * 92 + 16, len = 44 + ((i * 53) % 66);
        g.moveTo(x, 0).lineTo(x + 34, 0).lineTo(x + 17, len).closePath().fill({ color: 0x232a1c, alpha: .95 });
      }
      // ground + connecting path
      g.rect(zx, 470, ZONE_W, H - 470).fill(ZONE_GROUND[z]);
      g.rect(zx, 470, ZONE_W, 5).fill({ color: hex(PHIL[z].color), alpha: .65 });
      g.moveTo(zx, H); g.bezierCurveTo(zx + 260, 512, zx + 520, 486, zx + 760, 508);
      g.bezierCurveTo(zx + 860, 516, zx + 920, 502, zx + ZONE_W, 510);
      g.lineTo(zx + ZONE_W, H).closePath().fill({ color: 0xe6c98a, alpha: .34 });
      // props scattered through the zone
      const propNames = ['tree', 'column', 'lamp', 'bush', 'rock', 'tree2', 'column-dark', 'bush2'];
      for (let i = 0; i < 8; i++) {
        const x = zx + 60 + i * 118 + ((z * 97 + i * 61) % 52);
        if (Math.abs(x - zoneCenter(z)) < 120) continue;
        R.sprite('world', propNames[(i + z * 3) % propNames.length], x, 482, .95 + ((i * 29 + z) % 40) / 90, { alpha: .92 });
      }
      // portal door + philosopher NPC + sign
      const cx = zoneCenter(z), ph = PHIL[z], near = Math.abs(hub.x - cx) < 130;
      if (near) g.circle(cx, 416, 74 + Math.sin(elapsed * 4) * 6).fill({ color: hex(ph.color), alpha: .15 });
      g.roundRect(cx - 44, 356, 88, 116, 40).fill({ color: 0x0d120c, alpha: .88 });
      g.roundRect(cx - 44, 356, 88, 116, 40).stroke({ color: hex(ph.color), width: near ? 4 : 2.4 });
      g.roundRect(cx - 30, 372, 60, 100, 28).fill({ color: hex(ph.color), alpha: near ? .4 : .18 });
      const done = [0,1,2,3,4].filter(l => unlocked[z + '-' + (l + 1)]).length;
      charSprite(z, cx + 92, 470, 1.6, 0, hub.x < cx + 92);
      labelPill(ph.name, cx + 92 - cam.x, 352, 13);
      R.text(ph.name, cx + 92 - cam.x, 352, 13, ph.color, 'center', '700');
      labelPill(ZONES[z] + '  ·  ' + '●'.repeat(done) + '○'.repeat(5 - done), cx - cam.x, 330, 13.5);
      R.text(ZONES[z] + '  ·  ' + '●'.repeat(done) + '○'.repeat(5 - done), cx - cam.x, 330, 13.5, PARCH, 'center', '700');
      if (near) R.text('E', cx - cam.x, 300 + Math.sin(elapsed * 5) * 4, 20, LIME, 'center', '700');
      buttons.push({ x: cx - 60 - cam.x, y: 340, w: 220, h: 140,
        fn: () => { if (Math.abs(hub.x - cx) < 200) { selChar = z; screen = 'levels'; } else flash('Walk to ' + ph.name + ' in ' + ZONES[z] + ' first.'); } });
    }
    // ambient wanderers + fireflies
    for (const wn of wanderers) {
      if (wn.x < cam.x - 60 || wn.x > cam.x + W + 60) continue;
      const frame = Math.floor(elapsed * 7 + wn.ph) % 2 ? 1 : 2;
      R.sprite('world', `follower${wn.kind}-${frame}`, wn.x, wn.y, 1.22, { flip: wn.dir < 0, alpha: .92 });
    }
    for (let i = 0; i < 24; i++) {
      const fx = cam.x + ((i * 173 + Math.sin(elapsed * .7 + i * 2.1) * 40 + W) % W);
      const fy = 170 + ((i * 97) % 260) + Math.cos(elapsed * .9 + i) * 18;
      R.sprite('fx', 'spark', fx, fy, .7 + .5 * Math.abs(Math.sin(elapsed * 2 + i)),
        { alpha: .3 + .45 * Math.abs(Math.sin(elapsed * 1.7 + i * 3)), tint: 0xd9f99d, anchorY: .5 });
    }
    drawParticles();
    charSprite(selChar, hub.x, hub.y, 1.5, hub.run, hub.face < 0, 'world', hub.squash);
    // HUD: title, minimap with zone markers, prompt
    R.uiG.rect(0, 0, W, 54).fill({ color: 0x0d120c, alpha: .97 });
    R.uiG.rect(0, 54, W, 2).fill({ color: hex(PHIL[selChar].color), alpha: .7 });
    R.text('THE EXAMINED LIFE — walk the world', 16, 27, 15.5, PARCH, 'left', '700');
    const mw = 360, mx = W - mw - 16, my = 16;
    for (let z = 0; z < 6; z++) {
      R.uiG.roundRect(mx + z * (mw / 6) + 1, my, mw / 6 - 2, 22, 4)
        .fill({ color: hex(PHIL[z].color), alpha: Math.abs(hub.x - zoneCenter(z)) < ZONE_W / 2 ? .85 : .32 });
      R.text(PHIL[z].name.split(' ').pop().slice(0, 4).toUpperCase(), mx + z * (mw / 6) + mw / 12, my + 11, 9.5, '#141a10', 'center', '700');
    }
    R.uiG.circle(mx + mw * hub.x / HUB_W, my + 11, 5).fill(0xf5eeda);
    R.uiG.circle(mx + mw * hub.x / HUB_W, my + 11, 5).stroke({ color: 0x141a10, width: 1.6 });
    const z = nearZone();
    if (z >= 0) {
      panel(W / 2 - 340, 478, 680, 56);
      R.text('\u201C' + TEASERS[z] + '\u201D', W / 2, 496, 15, PHIL[z].color, 'center', 'italic');
      R.text('Press E — enter ' + PHIL[z].name + ' · ' + ZONES[z] + '  (or click the portal)', W / 2, 520, 14.5, LIME, 'center', '600');
    } else {
      panel(W / 2 - 340, 500, 680, 34);
      R.text('A/D walk · SPACE jump · meet a philosopher and press E · M sound', W / 2, 517, 14.5, PARCH, 'center', '600');
    }
    if (msgT > 0) { labelPill(msg, W / 2, 76, 15); R.text(msg, W / 2, 76, 15, LIME, 'center', '700'); }
    btn(16, 64, 170, 38, 'Switch walker', () => screen = 'select', { small: true });
  }
  function draw() {
    buttons.length = 0;
    if (screen !== prevScreen) { fade = Math.max(fade, .55); prevScreen = screen; }
    R.beginFrame();
    const scrolling = screen === 'hub' || (screen === 'play' && L &&
      (L.type === 'platform' || L.type === 'guide' || L.type === 'dodge'));
    if (scrolling) { const [ox, oy] = camOffset(); R.setCamera(ox, oy); }
    else R.setCamera(0, 0);
    if (screen === 'title') drawTitle();
    else if (screen === 'hub') drawHub();
    else if (screen === 'select') drawSelect();
    else if (screen === 'levels') drawLevels();
    else if (screen === 'intro') drawIntro();
    else if (screen === 'play') drawPlay();
    else if (screen === 'complete') drawComplete();
    else if (screen === 'failed') drawFailed();
    if (fade > 0) R.uiG.rect(0, 0, W, H).fill({ color: 0x050804, alpha: fade });
    R.endFrame();
  }

  return {
    update, draw, handleKey, handleClick, startLevel, PHIL,
    get screen() { return screen; }, set screen(s) { screen = s; },
    get difficulty() { return difficulty; },
    setChar(c) { selChar = c; },
    state() { return { screen, camX: Math.round(cam.x), camY: Math.round(cam.y), hubX: Math.round(hub.x), zone: nearZone(),
      ...(L ? { type: L.type, got: L.got, need: L.need, hearts: P.hearts, timeLeft: Math.round(timeLeft), foes: L.foes.length, boss: !!L.boss, worldW: L.worldW, worldH: L.worldH, px: Math.round(P.x), py: Math.round(P.y) } : {}) }; },
    gotoHub, toggleHelp,
    get helpOpen() { return helpOpen; },
  };
}
