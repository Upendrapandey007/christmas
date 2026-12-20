// Scene 04: the letter leaves the typewriter, folds in thirds, goes into its envelope, is sealed, grows wings and flies.
import { ctx, clamp, seg, lerp, eo, eio, sio, eob, TAU } from '../engine/core.js';
import { rgba, mix } from '../engine/paint.js';
import { glow, dot } from '../engine/draw.js';
import { envelopeBack, envelopeFront } from './envelope.js';
import { wing } from './wings.js';

export const S = { RISE0: .6, RISE1: 1.6, FLOAT: 2.4, F1: [2.6, 3.4], F2: [3.5, 4.3], ENV: [3.4, 4.6], IN: [4.6, 5.4], FLAP: [5.5, 6.2], SEAL: [6.3, 6.9], LIFT: [7.1, 7.8], WING: [7.6, 9.0], FLY: [9.4, 11.8], END: 12.2 };
export const FY = 600;                 // where the sheet hangs while it folds (world y)
const SW = 287, PLATEN = 947, TOP0 = 723, MAXH = 600;
const PAPER = '#EADFC4', BACK = '#DCCEAE';

// ---------- gold sparkles ----------
const sparks = [];
export function spark(x, y, vx, vy, life = 1.4) { if (sparks.length < 500) sparks.push({ x, y, vx, vy, t: 0, life, s: 2 + Math.random() * 4, k: Math.random() }); }
export function drawSparks(dt, scale = 1) {
  for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.t += dt; if (p.t > p.life) { sparks.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 14 * dt; p.vx *= .985;
    const a = (1 - p.t / p.life) * (.6 + .4 * Math.sin(p.t * 18 + p.k * 9)), s = p.s * scale; glow(p.x, p.y, s * 5, '#FFD27A', .5 * a); dot(p.x, p.y, s * .55, rgba('#FFF6D8', a)); }
}
export const clearSparks = () => (sparks.length = 0);

// one third of the sheet folding about a horizontal hinge. down = the panel hangs below its hinge when flat.
function panel(src, U, i, x, w, hinge, h3, c, down) {
  const hh = h3 * Math.abs(c); if (hh < .5) return;
  const front = c >= 0, y = front === down ? hinge : hinge - hh;
  if (front) ctx.drawImage(src, 0, U * i / 3, src.width, U / 3, x, y, w, hh);
  else { ctx.fillStyle = mix(BACK, '#A8926C', .3 * (1 - Math.abs(c))); ctx.fillRect(x, y, w, hh); ctx.strokeStyle = rgba('#7A5A3A', .45); ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, hh); }
  const g = ctx.createLinearGradient(0, y, 0, y + hh); const near = front === down ? 0 : 1; // shade toward the crease
  g.addColorStop(near, rgba('#2A1608', .25 * (1 - Math.abs(c)))); g.addColorStop(1 - near, rgba('#2A1608', 0)); ctx.fillStyle = g; ctx.fillRect(x, y, w, hh);
}

/** the sealed envelope in flight, seen from behind: wings, back, wax seal. Returns the two wingtips in world space. */
export function flyer(x, y, w, r, beat, wo = 1, dt = 0, rate = 1) {
  const es = w / 339, L = 250 * es, sx = w * .34, sy = -w * .62 * .36; let tips = null;
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); const tl = wing(-sx, sy, -1, L, wo, beat), tr = wing(sx, sy, 1, L, wo, beat); ctx.restore();
  const c = Math.cos(r), s = Math.sin(r); tips = [tl.tip, tr.tip].map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
  envelopeBack(x, y, w, r, { open: 0, seal: 1 });
  if (dt > 0 && wo > 0) for (const [px, py] of tips) for (let i = 0; i < 2; i++) if (Math.random() < .7 * rate) spark(px + (Math.random() - .5) * 24 * es, py + (Math.random() - .5) * 24 * es, (Math.random() - .5) * 40, 10 + Math.random() * 40, .9 + Math.random() * .9);
  return tips;
}

/**
 * τ seconds into the send. src = the typed sheet canvas, U = rows of it in use, scroll = sheet px at the top of the
 * typewriter's window, kind = 'santa' | 'friend', rest = where the chosen envelope was lying {x, y, w, r}.
 */
export function drawSend(τ, src, U, scroll, kind, rest, dt) {
  const k0 = SW / src.width, SH0 = U * k0, g1 = Math.min(1, MAXH / SH0);
  const out = { env: null, tips: null };
  const b = sio(seg(τ, S.RISE1, S.FLOAT)), g = lerp(1, g1, b), w = SW * g, k = k0 * g, SH = U * k, h3 = SH / 3, x0 = 1200 - w / 2;
  const yT = FY - SH / 2, hA = yT + h3, hB = yT + 2 * h3;
  const shadow = (a) => { ctx.shadowColor = `rgba(30,14,6,${.32 * a})`; ctx.shadowBlur = 22 * a; ctx.shadowOffsetY = 14 * a; };

  // 1. the sheet is pulled up out of the platen, then floats free and straightens
  if (τ >= S.RISE0 && τ < S.F1[0]) {
    const d1 = (U - scroll - 911) * k0 * .88, a = eio(seg(τ, S.RISE0, S.RISE1));
    const yA = TOP0 - scroll * k0 * .88 - d1 * a, sy = lerp(.88, 1, b), yTop = lerp(yA, yT, b), wob = Math.sin(τ * 3) * .025 * b;
    ctx.save(); if (b === 0) { ctx.beginPath(); ctx.rect(x0 - 60, -3000, w + 120, 3000 + PLATEN); ctx.clip(); }
    ctx.translate(1200, yTop); ctx.rotate(wob); ctx.translate(-1200, -yTop); shadow(b);
    ctx.drawImage(src, 0, 0, src.width, U, x0, yTop, w, U * k * sy); ctx.restore();
  }
  // 2. fold in thirds: the bottom third up, then the top third down
  const f1 = eio(seg(τ, ...S.F1)), f2 = eio(seg(τ, ...S.F2)), c1 = Math.cos(f1 * Math.PI), c2 = Math.cos(f2 * Math.PI);
  const sink = eio(seg(τ, ...S.IN)), packet = () => { // the folded letter, drawn in world space
    ctx.save(); shadow(1); ctx.drawImage(src, 0, U / 3, src.width, U / 3, x0, hA, w, h3); ctx.restore();
    if (f2 === 0) ctx.drawImage(src, 0, 0, src.width, U / 3, x0, yT, w, h3);
    panel(src, U, 2, x0, w, hB, h3, c1, true);
    if (f2 > 0) panel(src, U, 0, x0, w, hA, h3, c2, false);
  };

  // 3. the envelope: flies up from where it lay, flips to its back, opens, takes the letter, seals, sprouts wings, flies
  const ein = eio(seg(τ, ...S.ENV)), lift = eio(seg(τ, ...S.LIFT)), fly = seg(τ, ...S.FLY), flyE = sio(fly);
  const EW1 = w * 1.18, EY = FY + 30, EYlow = hB + EW1 * .31 + 14;
  let ex = lerp(rest.x, 1200, ein), ey = lerp(lerp(rest.y, EYlow, ein), EY, eio(seg(τ, S.IN[1] - .2, S.FLAP[1]))) - Math.sin(ein * Math.PI) * 220, ew = lerp(rest.w, EW1, ein), er = lerp(rest.r, 0, ein);
  ey -= lift * 70;
  if (τ > S.LIFT[0] && fly === 0) { const sh = 1 - seg(τ, S.LIFT[0] + .5, S.LIFT[1]); ex += Math.sin(τ * 37) * 1.6 * sh; er = Math.sin(τ * 23) * .025 * sh; }
  if (fly > 0) { ex = lerp(ex, 1170, flyE) + Math.sin(fly * Math.PI) * 120; ey = lerp(ey, 470, flyE) - Math.sin(fly * Math.PI) * 140; ew *= lerp(1, .16, Math.pow(flyE, .7)); er = Math.sin(fly * 5) * .14 * (1 - fly); }
  const es = ew / EW1;
  const flipX = τ < S.ENV[0] ? 1 : Math.cos(seg(τ, S.ENV[0] + .2, S.ENV[1] - .2) * Math.PI);
  if (flipX > 0) { // front, with the stamp and address, shrinking sideways as it turns
    ctx.save(); ctx.translate(ex, ey); ctx.scale(Math.max(.001, flipX), 1); envelopeFront(0, 0, ew, er, kind, { shadow: .6 }); ctx.restore();
  } else {
    const open = τ < S.FLAP[0] ? clamp(-flipX * 1.4) : 1 - eio(seg(τ, ...S.FLAP)), seal = eob(seg(τ, ...S.SEAL));
    const beat = τ > S.WING[0] ? (τ - S.WING[0]) * lerp(.7, 2.4, seg(τ, S.WING[0], S.WING[1])) : 0, wo = eo(seg(τ, ...S.WING));
    const bob = wo * Math.sin(beat * TAU) * 12 * es, y = ey + bob;
    if (wo > 0) { const L = 250 * es, sx = ew * .34, sy = -ew * .62 * .36;
      ctx.save(); ctx.translate(ex, y); ctx.rotate(er); const tl = wing(-sx, sy, -1, L, wo, beat), tr = wing(sx, sy, 1, L, wo, beat); ctx.restore();
      const c = Math.cos(er), s = Math.sin(er); out.tips = [tl.tip, tr.tip].map(([px, py]) => [ex + px * c - py * s, y + px * s + py * c]); }
    ctx.save(); ctx.translate(ex, y); ctx.scale(Math.max(.001, -flipX), 1);
    envelopeBack(0, 0, ew, er, { open, seal: τ > S.SEAL[0] ? seal : 0,
      inside: τ >= S.IN[0] ? () => { const s = ew / 300, lw = w / s, lh = Math.min(h3 / s, 168); const y0 = (hA - ey) / s, y1 = -lh / 2 + 4;
        ctx.save(); ctx.beginPath(); ctx.rect(-160, -700, 320, 793); ctx.clip();
        ctx.fillStyle = BACK; ctx.fillRect(-lw / 2, lerp(y0, y1, sink), lw, lh); ctx.strokeStyle = rgba('#7A5A3A', .5); ctx.lineWidth = 1.5; ctx.strokeRect(-lw / 2, lerp(y0, y1, sink), lw, lh); ctx.restore(); } : null });
    ctx.restore();
    if (seal > 0 && seal < 1) glow(ex, y + 22 * ew / 300, 60 * es, '#FF9A60', .5 * (1 - seg(τ, S.SEAL[0] + .2, S.SEAL[1])));
    out.env = { x: ex, y, w: ew, s: es, beat, wo };
    if (out.tips && dt > 0) for (const [px, py] of out.tips) for (let i = 0; i < 2; i++) if (Math.random() < .7) spark(px + (Math.random() - .5) * 24 * es, py + (Math.random() - .5) * 24 * es, (Math.random() - .5) * 40, 10 + Math.random() * 40, .9 + Math.random() * .9);
  }
  if (fly > .72) { // it passes through the glass: a ripple of gold light on the pane
    const r = seg(fly, .72, 1), a = Math.sin(r * Math.PI);
    ctx.save(); ctx.strokeStyle = rgba('#FFE8B0', .35 * a); ctx.shadowColor = rgba('#FFC860', .9 * a); ctx.shadowBlur = 18; ctx.lineWidth = 2 + 3 * (1 - r);
    for (const q of [0, .35]) { const rr = 20 + (r + q) * 160; if (r + q < 1.2) { ctx.beginPath(); ctx.ellipse(ex, ey, rr, rr * .8, 0, 0, TAU); ctx.stroke(); } }
    ctx.restore(); glow(ex, ey, 140, '#FFD27A', .45 * a);
  }
  if (τ >= S.F1[0] && τ < S.IN[0]) packet(); // in front of the arriving envelope until it drops in
  drawSparks(dt, Math.max(.4, es));
  return out;
}
