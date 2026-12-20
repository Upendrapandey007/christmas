// Flat ink-and-colour helpers for crisp details drawn over the painted layers.
import { ctx, TAU } from './core.js';
import { rgba } from './paint.js';
export const INK = '#46302F';
export const P2 = (d) => (typeof d === 'string' ? new Path2D(d) : d);
export function ink(d, fill, w = 4, col = INK) { const p = P2(d); if (fill) { ctx.fillStyle = fill; ctx.fill(p); } if (w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(p); } return p; }
export const line = (d, col = INK, w = 4) => ink(d, null, w, col);
export const dot = (x, y, r, c, ry = r, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, r), Math.max(0, ry), rot, 0, TAU); ctx.fill(); };
export function glow(x, y, r, c = '#FFD27A', a = .7, mode = 'screen') {
  if (a <= 0 || r <= 0) return; ctx.save(); ctx.globalCompositeOperation = mode; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(.35, rgba(c, a * .45)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
export function at(x, y, s, r, fn) { ctx.save(); ctx.translate(x, y); if (r) ctx.rotate(r); ctx.scale(s, s); fn(); ctx.restore(); }
/** text in one of the site's faces: 'fell' (storybook), 'fellsc', 'fellit', 'elite' (typewriter) */
export function text(s, x, y, size, o = {}) {
  ctx.save(); ctx.font = `${size}px ${{ fell: 'Fell', fellsc: 'FellSC', fellit: 'FellIt', elite: 'Elite' }[o.face || 'fell']}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.ls) ctx.letterSpacing = o.ls + 'px'; if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur ?? 12; }
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw || 4; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = o.color || INK; ctx.fillText(s, x, y); ctx.restore();
}
/** flame of a candle at (x, y) = wick base; s scale; t time; also casts its halo */
export function flame(x, y, s, t, a = 1) {
  if (a <= 0) return; const f = 1 + .08 * Math.sin(t * 13 + x) + .05 * Math.sin(t * 23 + x * .7), sway = Math.sin(t * 3.1 + x) * 2 * s;
  glow(x, y - 8 * s, 320 * s * f, '#FF9A3A', .3 * a); glow(x, y - 8 * s, 120 * s * f, '#FFC46A', .55 * a); glow(x, y - 10 * s, 40 * s, '#FFE6A0', .8 * a);
  ctx.save(); ctx.globalAlpha *= a;
  ink(`M${x},${y} q${-11 * s},${-14 * s} ${sway},${-40 * s * f} q${11 * s},${26 * s * f} ${-sway},${40 * s}Z`, '#FFD86A', 0);
  ink(`M${x},${y} q${-5 * s},${-8 * s} ${sway * .5},${-20 * s * f} q${5 * s},${12 * s} ${-sway * .5},${20 * s}Z`, '#FFFBEA', 0);
  line(`M${x},${y + 4 * s} v${-8 * s}`, '#2A1A10', 2.5 * s); ctx.restore();
}
/** falling snow across a world rect, n flakes, three depths */
export function snowfall(t, [x0, y0, w, h], n, o = {}) {
  for (let i = 0; i < n; i++) {
    const r = (k) => { const v = Math.sin(i * 71.3 + k * 31.7) * 9631.3; return v - Math.floor(v); }, z = .35 + r(3) * .9;
    const x = x0 + (((r(1) * w + t * (o.wind ?? 30) * z + Math.sin(t * 1.1 + i) * 18 * z) % w) + w) % w, y = y0 + ((r(2) * h + t * (o.v ?? 70) * z) % h);
    dot(x, y, (o.s ?? 5) * z, `rgba(250,252,255,${(.35 + .55 * r(4)) * (o.a ?? 1)})`);
  }
}
