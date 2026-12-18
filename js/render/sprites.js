// Procedural pixel-art sprites, generated once at boot into Pixi textures.
// Chunky 2px pixels, nearest-neighbour scaling: rich detailed characters and
// props with zero external assets, so the build stays offline and small.
const U = 2; // one pixel-art pixel = 2 canvas px
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function px(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x * U, y * U, w * U, h * U); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

/* ---- philosopher configs: distinct hair, beard, robe, accessory ---- */
export const CHAR_ART = [
  { skin:'#e8b98a', hair:'#e8e4da', beard:'long',  robe:'#1d6f8e', trim:'#38bdf8', sash:'#f5eeda', acc:'scroll', hat:'wave' },   // Thales
  { skin:'#f0c297', hair:'#6b4a2f', beard:'full',  robe:'#e8dfc8', trim:'#65a30d', sash:'#a3e635', acc:'scroll', hat:'laurel' }, // Plato
  { skin:'#e0a878', hair:'#9a958c', beard:'bushy', robe:'#b45309', trim:'#fbbf24', sash:'#7c2d12', acc:'cup',    hat:'bald' },   // Socrates
  { skin:'#eec39b', hair:'#3a2a1c', beard:'neat',  robe:'#9a3412', trim:'#fb923c', sash:'#f5eeda', acc:'book',   hat:'laurel' }, // Aristotle
  { skin:'#f2c9a4', hair:'#241a2e', beard:'none',  robe:'#5b21b6', trim:'#a78bfa', sash:'#f5eeda', acc:'book',   hat:'bob' },    // Beauvoir
  { skin:'#f0c8a8', hair:'#f2efe8', beard:'none',  robe:'#374151', trim:'#f472b6', sash:'#f472b6', acc:'teapot', hat:'sides' },  // Russell
];

function drawPhilosopher(cfg, frame) {
  const c = makeCanvas(48, 64), g = c.getContext('2d');
  const bob = frame === 1 ? -1 : 0;
  const legSwing = frame === 1 ? 2 : frame === 2 ? -2 : 0;
  const armSwing = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const R = cfg.robe, Rd = shade(R, .68), Rl = shade(R, 1.25);
  // shadow
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(24, 61, 15, 4, 0, 0, 7); g.fill();
  // legs + sandals/shoes (stride under the robe hem)
  px(g, 9 + legSwing, 27 + bob, 3, 4, cfg.skin); px(g, 13 - legSwing, 27 + bob, 3, 4, cfg.skin);
  px(g, 8 + legSwing, 30, 5, 2, '#4a2f1d'); px(g, 12 - legSwing, 30, 5, 2, '#4a2f1d');
  // robe: flared trapezoid with shading, folds, hem trim
  for (let y = 0; y < 15; y++) {
    const w = 9 + Math.floor(y * .55), x = 12 - Math.floor(w / 2);
    px(g, x, 14 + y + bob, w, 1, y % 4 === 3 ? Rd : R);
    px(g, x, 14 + y + bob, 2, 1, Rd); px(g, x + w - 2, 14 + y + bob, 2, 1, Rl);
  }
  px(g, 5, 27 + bob, 15, 2, cfg.trim);               // hem band
  for (let i = 0; i < 5; i++) px(g, 7 + i * 3, 27 + bob, 1, 1, '#fff7dd'); // hem studs
  // sash diagonal
  for (let i = 0; i < 9; i++) px(g, 8 + i, 15 + i + bob, 2, 2, cfg.sash);
  px(g, 11, 18 + bob, 3, 3, '#d4a94e'); px(g, 12, 19 + bob, 1, 1, '#fff3c4'); // brooch
  // arms (sleeves + hands), swing with walk
  px(g, 5, 15 + bob + armSwing, 3, 6, Rd); px(g, 5, 21 + bob + armSwing, 3, 2, cfg.skin);
  px(g, 16, 15 + bob - armSwing, 3, 6, R);  px(g, 16, 21 + bob - armSwing, 3, 2, cfg.skin);
  // accessory in right hand
  const ay = 21 + bob - armSwing;
  if (cfg.acc === 'scroll') { px(g, 17, ay - 3, 4, 6, '#f5eeda'); px(g, 17, ay - 3, 4, 1, '#d4a94e'); px(g, 18, ay, 2, 1, '#8a7a55'); px(g, 18, ay + 2, 2, 1, '#8a7a55'); }
  if (cfg.acc === 'cup') { px(g, 17, ay - 2, 4, 3, '#d4a94e'); px(g, 18, ay + 1, 2, 2, '#b45309'); px(g, 17, ay - 2, 4, 1, '#7c4a12'); }
  if (cfg.acc === 'book') { px(g, 16, ay - 3, 5, 6, '#7c2d12'); px(g, 17, ay - 2, 3, 4, '#f5eeda'); px(g, 18, ay - 1, 1, 2, '#5b21b6'); }
  if (cfg.acc === 'teapot') { px(g, 17, ay - 2, 4, 3, '#f472b6'); px(g, 21, ay - 1, 1, 1, '#f472b6'); px(g, 18, ay - 3, 2, 1, '#fbcfe8'); }
  // neck + head
  px(g, 11, 12 + bob, 3, 3, shade(cfg.skin, .85));
  px(g, 8, 4 + bob, 9, 9, cfg.skin);
  px(g, 8, 4 + bob, 9, 1, shade(cfg.skin, 1.12)); px(g, 8, 12 + bob, 9, 1, shade(cfg.skin, .88));
  px(g, 7, 7 + bob, 1, 3, cfg.skin); px(g, 17, 7 + bob, 1, 3, cfg.skin); // ears
  // face: eyes, brows, nose, cheeks
  px(g, 10, 8 + bob, 2, 2, '#241a12'); px(g, 14, 8 + bob, 2, 2, '#241a12');
  px(g, 10, 8 + bob, 1, 1, '#fff'); px(g, 14, 8 + bob, 1, 1, '#fff');
  px(g, 10, 7 + bob, 2, 1, shade(cfg.hair, .8)); px(g, 14, 7 + bob, 2, 1, shade(cfg.hair, .8));
  px(g, 12, 9 + bob, 1, 2, shade(cfg.skin, .8));
  px(g, 9, 10 + bob, 2, 1, 'rgba(244,114,182,.55)'); px(g, 15, 10 + bob, 2, 1, 'rgba(244,114,182,.55)');
  if (cfg.beard === 'none') px(g, 11, 11 + bob, 3, 1, '#a34a3a'); // lips
  // hair / beard styles
  const Hc = cfg.hair, Hd = shade(Hc, .75);
  if (cfg.hat === 'bob') { // Beauvoir bob + headband
    px(g, 7, 2 + bob, 11, 4, Hc); px(g, 6, 4 + bob, 3, 11, Hc); px(g, 16, 4 + bob, 3, 11, Hc);
    px(g, 7, 2 + bob, 11, 1, shade(Hc, 1.6)); px(g, 8, 5 + bob, 9, 1, '#a78bfa');
    px(g, 6, 14 + bob, 3, 1, Hd); px(g, 16, 14 + bob, 3, 1, Hd);
  } else if (cfg.hat === 'bald') { // Socrates: bald dome, side tufts
    px(g, 9, 3 + bob, 7, 1, shade(cfg.skin, 1.15));
    px(g, 6, 5 + bob, 2, 5, Hc); px(g, 17, 5 + bob, 2, 5, Hc);
  } else if (cfg.hat === 'sides') { // Russell: white side hair
    px(g, 6, 4 + bob, 3, 7, Hc); px(g, 16, 4 + bob, 3, 7, Hc); px(g, 8, 3 + bob, 9, 2, Hc);
    px(g, 10, 12 + bob, 5, 1, Hc); // moustache
  } else { // full hair cap
    px(g, 7, 2 + bob, 11, 4, Hc); px(g, 7, 5 + bob, 2, 5, Hc); px(g, 16, 5 + bob, 2, 5, Hc);
    px(g, 8, 2 + bob, 9, 1, shade(Hc, 1.25));
  }
  if (cfg.hat === 'laurel') { for (let i = 0; i < 6; i++) { px(g, 7 + i * 2, 3 + bob - (i > 2 ? 1 : 0), 2, 2, i % 2 ? '#65a30d' : '#a3e635'); } }
  if (cfg.hat === 'wave') { px(g, 7, 1 + bob, 11, 2, '#38bdf8'); px(g, 9, 0 + bob, 3, 1, '#bae6fd'); px(g, 14, 0 + bob, 3, 1, '#e0f2fe'); }
  if (cfg.beard === 'long') { px(g, 9, 11 + bob, 7, 4, Hc); px(g, 10, 15 + bob, 5, 4, Hc); px(g, 11, 19 + bob, 3, 3, Hd); }
  if (cfg.beard === 'full') { px(g, 8, 11 + bob, 9, 4, Hc); px(g, 10, 15 + bob, 5, 2, Hd); }
  if (cfg.beard === 'bushy') { px(g, 7, 10 + bob, 11, 5, Hc); px(g, 9, 15 + bob, 7, 3, Hd); px(g, 11, 11 + bob, 3, 1, '#a34a3a'); }
  if (cfg.beard === 'neat') { px(g, 9, 11 + bob, 7, 3, Hc); px(g, 11, 11 + bob, 3, 1, '#a34a3a'); }
  return c;
}

const FOLLOWERS = [
  { skin:'#eec39b', hair:'#4a3520', beard:'full', robe:'#8a927c', trim:'#f5eeda', sash:'#d4a94e', acc:'none', hat:'full' },
  { skin:'#c98a5e', hair:'#1c1410', beard:'none', robe:'#a3b18a', trim:'#f5eeda', sash:'#7c3aed', acc:'book', hat:'bob' },
  { skin:'#f2c9a4', hair:'#8a4a2b', beard:'none', robe:'#7d8590', trim:'#f5eeda', sash:'#f472b6', acc:'none', hat:'bob' },
  { skin:'#8a5a3b', hair:'#14100c', beard:'neat', robe:'#b08968', trim:'#f5eeda', sash:'#38bdf8', acc:'scroll', hat:'full' },
];
function drawFollower(i, frame) { return drawPhilosopher(FOLLOWERS[i % FOLLOWERS.length], frame); }

/* ---- bosses: big detailed sprites (48x48 grid) ---- */
function bossCanvas(draw) { const c = makeCanvas(96, 96), g = c.getContext('2d'); draw(g); return c; }
const BOSSES = {
  storm: () => bossCanvas(g => { // The Storm
    for (const [x,y,w,h,col] of [[8,16,32,14,'#334155'],[4,22,40,12,'#475569'],[12,10,24,10,'#64748b'],[16,6,16,7,'#94a3b8'],[6,30,36,6,'#1e293b']]) px(g,x,y,w,h,col);
    px(g,14,20,5,5,'#facc15'); px(g,29,20,5,5,'#facc15'); px(g,15,21,2,2,'#111'); px(g,30,21,2,2,'#111');
    px(g,13,18,7,2,'#0f172a'); px(g,28,18,7,2,'#0f172a');
    for (let i=0;i<6;i++) px(g,17+i*2,30+(i%2),2,2,'#e2e8f0'); // teeth
    px(g,22,34,4,8,'#facc15'); px(g,20,40,5,3,'#fde047'); px(g,23,42,3,6,'#facc15'); // lightning tongue
    for (let i=0;i<8;i++) px(g,6+i*5,38+(i%3)*3,1,4,'#38bdf8'); // rain
  }),
  shadow: () => bossCanvas(g => { // The Shadow
    for (let y=0;y<34;y++){ const w=10+Math.floor(Math.sin(y/34*Math.PI)*16); px(g,24-Math.floor(w/2),6+y,w,1,y<8?'#1c1917':'#292524'); }
    for (let i=0;i<7;i++) px(g,10+i*4,40+(i%2)*3,3,5,'#1c1917'); // tattered hem
    px(g,16,16,5,3,'#a3e635'); px(g,27,16,5,3,'#a3e635'); px(g,18,17,1,1,'#052e05'); px(g,29,17,1,1,'#052e05');
    for (let i=0;i<5;i++) px(g,18+i*3,26,2,3,'#d6d3d1'); // grin teeth
    px(g,4,22,8,3,'#292524'); px(g,36,22,8,3,'#292524'); // claw arms
    for (let i=0;i<3;i++){ px(g,2+i*2,25,1,4,'#a8a29e'); px(g,42+i*2,25,1,4,'#a8a29e'); }
  }),
  jury: () => bossCanvas(g => { // Jury of Athens: bench + three stern heads
    px(g,2,30,44,14,'#57534e'); px(g,2,30,44,3,'#78716c'); px(g,6,36,36,2,'#44403c');
    for (let i=0;i<5;i++) px(g,5+i*9,33,3,9,'#44403c');
    [8,20,32].forEach((x,i)=>{
      px(g,x,14,9,11,'#e8b98a'); px(g,x-1,10,11,5,i===1?'#e8e4da':'#6b4a2f');
      px(g,x+1,24,7,6,i===1?'#e8e4da':'#9a958c'); // beard
      px(g,x+2,18,2,2,'#241a12'); px(g,x+6,18,2,2,'#241a12');
      px(g,x+1,17,3,1,'#241a12'); px(g,x+6,17,3,1,'#241a12'); // angry brows
      px(g,x-2,26,13,5,i===1?'#7c2d12':'#44403c'); // robes over bench
    });
    px(g,21,4,6,6,'#d4a94e'); px(g,23,10,2,5,'#92400e'); // gavel raised
  }),
  extremes: () => bossCanvas(g => { // Excess & Deficiency: two-headed
    px(g,14,24,20,20,'#7c2d12'); px(g,14,24,20,3,'#fb923c');
    // Excess head (big, red, shouting) left
    px(g,4,8,15,15,'#fca5a5'); px(g,3,5,17,5,'#dc2626'); px(g,7,13,3,3,'#111'); px(g,13,13,3,3,'#111');
    px(g,8,18,8,4,'#7f1d1d'); px(g,9,18,6,1,'#fff');
    // Deficiency head (small, pale, drooping) right
    px(g,31,14,10,10,'#e7e5e4'); px(g,30,11,12,4,'#a8a29e'); px(g,33,18,2,2,'#111'); px(g,37,18,2,2,'#111');
    px(g,34,22,4,1,'#78716c');
    px(g,6,28,9,4,'#fca5a5'); px(g,33,28,9,3,'#e7e5e4'); // arms: fat / thin
    px(g,18,32,12,3,'#fbbf24'); px(g,23,29,2,8,'#d4a94e'); // scales emblem
    px(g,16,40,5,4,'#fca5a5'); px(g,27,40,5,4,'#e7e5e4');
  }),
  gaze: () => bossCanvas(g => { // The Gaze: giant eye
    for (let y=0;y<26;y++){ const t=y/26, w=Math.floor(44*Math.sin(Math.PI*(0.12+0.76*t))); px(g,24-Math.floor(w/2),10+y,w,1,'#f5f0ff'); }
    for (let i=0;i<9;i++){ const x=4+i*5; px(g,x,8-Math.abs(i-4),2,5,'#241a2e'); px(g,x,34+Math.abs(i-4),2,5,'#241a2e'); } // lashes
    for (let y=0;y<18;y++){ const w=Math.floor(20*Math.sin(Math.PI*(y+.5)/18)); px(g,24-Math.floor(w/2),14+y,w,1,'#7c3aed'); }
    for (let y=0;y<10;y++){ const w=Math.floor(11*Math.sin(Math.PI*(y+.5)/10)); px(g,24-Math.floor(w/2),18+y,w,1,'#12081f'); }
    px(g,20,17,4,4,'#fff'); px(g,27,25,2,2,'#ddd6fe');
    for (const [x,y] of [[8,16],[38,14],[10,30],[36,31]]) px(g,x,y,4,1,'#f87171'); // veins
  }),
  drums: () => bossCanvas(g => { // Drums of War
    px(g,10,18,28,22,'#991b1b'); px(g,10,18,28,4,'#f5eeda'); px(g,10,36,28,4,'#7f1d1d');
    for (let i=0;i<6;i++){ px(g,12+i*5,22,2,14,i%2?'#fbbf24':'#450a0a'); }
    px(g,17,26,4,4,'#facc15'); px(g,27,26,4,4,'#facc15'); px(g,18,27,2,2,'#111'); px(g,28,27,2,2,'#111');
    for (let i=0;i<5;i++) px(g,19+i*2,33,2,2,'#fff');
    px(g,4,8,3,14,'#d4a94e'); px(g,2,5,7,5,'#f5eeda'); // drumstick L
    px(g,41,8,3,14,'#d4a94e'); px(g,39,5,7,5,'#f5eeda'); // drumstick R
    px(g,16,40,5,5,'#374151'); px(g,27,40,5,5,'#374151'); // boots
    px(g,20,10,8,6,'#374151'); px(g,19,8,10,3,'#111827'); px(g,23,11,2,2,'#f472b6'); // helmet
  }),
};
export const BOSS_KEYS = ['storm', 'shadow', 'jury', 'extremes', 'gaze', 'drums'];
export const BOSS_NAMES = ['THE STORM', 'THE SHADOW', 'THE JURY OF ATHENS', 'EXCESS & DEFICIENCY', 'THE GAZE', 'THE DRUMS OF WAR'];

/* ---- enemies: dark blob critters with red faces (reference vibe) ---- */
function drawBlob(body, face, frame) {
  const c = makeCanvas(40, 40), g = c.getContext('2d');
  const squash = frame ? 1 : 0;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(20, 37, 13, 3.5, 0, 0, 7); g.fill();
  // feet
  px(g, 5 + (frame ? 2 : 0), 16, 4, 3, shade(body, .7)); px(g, 11 - (frame ? 2 : 0), 16, 4, 3, shade(body, .7));
  // round body
  for (let y = 0; y < 13; y++) { const w = Math.floor(17 * Math.sin(Math.PI * (y + 1.5) / 15)); px(g, 10 - Math.floor(w / 2), 3 + y + squash, w, 1, y < 3 ? shade(body, 1.35) : body); }
  // spikes / ears
  px(g, 4, 2, 2, 4, shade(body, .8)); px(g, 14, 2, 2, 4, shade(body, .8)); px(g, 9, 0, 2, 3, shade(body, .8));
  // red face mask
  px(g, 6, 7 + squash, 8, 6, face); px(g, 6, 7 + squash, 8, 1, shade(face, 1.3));
  px(g, 7, 9 + squash, 2, 2, '#fff7dd'); px(g, 11, 9 + squash, 2, 2, '#fff7dd');
  px(g, 8, 10 + squash, 1, 1, '#111'); px(g, 12, 10 + squash, 1, 1, '#111');
  for (let i = 0; i < 3; i++) px(g, 8 + i * 2, 12 + squash, 1, 2, '#fff'); // fangs
  // stubby arms
  px(g, 1, 10 + (frame ? -2 : 0), 3, 3, shade(body, .85)); px(g, 16, 10 + (frame ? 0 : -2), 3, 3, shade(body, .85));
  return c;
}

/* ---- props & tiles ---- */
function drawTree(fruit) {
  const c = makeCanvas(56, 72), g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(28, 69, 18, 4, 0, 0, 7); g.fill();
  px(g, 12, 24, 4, 12, '#6b4226'); px(g, 13, 24, 2, 12, '#8a5a33');
  px(g, 8, 20, 4, 6, '#6b4226'); px(g, 16, 19, 4, 7, '#6b4226');
  const blobs = [[14,10,11],[8,14,8],[20,14,8],[11,5,8],[18,6,7],[14,16,9]];
  for (const [x,y,r] of blobs) { g.fillStyle = '#1e7a34'; g.beginPath(); g.arc(x*U, y*U, r*U*.62, 0, 7); g.fill(); }
  for (const [x,y,r] of blobs) { g.fillStyle = '#2fa84f'; g.beginPath(); g.arc((x-2)*U, (y-2)*U, r*U*.42, 0, 7); g.fill(); }
  g.fillStyle = '#57cc6a';
  for (let i = 0; i < 26; i++) g.fillRect(((i*37)%24+2)*U, ((i*23)%18+2)*U, 3, 3);
  g.fillStyle = fruit;
  for (const [x,y] of [[7,12],[13,7],[20,11],[10,17],[18,18],[15,13],[22,16]]) { g.beginPath(); g.arc(x*U, y*U, 4.5, 0, 7); g.fill(); g.fillStyle='#fff3c4'; g.fillRect(x*U-2,y*U-3,2,2); g.fillStyle=fruit; }
  return c;
}
function drawColumn(tint) {
  const c = makeCanvas(40, 110), g = c.getContext('2d');
  px(g, 3, 0, 14, 4, shade(tint, 1.15)); px(g, 5, 4, 10, 3, tint);
  for (let y = 7; y < 48; y++) { px(g, 5, y, 10, 1, y % 6 === 0 ? shade(tint, .82) : tint); px(g, 6, y, 2, 1, shade(tint, 1.2)); px(g, 12, y, 2, 1, shade(tint, .7)); }
  px(g, 3, 48, 14, 4, shade(tint, 1.1)); px(g, 2, 52, 16, 3, shade(tint, .85));
  return c;
}
function drawLamp() {
  const c = makeCanvas(32, 84), g = c.getContext('2d');
  px(g, 7, 14, 2, 26, '#1f2937'); px(g, 5, 40, 6, 2, '#111827');
  px(g, 4, 2, 8, 3, '#111827'); px(g, 5, 5, 6, 8, '#fde68a'); px(g, 6, 6, 4, 6, '#fff7dd');
  const grad = g.createRadialGradient(16, 18, 2, 16, 18, 30);
  grad.addColorStop(0, 'rgba(253,230,138,.55)'); grad.addColorStop(1, 'rgba(253,230,138,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 32, 48);
  return c;
}
function drawRock(tint) {
  const c = makeCanvas(44, 30), g = c.getContext('2d');
  for (let y = 0; y < 12; y++) { const w = 8 + Math.floor(Math.sin((y + 2) / 14 * Math.PI) * 13); px(g, 11 - Math.floor(w/2), 3 + y, w, 1, y < 3 ? shade(tint, 1.25) : tint); }
  px(g, 7, 6, 5, 2, shade(tint, 1.4)); px(g, 13, 10, 4, 2, shade(tint, .7));
  return c;
}
function drawBush(flower) {
  const c = makeCanvas(48, 32), g = c.getContext('2d');
  for (const [x,y,r] of [[12,10,8],[6,12,6],[18,12,6],[12,6,6]]) { g.fillStyle='#1e7a34'; g.beginPath(); g.arc(x*U,y*U,r*U*.6,0,7); g.fill(); }
  for (const [x,y,r] of [[10,8,5],[16,9,4]]) { g.fillStyle='#2fa84f'; g.beginPath(); g.arc(x*U,y*U,r*U*.6,0,7); g.fill(); }
  g.fillStyle = flower;
  for (const [x,y] of [[6,9],[12,5],[18,10],[9,13],[15,14]]) { g.fillRect(x*U-2,y*U-2,5,5); }
  return c;
}
function tileCanvas(base, speck, speck2, lines) {
  const c = makeCanvas(64, 64), g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 130; i++) { g.fillStyle = i % 3 ? speck : speck2; g.fillRect(rnd()*62, rnd()*62, 3, 3); }
  if (lines) { g.fillStyle = lines; g.fillRect(0, 0, 64, 3); g.fillRect(0, 32, 64, 3); g.fillRect(0, 0, 3, 32); g.fillRect(32, 32, 3, 32); }
  return c;
}
function drawOrb(color) {
  const c = makeCanvas(36, 36), g = c.getContext('2d');
  const grad = g.createRadialGradient(18, 18, 2, 18, 18, 18);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(.35, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(18, 18, 18, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.fillRect(13, 10, 4, 4);
  return c;
}
function drawHeart() {
  const c = makeCanvas(28, 26), g = c.getContext('2d');
  const rows = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
  rows.forEach((r, y) => { [...r].forEach((ch, x) => { if (ch === 'X') px(g, x + 2, y + 2, 1, 1, y < 2 ? '#f87171' : '#dc2626'); }); });
  px(g, 4, 4, 2, 2, '#fecaca');
  return c;
}
function drawVignette() {
  const c = makeCanvas(480, 270), g = c.getContext('2d');
  const grad = g.createRadialGradient(240, 135, 90, 240, 135, 300);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = grad; g.fillRect(0, 0, 480, 270);
  return c;
}
function drawSpark() {
  const c = makeCanvas(12, 12), g = c.getContext('2d');
  const grad = g.createRadialGradient(6, 6, 0, 6, 6, 6);
  grad.addColorStop(0, '#fff'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 12, 12);
  return c;
}

/* ---- per-philosopher environment themes ---- */
export const THEMES = [
  { sky:['#0c2b3e','#155e75'], far:'#0e3a4a', near:'#08222e', tile:'sand',  ground:'#c9a86a', accent:'#38bdf8', props:['tree','rock','bush'], hill:'#0d4257' }, // Thales shore
  { sky:['#16200c','#3a4a16'], far:'#1c2610', near:'#0d1206', tile:'cave',  ground:'#3a4433', accent:'#a3e635', props:['rock','column','bush'], hill:'#232f14' }, // Plato cave
  { sky:['#2b1d08','#7c4a12'], far:'#4a3010', near:'#241708', tile:'marble',ground:'#d8c9a3', accent:'#fbbf24', props:['column','tree','lamp'], hill:'#5c3d14' }, // Socrates agora
  { sky:['#0d2812','#1e5c2e'], far:'#14401f', near:'#0a2411', tile:'grass', ground:'#2fa84f', accent:'#fb923c', props:['tree','bush','column'], hill:'#1a5229' }, // Aristotle garden
  { sky:['#1b1030','#4c1d95'], far:'#2a1850', near:'#140a28', tile:'cobble',ground:'#4b4458', accent:'#a78bfa', props:['lamp','bush','rock'], hill:'#331e5e' }, // Beauvoir Paris
  { sky:['#2e1420','#7c2d4e'], far:'#471c30', near:'#200d16', tile:'cobble',ground:'#57424a', accent:'#f472b6', props:['lamp','tree','bush'], hill:'#57253c' }, // Russell London
];

export function buildTextures(PIXI) {
  const tex = {};
  const add = (name, canvas) => { const t = PIXI.Texture.from(canvas); t.source.scaleMode = 'nearest'; tex[name] = t; };
  CHAR_ART.forEach((cfg, i) => { for (let f = 0; f < 3; f++) add(`char${i}-${f}`, drawPhilosopher(cfg, f)); });
  for (let i = 0; i < 4; i++) for (let f = 0; f < 3; f++) add(`follower${i}-${f}`, drawFollower(i, f));
  for (const k of BOSS_KEYS) add('boss-' + k, BOSSES[k]());
  add('blob0-0', drawBlob('#2b2b3a', '#dc2626', 0)); add('blob0-1', drawBlob('#2b2b3a', '#dc2626', 1));
  add('blob1-0', drawBlob('#3a2438', '#f472b6', 0)); add('blob1-1', drawBlob('#3a2438', '#f472b6', 1));
  add('blob2-0', drawBlob('#24382e', '#fbbf24', 0)); add('blob2-1', drawBlob('#24382e', '#fbbf24', 1));
  add('tree', drawTree('#f97316')); add('tree2', drawTree('#facc15'));
  add('column', drawColumn('#d8c9a3')); add('column-dark', drawColumn('#6b7280'));
  add('lamp', drawLamp()); add('rock', drawRock('#6b7280')); add('rock-dark', drawRock('#3f4756'));
  add('bush', drawBush('#f472b6')); add('bush2', drawBush('#facc15'));
  add('tile-grass', tileCanvas('#27a047', '#1e7a34', '#57cc6a'));
  add('tile-sand', tileCanvas('#e6c98a', '#c9a86a', '#f5e3b0'));
  add('tile-cave', tileCanvas('#39412f', '#232a1c', '#55624a'));
  add('tile-marble', tileCanvas('#e3d5b3', '#cbbd97', '#f5eeda', '#b3a37e'));
  add('tile-cobble', tileCanvas('#4b4458', '#37313f', '#655b75', '#2c2733'));
  ['#38bdf8','#a3e635','#fbbf24','#fb923c','#a78bfa','#f472b6'].forEach((col, i) => add('orb' + i, drawOrb(col)));
  add('heart', drawHeart()); add('vignette', drawVignette()); add('spark', drawSpark());
  return tex;
}
