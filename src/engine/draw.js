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
/** flame of a candle at (x, y) = wick base; s scale; t time; lean = how far a draught bends it (radians, + to the right) */
export function flame(x, y, s, t, a = 1, lean = 0) {
  if (a <= 0) return;
  const f = 1 + .07 * Math.sin(t * 13 + x) + .05 * Math.sin(t * 23 + x * .7) + .04 * Math.sin(t * 5.3 + x * 1.3);
  const bend = lean + Math.sin(t * 3.1 + x) * .05 + Math.sin(t * 7.7 + x * .3) * .03 * (1 + Math.abs(lean) * 4);
  const tx = x + Math.sin(bend) * 30 * s, ty = y - Math.cos(bend) * 26 * s; // halos sit around the bright part of the flame
  glow(tx, ty, 320 * s * f, '#FF9A3A', .3 * a); glow(tx, ty, 120 * s * f, '#FFC46A', .55 * a); glow(tx, ty - 2 * s, 40 * s, '#FFE6A0', .8 * a);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(bend);
  const h = 46 * s * f, w = 10.5 * s, tip = Math.sin(t * 9 + x) * 2.5 * s - bend * 14 * s; // the tip trails behind the lean
  const g = ctx.createLinearGradient(0, 0, 0, -h); g.addColorStop(0, '#FFB04A'); g.addColorStop(.25, '#FFD86A'); g.addColorStop(.7, '#FFE9A0'); g.addColorStop(1, 'rgba(255,200,110,.6)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 2 * s); ctx.bezierCurveTo(-w * 1.1, -h * .1, -w * .9, -h * .55, tip, -h); ctx.bezierCurveTo(w * .9, -h * .55, w * 1.1, -h * .1, 0, 2 * s); ctx.fill();
  ctx.fillStyle = '#FFFCEE'; ctx.beginPath(); ctx.moveTo(0, -1 * s); ctx.bezierCurveTo(-w * .5, -h * .12, -w * .4, -h * .4, tip * .5, -h * .58); ctx.bezierCurveTo(w * .4, -h * .4, w * .5, -h * .12, 0, -1 * s); ctx.fill();
  ctx.fillStyle = 'rgba(90,120,255,.45)'; ctx.beginPath(); ctx.ellipse(0, -3 * s, w * .55, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  line(`M${x},${y + 4 * s} q${Math.sin(bend) * 4 * s},${-5 * s} ${Math.sin(bend) * 6 * s},${-10 * s}`, '#2A1A10', 2.5 * s);
}
/** a wisp of smoke from a snuffed wick, age in seconds */
export function smoke(x, y, age, s = 1) {
  if (age < 0 || age > 3) return; const a = 1 - age / 3;
  for (let i = 0; i < 3; i++) { const k = age * (1 + i * .15); line(`M${x},${y} q${Math.sin(k * 2 + i) * 14 * s},${-40 * s * k} ${Math.sin(k * 3 + i) * 10 * s},${-80 * s * k} t${Math.sin(k * 4 + i) * 16 * s},${-60 * s * k}`, `rgba(200,190,180,${.35 * a})`, (3 + age * 3) * s); }
}
/** falling snow across a world rect, n flakes, three depths */
export function snowfall(t, [x0, y0, w, h], n, o = {}) {
  for (let i = 0; i < n; i++) {
    const r = (k) => { const v = Math.sin(i * 71.3 + k * 31.7) * 9631.3; return v - Math.floor(v); }, z = .35 + r(3) * .9;
    const x = x0 + (((r(1) * w + t * (o.wind ?? 30) * z + Math.sin(t * 1.1 + i) * 18 * z) % w) + w) % w, y = y0 + ((r(2) * h + t * (o.v ?? 70) * z) % h);
    dot(x, y, (o.s ?? 5) * z, `rgba(250,252,255,${(.35 + .55 * r(4)) * (o.a ?? 1)})`);
  }
}
