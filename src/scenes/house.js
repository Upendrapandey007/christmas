// Scene 01: the Christmas house on a snowy night. One window lights, the camera drifts toward it.
import { ctx, TAU, clamp, seg, eo, sio, hash } from '../engine/core.js';
import { layer, put, wash, box, sky, puffs, ground, dab, R, ramp, mix, rgba } from '../engine/paint.js';
import { ink, line, dot, glow, text, flame, snowfall } from '../engine/draw.js';
import { layerAt, stage, toPx } from '../engine/stage.js';

export const SNOW = ['#222C56', '#33427A', '#4B5F96', '#6E84B6', '#9DB0D6'];
export const PINE = ['#0C1528', '#16243E', '#22385A', '#355274'];
const WALL = ['#2A2430', '#3E3340', '#564652', '#6E5A64', '#86707A'];
const TIMBER = ['#140E16', '#221822', '#33242E'];
const REDF = ['#2E0E12', '#4E1A1E', '#6E2828', '#8A3A34'];
const ROOFS = ['#3A4778', '#5568A0', '#7F94C4', '#B4C4E2', '#E2EAF6'];

export const HX = 1800; // house centre
export const WIN = { x: 1800, y: 1010, w: 96, h: 116 }; // the gable window that lights up
export const LANTERN = { x: 1530, y: 1640 };

export const wavy = (a, b, c, d = 0) => (x) => a + b * Math.sin(x / c + d) + b * .35 * Math.sin(x / (c * .43) + d * 2.1);

export function pine(x, y, h, pal, snowAmt = 1) {
  for (let i = 0; i < 70; i++) { const q = Math.pow(i / 70, .8), w = h * .3 * q + 3, yy = y - h + q * h;
    for (let k = 0; k < 3; k++) { const u = R(-1, 1); dab(x + u * w, yy + Math.abs(u) * h * .05, h * .065 * (.6 + q), ramp(pal, .35 - u * .3 + R(-.12, .12)), 'leaf', u * .5); }
    if (snowAmt && i % 3 === 0) { const u = R(-1, .4); dab(x + u * w, yy - h * .012, h * .045 * (.6 + q), ramp(SNOW, R(.45, .9)), 'dab', u * .4, snowAmt); } }
}

// ---------- painted layers ----------
const skyL = () => layer('house/sky', [0, -200, 3600, 2000], () => {
  sky([[0, '#0A1028'], [.4, '#172350'], [.75, '#2E4280'], [1, '#4F67A0']], 1800, 160);
  // moon glow and a few soft cloud banks
  for (let i = 0; i < 60; i++) dab(2650 + R(-200, 200), 560 + R(-200, 200), R(120, 260), '#5B6FA8', 'soft', 0, .25);
  puffs(900, 700, 1300, 260, ['#1A2550', '#24306A', '#34437E', '#4B5C96', '#6A7DB0'], { n: 22, sun: [.6, -.8], r: .12 });
  puffs(2900, 640, 1100, 220, ['#1A2550', '#24306A', '#34437E', '#4B5C96', '#6A7DB0'], { n: 18, sun: [-.6, -.8], r: .12 });
}, { res: .5, r: 4 });
const starsL = () => layer('house/stars', [0, -200, 3600, 1600], () => {
  for (let i = 0; i < 420; i++) { const x = R(0, 3600), y = R(-200, 1100), s = Math.pow(R(), 3) * 3.2 + .8; dot(x, y, s, rgba('#FFF6DA', R(.35, .95))); }
  dot(2650, 560, 64, '#F4EED8'); dot(2638, 550, 58, '#FBF7E8'); for (let i = 0; i < 9; i++) dot(2630 + R(-30, 30), 562 + R(-30, 30), R(6, 14), rgba('#D8D2BC', .6));
}, { res: 1, r: 0 });
const farL = () => layer('house/far', [0, 700, 3600, 1400], () => {
  const f = wavy(1180, 60, 380, 1);
  for (let i = 0; i < 70; i++) { const x = R(-50, 3650); pine(x, f(x) + 26, R(90, 170), ['#1C2A4E', '#25365E', '#31476E', '#42597E'], .55); }
  ground(f, ['#3A4A7C', '#4C5F92', '#6478A8', '#8496C0', '#A8B8D8'], { deep: 220 });
}, { res: .6, r: 3 });
const midL = () => layer('house/mid', [0, 800, 3600, 1400], () => {
  const f = wavy(1330, 50, 300, 2.2);
  for (let i = 0; i < 46; i++) { const x = R(-80, 3680); if (Math.abs(x - HX) < 360) continue; pine(x, f(x) + 30, R(200, 330), PINE, 1); }
  ground(f, SNOW, { deep: 300 });
}, { res: .8, r: 3 });

function houseBody() {
  const L = 1590, Rr = 2010, T = 1100, B = 1362;
  // side wing on the left with a low shed roof
  wash(`M1430,1210 L1592,1150 V${B} H1430Z`, WALL, { box: [1426, 1146, 170, 220], size: 18, edge: .5, lw: 3, light: (x, y) => .35 + (y - 1150) / 700 });
  // main facade: wall rectangle and gable
  const fac = `M${L},${B} V${T} L${HX},920 L${Rr},${T} V${B}Z`;
  wash(fac, WALL, { box: [L - 4, 916, Rr - L + 8, B - 912], size: 22, edge: .6, lw: 3.5, light: (x, y) => .55 - Math.abs(x - HX) / 900 + (y - 920) / 1400 });
  // timber frame lines
  for (const d of [`M${L},${T} H${Rr}`, `M${L + 6},${T} V${B}`, `M${Rr - 6},${T} V${B}`, `M${L},1220 H${Rr}`]) line(d, TIMBER[1], 9);
  // chimney
  box(1920, 905, 52, 120, ['#3A2A30', '#523A40', '#6C4C50'], { edge: .6, lw: 3 }); box(1912, 896, 68, 18, ['#2A1E24', '#3A2A30'], { edge: .6, lw: 3 });
  // gable window frame (the lit one): pane colour is drawn live, frame here
  const { x, y, w, h } = WIN;
  for (const q of [[x - w / 2 - 12, y - h / 2 - 12, w + 24, 14], [x - w / 2 - 12, y + h / 2 - 2, w + 24, 16], [x - w / 2 - 12, y - h / 2 - 12, 14, h + 26], [x + w / 2 - 2, y - h / 2 - 12, 14, h + 26]]) box(q[0], q[1], q[2], q[3], REDF, { edge: .5, lw: 2 });
  box(x - w / 2 - 22, y + h / 2 + 12, w + 44, 12, REDF, { edge: .5, lw: 2 });
  // ground floor windows and door
  for (const wx of [1680, 1920]) { box(wx - 40, 1190, 80, 92, ['#141A2C', '#1E2640', '#2A3454'], { edge: .6, lw: 3 }); for (const q of [[wx - 46, 1184, 92, 10], [wx - 46, 1280, 92, 12], [wx - 46, 1184, 10, 106], [wx + 36, 1184, 10, 106], [wx - 4, 1184, 8, 106], [wx - 46, 1232, 92, 7]]) box(q[0], q[1], q[2], q[3], REDF, { edge: .4, lw: 2 }); }
  wash(`M1760,${B} V1268 Q1800,1232 1840,1268 V${B}Z`, ['#0E2018', '#163222', '#22462E', '#2F5A3A'], { box: [1756, 1228, 88, 136], size: 14, edge: .6, lw: 3 });
  // wreath on the door
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; dab(1800 + Math.cos(a) * 17, 1292 + Math.sin(a) * 17, 7, ramp(['#14301C', '#22462A', '#356038'], R()), 'leaf', a); } dot(1800, 1310, 5, '#9A2A26');
  // snow on the sills, wing roof and ground floor ledge
  for (const [sx, sy, sw] of [[1680, 1290, 100], [1920, 1290, 100], [x, y + h / 2 + 12, w + 50]]) for (let i = 0; i < 24; i++) dab(sx + R(-sw / 2, sw / 2), sy - Math.abs(R(-1, 1)) * 6, R(6, 11), ramp(ROOFS, R(.6, 1)), 'dab', 0, .9);
  wash(`M1416,1220 L1598,1148 L1600,1170 Q1520,1204 1424,1238Z`, ROOFS, { box: [1412, 1144, 192, 98], size: 14, edge: .45, lw: 2.5, light: (xx, yy) => .9 - (yy - 1148) / 200 });
  // the main roof: two thick snowy slopes with lumpy overhangs
  const roofL = `M${HX},896 L1542,1126 Q1548,1142 1566,1138 Q1590,1150 1610,1134 L${HX},950Z`, roofR = `M${HX},896 L2058,1126 Q2052,1142 2034,1138 Q2010,1150 1990,1134 L${HX},950Z`;
  wash(roofL, ROOFS, { box: [1538, 890, 266, 262], size: 18, edge: .55, lw: 3, light: (xx, yy) => .95 - (yy - 896) / 700 });
  wash(roofR, ROOFS, { box: [1796, 890, 266, 262], size: 18, edge: .55, lw: 3, light: (xx, yy) => .75 - (yy - 896) / 600 });
  for (let i = 0; i < 70; i++) { const u = R(); const side = R() < .5 ? -1 : 1, xx = HX + side * u * 250, yy = 900 + u * 228; dab(xx, yy + 4, R(8, 15), ramp(ROOFS, R(.55, .95)), 'dab', 0, .9); }
  for (let i = 0; i < 26; i++) { const xx = R(1920, 1972); dab(xx, 900 + R(-6, 4), R(7, 11), ramp(ROOFS, R(.7, 1)), 'dab'); } // snow cap on the chimney
  // icicles
  for (let i = 0; i < 18; i++) { const side = i < 9 ? -1 : 1, u = .4 + (i % 9) / 9 * .58, xx = HX + side * u * 252, yy = 896 + u * 232 + 6; line(`M${xx},${yy} l${R(-2, 2)},${R(10, 26)}`, rgba('#C8D6F0', .8), 3); }
}
function yard() {
  pine(2120, 1372, 250, ['#0E1C24', '#17302E', '#22443A', '#33584A'], .8);
  for (let i = 0; i < 4; i++) { const bx = [1560, 1640, 1960, 2040][i]; puffs(bx, 1372, 90, 50, ['#0F1C26', '#18302E', '#244238', '#36584A'], { kind: 'leaf', n: 10, r: .2, round: 1 }); for (let k = 0; k < 10; k++) dab(bx + R(-40, 40), 1336 + R(-6, 6), R(7, 12), ramp(SNOW, R(.75, 1)), 'dab'); }
}
const houseL = () => layer('house/house', [1380, 840, 900, 560], () => { houseBody(); yard(); }, { res: 3, r: 1.6 });

const nearL = () => layer('house/near', [0, 1300, 3600, 1300], () => {
  const f = wavy(1372, 14, 520, .3);
  ground(f, SNOW, { deep: 500, size: 50 });
  // footpath from the door toward us, with footprints
  wash(`M1772,1370 Q1740,1520 1640,1700 Q1590,1800 1560,2000 H1700 Q1730,1800 1770,1700 Q1840,1520 1828,1370Z`, ['#3C4C80', '#52649A', '#7082B4', '#93A6CF'], { box: [1556, 1366, 290, 640], size: 26, edge: 0, light: (x, y) => .55 + (y - 1370) / 1600 });
  for (let i = 0; i < 14; i++) { const u = i / 14, x = 1800 - u * u * 140 - u * 60 + (i % 2 ? 14 : -14), y = 1390 + u * 560; dot(x, y, 7 + u * 9, rgba('#2A3664', .55), 3 + u * 5); }
  // snow drifts in front
  ground(wavy(1760, 60, 340, 4), ['#1E264C', '#2C3A68', '#45588C', '#6A80B2', '#94A8D0'], { deep: 600, size: 60 });
  // a fence running across, half buried
  for (let x = -40; x < 3640; x += 64) { if (x > 1530 && x < 1720) continue; const y = 1640 + Math.sin(x / 300) * 20 + (x > 1800 ? 10 : 0) - (x < 1530 ? (1530 - x) * .012 : (x - 1720) * .006); box(x, y - 110, 16, 140, ['#1E1620', '#2E2230', '#433242'], { edge: .5, lw: 2 }); for (let i = 0; i < 6; i++) dab(x + 8 + R(-8, 8), y - 112, R(6, 10), ramp(SNOW, R(.75, 1)), 'dab'); }
  for (const yy of [1560, 1606]) line(`M-40,${yy - 20} Q700,${yy + 30} 1530,${yy + 6} M1720,${yy + 8} Q2600,${yy + 34} 3640,${yy - 10}`, '#2A1E28', 8);
  // the lantern post
  box(LANTERN.x - 10, LANTERN.y - 60, 20, 340, ['#1E1620', '#2E2230', '#433242'], { edge: .55, lw: 2.5 });
  box(LANTERN.x - 10, LANTERN.y - 64, 70, 14, ['#1E1620', '#2E2230', '#433242'], { edge: .55, lw: 2.5 });
  for (let i = 0; i < 12; i++) dab(LANTERN.x + R(-10, 58), LANTERN.y - 68, R(5, 9), ramp(SNOW, R(.8, 1)), 'dab');
  ground(wavy(1950, 40, 260, 1.4), ['#1A2244', '#28345E', '#3E5084', '#6478AA', '#8CA0CA'], { deep: 600, size: 60 });
}, { res: 1, r: 3 });

// ---------- live drawing ----------
/** state: { lit 0..1 (window), lights 0..1 (eave lights), lantern 0..1 hover glow, title 0..1, cta 0..1 } */
/** the call to action, in screen space near the bottom so it fits every screen */
export function drawCTA(t, s) {
  if (s.cta <= 0) return; const W = stage.W, H = stage.H, u = Math.min(W, H) / 1080, P = stage.portrait;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = s.cta * (1 - (s.ctaOut || 0));
  const o = { color: '#F6EBCF', shadow: 'rgba(8,12,32,.95)', blur: 18 * u }, tap = (x, y, align) => text('tap the lantern', x, y, 40 * u, { align, face: 'fellit', color: rgba('#F6D79A', .55 + .45 * Math.sin(t * 2.4)), shadow: 'rgba(8,12,32,.95)', blur: 12 * u });
  const L = toPx(LANTERN.x + 50, LANTERN.y, 1.25);
  if (P) { // under the lantern, sized to the room left below it
    const y0 = L.y + 105 * L.s, f = Math.max(17 * u, Math.min(64 * u, (H * .985 - y0) / 2.95)), y = y0 + f * .55;
    text('Send a letter to Santa,', W / 2, y, f, o); text('or to someone you love.', W / 2, y + f * 1.12, f, o);
    text('tap the lantern', W / 2, y + f * 2.25, f * .62, { face: 'fellit', color: rgba('#F6D79A', .55 + .45 * Math.sin(t * 2.4)), shadow: 'rgba(8,12,32,.95)', blur: 12 * u });
  } else { // beside the lantern, on the snow by the fence
    const x = L.x + 170 * L.s, y = L.y - 40 * u, f = Math.min(54 * u, (W - x - 30 * u) / 11.5);
    text('Send a letter to Santa,', x, y, f, { ...o, align: 'left' }); text('or to someone you love.', x, y + f * 1.2, f, { ...o, align: 'left' }); tap(x, y + f * 2.5, 'left');
  }
  ctx.restore();
}
/** the title, in screen space at the top so no screen shape crops it */
export function drawTitle(s) {
  if (!(s.title > 0)) return; const W = stage.W, H = stage.H, u = Math.min(W, H) / 1080, P = stage.portrait;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = s.title * (1 - (s.ctaOut || 0));
  text('The Christmas Letter', W / 2, P ? Math.max(H * .1, 170 * u) : H * .13, Math.min(P ? 92 * u : 128 * u, W / 11), { color: '#F6EBCF', shadow: 'rgba(255,214,140,.55)', blur: 30 * u });
  ctx.restore();
}
export function drawHouse(t, s) {
  layerAt(.08, () => { put(skyL()); put(starsL()); for (let i = 0; i < 40; i++) { const x = hash(i) * 3600, y = hash(i, 2) * 1000 - 150, tw = .5 + .5 * Math.sin(t * (1 + hash(i, 3) * 2) + i); dot(x, y, 2.4, rgba('#FFF8E0', .5 * tw)); } });
  layerAt(.3, () => put(farL()));
  layerAt(.55, () => put(midL()));
  layerAt(1, () => {
    // warm light behind the gable window, the house, then live window glass and lights
    const { x, y, w, h } = WIN, L = s.lit;
    put(houseL());
    paneGlass(x, y, w, h, L, t, s);
    for (const wx of [1680, 1920]) { ctx.fillStyle = rgba('#FFB860', .32 * s.lights * (.85 + .15 * Math.sin(t * 2 + wx))); ctx.fillRect(wx - 36, 1192, 72, 88); }
    if (L > 0) { glow(x, y + 10, 260 * (.7 + .3 * L), '#FFB04A', .42 * L); glow(x, y + 150, 340, '#FF9A3A', .12 * L); }
    // string lights along the eaves come on one by one
    for (let i = 0; i <= 26; i++) { const side = i < 13 ? -1 : 1, u = (i % 13) / 12, xx = HX + side * (14 + u * 236), yy = 904 + u * 226 + 10, on = clamp(s.lights * 30 - i * .9 - (side > 0 ? 0 : 0)); if (on <= 0) continue; const b = on * (.7 + .3 * Math.sin(t * 2.2 + i * 1.9)); glow(xx, yy, 26, ['#FFD27A', '#FF8A6A', '#9FE0A0', '#8AB8FF'][i % 4], .6 * b); dot(xx, yy, 3.6, rgba('#FFF4D0', b)); }
    for (let i = 0; i < 16; i++) { const u = i / 16, a = i * 2.4, xx = 2120 + Math.sin(a) * (20 + u * 70), yy = 1150 + u * 200; const on = clamp(s.lights * 3 - 1.4 - u); if (on <= 0) continue; const b = on * (.6 + .4 * Math.sin(t * 3 + i * 2.1)); glow(xx, yy, 18, ['#FFD27A', '#FF7A5A', '#FFE9A0'][i % 3], .7 * b); dot(xx, yy, 3, rgba('#FFF4D0', b)); }
    // chimney smoke once the house is awake
    for (let i = 0; i < 8; i++) { const p = ((t * .06 + i / 8) % 1), a = Math.sin(p * Math.PI) * .22 * s.lights; glow(1946 + Math.sin(p * 6 + i) * 20 + p * 90, 880 - p * 420, 30 + p * 90, '#7080A8', a * .8, 'source-over'); }
  });
  layerAt(1.25, () => {
    put(nearL());
    // the lantern: brass cage, glass, candle
    const { x, y } = LANTERN, g = .6 + .4 * s.lantern, lx = x + 50, ly = y - 10;
    line(`M${lx},${y - 50} V${ly - 52}`, '#1A1412', 3);
    glow(lx, ly + 10, 260 * g, '#FFAA4A', .45 * g * s.cta); glow(lx, ly + 10, 90, '#FFD890', .6 * s.cta);
    ink(`M${lx - 28},${ly - 40} H${lx + 28} L${lx + 34},${ly + 56} H${lx - 34}Z`, rgba('#FFD890', .28 + .3 * s.cta), 3.5, '#2A1E14');
    ink(`M${lx - 36},${ly - 40} H${lx + 36} L${lx},${ly - 66}Z`, '#3A2A1A', 3.5, '#1A120C'); ink(`M${lx - 40},${ly + 54} H${lx + 40} v12 H${lx - 40}Z`, '#3A2A1A', 3, '#1A120C');
    for (const dx of [-14, 14]) line(`M${lx + dx},${ly - 40} L${lx + dx * 1.2},${ly + 54}`, '#2A1E14', 2.5);
    ink(`M${lx - 7},${ly + 52} V${ly + 14} H${lx + 7} V${ly + 52}Z`, '#F2E4C4', 1.5);
    flame(lx, ly + 14, .55, t, s.cta, .08);
    lanternHint(t, s.cta * (1 - (s.ctaOut || 0)) * (s.hint ?? 1));
    // falling snow in front
    snowfall(t, [500, 200, 2600, 2300], 160, { s: 6, v: 80, wind: 26 });
  });
}

function paneGlass(x, y, w, h, L, t, s = {}) {
  // dark glass reflecting the night, warming to candlelight with curtain and garland silhouettes
  ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.clip();
  ctx.fillStyle = '#111A30'; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  if (L > 0) {
    const g = ctx.createRadialGradient(x - 10, y + 20, 4, x, y, h); g.addColorStop(0, rgba('#FFE2A0', L)); g.addColorStop(.6, rgba('#F4A050', L)); g.addColorStop(1, rgba('#B85A2C', L)); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.globalAlpha = L; ctx.fillStyle = '#18301F'; ctx.beginPath(); ctx.moveTo(x + w / 2, y - h / 2); ctx.quadraticCurveTo(x + w * .18, y, x + w * .3, y + h / 2); ctx.lineTo(x + w / 2, y + h / 2); ctx.fill();
    ctx.fillStyle = '#20381F'; for (let i = 0; i < 9; i++) dot(x - w / 2 + i * w / 8, y - h / 2 + 6 + Math.sin(i * 1.3) * 3, 10, '#20381F');
    for (let i = 0; i < 8; i++) dot(x - w / 2 + 6 + i * w / 7.5, y - h / 2 + 12 + Math.sin(i * 1.3) * 3, 2.5, rgba('#FFF2C0', .5 + .5 * Math.sin(t * 2 + i)));
    ctx.globalAlpha = 1;
  }
  // the room itself, seen through the glass as we come close (drawn by the director)
  if (s.inside && s.insideA > 0) { ctx.globalAlpha = s.insideA; s.inside(x - w / 2, y - h / 2, w, h); ctx.globalAlpha = 1; }
  ctx.restore();
  const open = clamp(s.open || 0);
  if (open <= 0) { line(`M${x},${y - h / 2} V${y + h / 2} M${x - w / 2},${y} H${x + w / 2}`, '#5A1E22', 8); return; }
  // the two casements swing inward, away from us
  const th = open * 1.45, c = Math.cos(th);
  for (const side of [-1, 1]) { const hx = x + side * w / 2, fx = hx - side * (w / 2) * c, d = h * .05 * Math.sin(th);
    const P = (u, v) => [hx + (fx - hx) * u, (y - h / 2 + d * u) + (h - 2 * d * u) * v];
    const q = (u0, v0, u1, v1) => { const p = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; return `M${p[0]}L${p[1]}L${p[2]}L${p[3]}Z`; };
    ink(q(0, 0, 1, 1), null, 7, '#5A1E22'); ink(q(0, .47, 1, .53), '#5A1E22', 0); ink(q(.9, 0, 1, 1), '#5A1E22', 0);
    ink(q(.06, .03, .9, .47), rgba('#FFE6B0', .12), 0); ink(q(.06, .53, .9, .97), rgba('#FFE6B0', .12), 0); }
  if (open < 1) glow(x, y, 120, '#FFE0A0', .5 * Math.sin(open * Math.PI));
}

/** a game-style beacon round the lantern so it is clear where to tap */
export function lanternHint(t, a) {
  if (a <= 0) return; const lx = LANTERN.x + 50, ly = LANTERN.y;
  for (let k = 0; k < 3; k++) { const p = ((t * .6 + k / 3) % 1); ctx.save(); ctx.globalAlpha = a * (1 - p) * .8; ctx.strokeStyle = '#FFD890'; ctx.lineWidth = 6 * (1 - p) + 1.5; ctx.shadowColor = '#FFB050'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(lx, ly, 90 + p * 150, (90 + p * 150) * .95, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  for (let i = 0; i < 7; i++) { const ang = t * 1.2 + i / 7 * TAU, r = 120 + Math.sin(t * 2 + i) * 10; const px = lx + Math.cos(ang) * r, py = ly + Math.sin(ang) * r * .9; glow(px, py, 26, '#FFD27A', .6 * a); dot(px, py, 3.2, rgba('#FFF8E0', a)); }
  // a little bouncing pointer above it
  const by = ly - 250 - Math.abs(Math.sin(t * 3)) * 34; ctx.save(); ctx.globalAlpha = a;
  ink(`M${lx},${by + 70} l-34,-44 h20 v-46 h28 v46 h20Z`, '#F6D06A', 4, '#6A4A18'); ctx.restore();
}
