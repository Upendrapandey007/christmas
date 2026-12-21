// Scene 01: the Christmas house on a snowy night. One window lights, the camera drifts toward it.
import { ctx, TAU, clamp, seg, eo, eio, sio, hash } from '../engine/core.js';
import { layer, put, wash, box, sky, puffs, ground, dab, R, ramp, mix, rgba } from '../engine/paint.js';
import { ink, line, dot, glow, text, flame, snowfall } from '../engine/draw.js';
import { layerAt, stage, toPx } from '../engine/stage.js';

export const SNOW = ['#34457E', '#4C64A0', '#6F8AC2', '#9CB2DE', '#D4E0F4'];
export const PINE = ['#10202E', '#1B3440', '#2A4C54', '#3E6868'];
const WALL = ['#4A3236', '#664346', '#83585A', '#A0726C', '#BC8E80'];
const TIMBER = ['#140E16', '#221822', '#33242E'];
const REDF = ['#2E0E12', '#4E1A1E', '#6E2828', '#8A3A34'];
const ROOFS = ['#4A5C94', '#6880B8', '#94AAD6', '#C6D4EE', '#F0F4FC'];

export const HX = 1800; // house centre
export const WIN = { x: 1800, y: 1010, w: 96, h: 116 }; // the gable window that lights up
export const LANTERN = { x: 1530, y: 1640 };
// the lantern is painted larger than life so it reads on a phone: everything about it scales by LS round the foot of its post
export const LS = 1.4, LFOOT = { x: LANTERN.x, y: LANTERN.y + 280 };
export const LHEAD = { x: LFOOT.x + 50 * LS, y: LFOOT.y - 290 * LS }; // centre of the glass

export const wavy = (a, b, c, d = 0) => (x) => a + b * Math.sin(x / c + d) + b * .35 * Math.sin(x / (c * .43) + d * 2.1);

export function pine(x, y, h, pal, snowAmt = 1) {
  for (let i = 0; i < 70; i++) { const q = Math.pow(i / 70, .8), w = h * .3 * q + 3, yy = y - h + q * h;
    for (let k = 0; k < 3; k++) { const u = R(-1, 1); dab(x + u * w, yy + Math.abs(u) * h * .05, h * .065 * (.6 + q), ramp(pal, .35 - u * .3 + R(-.12, .12)), 'leaf', u * .5); }
    if (snowAmt && i % 3 === 0) { const u = R(-1, .4); dab(x + u * w, yy - h * .012, h * .045 * (.6 + q), ramp(SNOW, R(.45, .9)), 'dab', u * .4, snowAmt); } }
}

// ---------- painted layers ----------
const skyL = () => layer('house/sky', [0, -700, 3600, 2500], () => {
  sky([[0, '#14204E'], [.35, '#26387A'], [.7, '#4462A6'], [1, '#7C9AD2']], 1800, 160);
  // moon glow and a few soft cloud banks
  
  puffs(900, 700, 1300, 260, ['#2A3A72', '#3A4C88', '#52689E', '#7088BA', '#9AAED6'], { n: 22, sun: [.6, -.8], r: .12 });
  puffs(2900, 640, 1100, 220, ['#2A3A72', '#3A4C88', '#52689E', '#7088BA', '#9AAED6'], { n: 18, sun: [-.6, -.8], r: .12 });
  puffs(1500, 120, 900, 180, ['#24346C', '#32447E', '#465C94', '#6078AE', '#869CC8'], { n: 14, sun: [.2, -.9], r: .12 });
}, { res: .5, r: 4 });
const starsL = () => layer('house/stars', [0, -700, 3600, 2100], () => {
  for (let i = 0; i < 520; i++) { const x = R(0, 3600), y = R(-700, 1100), s = Math.pow(R(), 3) * 3.2 + .8; dot(x, y, s, rgba('#FFF6DA', R(.35, .95))); }
}, { res: 1, r: 0 });
const farL = () => layer('house/far', [0, 700, 3600, 1400], () => {
  const f = wavy(1180, 60, 380, 1);
  for (let i = 0; i < 70; i++) { const x = R(-50, 3650); pine(x, f(x) + 26, R(90, 170), ['#2A3E62', '#365074', '#466486', '#5A7A98'], .55); }
  ground(f, ['#4E64A0', '#6680B8', '#86A0D0', '#A8BEE2', '#CCDAF0'], { deep: 220 });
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

const star = (x, y, R1, r1) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r1 : R1; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1); } return d + 'Z'; };
// ---------- Christmas things in the yard ----------
export const XTREE = { x: 1250, y: 1392, h: 560 }; // the big decorated fir left of the house
function xmasTree() {
  const { x, y, h } = XTREE;
  box(x - 16, y - 40, 32, 52, ['#2A1A16', '#3E2A22', '#56402E'], { edge: .5, lw: 2 });
  pine(x, y - 20, h, ['#0E2A26', '#18403A', '#24584A', '#3A7460'], 1);
  // baubles painted on (their sparkle is drawn live)
  const balls = []; for (let i = 0; i < 26; i++) { const q = R(.18, .95), yy = y - 20 - h + q * h, w = h * .3 * q * R(-.85, .85); balls.push([x + w, yy]); dab(x + w, yy, R(9, 13), ['#B8282C', '#D8A23A', '#3A6AB8', '#C8C8D8', '#B83A7A'][i % 5], 'dab', 0, .95); dot(x + w - 3, yy - 3, 2.6, rgba('#FFFFFF', .7)); }
  // presents under it
  gifts(x - 120, y + 6, [['#A8262A', '#E8C060'], ['#2F6A4A', '#F0E2C0'], ['#3A5AA8', '#F2D27A'], ['#D8B040', '#A8262A']]);
  return balls;
}
function gifts(x0, y, list) {
  let x = x0; for (const [i, [c, rib]] of list.entries()) { const w = 62 + (i * 37 % 30), h = 46 + (i * 23 % 34), yy = y - h;
    box(x, yy, w, h, [mix(c, '#000000', .45), mix(c, '#000000', .2), c, mix(c, '#FFFFFF', .25)], { edge: .6, lw: 2.5, light: (xx) => 1 - (xx - x) / w });
    box(x + w / 2 - 5, yy, 10, h, [mix(rib, '#000000', .3), rib, mix(rib, '#FFFFFF', .3)], { edge: 0 }); box(x, yy + h / 2 - 5, w, 10, [mix(rib, '#000000', .3), rib, mix(rib, '#FFFFFF', .3)], { edge: 0 });
    ink(`M${x + w / 2},${yy} q-22,-22 -26,-4 q4,10 26,4 q22,-22 26,-4 q-4,10 -26,4`, rib, 2.5, mix(rib, '#000000', .45));
    for (let k = 0; k < 8; k++) dab(x + R(4, w - 4), yy - 2, R(5, 8), ramp(SNOW, R(.8, 1)), 'dab', 0, .9);
    x += w + 8; }
}
function snowman(x, y) { // y = where he stands
  const WHITE = ['#6A80B8', '#8EA4D4', '#B4C6E8', '#DCE6F6', '#FAFCFF'];
  for (const [r, cy] of [[86, y - 76], [64, y - 200], [46, y - 298]]) { const d = `M${x + r},${cy} A${r},${r * .94} 0 1 1 ${x - r},${cy} A${r},${r * .94} 0 1 1 ${x + r},${cy}Z`;
    wash(d, WHITE, { box: [x - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8], size: r * .26, edge: .45, lw: 3, edgeCol: '#4A5A8A', light: (xx, yy) => .95 - ((xx - x) * .5 + (yy - cy) * .7) / (r * 2.2) }); }
  // scarf, hat, face, buttons, arms
  wash(`M${x - 50},${y - 250} Q${x},${y - 232} ${x + 50},${y - 250} L${x + 48},${y - 236} Q${x},${y - 214} ${x - 50},${y - 236}Z M${x + 22},${y - 240} l14,70 l-26,4 l-6,-70Z`, ['#6A1418', '#8E2024', '#B8302C', '#D85A44'], { box: [x - 56, y - 256, 112, 96], size: 10, edge: .6, lw: 2.5 });
  box(x - 44, y - 346, 88, 12, ['#141018', '#221C26', '#342C38'], { edge: .6, lw: 2.5 }); box(x - 30, y - 406, 60, 62, ['#141018', '#221C26', '#342C38'], { edge: .6, lw: 2.5 });
  box(x - 30, y - 362, 60, 10, ['#6A1418', '#A8262A', '#C84038'], { edge: 0 }); dab(x + 18, y - 360, 8, '#2F6A3A', 'leaf'); dot(x + 24, y - 362, 4, '#C8302C');
  dot(x - 15, y - 306, 5.5, '#1A1418'); dot(x + 15, y - 306, 5.5, '#1A1418');
  ink(`M${x},${y - 292} l42,8 l-42,8Z`, '#E07A2A', 2, '#8A4418');
  for (let i = 0; i < 5; i++) { const a = -2.4 + i * .3; dot(x + Math.cos(a) * 22, y - 290 - Math.sin(a) * 18 + 12, 3.2, '#1A1418'); }
  for (const yy of [y - 210, y - 180, y - 120]) dot(x, yy, 6.5, '#1A1418');
  line(`M${x - 58},${y - 210} L${x - 150},${y - 270} M${x - 128},${y - 256} l-14,-28 M${x - 118},${y - 250} l-30,-4`, '#3E2A1E', 6);
  line(`M${x + 58},${y - 212} L${x + 146},${y - 244} M${x + 124},${y - 236} l10,-28 M${x + 134},${y - 240} l26,8`, '#3E2A1E', 6);
}
function sled(x, y) { // a wooden sled loaded with presents
  line(`M${x - 120},${y} H${x + 96} Q${x + 136},${y} ${x + 132},${y - 34}`, '#6A3A1E', 6);
  for (const dx of [-90, -20, 50]) line(`M${x + dx},${y} V${y - 26}`, '#5A2E18', 6);
  box(x - 116, y - 42, 220, 18, ['#5A3018', '#7A4626', '#9A6038', '#B87A4A'], { edge: .6, lw: 2.5 });
  gifts(x - 104, y - 42, [['#2F6A4A', '#E8C060'], ['#A8262A', '#F0E2C0'], ['#D8B040', '#2F6A4A']]);
}
function candyCane(x, y, h, flip = 1) {
  const d = `M${x},${y} V${y - h} a${16 * flip},16 0 0 1 ${32 * flip},0 v14`; line(d, '#F4EEE6', 12); ctx.save(); ctx.setLineDash([12, 12]); line(d, '#C42A2E', 12); ctx.restore(); ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) dab(x + R(-8, 8), y - 4, R(6, 9), ramp(SNOW, R(.75, 1)), 'dab');
}
const houseL = () => layer('house/house', [1380, 840, 900, 560], () => { houseBody(); yard(); }, { res: 3, r: 1.6 });
const treeL = () => layer('house/tree', [900, 780, 560, 660], () => xmasTree(), { res: 2, r: 1.4 });

const nearL = () => layer('house/near', [0, 1300, 3600, 1800], () => {
  const f = wavy(1372, 14, 520, .3);
  ground(f, SNOW, { deep: 500, size: 50 });
  // footpath from the door toward us, with footprints
  wash(`M1772,1370 Q1740,1520 1640,1700 Q1590,1800 1560,2000 H1700 Q1730,1800 1770,1700 Q1840,1520 1828,1370Z`, ['#5A72AC', '#7690C6', '#98B0DA', '#BCCEEC'], { box: [1556, 1366, 290, 640], size: 26, edge: 0, light: (x, y) => .55 + (y - 1370) / 1600 });
  for (let i = 0; i < 14; i++) { const u = i / 14, x = 1800 - u * u * 140 - u * 60 + (i % 2 ? 14 : -14), y = 1390 + u * 560; dot(x, y, 7 + u * 9, rgba('#3A4C84', .45), 3 + u * 5); }
  // snow drifts in front
  ground(wavy(1760, 60, 340, 4), SNOW, { deep: 700, size: 60 });
  // a fence running across, half buried
  for (let x = -40; x < 3640; x += 64) { if (x > 1530 && x < 1720) continue; const y = 1640 + Math.sin(x / 300) * 20 + (x > 1800 ? 10 : 0) - (x < 1530 ? (1530 - x) * .012 : (x - 1720) * .006); box(x, y - 110, 16, 140, ['#1E1620', '#2E2230', '#433242'], { edge: .5, lw: 2 }); for (let i = 0; i < 6; i++) dab(x + 8 + R(-8, 8), y - 112, R(6, 10), ramp(SNOW, R(.75, 1)), 'dab'); }
  for (const yy of [1560, 1606]) line(`M-40,${yy - 20} Q700,${yy + 30} 1530,${yy + 6} M1720,${yy + 8} Q2600,${yy + 34} 3640,${yy - 10}`, '#2A1E28', 8);
  // garland swags along the top rail, with red bows at the posts
  for (let x = -40; x < 3640; x += 128) { if (x > 1490 && x < 1720) continue; const y = 1530 + Math.sin(x / 300) * 20 + (x > 1800 ? 10 : 0);
    for (let k = 0; k < 16; k++) { const u = k / 15, yy = y + Math.sin(u * Math.PI) * 34; dab(x + u * 128 + R(-6, 6), yy + R(-6, 6), R(9, 13), ramp(['#0E2A22', '#1A4232', '#2A5E40', '#3E7A50'], R()), 'leaf', R(-1, 1)); }
    ink(`M${x},${y - 4} l-16,-12 l0,24Z M${x},${y - 4} l16,-12 l0,24Z`, '#B8262A', 2, '#6A1418'); line(`M${x},${y} l-8,22 M${x},${y} l8,22`, '#A8262A', 4); }
  // candy canes lining the path
  for (let i = 0; i < 5; i++) { const u = (i + .6) / 5.4, yy = 1420 + u * 520; const lx = 1772 - u * u * 150 - u * 70; candyCane(lx + 90 + u * 70, yy, 58 + u * 60, 1); }
  // sled of presents by the path, and a snowman out front
  sled(2010, 1520);
  // the lantern post (larger than life, scaled about its foot)
  ctx.save(); ctx.translate(LFOOT.x, LFOOT.y); ctx.scale(LS, LS); ctx.translate(-LFOOT.x, -LFOOT.y);
  box(LANTERN.x - 10, LANTERN.y - 60, 20, 340, ['#2A1E24', '#3E2E34', '#5A4448'], { edge: .55, lw: 2.5 });
  box(LANTERN.x - 10, LANTERN.y - 64, 70, 14, ['#2A1E24', '#3E2E34', '#5A4448'], { edge: .55, lw: 2.5 });
  for (let i = 0; i < 12; i++) dab(LANTERN.x + R(-10, 58), LANTERN.y - 68, R(5, 9), ramp(SNOW, R(.8, 1)), 'dab');
  for (let k = 0; k < 14; k++) dab(LANTERN.x + R(-12, 12), LANTERN.y + 20 + k * 10, R(7, 10), ramp(['#0E2A22', '#1A4232', '#2A5E40', '#3E7A50'], R()), 'leaf', R(-1, 1));
  ink(`M${LANTERN.x},${LANTERN.y + 14} l-18,-12 l0,24Z M${LANTERN.x},${LANTERN.y + 14} l18,-12 l0,24Z`, '#B8262A', 2, '#6A1418');
  ctx.restore();
  ground(wavy(1950, 40, 260, 1.4), SNOW, { deep: 900, size: 60 });
  snowman(2230, 1830);
}, { res: 1, r: 3 });

// ---------- live drawing ----------
/** state: { lit 0..1 (window), lights 0..1 (eave lights), lantern 0..1 hover glow, title 0..1, cta 0..1 } */
/** the call to action, in screen space near the bottom so it fits every screen */
/** a small parchment card: dark ink on cream reads on any part of the painting */
function card(x, y, w, h, u) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#F6EBCB'); g.addColorStop(1, '#E2CC9C');
  ctx.save(); ctx.shadowColor = 'rgba(10,14,40,.55)'; ctx.shadowBlur = 22 * u; ctx.shadowOffsetY = 6 * u; ctx.fillStyle = g;
  const r = 14 * u; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#8A6634'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.roundRect(x + 7 * u, y + 7 * u, w - 14 * u, h - 14 * u, r * .6); ctx.stroke();
  for (const [cx, cy] of [[x + 7 * u, y + 7 * u], [x + w - 7 * u, y + 7 * u], [x + 7 * u, y + h - 7 * u], [x + w - 7 * u, y + h - 7 * u]]) dot(cx, cy, 4 * u, '#B8262A');
}
export function drawCTA(t, s) {
  if (s.cta <= 0) return; const W = stage.W, H = stage.H, u = Math.min(W, H) / 1080, P = stage.portrait;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = s.cta * (1 - (s.ctaOut || 0));
  const L = toPx(LHEAD.x, LHEAD.y, 1.25); L.s *= LS;
  const ink = { color: '#4A2A14' }, tapO = { face: 'fellit', color: rgba('#FFE6A8', .7 + .3 * Math.sin(t * 2.4)), shadow: 'rgba(8,12,32,1)', blur: 14 * u };
  const l1 = 'Send a letter to Santa,', l2 = 'or to someone you love.';
  const tapC = rgba('#A8262A', .75 + .25 * Math.sin(t * 2.4)), tap = 'tap the glowing lantern';
  if (P) { // a card under the lantern, sized to the room left below it
    const y0 = L.y + 120 * L.s, f = Math.max(30 * u, Math.min(58 * u, (H * .975 - y0) / 3.4));
    ctx.font = `${f}px Fell`; const cw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 80 * u, ch = f * 3.3;
    card(W / 2 - cw / 2, y0, cw, ch, u); text(l1, W / 2, y0 + f * .95, f, ink); text(l2, W / 2, y0 + f * 2.05, f, ink); text(tap, W / 2, y0 + f * 2.85, f * .62, { face: 'fellit', color: tapC });
  } else { // beside the lantern, to its left on the snow by the fence
    const f = Math.min(50 * u, (L.x - 150 * L.s - 60 * u) / 12.5);
    ctx.font = `${f}px Fell`; const cw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 70 * u, ch = f * 3.3, y0 = L.y - ch / 2, x = L.x - 150 * L.s - cw;
    card(x, y0, cw, ch, u); text(l1, x + cw / 2, y0 + f * .95, f, ink); text(l2, x + cw / 2, y0 + f * 2.05, f, ink); text(tap, x + cw / 2, y0 + f * 2.85, f * .62, { face: 'fellit', color: tapC });
  }
  ctx.restore();
}
/** the title, in screen space at the top so no screen shape crops it. On arrival it gathers out of drifting snow and frosty vapour. */
let TT = null;
function titleDots(W, H, x, y, fs) {
  const key = `${W}x${H}`; if (TT && TT.key === key) return TT;
  const c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `${fs}px Fell`; const tw = Math.ceil(g.measureText('The Christmas Letter').width) + 20, th = Math.ceil(fs * 1.5);
  c.width = tw; c.height = th; g.font = `${fs}px Fell`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('The Christmas Letter', tw / 2, th / 2);
  const d = g.getImageData(0, 0, tw, th).data; let step = Math.max(2, Math.round(fs / 26)), pts;
  for (;;) { pts = []; for (let py = 0; py < th; py += step) for (let px = 0; px < tw; px += step) if (d[(py * tw + px) * 4 + 3] > 120) pts.push([x - tw / 2 + px, y - th / 2 + py]); if (pts.length < 2200) break; step++; }
  TT = { key, pts, step }; return TT;
}
export function drawTitle(t, s) {
  if (!(s.title > 0)) return; const W = stage.W, H = stage.H, u = Math.min(W, H) / 1080, P = stage.portrait;
  const x = W / 2, y = P ? Math.max(H * .1, 170 * u) : H * .13, fs = Math.min(P ? 104 * u : 128 * u, W / 10), out = 1 - (s.ctaOut || 0), τ = t - .2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // frosty vapour that blooms where the words will be, then thins away
  const va = Math.sin(clamp(τ / 3.6) * Math.PI) * out;
  if (va > 0) for (let i = 0; i < 9; i++) { const k = i / 8 - .5; glow(x + k * fs * 9 + Math.sin(τ * .7 + i) * 20 * u, y + Math.cos(i * 2.1 + τ * .5) * fs * .3, fs * (1.1 + .5 * hash(i, 4)) * (.7 + .5 * clamp(τ / 3)), '#DCE8FF', .38 * va); }
  // snowflakes drift in and settle into the letters
  const T0 = titleDots(W, H, x, y, fs), textA = eo(seg(τ, 1.9, 3.1)) * out, dotA = (1 - seg(τ, 2.4, 3.4)) * out;
  if (dotA > 0 && τ > -0.2) {
    ctx.fillStyle = '#F6FAFF'; const r0 = Math.max(1.2, T0.step * .55);
    for (let i = 0; i < T0.pts.length; i++) { const [tx, ty] = T0.pts[i], h1 = hash(i, 1), h2 = hash(i, 2), dl = hash(i, 3) * .9 + (tx - x + W / 2) / W * .5;
      const p = eio(seg(τ, dl, dl + 1.5)), sx = tx + (h1 - .5) * W * .8 + (1 - p) * Math.sin(τ * 1.3 + i) * 30 * u, sy = ty - H * .12 + h2 * H * .32 + τ * 40 * u;
      const px = sx + (tx - sx) * p, py = sy + (ty - sy) * p, r = r0 * (1.6 - .6 * p);
      ctx.globalAlpha = dotA * (.35 + .65 * clamp(τ * 2)) * (.6 + .4 * h2); ctx.fillRect(px - r, py - r, r * 2, r * 2); }
  }
  ctx.globalAlpha = textA;
  if (textA > 0) text('The Christmas Letter', x, y, fs, { color: '#FFF4DC', shadow: 'rgba(255,214,140,.65)', blur: 30 * u });
  // a last glint runs across the words once they have formed
  const gl = seg(τ, 3.0, 4.2); if (gl > 0 && gl < 1) { ctx.globalAlpha = Math.sin(gl * Math.PI) * out; glow(x + (gl - .5) * fs * 10, y, fs * .9, '#FFF6D8', .5); }
  ctx.restore();
}
export function drawHouse(t, s) {
  layerAt(.08, () => { put(skyL()); put(starsL()); moon(t); for (let i = 0; i < 40; i++) { const x = hash(i) * 3600, y = hash(i, 2) * 1000 - 150, tw = .5 + .5 * Math.sin(t * (1 + hash(i, 3) * 2) + i); dot(x, y, 2.4, rgba('#FFF8E0', .5 * tw)); } });
  layerAt(.3, () => put(farL()));
  layerAt(.55, () => put(midL()));
  layerAt(1, () => {
    // warm light behind the gable window, the house, then live window glass and lights
    const { x, y, w, h } = WIN, L = s.lit, on = s.lights;
    // the decorated fir: painted, then its lights, baubles glinting and a star
    const TL = treeL(); put(TL);
    { const { x: tx, y: ty, h: th } = XTREE;
      for (let i = 0; i < 46; i++) { const u = i / 46, a = u * 26, q = .1 + u * .86, xx = tx + Math.sin(a) * th * .3 * q * .92, yy = ty - 20 - th + q * th; if (Math.cos(a) < -.2) continue;
        const b = clamp(on * 2 - u) * (.55 + .45 * Math.sin(t * (1.6 + (i % 5) * .3) + i * 2.3)); if (b <= 0) continue; glow(xx, yy, 24, ['#FFD27A', '#FF6A5A', '#8AE0A0', '#7AB0FF', '#FFB0E0'][i % 5], .7 * b); dot(xx, yy, 3.4, rgba('#FFF6DA', b)); }
      for (const [bx, by] of TL.meta || []) { const g = Math.max(0, Math.sin(t * 1.3 + bx * .07)) ** 12; if (g > .05) glow(bx - 3, by - 3, 14, '#FFFFFF', .8 * g * on); }
      const sy = ty - 20 - th - 16, sb = clamp(on * 2) * (.85 + .15 * Math.sin(t * 2.6)); glow(tx, sy, 90, '#FFD27A', .5 * sb); glow(tx, sy, 30, '#FFF2C0', .9 * sb);
      ink(star(tx, sy, 26, 11), rgba('#FFE08A', .4 + .6 * sb), 2, '#A8782A'); }
    put(houseL());
    paneGlass(x, y, w, h, L, t, s);
    for (const wx of [1680, 1920]) { const f = on * (.85 + .15 * Math.sin(t * 2 + wx)); ctx.fillStyle = rgba('#FFC070', .75 * f); ctx.fillRect(wx - 36, 1192, 72, 88); ctx.fillStyle = rgba('#FFE6A8', .5 * f); ctx.fillRect(wx - 20, 1206, 40, 50);
      glow(wx, 1236, 90, '#FFB050', .35 * f); dot(wx - 18, 1270, 4, rgba('#F4E6C4', f)); flame(wx - 18, 1266, .32, t + wx, f, 0); dot(wx + 18, 1270, 4, rgba('#F4E6C4', f)); flame(wx + 18, 1266, .32, t + wx * 2, f, 0); }
    // warm pools of window light on the snow
    for (const [px, py, r] of [[1680, 1400, 120], [1920, 1400, 120], [1800, 1380, 80]]) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .22 * on; dot(px, py, r, '#FFB860', r * .28); ctx.restore(); }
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
    // fairy lights along the fence garland
    for (let x = -40; x < 3640; x += 32) { if (x > 1490 && x < 1720) continue; const x0 = Math.floor((x + 40) / 128) * 128 - 40, u = (x - x0) / 128, y = 1530 + Math.sin(x0 / 300) * 20 + (x0 > 1800 ? 10 : 0) + Math.sin(u * Math.PI) * 34;
      const b = s.lights * (.55 + .45 * Math.sin(t * 2 + x * .13)); glow(x, y, 20, ['#FFD27A', '#FF6A5A', '#8AE0A0', '#7AB0FF'][(x / 32 | 0) & 3], .6 * b); dot(x, y, 3.2, rgba('#FFF6DA', b)); }
    ctx.save(); ctx.translate(LFOOT.x, LFOOT.y); ctx.scale(LS, LS); ctx.translate(-LFOOT.x, -LFOOT.y);
    const { x, y } = LANTERN, g = .6 + .4 * s.lantern, lx = x + 50, ly = y - 10;
    line(`M${lx},${y - 50} V${ly - 52}`, '#1A1412', 3);
    glow(lx, ly + 10, 260 * g, '#FFAA4A', .45 * g * s.cta); glow(lx, ly + 10, 90, '#FFD890', .6 * s.cta);
    ink(`M${lx - 28},${ly - 40} H${lx + 28} L${lx + 34},${ly + 56} H${lx - 34}Z`, rgba('#FFD890', .28 + .3 * s.cta), 3.5, '#2A1E14');
    ink(`M${lx - 36},${ly - 40} H${lx + 36} L${lx},${ly - 66}Z`, '#3A2A1A', 3.5, '#1A120C'); ink(`M${lx - 40},${ly + 54} H${lx + 40} v12 H${lx - 40}Z`, '#3A2A1A', 3, '#1A120C');
    for (const dx of [-14, 14]) line(`M${lx + dx},${ly - 40} L${lx + dx * 1.2},${ly + 54}`, '#2A1E14', 2.5);
    ink(`M${lx - 7},${ly + 52} V${ly + 14} H${lx + 7} V${ly + 52}Z`, '#F2E4C4', 1.5);
    flame(lx, ly + 14, .55, t, s.cta, .08);
    ctx.restore();
    lanternHint(t, s.cta * (1 - (s.ctaOut || 0)) * (s.hint ?? 1));
    // falling snow in front
    snowfall(t, [500, 200, 2600, 2300], 160, { s: 6, v: 80, wind: 26 });
  });
}

/** the moon (placed per screen shape so phones see it too) and, now and then, a sleigh crossing in front of it */
export const MOON = () => (stage.portrait ? { x: 2160, y: 330 } : { x: 2650, y: 560 });
function moon(t) {
  const { x, y } = MOON(); glow(x, y, 330, '#A8BCEC', .35); glow(x, y, 120, '#F6F0D8', .4);
  dot(x, y, 66, '#F4EED8'); dot(x - 10, y - 8, 60, '#FBF8EC'); for (let i = 0; i < 7; i++) dot(x - 20 + hash(i, 5) * 50, y - 14 + hash(i, 6) * 46, 6 + hash(i, 7) * 9, rgba('#D8D2BC', .55));
  const p = ((t + 4) % 16) / 7; if (p > 1) return; // a 7 s crossing every 16 s
  const sx = x - 700 + p * 1400, sy = y + 60 - Math.sin(p * Math.PI) * 120 + Math.sin(t * 6) * 4;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(-.12 + p * .24); ctx.scale(1.6, 1.6); ctx.globalAlpha = Math.sin(p * Math.PI) ** .3; const C = '#18203E';
  for (let k = 0; k < 4; k++) { const rx = 40 + k * 38, ry = Math.sin(t * 8 + k) * 3; dot(rx, ry, 13, C, 6); line(`M${rx + 8},${ry - 4} l8,-12 M${rx - 6},${ry + 4} l-4,12 M${rx + 6},${ry + 4} l5,12`, C, 2.5); line(`M${rx + 14},${ry - 14} l4,-9 M${rx + 14},${ry - 14} l-4,-8`, C, 2); }
  line('M-6,6 L40,0', C, 1.5); ink('M-46,-10 L-8,-10 L-4,8 L-50,8 Q-60,-2 -46,-10Z', C, 0); line('M-56,12 H0', C, 2.5); dot(-30, -16, 9, C);
  for (let i = 0; i < 10; i++) { const q = i / 10; dot(-60 - q * 120, 10 + q * 10 + Math.sin(t * 5 + i) * 3, 2.6 * (1 - q), rgba('#FFE6A0', .8 * (1 - q))); }
  ctx.restore();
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
  if (a <= 0) return; const lx = LHEAD.x, ly = LHEAD.y + 14, K = LS;
  for (let k = 0; k < 3; k++) { const p = ((t * .6 + k / 3) % 1); ctx.save(); ctx.globalAlpha = a * (1 - p) * .8; ctx.strokeStyle = '#FFD890'; ctx.lineWidth = 6 * (1 - p) + 1.5; ctx.shadowColor = '#FFB050'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(lx, ly, (90 + p * 150) * K, (90 + p * 150) * .95 * K, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  for (let i = 0; i < 7; i++) { const ang = t * 1.2 + i / 7 * TAU, r = (120 + Math.sin(t * 2 + i) * 10) * K; const px = lx + Math.cos(ang) * r, py = ly + Math.sin(ang) * r * .9; glow(px, py, 26, '#FFD27A', .6 * a); dot(px, py, 3.2, rgba('#FFF8E0', a)); }
  // a little bouncing pointer above it
  const by = ly - 250 * K - Math.abs(Math.sin(t * 3)) * 34; ctx.save(); ctx.globalAlpha = a;
  ink(`M${lx},${by + 70 * K} l${-34 * K},${-44 * K} h${20 * K} v${-46 * K} h${28 * K} v${46 * K} h${20 * K}Z`, '#F6D06A', 4, '#6A4A18'); ctx.restore();
}
