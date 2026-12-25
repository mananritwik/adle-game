// A real kaleidoscope: one wedge of drifting truck-art shapes, mirrored twelve times.
const COLORS = ['#d2301c', '#ffc61a', '#0c7d4d', '#e2357c', '#2ba5d8', '#174a9c', '#f07a1a', '#fffaf0'];
export function kaleidoscope(canvas, calm) {
  const ctx = canvas.getContext('2d'), S = 480, R = S / 2, WEDGES = 12, A = Math.PI / (WEDGES / 2);
  canvas.width = canvas.height = S;
  const tile = document.createElement('canvas'); tile.width = tile.height = R;
  const t = tile.getContext('2d');
  const bits = Array.from({ length: 64 }, (_, i) => ({ r: i < 16 ? 20 + Math.random() * 120 : 130 + Math.random() * 125, a: Math.random() * 6.28, s: 11 + Math.random() * 22, c: COLORS[i % 8], k: i % 4, v: (Math.random() - .5) * .9 }));
  let angle = 0, speed = 0, last = 0, visible = true;
  function wedge() {
    t.fillStyle = '#8e1a12'; t.fillRect(0, 0, R, R);
    for (const b of bits) {
      const a = b.a + angle * b.v, turn = A * (.5 + .5 * Math.sin(a)), x = b.r * Math.cos(turn), y = b.r * Math.sin(turn);
      t.save(); t.translate(x, y); t.rotate(a * 2 + angle);
      t.fillStyle = b.c; t.strokeStyle = b.c === '#fffaf0' ? '#d2301c' : '#fffaf0'; t.lineWidth = 2.5; t.beginPath();
      if (b.k === 0) t.arc(0, 0, b.s * .55, 0, 6.3);
      else if (b.k === 1) { t.moveTo(0, -b.s); t.quadraticCurveTo(b.s * .8, 0, 0, b.s); t.quadraticCurveTo(-b.s * .8, 0, 0, -b.s); }
      else if (b.k === 2) { t.moveTo(0, -b.s * .7); t.lineTo(b.s * .7, 0); t.lineTo(0, b.s * .7); t.lineTo(-b.s * .7, 0); t.closePath(); }
      else { t.moveTo(0, -b.s * .8); t.lineTo(b.s * .7, b.s * .5); t.lineTo(-b.s * .7, b.s * .5); t.closePath(); }
      t.fill(); t.stroke(); t.restore();
    }
  }
  function draw() {
    wedge();
    ctx.clearRect(0, 0, S, S);
    for (let i = 0; i < WEDGES; i++) {
      ctx.save(); ctx.translate(R, R); ctx.rotate(i * A + angle * .12);
      if (i % 2) ctx.scale(1, -1), ctx.rotate(-A);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, -.006, A + .006); ctx.closePath(); ctx.clip();
      ctx.drawImage(tile, 0, 0); ctx.restore();
    }
  }
  function frame(now) {
    if (!visible) return;
    if (!document.hidden && now - last > 32) { angle += .006 + speed; speed *= .94; draw(); last = now; }
    requestAnimationFrame(frame);
  }
  draw();
  if (!calm) requestAnimationFrame(frame);
  return {
    spin(power = .16) { if (calm) { angle += .8; draw(); } else speed += power; },
    show(on) { if (on && !visible) { visible = true; if (!calm) requestAnimationFrame(frame); } else visible = on; },
  };
}
