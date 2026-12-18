// Fixed-size particle pool: preallocated once, reused forever.
// Zero allocation in update/draw hot paths.
export class ParticlePool {
  constructor(capacity = 160) {
    this.items = Array.from({ length: capacity },
      () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, color: '#fff' }));
    this.cursor = 0;
  }
  burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.items.length;
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 130;
      p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 50;
      p.life = .45 + Math.random() * .35; p.color = color;
    }
  }
  update(dt) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    }
  }
  draw(ctx) {
    for (const p of this.items) {
      if (p.life <= 0) continue;
      ctx.globalAlpha = Math.min(1, p.life * 2.4);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;
  }
}
