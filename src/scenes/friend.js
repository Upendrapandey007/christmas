// Scene 06b: a friend's window on a snowy night. The letter flies in, lands on the sill and turns to show their name.
// The same scene greets the friend when they open the magic link: they tap the envelope, the seal breaks, the letter unfolds.
import { ctx, TAU, clamp, seg, lerp, eo, eio, sio, eob, hash } from '../engine/core.js';
import { layer, put, wash, box, sky, puffs, dab, R, ramp, mix, rgba, ground } from '../engine/paint.js';
import { ink, line, dot, glow, text, flame, snowfall } from '../engine/draw.js';
import { layerAt, stage, vhOf } from '../engine/stage.js';
import { flyer, drawSparks, spark, clearSparks } from './send.js';
import { envelopeBack, envelopeFront } from './envelope.js';
import { SNOW, PINE, pine, wavy } from './house.js';

export const FW = { x: 1200, y: 820, w: 520, h: 640 };            // the window (outer frame)
export const SILL = { x: 1200, y: 1180 };
export const FT = { IN: [.3, 4.2], TURN: [4.6, 5.4], END: 6.4 };    // delivery timeline
export const RT = { OPEN: [0, .7], RISE: [.6, 1.6], UNF: [1.5, 2.5] }; // after the friend taps the envelope
const PLASTER = ['#2A3050', '#3A4266', '#4E587E', '#646E94', '#7E88AA'];
const TIMBER = ['#1A1016', '#2A1A20', '#3A262C'];
const SHUT = ['#122A22', '#1C3C30', '#285040', '#386852'];
const CURT = ['#3A0C10', '#5A1418', '#7A2024', '#9A3030'];
const BRICK = ['#3A1E22', '#52282C', '#6A3634'];

function scene() {
  // night sky over the roofline, then the wall
  sky([[0, '#0A1028'], [.5, '#1A2650'], [1, '#2E4280']], 400, 40);
  for (let i = 0; i < 80; i++) dot(R(0, 2400), R(-300, 120), R(1, 3), rgba('#FFF6DA', R(.4, 1)));
  wash('M-100,160 H2500 V2300 H-100Z', PLASTER, { box: [-100, 160, 2600, 2140], size: 60, edge: 0, light: (x, y) => .75 - Math.hypot(x - 1200, y - 820) / 1500 });
  for (const x of [80, 640, 1760, 2320]) box(x - 22, 160, 44, 2140, TIMBER, { edge: .5, lw: 3 });
  for (const y of [300, 1560]) box(-100, y - 20, 2600, 40, TIMBER, { edge: .5, lw: 3 });
  // eave with snow and icicles
  box(-100, 120, 2600, 70, ['#1A1218', '#2A1E26', '#3A2C34'], { edge: .6, lw: 3 });
  puffs(1200, 130, 2700, 90, ['#6A7AA6', '#8E9EC6', '#B8C6E2', '#DCE4F4', '#F6F8FF'], { n: 40, r: .03, round: 1 });
  for (let i = 0; i < 46; i++) { const x = R(-80, 2480), l = R(30, 120); ink(`M${x - 8},190 L${x},${190 + l} L${x + 8},190Z`, rgba('#DCE8F8', .85), 1.5, rgba('#8EA0C8', .8)); }
  // the warm room behind the glass: curtains, a little tree, a candle on the sill inside
  const { x, y, w, h } = FW, gx = x - w / 2 + 40, gy = y - h / 2 + 40, gw = w - 80, gh = h - 80;
  ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip();
  const g = ctx.createRadialGradient(x, y + 60, 20, x, y, gh); g.addColorStop(0, '#FFD890'); g.addColorStop(.5, '#E89A4E'); g.addColorStop(1, '#8A4A26'); ctx.fillStyle = g; ctx.fillRect(gx, gy, gw, gh);
  for (let i = 0; i < 60; i++) dab(R(gx, gx + gw), R(gy, gy + gh), R(40, 90), ramp(['#9A5A30', '#C07A40', '#E8A858', '#FFD890'], R()), 'soft', 0, .3);
  for (let i = 0; i < 70; i++) { const q = i / 70, ww = 110 * q + 6, yy = gy + 90 + q * 330; for (let k = 0; k < 3; k++) { const u = R(-1, 1); dab(x + 120 + u * ww, yy, 16 + q * 10, ramp(['#14301C', '#1E4426', '#2C5A32'], .5 - u * .3), 'leaf', u * .6); } }
  for (const sd of [-1, 1]) wash(`M${x + sd * gw / 2},${gy} Q${x + sd * gw * .18},${gy + gh * .4} ${x + sd * gw * .32},${gy + gh} H${x + sd * gw / 2}Z`, CURT, { box: [sd < 0 ? gx : x + gw * .15, gy, gw * .36, gh], size: 18, rot: 1.57, edge: .5, lw: 2.5, light: (px) => .7 - Math.abs(px - x) / gw });
  ctx.restore();
  // frame, cross bars, shutters folded back, sill and window box
  const fr = (a, b, c, d) => box(a, b, c, d, ['#4A1A16', '#6A2820', '#8A382C', '#A84E3A'], { edge: .6, lw: 3 });
  fr(x - w / 2, y - h / 2, w, 40); fr(x - w / 2, y + h / 2 - 40, w, 40); fr(x - w / 2, y - h / 2, 40, h); fr(x + w / 2 - 40, y - h / 2, 40, h); fr(x - 12, y - h / 2, 24, h); fr(x - w / 2, y - 30, w, 24);
  for (const sd of [-1, 1]) { const sx = x + sd * (w / 2 + 20), sw = 200 * sd; wash(`M${sx},${y - h / 2 + 10} h${sw} v${h - 20} h${-sw}Z`, SHUT, { box: [Math.min(sx, sx + sw) - 4, y - h / 2 + 6, 208, h - 12], size: 20, edge: .6, lw: 3, light: () => .5 });
    for (let k = 0; k < 9; k++) line(`M${sx + sd * 18},${y - h / 2 + 50 + k * 62} h${sw - sd * 36}`, rgba('#081A12', .6), 4); }
  box(x - w / 2 - 40, SILL.y - 6, w + 80, 34, ['#4A1A16', '#6A2820', '#8A382C'], { edge: .6, lw: 3 });
  puffs(x - 120, SILL.y - 2, 220, 26, ['#8E9EC6', '#B8C6E2', '#DCE4F4', '#F6F8FF'], { n: 8, r: .1, round: 1 });
  puffs(x + 180, SILL.y - 2, 160, 22, ['#8E9EC6', '#B8C6E2', '#DCE4F4', '#F6F8FF'], { n: 6, r: .1, round: 1 });
  box(x - w / 2 - 10, SILL.y + 30, w + 20, 110, BRICK, { edge: .6, lw: 3 });
  for (let i = 0; i < 30; i++) dab(x - w / 2 + R(0, w), SILL.y + 30 - R(0, 40), R(16, 30), ramp(['#0E2416', '#1A3A22', '#2A5432'], R()), 'leaf', R(-1, 1));
  for (let i = 0; i < 9; i++) { dot(x - w / 2 + 40 + i * 52 + R(-10, 10), SILL.y + 10 - R(0, 20), 8, '#B4221C'); }
  puffs(x, SILL.y + 26, w + 10, 26, ['#8E9EC6', '#B8C6E2', '#DCE4F4', '#F6F8FF'], { n: 12, r: .08, round: 1 });
  for (const [bx, by] of [[x - 30, 446], [x + 30, 446]]) dot(bx, by, 12, '#B4221C'); // the wreath's bow
  // a wreath above, a lamp post to one side, snowy bushes along the bottom
  for (let i = 0; i < 260; i++) { const a = R(0, TAU), r = 70 + R(-18, 18); dab(x + Math.cos(a) * r, 380 + Math.sin(a) * r, R(10, 18), ramp(['#0E2416', '#1A3A22', '#2A5432', '#447A44'], R()), 'leaf', a); }
  ground(wavy(1700, 40, 260, 2), SNOW, { deep: 500 });
  for (let i = 0; i < 9; i++) { const bx = R(-100, 2500); if (Math.abs(bx - x) < 420) continue; puffs(bx, 1760, R(260, 400), R(140, 220), ['#0E1830', '#16243E', '#22385A', '#355274'], { n: 9, r: .25, kind: 'leaf' }); }
  box(332, 760, 24, 1000, ['#141018', '#221A26', '#302634'], { edge: .6, lw: 3 }); ink('M300,700 h88 l-12,70 h-64Z', rgba('#FFD890', .5), 4, '#141018'); ink('M292,700 h104 l-52,-40Z', '#221A26', 3, '#141018');
}
const sceneL = () => layer('friend/scene', [-100, -300, 2600, 2600], scene, { res: .8, r: 3 });
export function* warmFriend() { sceneL(); yield; }

/** where the opened letter is held up to be read: as large as the screen allows */
export function readRect(U, srcW) {
  const vw = stage.portrait ? 520 : 1300, vh = vhOf(vw), w = Math.min(stage.portrait ? 440 : 470, vh * .78 * srcW / U), h = w * U / srcW, cy = 900;
  return { w, h, top: cy - h / 2, cy, vw };
}
/** camera for the delivery: a little wide at first to see the flight in, then closer on the sill */
export function friendView(τ, mode, read) {
  const P = stage.portrait, wide = P ? { cx: 1200, cy: 900, vw: 1250 } : { cx: 1200, cy: 860, vw: 2400 }, sill = P ? { cx: 1200, cy: 1020, vw: 900 } : { cx: 1200, cy: 940, vw: 1700 };
  const v = { from: wide, ...sill, mix: sio(seg(τ, 2.4, 5.6)) };
  if (read) { const r = { cx: 1200, cy: read.cy - (P ? 0 : 0), vw: read.vw }; return { from: v.mix >= 1 ? sill : wide, ...r, mix: sio(seg(read.t, .2, 1.8)) }; }
  return v;
}

/**
 * τ = seconds since the scene began. o: { name, from, src, U, openT (seconds since the envelope was tapped, or null), dt, hint }
 * Returns the envelope's rect (for the tap target) and the letter's rect once it is open.
 */
export function drawFriendWindow(T, τ, o) {
  const out = {};
  layerAt(1, () => {
    put(sceneL());
    const { x, y } = FW; glow(x, y + 40, 520, '#FFB060', .35); glow(372, 735, 160, '#FFD890', .5); flame(344, 742, .7, T, 1, .05);
    // a candle inside on the sill and lights strung round the window
    flame(x - 150, 1090, .8, T, 1, .04);
    for (let i = 0; i < 26; i++) { const u = i / 25, px = x - FW.w / 2 + 10 + u * (FW.w - 20), py = y - FW.h / 2 + 8 + Math.sin(u * Math.PI * 3) * 14, b = .65 + .35 * Math.sin(T * 2.2 + i * 1.7); const c = ['#FFD27A', '#FF6A5A', '#7FE08A', '#6AA8FF'][i % 4]; glow(px, py, 30, c, .6 * b); dot(px, py, 4, rgba('#FFF4D0', b)); }
    snowfall(T, [-100, -200, 2600, 2200], 160, { s: 6, v: 70, wind: 20 });
  });
  layerAt(1, () => {
    const inn = seg(τ, ...FT.IN), e = sio(inn), land = { x: SILL.x + 40, y: SILL.y - 70 };
    const ex = lerp(-300, land.x, e) + Math.sin(inn * Math.PI * 1.3) * 120, ey = lerp(380, land.y, e) - Math.sin(inn * Math.PI) * 260, ew = lerp(160, stage.portrait ? 300 : 260, e);
    const settle = seg(τ, FT.IN[1] - .5, FT.IN[1]), wo = 1 - eio(seg(τ, FT.IN[1] - .2, FT.IN[1] + .5));
    const turn = seg(τ, ...FT.TURN), opened = o.openT != null ? o.openT : -1;
    if (τ < FT.IN[1] + .5) { flyer(ex, ey, ew, Math.sin(inn * 7) * .12 * (1 - settle), τ * (2.4 - settle * 1.6), wo, inn < 1 ? o.dt : 0, 1.3); if (wo < 1 && wo > 0 && o.dt > 0) for (let i = 0; i < 2; i++) spark(ex + (Math.random() - .5) * ew * 1.5, ey + (Math.random() - .5) * 60, (Math.random() - .5) * 50, -20, 1); }
    else if (opened < 0) { // resting against the glass; it turns round to show who it is for
      const fx = Math.cos(turn * Math.PI), lean = -.05;
      if (fx > 0) envelopeBack(land.x, land.y, ew * Math.max(.01, fx), lean, { open: 0, seal: 1 });
      else envelopeFront(land.x, land.y, ew * Math.max(.01, -fx), lean, 'friend', { address: [o.name ? 'For ' + o.name : 'For you', 'with love, ' + (o.from || 'a friend')], shadow: .5 });
      if (turn > .4 && turn < .6) glow(land.x, land.y, 180, '#FFE0A0', .5);
      out.env = { x: land.x, y: land.y, w: ew };
      if (o.hint) { const a = .5 + .5 * Math.sin(T * 3.4); glow(land.x, land.y, 220, '#FFD890', .35 * a); }
    } else { // the friend opened it: it turns over, the seal breaks, the letter rises and unfolds
      const flip = seg(opened, 0, .35), open = eio(seg(opened, .35, .8)), rise = eio(seg(opened, ...RT.RISE)), unf = eio(seg(opened, ...RT.UNF));
      const ox = land.x, oy = land.y + rise * 140;
      if (flip < 1) envelopeFront(ox, oy, ew * Math.max(.01, Math.cos(flip * Math.PI / 2)), -.05, 'friend', { address: [o.name ? 'For ' + o.name : 'For you', ''], shadow: .5 });
      else envelopeBack(ox, oy, ew, -.05 * (1 - rise), { open, seal: open < .3 ? 1 : 0 });
      if (open > .2 && open < .7) { glow(ox, oy + 20, 120, '#FF9A60', .6); if (o.dt > 0) for (let i = 0; i < 4; i++) spark(ox, oy + 22, (Math.random() - .5) * 160, -Math.random() * 120, .8); }
      if (opened > RT.RISE[0]) { // the letter: up out of the envelope, then open in thirds
        const L = readRect(o.U, o.src.width), top = lerp(oy - 60, L.top, rise);
        out.letter = letterSheet(o.src, o.U, 1200 + (ox - 1200) * (1 - rise), top, lerp(ew * .8, L.w, rise), unf, (1 - rise) * -.08);
      }
    }
    drawSparks(o.dt, 1.2);
  });
  return out;
}
function letterSheet(src, U, x, top, w, unfold, tilt) {
  const h = w * U / src.width, h3 = h / 3, f = clamp(unfold), c = Math.cos((1 - f) * Math.PI), mid = top + h3;
  ctx.save(); ctx.translate(x, top + h / 2); ctx.rotate(tilt); ctx.translate(-x, -(top + h / 2));
  ctx.shadowColor = 'rgba(20,8,2,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
  ctx.drawImage(src, 0, U / 3, src.width, U / 3, x - w / 2, mid, w, h3); ctx.shadowColor = 'transparent';
  for (const [i, hinge, down] of [[0, mid, false], [2, mid + h3, true]]) {
    const hh = h3 * Math.abs(c); if (hh < 1) continue; const front = c >= 0, y = front === down ? hinge : hinge - hh;
    if (front) ctx.drawImage(src, 0, U * i / 3, src.width, U / 3, x - w / 2, y, w, hh); else { ctx.fillStyle = '#DCCEAE'; ctx.fillRect(x - w / 2, y, w, hh); ctx.strokeStyle = rgba('#7A5A3A', .5); ctx.lineWidth = 2; ctx.strokeRect(x - w / 2, y, w, hh); }
  }
  ctx.restore(); return { x, top, w, h };
}
