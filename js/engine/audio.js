// WebAudio music + SFX, generated locally. Sponsor voice files (baked-in
// audio under assets/voices/) layer on top via engine/assets.js; if absent,
// this module is the complete sound of the game. No network, no keys.
let AC = null, musicOn = true, noteTimer = 0, noteIdx = 0;
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
const SEQ = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

function unlock() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f, d, type, v, slide) {
  if (!AC || !musicOn) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine'; o.frequency.value = f;
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, AC.currentTime + d);
  g.gain.setValueAtTime(v || .08, AC.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
  o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
}
export const sfx = {
  jump: () => tone(300, .15, 'square', .04, 600),
  orb: () => { tone(880, .12, 'sine', .07); setTimeout(() => tone(1320, .15, 'sine', .06), 60); },
  hurt: () => tone(160, .25, 'sawtooth', .07, 70),
  good: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .08), i * 90)),
  bad: () => tone(220, .3, 'sawtooth', .06, 110),
  click: () => tone(660, .06, 'triangle', .05),
  gate: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .08), i * 110)),
};
export const audio = {
  unlock,
  toggle() { musicOn = !musicOn; return musicOn; },
  get on() { return musicOn; },
  tick(dt) {
    if (!AC || !musicOn) return;
    noteTimer -= dt;
    if (noteTimer <= 0) {
      noteTimer = .42;
      tone(SCALE[SEQ[noteIdx % SEQ.length]] / 2, .5, 'triangle', .035);
      if (noteIdx % 4 === 0) tone(SCALE[SEQ[noteIdx % SEQ.length]] / 4, 1.6, 'sine', .05);
      noteIdx++;
    }
  },
};
