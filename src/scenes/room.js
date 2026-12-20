// Scene 02/03: the writing room. Painted in the coordinates of the original 1080 x 1440 study,
// shifted by OX so the room can extend left and right for wide screens.
import { ctx, TAU, clamp, seg, hash, eio } from '../engine/core.js';
import { layer, put, wash, box, sky, puffs, dab, R, ramp, mix, rgba } from '../engine/paint.js';
import { ink, line, dot, glow, text, flame, smoke, snowfall } from '../engine/draw.js';
import { layerAt, stage } from '../engine/stage.js';

const W = 1080, H = 1440, PAD = 660; export const OX = 660;
const WALL = ['#4E2A20', '#73402A', '#94573A', '#B2704A', '#CC8C5E'];
const FRAME = ['#3E1512', '#62231C', '#843226', '#A64A35', '#C46A4C'];
const WOOD = ['#3A2219', '#5C3524', '#7C4A30', '#9C633E', '#BE8457'];
const CURT = ['#10261C', '#1A3A29', '#245035', '#356843', '#4F8654'];
const TEAL = ['#173A3D', '#245457', '#336F70', '#4C8C88', '#7DB3A9'];
const NIGHT = ['#1E2A4E', '#2C3D6A', '#40568A', '#6A80AE', '#A9B9D6'];
const SNOWP = ['#56699A', '#7C90BC', '#A9B9D6', '#DCE4F0', '#F6F7F4'];
const GREEN = ['#16301F', '#22462A', '#2F5C33', '#447640', '#6A9550'];

// window geometry
const WX = 215, WY = 150, WW = 590, WH = 700, PX0 = WX + 42, PY0 = WY + 42, PX1 = WX + WW - 42, PY1 = WY + WH - 40, MX = (PX0 + PX1) / 2, MY = WY + 360;
const DESK = 1010;
const garland = (u) => { // u 0..1 along the garland: up the left side, across the top
  if (u < .32) { const k = u / .32; return [150 + k * 60 + Math.sin(k * 3) * 20, 470 - k * 360]; }
  const k = (u - .32) / .68; return [210 + k * 870, 110 + Math.sin(k * Math.PI) * 30 - k * 40];
};


function pine(x, y, h, pal, sn = 1) {
  for (let i = 0; i < 90; i++) { const q = Math.pow(i / 90, .8), w = h * .3 * q + 4, yy = y - h + q * h;
    for (let k = 0; k < 3; k++) { const u = R(-1, 1); dab(x + u * w, yy + Math.abs(u) * h * .05, h * .06 * (.6 + q), ramp(pal, .35 - u * .3 + R(-.12, .12)), 'leaf', u * .5); }
    if (sn && i % 3 === 0) { const u = R(-1, .5); dab(x + u * w, yy - h * .015, h * .045 * (.6 + q), ramp(SNOWP, R(.5, 1)), 'dab', u * .4); } }
}
function room() {
  // wall, warm light pooling from the candles
  box(-PAD, -PAD, W + PAD * 2, DESK + PAD + 20, WALL, { size: 90, kind: 'soft', a: .5, n: 2600, edge: 0, vary: .06, light: (x, y) => .95 - Math.min(Math.hypot(x - 130, y - 520), Math.hypot(x - 880, y - 780)) / 900 - Math.max(0, 300 - y) / 900 });
  for (let i = 0; i < 1800; i++) dab(R(-PAD, W + PAD), R(-PAD, DESK), R(6, 14), rgba('#3A1E14', 1), 'dab', R(-1, 1), .05);
  // faint damask pattern on the wall
  for (let y = 60; y < DESK; y += 150) for (let x = -40; x < W; x += 140) { if (x > WX - 40 && x < WX + WW + 40 && y < WY + WH + 40) continue; dab(x + (y / 150 % 2) * 70, y, 16, '#7A3A24', 'leaf', 0, .35); }
  // the night view
  ctx.save(); ctx.beginPath(); ctx.rect(WX + 30, WY + 30, WW - 60, WH - 60); ctx.clip();
  sky([[0, '#1C2850'], [.5, '#33487A'], [1, '#7286B4']], WY + WH);
  for (let i = 0; i < 9; i++) { const x = WX + R(-40, WW + 40); pine(x, WY + 520 + R(-10, 20), R(120, 220), ['#1A2546', '#26365C', '#36507A', '#4E6A92'], 1); }
  wash(`M${WX},${WY + 560} Q${WX + 200},${WY + 500} ${WX + 380},${WY + 545} T${WX + WW},${WY + 530} V${WY + WH} H${WX}Z`, SNOWP, { box: [WX, WY + 480, WW, 240], size: 40, edge: 0, light: (x, y) => .9 - (y - WY - 520) / 400 });
  for (let i = 0; i < 260; i++) dot(R(WX, WX + WW), R(WY, WY + WH), R(1.5, 4.5), rgba('#F4F6FA', R(.4, .9)));
  // frost creeping in from the pane corners
  for (const [cx, cy] of [[PX0, PY1], [MX, PY1], [PX1, PY1], [PX0, MY], [MX, MY], [PX1, MY]]) for (let i = 0; i < 70; i++) { const a = R(-Math.PI, 0), r = Math.pow(R(), 2) * 130; dab(cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * .45 - 4, R(6, 16), ramp(SNOWP, R(.7, 1)), 'dab', 0, .6); }
  ctx.restore();
  // window frame and mullions
  const fr = (x, y, w, h) => box(x, y, w, h, FRAME, { edge: .55, lw: 3, light: (xx, yy) => .55 + (xx - x) / w * .3 - (yy - y) / (h + 1) * .1 });
  fr(WX, WY, WW, 44); fr(WX, WY + WH - 44, WW, 44); fr(WX, WY, 44, WH); fr(WX + WW - 44, WY, 44, WH); fr(MX - 13, WY, 26, WH); fr(WX, MY - 13, WW, 26);
  // sill with snow tufts
  box(WX - 30, WY + WH - 10, WW + 60, 40, FRAME, { edge: .55, lw: 3 });
  for (const sx of [WX + 120, WX + WW - 110]) for (let i = 0; i < 30; i++) dab(sx + R(-70, 70), WY + WH - 14 - Math.abs(R(-1, 1)) * 14, R(8, 18), ramp(SNOWP, R(.75, 1)), 'dab', 0, .9);
  // curtain: deep folds
  const cd = `M840,${-PAD} H1180 V${DESK - 10} H900 Q868,${DESK - 200} 870,500 Q862,200 840,${-PAD}Z`;
  const fold = (x) => .5 + .32 * Math.sin((x - 840) / 34) + .14 * Math.sin((x - 840) / 13 + 1) - (x - 840) / 700;
  wash(cd, CURT, { box: [820, -PAD, 380, DESK + PAD], size: 16, kind: 'soft', a: .8, n: 9000, rot: 1.57, vary: .05, edge: .45, light: (x, y) => fold(x) + .1 * Math.sin(y / 300) });
  ctx.save(); ctx.clip(new Path2D(cd)); for (let x = 860; x < 1180; x += 34) { line(`M${x + 8},${-40} Q${x - 6},500 ${x + 6},${DESK}`, rgba('#0A1A12', .45), 3); line(`M${x - 8},${-40} Q${x - 18},500 ${x - 6},${DESK}`, rgba('#7FAA70', .22), 4); } ctx.restore();
  // garland
  for (let i = 0; i < 1400; i++) { const u = R(), [x, y] = garland(u), a = R(0, TAU), r = Math.sqrt(R()) * 62; dab(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, R(10, 22), ramp(GREEN, R(.1, .95)), 'leaf', a); }
  ctx.lineCap = 'round'; for (let b = 0; b < 90; b++) { const [x, y] = garland(R()), a = R(0, TAU), L = R(40, 80); for (let k = 0; k < 12; k++) { const q = k / 12, bx = x + Math.cos(a) * L * q, by = y + Math.sin(a) * L * q * .7; for (const sgn of [-1, 1]) { ctx.strokeStyle = ramp(GREEN, R(.35, 1)); ctx.lineWidth = R(2, 3.2); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + sgn * .9) * 18 * (1 - q * .5), by + Math.sin(a + sgn * .9) * 18 * (1 - q * .5)); ctx.stroke(); } } }
  // desk
  box(-PAD, DESK, W + PAD * 2, H + PAD - DESK, WOOD, { size: 22, kind: 'soft', a: .6, n: 7000, rot: 0, vary: .06, edge: 0, light: (x, y) => .9 - (y - DESK) / 520 - Math.abs(x - 540) / 2400 });
  for (let i = 0; i < 120; i++) { const yy = DESK + 14 + R() * 420, x = R(-200, 1100); ctx.strokeStyle = rgba('#2E1A12', .25); ctx.lineWidth = R(1.5, 4); ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + 120, yy + R(-6, 6), x + 240, yy + R(-6, 6), x + R(200, 520), yy); ctx.stroke(); }
  box(-PAD, DESK - 6, W + PAD * 2, 16, WOOD, { edge: .4, lw: 3, light: () => .95 });
  box(-PAD, H - 120, W + PAD * 2, 140, WOOD, { edge: .4, lw: 3, light: () => .25 });
  // books
  const BK = [['#7A2A26', '#9E3C32', '#C25C48'], ['#2E4A32', '#456B45', '#6C915E'], ['#7A6224', '#A88A3C', '#CFB060'], ['#6A2228', '#8E3036', '#B4504E']];
  let by = DESK + 82; const bh = [62, 58, 56, 54];
  for (let i = 3; i >= 0; i--) { const w = 250 - i * 6 + R(-8, 8), x = -20 + R(-6, 10); by -= bh[i]; box(x, by, w, bh[i], BK[i], { edge: .6, lw: 3, light: (xx) => .4 + (xx - x) / w * .6 }); box(x + w - 18, by + 4, 14, bh[i] - 8, ['#E8DCC0', '#F2E8D0', '#FBF4E0'], { edge: .3, lw: 2 }); }
  // brass candlestick on the books, twisted red candle
  const brass = ['#5E4318', '#8C6A26', '#B8913C', '#E0BE66', '#F6E2A0'];
  wash(`M70,${by} Q70,${by - 26} 110,${by - 30} Q100,${by - 70} 112,${by - 120} H138 Q150,${by - 70} 140,${by - 30} Q180,${by - 26} 180,${by}Z`, brass, { box: [60, by - 130, 130, 134], size: 14, light: (x) => 1 - Math.abs(x - 112) / 80 });
  const cy0 = by - 128, cy1 = 488;
  wash(`M104,${cy0} V${cy1} Q125,${cy1 - 10} 146,${cy1} V${cy0}Z`, ['#5E1414', '#8A2020', '#B4322C', '#D85A48'], { box: [100, cy1 - 12, 50, cy0 - cy1 + 14], size: 12, light: (x) => .9 - (x - 104) / 50 });
  for (let y = cy1 + 10; y < cy0; y += 22) line(`M104,${y + 12} Q125,${y - 2} 146,${y - 8}`, rgba('#3E0E0E', .5), 3);
  // right candles: yellow taper in brass, red pillar
  wash(`M800,${DESK + 30} Q800,${DESK + 8} 840,${DESK + 4} Q832,${DESK - 30} 842,${DESK - 70} H862 Q872,${DESK - 30} 864,${DESK + 4} Q904,${DESK + 8} 904,${DESK + 30}Z`, brass, { box: [790, DESK - 80, 120, 114], size: 12, light: (x) => 1 - Math.abs(x - 845) / 70 });
  wash(`M828,${DESK - 70} V760 Q832,750 840,758 Q852,748 858,756 Q870,750 876,760 V${DESK - 70}Z`, ['#8A5A18', '#C08A2C', '#E6B444', '#F8D878'], { box: [824, 745, 56, DESK - 70 - 740], size: 12, light: (x) => 1 - (x - 828) / 60 });
  wash(`M940,${DESK + 60} V880 Q990,866 1040,880 V${DESK + 60} Q990,${DESK + 72} 940,${DESK + 60}Z`, ['#5E1414', '#8A2020', '#B4322C', '#D85A48'], { box: [936, 864, 110, DESK + 76 - 864], size: 16, light: (x) => .95 - (x - 940) / 110 });
  wash(`M940,880 Q990,894 1040,880 Q990,866 940,880Z`, ['#B4322C', '#E07060', '#F09A80'], { box: [936, 864, 110, 32], size: 10, edge: .3 });
  // cookie plate, glass bauble
  wash(`M-40,${DESK + 300} a210,70 0 1,0 420,0 a210,70 0 1,0 -420,0`, ['#B8AE9C', '#D8CFBE', '#EFE8DA', '#FBF7EE'], { box: [-40, DESK + 228, 420, 144], size: 22, light: (x, y) => .9 - (y - DESK - 230) / 200 });
  for (const [x, y, r] of [[60, DESK + 276, 50], [170, DESK + 262, 44], [250, DESK + 300, 46], [110, DESK + 318, 44]]) { wash(`M${x - r},${y} a${r},${r * .55} 0 1,0 ${r * 2},0 a${r},${r * .55} 0 1,0 ${-r * 2},0`, ['#6E3A1C', '#9A5A2C', '#C07E40', '#DCA060'], { box: [x - r, y - r, r * 2, r * 2], size: 12, edge: .5, lw: 2.5 }); }
  wash(`M260,${DESK + 30} a64,64 0 1,0 128,0 a64,64 0 1,0 -128,0`, ['#5A6E7A', '#8CA4B0', '#C4D6DC', '#EEF4F4'], { box: [258, DESK - 36, 132, 132], size: 16, light: (x, y) => .9 - Math.hypot(x - 300, y - DESK) / 130 });
  // mug
  wash(`M860,${DESK + 220} V${DESK + 110} H1010 V${DESK + 220} Q935,${DESK + 250} 860,${DESK + 220}Z`, ['#6A1616', '#962424', '#C2362E', '#E06A56'], { box: [856, DESK + 104, 160, 150], size: 18, light: (x) => .95 - (x - 860) / 150 });
  for (let i = 0; i < 12; i++) dot(880 + R(0, 110), DESK + 112 + R(-4, 6), R(9, 13), ramp(['#D8D0C0', '#F6F2E8', '#FFFFFF'], R(.4, 1)));
}

// extra room for wide and tall screens, in world coordinates
function extras() {
  // ceiling beam
  box(-20, -520, 2440, 90, WOOD, { size: 30, rot: 0, edge: .5, lw: 3, light: (x, y) => .35 - (y + 520) / 400 });
  // bookshelf on the left
  const S0 = 70, S1 = 470;
  box(S0, 120, S1 - S0, 1900, WOOD, { size: 26, edge: .6, lw: 3, light: (x) => .45 + (x - S0) / 1400 });
  box(S0 + 22, 150, S1 - S0 - 44, 1700, ['#24140E', '#341E14', '#46291C'], { size: 24, edge: .4, lw: 2 });
  const BK = ['#7A2A26', '#2E4A32', '#7A6224', '#3F5E86', '#6A2228', '#5A3A5A', '#8A6A3A'];
  for (const sy of [430, 760, 1090, 1420]) { box(S0 + 10, sy, S1 - S0 - 20, 22, WOOD, { edge: .5, lw: 2.5, light: () => .7 });
    let x = S0 + 30; while (x < S1 - 50) { const w = R(22, 40), h = R(170, 250), k = BK[Math.floor(R() * BK.length)], lean = R() < .1;
      box(x, sy - h, w, h, [mix(k, '#1A1010', .5), k, mix(k, '#F0D8A8', .3)], { edge: .55, lw: 2, light: (xx) => .3 + (xx - x) / w * .6 });
      line(`M${x + 4},${sy - h + 24} h${w - 8} M${x + 4},${sy - 30} h${w - 8}`, rgba('#E8C878', .5), 2); x += w + 2; } }
  // small things on the shelves
  wash(`M260,1090 V1000 Q300,960 340,1000 V1090Z`, ['#6A5A3A', '#A08A5A', '#D0B880'], { box: [256, 956, 88, 136], size: 14, edge: .5 });
  // the Christmas tree on the right, standing on the floor
  const TX = 2130;
  for (let i = 0; i < 150; i++) { const q = Math.pow(i / 150, .85), w = 230 * q + 6, yy = 260 + q * 1260;
    for (let k = 0; k < 4; k++) { const u = R(-1, 1); dab(TX + u * w, yy + Math.abs(u) * 40, 26 + q * 18, ramp(['#0E2416', '#16341E', '#22482A', '#33603A', '#4C7A48'], .4 - u * .25 + R(-.15, .15)), 'leaf', u * .6); } }
  box(TX - 26, 1520, 52, 120, WOOD, { edge: .6 }); wash(`M${TX - 110},1640 L${TX - 90},1760 H${TX + 90} L${TX + 110},1640Z`, ['#5A1414', '#8A2020', '#B4322C'], { box: [TX - 112, 1636, 224, 128], size: 20 });
  for (let i = 0; i < 26; i++) { const q = R(.12, .95), u = R(-.85, .85), x = TX + u * (230 * q), y = 260 + q * 1260 + Math.abs(u) * 30; const c = ['#B4322C', '#C9A24A', '#2E6A8A', '#D8D0C0'][i % 4]; dot(x, y, 15, '#2A1A12'); dot(x, y, 13, c); dot(x - 4, y - 4, 5, rgba('#FFFFFF', .5)); }
  // a star on top
  ink(`M${TX},212 l12,26 l28,2 l-21,18 l7,28 l-26,-15 l-26,15 l7,-28 l-21,-18 l28,-2Z`, '#E8C058', 3, '#7A5A20');
  // floor beyond the desk and the desk's front with a drawer
  box(-20, 1700, 2440, 400, ['#2A1810', '#3A2216', '#4E2E1E'], { size: 40, edge: 0, light: (x, y) => .6 - (y - 1700) / 600 });
  box(OX - 200, 1428, 1480, 22, WOOD, { size: 10, edge: .6, lw: 3, light: () => .85 });
  box(OX + -200, 1448, 1480, 292, WOOD, { size: 30, edge: .55, lw: 3, light: (x, y) => .4 - (y - 1440) / 700 });
  box(OX + 380, 1490, 320, 120, WOOD, { size: 18, edge: .6, lw: 3, light: () => .55 }); dot(OX + 540, 1550, 14, '#C9A24A'); dot(OX + 536, 1546, 6, '#F0D890');
}
const roomL = () => layer('room/room', [0, -560, 2400, 2700], () => { ctx.save(); ctx.translate(OX, 0); room(); ctx.restore(); extras(); }, { res: 1, r: 3 });

export const TYPE_AT = { x: OX + 540, y: 1180, w: 540 };
export const ROOM_WIN = { x: OX + WX + WW / 2, y: WY + WH / 2 };
export const CANDLES = [[OX + 125, 482, 1], [OX + 852, 750, 1], [OX + 990, 870, .9]];
export const TREE = { x: 2130, y: 900, w: 520, h: 1300 };
const OPEN = { x0: OX + WX + 44, x1: OX + WX + WW - 44, y0: WY + 44, y1: WY + WH - 44 }, HINGE_MX = OX + MX;
export const WINDOW_HIT = { x: (OPEN.x0 + OPEN.x1) / 2, y: (OPEN.y0 + OPEN.y1) / 2, w: OPEN.x1 - OPEN.x0, h: OPEN.y1 - OPEN.y0 };

// what is behind the glass when the window swings open: the same night, without frost or mullions
const outsideL = () => layer('room/outside', [OPEN.x0 - 10, OPEN.y0 - 10, OPEN.x1 - OPEN.x0 + 20, OPEN.y1 - OPEN.y0 + 20], () => {
  ctx.save(); ctx.translate(OX, 0);
  sky([[0, '#1C2850'], [.5, '#33487A'], [1, '#7286B4']], WY + WH);
  for (let i = 0; i < 9; i++) { const x = WX + R(-40, WW + 40); pine(x, WY + 520 + R(-10, 20), R(120, 220), ['#1A2546', '#26365C', '#36507A', '#4E6A92'], 1); }
  wash(`M${WX},${WY + 560} Q${WX + 200},${WY + 500} ${WX + 380},${WY + 545} T${WX + WW},${WY + 530} V${WY + WH} H${WX}Z`, SNOWP, { box: [WX, WY + 480, WW, 240], size: 40, edge: 0, light: (x, y) => .9 - (y - WY - 520) / 400 });
  for (let i = 0; i < 200; i++) dot(R(WX, WX + WW), R(WY, WY + WH), R(1.5, 4.5), rgba('#F4F6FA', R(.4, .9)));
  ctx.restore();
}, { res: 1, r: 3 });

// one casement sash, hinged on an outer edge, swung inward by angle th (0 shut .. ~1.5 wide open)
function sash(hx, side, th) {
  const hw = HINGE_MX - OPEN.x0, c = Math.cos(th), d = (OPEN.y1 - OPEN.y0) * .07 * Math.sin(th), fx = hx + side * hw * c;
  const P = (u, v) => { const x = hx + (fx - hx) * u, ya = OPEN.y0 - d * u, yb = OPEN.y1 + d * u; return [x, ya + (yb - ya) * v]; };
  const quad = (u0, v0, u1, v1) => { const p = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; return `M${p[0]}L${p[1]}L${p[2]}L${p[3]}Z`; };
  const shade = .25 + .5 * c;
  ink(quad(0, 0, 1, 1), mix('#62231C', '#A64A35', shade), 3, '#2A0A08');
  for (const [v0, v1] of [[.05, .48], [.52, .95]]) { ink(quad(.12, v0, .88, v1), rgba('#9AB4DC', .14 + .1 * (1 - c)), 2, '#3A1210');
    const a = P(.2, v0 + .05), b = P(.45, v0 + .05), e = P(.25, v1 - .05); line(`M${a}L${b}L${e}`, rgba('#FFFFFF', .12), 6); }
}
function blowingSnow(t, open) { // flakes gusting in through the open window toward us
  if (open <= 0) return; const cx = ROOM_WIN.x, cy = ROOM_WIN.y;
  for (let i = 0; i < 70; i++) { const p = (t * .35 + hash(i)) % 1, sx = OPEN.x0 + hash(i, 2) * (OPEN.x1 - OPEN.x0), sy = OPEN.y0 + hash(i, 3) * (OPEN.y1 - OPEN.y0);
    const x = sx + (sx - cx) * p * 2.2 + Math.sin(t * 2 + i) * 20 * p, y = sy + (sy - cy) * p * 1.6 + p * p * 300; dot(x, y, 3 + p * 12, rgba('#FAFCFF', open * .8 * Math.sin(p * Math.PI))); }
}

// strings of Christmas lights on the walls: swags under the beam, round the window frame, zigzag down the bookshelf
const LIGHTS = (() => {
  const pts = [], add = (x, y, k) => pts.push([x, y, k]);
  for (const [x0, x1] of [[-20, 860], [1480, 2420]]) { const n = 3, sw = (x1 - x0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const u = j / 8; add(x0 + (i + u) * sw, 40 + Math.sin(u * Math.PI) * 80, 0); } }
  for (let y = 170; y <= WY + WH; y += 46) { add(OX + WX + 20, y, 1); add(OX + WX + WW - 20, y, 1); }
  for (let x = OX + WX - 10; x <= OX + WX + WW + 10; x += 46) add(x, WY + WH + 26 + Math.sin(x / 40) * 4, 1);
  const zz = [[90, 150], [450, 420], [90, 750], [450, 1080], [90, 1400]]; for (let i = 0; i < zz.length - 1; i++) for (let j = 0; j < 9; j++) { const u = j / 9; add(zz[i][0] + (zz[i + 1][0] - zz[i][0]) * u, zz[i][1] + (zz[i + 1][1] - zz[i][1]) * u + Math.sin(u * Math.PI) * 26, 2); }
  return pts;
})();
const BULB = ['#FFD27A', '#FF6A5A', '#7FE08A', '#6AA8FF', '#FF9AE0'];
function lightB(i, t, s) { // brightness of bulb i for the current light show
  const on = s.lights; if (on <= 0) return 0; const m = s.mode || 0;
  if (m === 1) return on * (.25 + .75 * Math.max(0, Math.sin(t * 6 - i * .55)));      // chasing
  if (m === 2) return on * (hash(i, Math.floor(t * 5)) > .55 ? 1 : .2);               // sparkling
  return on * (.7 + .3 * Math.sin(t * 2 + i * 1.7));                                  // soft twinkle
}
function wallLights(t, s) {
  ctx.save(); ctx.strokeStyle = '#142A18'; ctx.lineWidth = 3; ctx.beginPath(); let prev = null;
  for (const [x, y, k] of LIGHTS) { if (prev && prev[2] === k && Math.hypot(x - prev[0], y - prev[1]) < 140) ctx.lineTo(x, y); else ctx.moveTo(x, y); prev = [x, y, k]; } ctx.stroke(); ctx.restore();
  LIGHTS.forEach(([x, y], i) => { const b = lightB(i, t, s), c = s.mode === 2 ? '#FFF0C8' : BULB[i % 5]; dot(x, y + 6, 5.5, mix('#2A2A2A', c, .35 + .65 * b), 7); if (b > 0) { glow(x, y + 8, 40, c, .55 * b); dot(x, y + 6, 3, rgba('#FFFFFF', .8 * b)); } });
}

/** state: { candles [0..1 x3], snuffed [time x3], open 0..1, lights 0..1, mode 0..2, burst (time of the last tree tap) } */
export function drawRoom(t, s, drawTypewriter) {
  const open = s.open || 0, th = eio(open) * 1.35, cand = Array.isArray(s.candles) ? s.candles : [s.candles, s.candles, s.candles].map((c, i) => clamp(c * 3 - i));
  layerAt(1, () => {
    put(roomL());
    if (open > 0) { // the window swings open
      ctx.save(); ctx.beginPath(); ctx.rect(OPEN.x0 - 2, OPEN.y0 - 2, OPEN.x1 - OPEN.x0 + 4, OPEN.y1 - OPEN.y0 + 4); ctx.clip(); put(outsideL());
      snowfall(t, [OPEN.x0, OPEN.y0, OPEN.x1 - OPEN.x0, OPEN.y1 - OPEN.y0], 70, { s: 3.6, v: 60, wind: -40 }); ctx.restore();
      sash(OPEN.x0, 1, th); sash(OPEN.x1, -1, th);
    } else { // snow falling outside, only inside the panes
      ctx.save(); ctx.beginPath(); ctx.rect(OX + WX + 44, WY + 44, WW - 88, WH - 88); ctx.clip(); snowfall(t, [OX + WX, WY, WW, WH], 70, { s: 3.2, v: 40, wind: 12 }); ctx.restore(); }
    wallLights(t, s);
  });
  layerAt(1, () => { ctx.save(); ctx.filter = 'blur(16px)'; ctx.fillStyle = 'rgba(25,12,6,.6)'; ctx.beginPath(); ctx.ellipse(TYPE_AT.x, 1352, 300, 34, 0, 0, TAU); ctx.fill(); ctx.restore(); });
  drawTypewriter?.();
  layerAt(1, () => {
    // candles lean gently away from the window's draught, and hard when it is open
    CANDLES.forEach(([x, y, sc], i) => { const dir = Math.sign(x - ROOM_WIN.x), lean = dir * (.1 + .04 * Math.sin(t * .7 + i) + .55 * eio(open) * (.8 + .2 * Math.sin(t * 5 + i)));
      flame(x, y, sc, t, cand[i], lean); if (s.snuffed?.[i] !== undefined) smoke(x, y - 8, t - s.snuffed[i], sc); });
    for (let i = 0; i <= 34; i++) { const [x, y] = garland(i / 34), b = clamp(s.lights * 40 - i) * (.75 + .25 * Math.sin(t * 2 + i * 1.7)); if (b <= 0) continue; glow(OX + x, y + 10, 34, '#FFD27A', .5 * b); dot(OX + x, y + 10, 4.5, rgba('#FFF2C0', b));
      if (i % 4 === 2) { ctx.save(); ctx.translate(OX + x, y + 30); ink(`M0,-13 L4,-4 L13,-4 L6,2 L9,12 L0,6 L-9,12 L-6,2 L-13,-4 L-4,-4Z`, '#F6D06A', 2, '#8A6A2A'); ctx.restore(); glow(OX + x, y + 30, 50, '#FFD27A', .45 * b); } }
    // tree lights follow the same light show; a tap sends a shimmer up to the star
    const burst = s.burst !== undefined ? t - s.burst : 9;
    for (let i = 0; i < 40; i++) { const q = hash(i, 1) * .85 + .1, u = (hash(i, 2) * 2 - 1) * .85, x = 2130 + u * 230 * q, y = 260 + q * 1260 + Math.abs(u) * 30;
      const wave = burst < 1.6 ? Math.max(0, 1 - Math.abs((1 - q) - burst / 1.2) * 4) : 0, b = Math.min(1.4, clamp(s.lights * 3 - 1 - q) * lightB(i + 7, t, s) + wave);
      if (b <= 0) continue; const c = s.mode === 2 ? '#FFF0C8' : ['#FFD27A', '#FF8A6A', '#FFE9A0', '#8AB8FF', '#9FE0A0'][i % 5]; glow(x, y, 30 + wave * 30, c, .6 * b); dot(x, y, 4, rgba('#FFF4D0', Math.min(1, b))); }
    if (burst < 2.4) glow(2130, 240, 220, '#FFE08A', .7 * Math.sin(Math.min(1, burst / 2.4) * Math.PI));
    // steam from the mug
    ctx.save(); ctx.globalAlpha = .3 * Math.max(...cand); for (let k = 0; k < 3; k++) { const x = OX + 920 + k * 28; line(`M${x},${DESK + 100} q${-16},-30 0,-60 q${16 + Math.sin(t + k) * 6},-30 0,-60`, '#F6EEE0', 4); } ctx.restore();
    blowingSnow(t, open);
  });
}
