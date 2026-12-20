// Feathered dove wings: a three-bone arm (shoulder, elbow, wrist) carrying primaries, secondaries and coverts.
// Each feather is its own shape, so the wing opens, fans on the downstroke and folds back on the upstroke.
import { ctx, TAU, clamp, lerp } from '../engine/core.js';
import { rgba, mix } from '../engine/paint.js';

const INK = '#5A4636';
function feather(x, y, ang, len, wid, shade, gold) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const w = wid, c = len * .08;
  const p = new Path2D(`M0,0 C${len * .25},${-w} ${len * .75},${-w * .9 + c} ${len},${c * .6} C${len * .8},${w * .7 + c} ${len * .3},${w * .9} 0,0Z`);
  const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, mix('#F4EEDF', '#C9BBA0', shade)); g.addColorStop(.75, mix('#FBF7EC', '#D8CCB2', shade)); g.addColorStop(1, mix('#F6E2B0', '#D8C08A', shade * .5));
  ctx.fillStyle = g; ctx.fill(p);
  if (gold) { ctx.save(); ctx.clip(p); ctx.strokeStyle = rgba('#E8B858', .35 * gold); ctx.lineWidth = w * .5; ctx.beginPath(); ctx.moveTo(len * .55, -w * .7); ctx.quadraticCurveTo(len * .9, -w * .2, len, c * .6); ctx.stroke(); ctx.restore(); }
  ctx.strokeStyle = rgba(INK, .75); ctx.lineWidth = Math.max(1, wid * .09); ctx.stroke(p);
  ctx.strokeStyle = rgba('#9A8A70', .6); ctx.lineWidth = Math.max(.8, wid * .06); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -w * .1, len * .96, c * .5); ctx.stroke();
  ctx.restore();
}
/**
 * one wing. (sx, sy) shoulder; dir +1 right wing, -1 left; L span; open 0 folded .. 1 spread;
 * beat = flap phase in turns (0 top of the upstroke, .5 bottom of the downstroke); glide 0..1 holds the wing out flat
 */
export function wing(sx, sy, dir, L, open, beat, glide = 0) {
  if (open <= 0) return { tip: [sx, sy] };
  const down = .5 - .5 * Math.cos(beat * TAU);           // 0 up .. 1 down
  const flap = lerp(lerp(-1.05, .45, down), -.18, glide); // shoulder angle (screen: negative = up)
  const bend = lerp(lerp(.95, .12, down), .15, glide);    // wrist folds on the upstroke
  const fan = lerp(lerp(.45, 1, down), .9, glide) * open;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(dir, 1);
  // folded wings lie along the envelope; opening swings them out
  const o = clamp(open), a0 = lerp(1.35, flap, o), L1 = L * .3 * lerp(.55, 1, o), L2 = L * .38 * lerp(.5, 1, o), L3 = L * .32 * lerp(.5, 1, o);
  const e = [Math.cos(a0) * L1, Math.sin(a0) * L1], a1 = a0 - bend * .35 * o, w = [e[0] + Math.cos(a1) * L2, e[1] + Math.sin(a1) * L2], a2 = a1 + bend * .9 * o - .1;
  const tip = [w[0] + Math.cos(a2) * L3, w[1] + Math.sin(a2) * L3];
  const fw = L * .055;
  // primaries: from the hand, fanning from trailing to leading edge
  for (let i = 0; i < 10; i++) { const u = i / 9, px = lerp(w[0], tip[0], u * .9), py = lerp(w[1], tip[1], u * .9);
    const ang = a2 + lerp(1.45, .12, u) * lerp(.35, 1, fan), len = L * lerp(.34, .5, Math.sin(u * 1.4)) * lerp(.6, 1, o);
    feather(px, py, ang, len, fw * 1.05, .25 - u * .2, u); }
  // secondaries: along the forearm, pointing back
  for (let i = 0; i < 9; i++) { const u = i / 8, px = lerp(e[0], w[0], u), py = lerp(e[1], w[1], u);
    feather(px, py, a1 + lerp(1.75, 1.5, u) * lerp(.7, 1, fan), L * .3 * lerp(.6, 1, o), fw, .35, .4); }
  // tertials near the body
  for (let i = 0; i < 4; i++) { const u = i / 4; feather(lerp(0, e[0], u), lerp(0, e[1], u), a0 + 1.9, L * .24 * lerp(.6, 1, o), fw * .95, .45, 0); }
  // coverts: rows of small rounded feathers covering the bases
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const u = i / 8, px = lerp(e[0] * .2, w[0], u), py = lerp(e[1] * .2, w[1], u) + r * fw * .8, ang = (u < .5 ? a0 : a1) + 1.5;
    feather(px, py, ang, L * (r ? .16 : .11), fw * .95, .15 - r * .1, 0); }
  // leading edge: the arm itself, soft and rounded
  ctx.strokeStyle = '#F8F3E6'; ctx.lineWidth = fw * 1.5; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e[0], e[1]); ctx.lineTo(w[0], w[1]); ctx.lineTo(lerp(w[0], tip[0], .5), lerp(w[1], tip[1], .5)); ctx.stroke();
  ctx.strokeStyle = rgba(INK, .5); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -fw * .7); ctx.lineTo(e[0], e[1] - fw * .7); ctx.lineTo(w[0], w[1] - fw * .7); ctx.stroke();
  ctx.restore();
  return { tip: [sx + tip[0] * dir, sy + tip[1]] };
}
