// PixiJS rendering stage: layered scene graph with pooled sprites/texts and
// redrawn Graphics layers. Immediate-mode API for game code, retained-mode
// Pixi underneath — no display-object churn per frame.
import { W, H } from '../config.js';
import { buildTextures, THEMES } from './sprites.js';

const PIXI = window.PIXI;

export async function createStage() {
  const app = new PIXI.Application();
  await app.init({ width: W, height: H, background: 0x0b0e0a, antialias: false, resolution: 1, preference: 'webgl', powerPreference: 'high-performance' });
  app.canvas.id = 'game';
  document.getElementById('wrap').appendChild(app.canvas);

  const tex = buildTextures(PIXI);
  const layers = {};
  for (const name of ['bg', 'par', 'world', 'fx', 'ui', 'top']) {
    layers[name] = new PIXI.Container();
    app.stage.addChild(layers[name]);
  }
  const bgG = new PIXI.Graphics(); layers.bg.addChild(bgG);
  const envSprite = new PIXI.Sprite(); envSprite.width = W; envSprite.height = H;
  layers.bg.addChild(envSprite);
  const backdrop = new PIXI.Sprite(); backdrop.width = W; backdrop.height = H; backdrop.alpha = .38;
  layers.bg.addChild(backdrop);
  let envKey = '', envRT = null, envW = W, envH = H;
  const parG = new PIXI.Graphics(); layers.par.addChild(parG);
  // Camera: world/fx layers scroll, env backdrop scrolls 1:1 (it is world-sized),
  // ui/top stay fixed. Parallax graphics are drawn in screen space each frame.
  function setCamera(x, y) {
    layers.world.position.set(-x, -y); layers.fx.position.set(-x, -y);
    envSprite.x = -x; envSprite.y = -y;
  }
  const worldG = new PIXI.Graphics(); layers.world.addChild(worldG);
  const uiG = new PIXI.Graphics(); layers.ui.addChild(uiG);
  const vignette = new PIXI.Sprite(tex.vignette); vignette.width = W; vignette.height = H;
  layers.top.addChild(vignette);

  // ---- sprite pool (per layer) ----
  const pools = { bg: [], world: [], fx: [], ui: [] };
  const used = { bg: 0, world: 0, fx: 0, ui: 0 };
  function sprite(layer, name, x, y, scale, opts = {}) {
    const pool = pools[layer];
    let s = pool[used[layer]];
    if (!s) { s = new PIXI.Sprite(); s.anchor.set(.5, 1); layers[layer].addChild(s); pool.push(s); }
    used[layer]++;
    s.texture = tex[name]; s.visible = true;
    s.x = x; s.y = y;
    const sc = scale || 1;
    s.scale.set((opts.flip ? -sc : sc), sc);
    s.alpha = opts.alpha !== undefined ? opts.alpha : 1;
    s.tint = opts.tint || 0xffffff;
    s.rotation = opts.rot || 0;
    if (opts.anchorY !== undefined) s.anchor.set(.5, opts.anchorY);
    else s.anchor.set(.5, 1);
    return s;
  }

  // ---- text pool ----
  const textPool = []; let textUsed = 0;
  function text(str, x, y, size, color, align, weight) {
    let t = textPool[textUsed];
    if (!t) { t = new PIXI.Text({ text: '', style: {} }); layers.ui.addChild(t); textPool.push(t); }
    textUsed++;
    if (t.text !== str) t.text = str;
    t.visible = true;
    const styleKey = size + '|' + color + '|' + weight;
    if (t._styleKey !== styleKey) { t._styleKey = styleKey;
    // Minimal UI typography: clean sans, semibold max, no shadow, no stroke.
    // Contrast comes from solid backing panels, never from text effects.
    const w = weight === '700' ? '600' : weight === '600' ? '500' : '400';
    t.style = {
      fontFamily: 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      fontSize: size || 16,
      fontWeight: w,
      fontStyle: weight === 'italic' ? 'italic' : 'normal',
      fill: color || '#f5eeda',
      letterSpacing: size >= 28 ? 1 : 0,
    };
    t.resolution = 2; }
    t.anchor.set(align === 'left' ? 0 : align === 'right' ? 1 : .5, .5);
    t.x = x; t.y = y;
    return t;
  }
  function wrap(str, x, y, maxW, lh, size, color) {
    const words = str.split(' '); let line = '', yy = y;
    const measure = s => s.length * size * .47;
    for (const w of words) {
      if (measure(line + w) > maxW && line) { text(line.trim(), x, yy, size, color, 'center', '400'); line = ''; yy += lh; }
      line += w + ' ';
    }
    text(line.trim(), x, yy, size, color, 'center', '400');
    return yy;
  }

  // seeded scatter so environments are stable per level
  function seeded(seed) { let s = seed * 9973 + 12345; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
  const hex = css => parseInt(css.slice(1), 16);

  // Rich themed environment: gradient sky, stars/motes, parallax hills and
  // silhouettes, tiled ground with a sandy path, scattered props, fireflies.
  function environment(charIdx, seed, elapsed, camX, groundY, worldW = W, worldH = H) {
    const th = THEMES[charIdx % THEMES.length];
    const key = charIdx + '|' + seed + '|' + groundY + '|' + worldW + '|' + worldH;
    // animated motes + fireflies every frame (cheap sprites)
    // dynamic parallax layer: translucent columns/hills at 45% camera rate
    parG.clear();
    {
      const off = -((camX * .45) % 280);
      parG.moveTo(-60, groundY);
      for (let x = -60; x <= W + 60; x += 60)
        parG.lineTo(x + off * .4, groundY - 70 - Math.abs(Math.sin((x + camX * .45 + seed * 40) * .006)) * 90);
      parG.lineTo(W + 60, groundY).closePath().fill({ color: hex(th.hill), alpha: .28 });
      for (let i = 0; i < 6; i++) {
        const x = i * 280 + off + 60, hgt = 150 + ((i * 67 + seed * 13) % 110);
        parG.rect(x, groundY - hgt, 30, hgt).fill({ color: hex(th.far), alpha: .30 });
        parG.rect(x - 5, groundY - hgt - 10, 40, 12).fill({ color: hex(th.far), alpha: .34 });
      }
    }
    for (let i = 0; i < 22; i++) {
      const fx = camX + ((i * 173 + Math.sin(elapsed * .7 + i * 2.1) * 36 + W) % W);
      const fy = 150 + ((i * 97) % 280) + Math.max(0, groundY - 470) + Math.cos(elapsed * .9 + i) * 18;
      sprite('fx', 'spark', fx, fy, .7 + .5 * Math.abs(Math.sin(elapsed * 2 + i)), { alpha: .35 + .45 * Math.abs(Math.sin(elapsed * 1.7 + i * 3)), tint: 0xd9f99d, anchorY: .5 });
    }
    if (key === envKey) return;
    envKey = key;
    const envC = new PIXI.Container();
    const g = new PIXI.Graphics(); envC.addChild(g);
    const envSprite2 = (name, x, y, scale, opts = {}) => {
      const sp = new PIXI.Sprite(tex[name]); sp.anchor.set(.5, opts.anchorY !== undefined ? opts.anchorY : 1);
      sp.x = x; sp.y = y; sp.scale.set(scale); sp.alpha = opts.alpha !== undefined ? opts.alpha : 1;
      if (opts.tint) sp.tint = opts.tint;
      envC.addChild(sp); return sp;
    };
    // sky gradient bands
    const top = hex(th.sky[0]), bot = hex(th.sky[1]);
    for (let i = 0; i < 18; i++) {
      const f = i / 17;
      const r = ((top >> 16) & 255) + (((bot >> 16) & 255) - ((top >> 16) & 255)) * f;
      const gg = ((top >> 8) & 255) + (((bot >> 8) & 255) - ((top >> 8) & 255)) * f;
      const b = (top & 255) + ((bot & 255) - (top & 255)) * f;
      g.rect(0, i * (worldH / 18), worldW, worldH / 18 + 1).fill((r << 16) | (gg << 8) | b);
    }
    // moon / sun glow
    g.circle(worldW - 150, 86, 30).fill({ color: 0xf5eeda, alpha: .9 });
    g.circle(worldW - 150, 86, 46).fill({ color: 0xf5eeda, alpha: .14 });
    g.circle(worldW - 162, 78, 26).fill({ color: top, alpha: .55 });
    // stars / dust motes
    for (let i = 0; i < Math.round(70 * worldW / W); i++) {
      const sx = (i * 137.5) % worldW, sy = (i * 89.3) % (worldH * .62);
      g.rect(sx, sy, 2, 2).fill({ color: 0xf5eeda, alpha: .12 + .3 * Math.abs(Math.sin(i * 3.7 + elapsed * .6)) });
    }
    // far parallax hills
    g.moveTo(-60, groundY);
    for (let x = -60; x <= worldW + 60; x += 60) g.lineTo(x, groundY - 90 - Math.abs(Math.sin((x + seed * 40) * .008)) * 110);
    g.lineTo(worldW + 60, groundY).closePath().fill({ color: hex(th.hill), alpha: .75 });
    // far silhouettes: columns / rooftops
    const rnd = seeded(seed + 7);
    for (let i = 0; i < Math.round(7 * worldW / W); i++) {
      const x = 40 + i * 140 + rnd() * 40;
      const hgt = 120 + rnd() * 130;
      g.rect(x, groundY - hgt, 34, hgt).fill({ color: hex(th.far), alpha: .85 });
      g.rect(x - 5, groundY - hgt - 10, 44, 12).fill({ color: hex(th.far), alpha: .9 });
      for (let wy = 0; wy < 4; wy++) if (rnd() > .45)
        g.rect(x + 7 + (wy % 2) * 14, groundY - hgt + 22 + Math.floor(wy / 2) * 34, 7, 10)
          .fill({ color: 0xfde68a, alpha: .5 + .4 * Math.abs(Math.sin(elapsed * .8 + i + wy)) });
    }
    // near hill band
    g.moveTo(-60, groundY + 6);
    for (let x = -60; x <= worldW + 60; x += 50) g.lineTo(x, groundY - 26 - Math.abs(Math.sin((x + seed * 90) * .011)) * 46);
    g.lineTo(worldW + 60, groundY + 6).closePath().fill({ color: hex(th.near), alpha: .9 });
    // tiled ground strip + sandy path
    const tile = tex['tile-' + th.tile];
    for (let x = 0; x < worldW; x += 64) {
      const s = envSprite2('tile-' + th.tile, x + 32, worldH, 1, { anchorY: 1 });
      s.width = 64; s.height = worldH - groundY; s.y = worldH;
      const s2 = envSprite2('tile-' + th.tile, x + 32, groundY + 26, 1, {});
      s2.width = 64; s2.height = 26; s2.tint = 0xdddddd;
    }
    g.rect(0, groundY, worldW, 5).fill({ color: hex(th.accent), alpha: .55 });
    // winding sandy path (reference-image vibe)
    g.moveTo(-40, worldH);
    for (let x = 0; x <= worldW; x += 320)
      g.bezierCurveTo(x + 110, groundY + 62, x + 210, groundY + 20, x + 320, groundY + 46);
    g.lineTo(worldW + 40, worldH).closePath().fill({ color: 0xe6c98a, alpha: .30 });
    // scattered props
    const prnd = seeded(seed + 31);
    for (let i = 0; i < Math.round(9 * worldW / W); i++) {
      const kind = th.props[i % th.props.length];
      const x = 36 + prnd() * (worldW - 72), sc = .8 + prnd() * .7;
      const name = kind === 'tree' ? (i % 2 ? 'tree' : 'tree2')
        : kind === 'column' ? (i % 2 ? 'column' : 'column-dark')
        : kind === 'bush' ? (i % 2 ? 'bush' : 'bush2')
        : kind === 'rock' ? (i % 2 ? 'rock' : 'rock-dark') : 'lamp';
      envSprite2(name, x, groundY + 10 + prnd() * 12, sc * .82, { alpha: .8 });
    }
    // Plato cave dressing: stalactites + shaft of light
    if (charIdx % THEMES.length === 1) {
      for (let i = 0; i < Math.round(12 * worldW / W); i++) { const x = i * 86 + 20, len = 46 + ((i * 53) % 70);
        g.moveTo(x, 0).lineTo(x + 34, 0).lineTo(x + 17, len).closePath().fill({ color: 0x232a1c, alpha: .95 }); }
      g.moveTo(worldW - 260, 0).lineTo(worldW - 170, 0).lineTo(worldW - 80, groundY).lineTo(worldW - 200, groundY).closePath().fill({ color: 0xf5eeda, alpha: .10 });
    }
    if (!envRT || envW !== worldW || envH !== worldH) {
      if (envRT) envRT.destroy(true);
      envRT = PIXI.RenderTexture.create({ width: worldW, height: worldH });
      envW = worldW; envH = worldH;
    }
    app.renderer.render({ container: envC, target: envRT, clear: true });
    envSprite.texture = envRT; envSprite.width = worldW; envSprite.height = worldH;
    envC.destroy({ children: true });
  }

  function setBackdrop(img) {
    if (img && img.complete && img.naturalWidth) {
      if (!backdrop.texture || backdrop.texture.source.resource !== img) {
        backdrop.texture = PIXI.Texture.from(img);
      }
      backdrop.visible = true;
    } else backdrop.visible = false;
  }

  function beginFrame() {
    bgG.clear(); parG.clear(); worldG.clear(); uiG.clear();
    used.bg = used.world = used.fx = used.ui = 0; textUsed = 0;
  }
  function endFrame() {
    for (const layer of Object.keys(pools))
      for (let i = used[layer]; i < pools[layer].length; i++) pools[layer][i].visible = false;
    for (let i = textUsed; i < textPool.length; i++) textPool[i].visible = false;
  }

  return {
    app, canvas: app.canvas, tex, layers, bgG, worldG, uiG,
    sprite, text, wrap, environment, setBackdrop, beginFrame, endFrame, setCamera,
    get fps() { return app.ticker.FPS; },
  };
}
