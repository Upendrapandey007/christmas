// Scene 05: the letter flies out of the lit window and away over the snowy country.
// Santa's route runs north under the northern lights toward a glow in the mountains; a friend's route runs over a sleeping town.
import { ctx, TAU, clamp, seg, lerp, eio, sio, hash } from '../engine/core.js';
import { layer, put, wash, sky, puffs, ground, dab, R, ramp, mix, rgba } from '../engine/paint.js';
import { dot, glow, line } from '../engine/draw.js';
import { layerAt, stage, cam, mixView, vhOf } from '../engine/stage.js';
import { drawHouse, WIN, SNOW, PINE, wavy, pine } from './house.js';
import { flyer, drawSparks, clearSparks } from './send.js';

export const F = { OUT: 3.4, END: 14.2 };
const X0 = 1500, D = 5600;                                  // panorama camera start and travel (world units)
const VW = () => (stage.portrait ? 1300 : 2600);
const base = () => { const vw = VW(), vh = vhOf(vw); return { cx: X0, cy: 1850 - .25 * vh, vw }; };
const span = (k) => [X0 - 2300, D * k + 4700];             // x and width a layer at depth k must cover

const FAR = ['#2A3866', '#3A4A7C', '#53669A', '#7C90BE', '#B4C2E0'];
const MTN = ['#1E2850', '#2E3C6A', '#4A5C8C', '#8494C0', '#D6DEF0'];
const WALLS = [['#4A3A44', '#6A5260', '#86707A'], ['#3E3A4E', '#5A5470', '#7A7090'], ['#4E3A36', '#70524A', '#8E7060']];
const ROOF = ['#3A4778', '#5568A0', '#7F94C4', '#B4C4E2', '#E2EAF6'];
let lit = [];                                               // window lights found while painting (returned as layer meta)

// ---------- painted layers ----------
const skyL = (kind) => layer('fly/sky/' + kind, [X0 - 2400, -700, 5600, 3000], () => {
  sky(kind === 'santa'
    ? [[0, '#060A20'], [.35, '#0E1A40'], [.7, '#1E3360'], [1, '#3A5A7E']]
    : [[0, '#0A1028'], [.4, '#172350'], [.75, '#2E4280'], [1, '#4F67A0']], 2300, 140);
  for (let i = 0; i < 700; i++) { const x = R(X0 - 2400, X0 + 3200), y = R(-700, 1600), s = Math.pow(R(), 3) * 3.4 + .8; dot(x, y, s, rgba('#FFF6DA', R(.3, .95))); }
  const cl = ['#141E44', '#1E2A58', '#2C3A6E', '#40508A', '#5C6EA6'];
  puffs(X0 - 900, 900, 1500, 240, cl, { n: 20, sun: [.6, -.8], r: .12 });
  puffs(X0 + 1500, 760, 1300, 200, cl, { n: 16, sun: [-.6, -.8], r: .12 });
}, { res: .3, r: 4 });

function mountains(kind) { // jagged snowy peaks for the north, soft far hills for the town
  const [x0, w] = span(.18), L = [];
  if (kind === 'santa') {
    const peaks = []; for (let x = x0 - 200; x < x0 + w + 400; x += R(240, 480)) peaks.push([x, 1520 - R(200, 470)]);
    let d = `M${x0 - 300},2400`; for (const [x, y] of peaks) d += ` L${x - R(90, 160)},${y + R(160, 280)} L${x},${y}`; d += ` L${x0 + w + 400},2400Z`;
    const body = wash(d, ['#121A38', '#1A2448', '#25335E', '#344778', '#4A6090'], { box: [x0 - 300, 800, w + 700, 1600], size: 40, edge: .45, lw: 3, light: (x, y) => .2 + .55 * (1 - (y - 800) / 800) });
    ctx.save(); ctx.clip(body);
    for (const [x, y] of peaks) { const h = R(260, 420); // snow lying down the slopes, brighter on the moonlit right
      for (let i = 0; i < 320; i++) { const v = Math.pow(R(), 1.6), side = R(-1, 1), px = x + side * v * h * .75, py = y + v * h + Math.abs(side) * v * h * .1 + R(-8, 8);
        dab(px, py, R(10, 26) * (1 - v * .5), ramp(['#7A8CBC', '#A8B8DC', '#D8E2F4', '#FFFFFF'], .3 + side * .35 + (1 - v) * .35), side > 0 ? 'dab' : 'leaf', side * .6, (1 - v) * .95); }
      line(`M${x},${y} L${x + h * .32},${y + h * .55} L${x + h * .2},${y + h * .9}`, rgba('#FFFFFF', .35), 3); }
    ctx.restore();
  } else {
    ground(wavy(1440, 70, 420, .4), FAR, { deep: 260 });
    for (let i = 0; i < 260; i++) { const x = R(x0, x0 + w), y = 1450 + R(-30, 60); L.push([x, y]); }
  }
  return L;
}
const mtnL = (kind) => layer('fly/mtn/' + kind, [span(.18)[0] - 300, 960, span(.18)[1] + 700, 1440], () => {
  const L = mountains(kind);
  if (kind === 'santa') { const f = wavy(1560, 40, 300, 1.7); for (let i = 0; i < 90; i++) { const x = R(span(.18)[0], span(.18)[0] + span(.18)[1]); pine(x, f(x) + 20, R(60, 110), ['#141E3C', '#1C2A4E', '#263A62', '#34507A'], .5); } ground(f, FAR, { deep: 220 }); }
  return L;
}, { res: .35, r: 3 });

function cottage(x, y, s, warm) { // a small snowed-in house with lit windows
  const w = 150 * s, h = 90 * s, rh = 80 * s, pal = WALLS[Math.floor(R() * 3)];
  wash(`M${x - w / 2},${y} V${y - h} H${x + w / 2} V${y}Z`, pal, { box: [x - w / 2 - 4, y - h - 4, w + 8, h + 8], size: 16 * s + 6, edge: .5, lw: 2 });
  wash(`M${x - w / 2 - 14 * s},${y - h + 4} L${x},${y - h - rh} L${x + w / 2 + 14 * s},${y - h + 4}Z`, ROOF, { box: [x - w / 2 - 20, y - h - rh - 4, w + 40, rh + 12], size: 16 * s + 6, edge: .5, lw: 2, light: (px, py) => .5 + (py - (y - h - rh)) / rh * .1 + (x - px) / w * .6 });
  if (R() < .6) { ctx.fillStyle = '#2A2028'; ctx.fillRect(x + w * .22, y - h - rh * .9, 16 * s, rh * .6); }
  const n = w > 120 ? 2 : 1; for (let i = 0; i < n; i++) { const wx = x - w * .25 + i * w * .5 - 10 * s, wy = y - h * .62;
    ctx.fillStyle = warm ? '#FFC870' : '#3A3448'; ctx.fillRect(wx, wy, 22 * s, 26 * s); ctx.strokeStyle = '#2A1A16'; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, 22 * s, 26 * s);
    if (warm) lit.push([wx + 11 * s, wy + 13 * s, s]); }
}
const hillsL = (kind) => layer('fly/hills/' + kind, [span(.45)[0], 1250, span(.45)[1], 1500], () => {
  const f = wavy(1660, 70, 340, kind === 'santa' ? 3.1 : .9), [x0, w] = span(.45); lit = [];
  for (let i = 0; i < 120; i++) { const x = R(x0, x0 + w); pine(x, f(x) + 24, R(90, 170), ['#101A34', '#18264A', '#22365E', '#30486E'], .8); }
  ground(f, SNOW, { deep: 300 });
  const n = kind === 'santa' ? 7 : 22; for (let i = 0; i < n; i++) { const x = x0 + (i + R(.2, .8)) / n * w; cottage(x, f(x) + 30, R(.45, .6), R() < .8); }
  return lit;
}, { res: .4, r: 3 });
const nearL = (kind) => layer('fly/near/' + kind, [span(.8)[0], 1500, span(.8)[1], 1500], () => {
  const f = wavy(1890, 60, 260, kind === 'santa' ? 2 : 5), [x0, w] = span(.8); lit = [];
  ground(f, ['#2A3666', '#3E4E86', '#5A70A6', '#7F96C6', '#B6C6E4'], { deep: 400 });
  if (kind === 'friend') { // a town: rows of cottages, a church with a spire
    for (let i = 0; i < 34; i++) { const x = x0 + (i + R(.1, .9)) / 34 * w; if (R() < .25) { pine(x, f(x) + 30, R(160, 260), PINE, 1); continue; } cottage(x, f(x) + 40 + R(0, 50), R(.8, 1.15), R() < .75); }
    const cx = X0 + D * .8 * .45; wash(`M${cx - 70},${f(cx) + 40} V${f(cx) - 200} L${cx},${f(cx) - 420} L${cx + 70},${f(cx) - 200} V${f(cx) + 40}Z`, WALLS[1], { box: [cx - 74, f(cx) - 424, 148, 470], size: 20, edge: .5, lw: 2.5 });
    ctx.fillStyle = '#FFC870'; ctx.fillRect(cx - 16, f(cx) - 170, 32, 54); lit.push([cx, f(cx) - 143, 1.2]);
  } else {
    for (let i = 0; i < 40; i++) { const x = R(x0, x0 + w); pine(x, f(x) + 30, R(180, 320), PINE, 1); }
    for (let i = 0; i < 4; i++) { const x = x0 + (i + .5) / 4 * w; cottage(x, f(x) + 50, 1, true); }
  }
  for (let i = 0; i < 260; i++) { const x = R(x0, x0 + w), y = f(x) + R(30, 600); dab(x, y, R(40, 90), ramp(SNOW, R(.55, 1)), 'soft', 0, .35); }
  return lit;
}, { res: .45, r: 3 });
const frontL = (kind) => layer('fly/front/' + kind, [span(1.3)[0], 1900, span(1.3)[1], 1100], () => {
  const [x0, w] = span(1.3), f = wavy(2260, 90, 210, kind === 'santa' ? 4 : 1.3);
  for (let i = 0; i < 70; i++) { const x = R(x0, x0 + w); pine(x, f(x) + 140, R(260, 420), ['#070C1A', '#0E1830', '#182844', '#26405E'], 1); }
  ground(f, ['#1A2448', '#2A3866', '#44568A', '#6E84B6', '#A8B8DA'], { deep: 300 });
}, { res: .35, r: 3 });

/** paint every flight layer for this route ahead of time (called while the visitor types) */
export function* warmFlight(kind) { for (const f of [skyL, mtnL, hillsL, nearL, frontL]) { f(kind); yield; } }

function aurora(t, a) { // soft curtains of green and violet light, drawn live
  if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'screen';
  const top = cam.base.cy - vhOf(cam.base.vw) * .5;
  for (const [y0, hue, ph, amt] of [[top + 380, '#5CF0A8', 0, 1], [top + 520, '#B07CFF', 2.1, .6], [top + 300, '#64E0C8', 4.2, .7]]) {
    for (let i = 0; i < 46; i++) { const u = i / 46, x = X0 - 1600 + u * 4400 + Math.sin(u * 9 + t * .3 + ph) * 140, y = y0 + Math.sin(u * 5 + t * .2 + ph) * 170;
      const f = amt * a * (.55 + .45 * Math.sin(t * 1.1 + i * .6 + ph));
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 3.4); glow(0, 0, 110, hue, .34 * f); ctx.restore(); } }
  ctx.restore();
}
function windows(L, t, a = 1) { for (const [x, y, s] of L || []) { const f = .75 + .25 * Math.sin(t * 1.7 + x * .013); glow(x, y, 60 * s, '#FFB050', .28 * f * a); } }

/** the exterior shot: the envelope bursts out of the gable window and climbs away over the roof */
function outside(T, τ, dt) {
  const s = { lit: 1, lights: 1, title: 0, cta: 0, lantern: 0, ctaOut: 1, open: 1 };
  const B = { cx: 1800, cy: 1180, vw: stage.portrait ? 1120 : 2500 }, w0 = { cx: WIN.x, cy: WIN.y, vw: stage.portrait ? 520 : 900 };
  cam.base = B; cam.sway = 1; cam.cur = mixView(w0, { cx: 2000, cy: 1000, vw: B.vw * 1.05 }, sio(seg(τ, 0, F.OUT)));
  drawHouse(T, s);
  layerAt(1, () => {
    const u = seg(τ, .2, F.OUT), e = Math.pow(sio(u), 1.4);
    const x = lerp(WIN.x, 2700, e) - Math.sin(u * Math.PI) * 120, y = lerp(WIN.y, 420, Math.pow(e, 1.3)) - Math.sin(u * Math.PI) * 120;
    const w = lerp(36, stage.portrait ? 190 : 260, Math.pow(e, 1.5)), r = .18 * Math.sin(u * Math.PI);
    if (u < .1) glow(WIN.x, WIN.y, 200, '#FFD27A', .6 * (1 - u / .1));
    flyer(x, y, w, r, τ * 3, 1, dt, 1.2); drawSparks(dt, w / 120);
  });
}

/** the long flight over the country */
function across(T, τ, kind, dt) {
  const B = base(), u = seg(τ, F.OUT, F.END), vh = vhOf(B.vw);
  const px = D * (u * .75 + .25 * sio(u)), dip = kind === 'santa' ? -sio(seg(u, .6, 1)) * vh * .12 : sio(seg(u, .65, 1)) * vh * .1;
  cam.base = B; cam.sway = .5; cam.cur = { cx: B.cx + px, cy: B.cy + Math.sin(u * Math.PI * 1.5) * vh * .03 + dip, vw: B.vw };
  layerAt(.04, () => { put(skyL(kind)); for (let i = 0; i < 50; i++) { const x = X0 - 2000 + hash(i) * 5000, y = -600 + hash(i, 2) * 1800; dot(x, y, 2.2, rgba('#FFF8E0', .5 * (.5 + .5 * Math.sin(T * (1 + hash(i, 3) * 2) + i)))); } });
  layerAt(.06, () => { // moon, and the northern lights for Santa's route
    const mx = X0 + (stage.portrait ? 300 : 800), my = B.cy - vh * (stage.portrait ? .3 : .38); glow(mx, my, 260, '#9FB4E8', .25); dot(mx, my, 56, '#F4EED8'); dot(mx - 10, my - 8, 50, '#FBF7E8');
    if (kind === 'santa') aurora(T, .5 + .5 * seg(u, .05, .7));
  });
  layerAt(.18, () => { put(mtnL(kind)); if (kind === 'santa') { // the North Pole: a warm glow under the peaks at the end of the route
      const nx = X0 + D * .18 + B.vw * .22, ny = 1500, a = seg(u, .45, .9); glow(nx, ny, 420, '#FFB060', .35 * a); glow(nx, ny, 140, '#FFE0A0', .5 * a);
      for (let i = 0; i < 7; i++) dot(nx - 90 + i * 30 + Math.sin(i * 3) * 8, ny - 10 + Math.cos(i * 2) * 14, 4, rgba('#FFE6B0', a * (.7 + .3 * Math.sin(T * 3 + i)))); }
    else for (const [x, y] of mtnL(kind).meta || []) dot(x, y, 2.4, rgba('#FFD890', .7));
  });
  layerAt(.45, () => { const L = hillsL(kind); put(L); windows(L.meta, T, .8); });
  layerAt(.8, () => { const L = nearL(kind); put(L); windows(L.meta, T); });
  // the envelope rides just left of centre, rising and dipping with the land, and leaves its trail in the world
  layerAt(1, () => {
    const C = cam.cur, vw = C.vw, ph = τ - F.OUT, ex = C.cx - vw * .06 + Math.sin(ph * .7) * vw * .05, ey = C.cy - vh * .06 + Math.sin(ph * 1.1) * vh * .035;
    const vy = Math.cos(ph * 1.1) * 1.1 * vh * .035, r = clamp(vy / 900, -.2, .2) + .08 * Math.sin(ph * .7 + 1);
    const glide = Math.sin(ph * .55) > .6; const beat = ph * (glide ? .6 : 2.3);
    flyer(ex, ey, stage.portrait ? 240 : 300, r, beat, 1, dt, 1.4); drawSparks(dt, 1.6);
  });
  layerAt(1.3, () => { put(frontL(kind)); });
  layerAt(1.15, () => { // snow that streams past as we fly
    const k = 1.15, v = { cx: B.cx + (cam.cur.cx - B.cx) * k, cy: B.cy + (cam.cur.cy - B.cy) * k }, w = 3800, h = 3200;
    for (let i = 0; i < 190; i++) { const z = .4 + hash(i, 3) * .9, x = v.cx - w / 2 + ((((hash(i) * w - v.cx - T * 40 * z + Math.sin(T + i) * 20) % w) + w) % w), y = v.cy - h / 2 + ((hash(i, 2) * h - v.cy * 0 + T * 110 * z) % h);
      dot(x, y, 7 * z, rgba('#FAFCFF', .3 + .5 * hash(i, 4))); }
  });
}

export function drawFlight(T, τ, kind, dt) {
  if (τ < F.OUT) outside(T, τ, dt); else { if (τ - dt < F.OUT) clearSparks(); across(T, τ, kind, dt); }
}
