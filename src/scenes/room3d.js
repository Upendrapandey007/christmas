// Scene 02/03 in real 3D: the writing room is built from solid pieces (wall, deep window, desk, shelf,
// curtain, tree) and lit by the candles, with the 3D typewriter on the desk in the same scene.
// The surfaces wear textures painted with the same brush engine as every other scene, and the frame
// gets the same Kuwahara and paper passes, so it still reads as one painting, just with real depth.
//
// Units are the room's stage units (x right, y DOWN in stage terms), with z toward the viewer.
// The plane z = 0 is the "picture plane": a point there lands exactly where the 2D camera puts it,
// so the envelopes, the folding sheet and the buttons laid over the desk still line up.
import * as THREE from 'three';
import { ctx, TAU, clamp, hash, eio } from '../engine/core.js';
import { layer, box, wash, sky, dab, R, ramp, mix, rgba, kuw } from '../engine/paint.js';
import { ink, line, dot, glow, flame, smoke, snowfall } from '../engine/draw.js';
import { stage, view } from '../engine/stage.js';
import { makeTypewriter } from '../typewriter3d.js';

const WALL = ['#5E3424', '#82492F', '#A4623F', '#C27B52', '#DA9A6C'];
const FRAME = ['#3E1512', '#62231C', '#843226', '#A64A35', '#C46A4C'];
const WOOD = ['#3A2219', '#5C3524', '#7C4A30', '#9C633E', '#BE8457'];
const CURT = ['#10261C', '#1A3A29', '#245035', '#356843', '#4F8654'];
const SNOWP = ['#56699A', '#7C90BC', '#A9B9D6', '#DCE4F0', '#F6F7F4'];
const GREEN = ['#16301F', '#22462A', '#2F5C33', '#447640', '#6A9550'];
const INKC = 0x46302f;

// ---------- layout (stage units) ----------
const WALLZ = -420, DESK_Y = 1255, DESK_Z1 = 330, DX0 = 540, DX1 = 1860, FLOOR_Y = 2000;
const WX0 = 870, WX1 = 1530, WY0 = 180, WY1 = 990, WCX = (WX0 + WX1) / 2, WMY = 585; // window opening
const S = 251; // typewriter units -> stage units (the machine is ~540 wide, as before)
const TWZ = 0;
export const TYPE_AT = { x: 1200, y: DESK_Y - .05 * S - .3 * S, w: 540 };
export const ROOM_WIN = { x: WCX, y: (WY0 + WY1) / 2 };
// candles: [x, y of the wick, scale, z]
export const CANDLES = [[780, 575, 1, -165], [1580, 930, .9, -280], [1730, 1080, .9, -110]];
const TX = 2290, TZ = 40, T_TOP = 330, T_BOT = 1790, T_R = 430;
export const TREE = { x: TX, y: (T_TOP + T_BOT) / 2, w: T_R * 2, h: T_BOT - T_TOP, z: TZ };
export const WINDOW_HIT = { x: WCX, y: (WY0 + WY1) / 2 + 60, w: WX1 - WX0, h: WY1 - WY0, z: WALLZ };
const MUG = [1660, 160];

const V = (x, ys, z) => new THREE.Vector3(x, -ys, z);

// ---------- painted textures (cached and baked like every other layer) ----------
function pine(x, y, h, pal, sn = 1) {
  for (let i = 0; i < 90; i++) { const q = Math.pow(i / 90, .8), w = h * .3 * q + 4, yy = y - h + q * h;
    for (let k = 0; k < 3; k++) { const u = R(-1, 1); dab(x + u * w, yy + Math.abs(u) * h * .05, h * .06 * (.6 + q), ramp(pal, .35 - u * .3 + R(-.12, .12)), 'leaf', u * .5); }
    if (sn && i % 3 === 0) { const u = R(-1, .5); dab(x + u * w, yy - h * .015, h * .045 * (.6 + q), ramp(SNOWP, R(.5, 1)), 'dab', u * .4); } }
}
const WALL_R = [-1500, -900, 5400, 2950];
const wallL = () => layer('room/3d-wall', WALL_R, () => {
  const [x0, y0, w, h] = WALL_R;
  box(x0, y0, w, h, WALL, { size: 120, kind: 'soft', a: .5, n: 5200, edge: 0, vary: .07, light: (x, y) => .95 - Math.min(Math.hypot(x - 780, y - 620), Math.hypot(x - 1640, y - 950)) / 1300 - Math.max(0, 200 - y) / 1300 });
  for (let i = 0; i < 2600; i++) dab(R(x0, x0 + w), R(y0, y0 + h), R(8, 18), rgba('#3A1E14', 1), 'dab', R(-1, 1), .05);
  for (let y = y0 + 60; y < y0 + h; y += 150) for (let x = x0; x < x0 + w; x += 140) dab(x + (Math.round(y / 150) % 2) * 70, y, 17, '#8A4428', 'leaf', 0, .35);
  // a darker skirting band low on the wall
  box(x0, 1880, w, 140, WOOD, { size: 30, edge: 0, light: () => .3 });
}, { res: .3, r: 2 });
const OUT_R = [-700, -900, 3800, 2900];
const outL = () => layer('room/3d-out', OUT_R, () => {
  const [x0, y0, w, h] = OUT_R;
  sky([[0, '#18234A'], [.45, '#2E4476'], [.62, '#6E84B4'], [1, '#8EA0C8']], 1000);
  for (let i = 0; i < 300; i++) dot(R(x0, x0 + w), R(y0, 900), R(2, 5), rgba('#F4F6FA', R(.3, .9)));
  for (let i = 0; i < 14; i++) pine(R(x0, x0 + w), 960 + R(-20, 30), R(260, 520), ['#1A2546', '#26365C', '#36507A', '#4E6A92'], 1);
  wash(`M${x0},980 Q${x0 + w * .3},900 ${x0 + w * .55},960 T${x0 + w},950 V${y0 + h} H${x0}Z`, SNOWP, { box: [x0, 880, w, y0 + h - 880], size: 70, edge: 0, light: (x, y) => .95 - (y - 960) / 2600 });
}, { res: .3, r: 2 });
const pineL = () => layer('room/3d-pine', [0, 0, 400, 640], () => pine(200, 630, 600, ['#18223F', '#223256', '#304A72', '#46628A'], 1), { res: .6, r: 2 });
const needleL = () => layer('room/3d-needle', [0, 0, 200, 200], () => {
  for (let i = 0; i < 70; i++) { const a = R(0, TAU), r = Math.sqrt(R()) * 70; dab(100 + Math.cos(a) * r, 100 + Math.sin(a) * r * .85, R(14, 26), ramp(GREEN, .2 + R(0, .8) - (Math.sin(a) * r) / 200), 'leaf', a); }
}, { res: 1, r: 1.5 });
const woodL = () => layer('room/3d-wood', [0, 0, 1400, 700], () => {
  box(0, 0, 1400, 700, WOOD, { size: 26, kind: 'soft', a: .6, n: 5200, rot: 0, vary: .07, edge: 0, light: (x, y) => .75 + .1 * Math.sin(y / 40) });
  for (let i = 0; i < 140; i++) { const yy = R(0, 700), x = R(-200, 1300); ctx.strokeStyle = rgba('#2E1A12', .25); ctx.lineWidth = R(1.5, 4); ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + 120, yy + R(-6, 6), x + 240, yy + R(-6, 6), x + R(200, 520), yy); ctx.stroke(); }
}, { res: .5, r: 2 });
const curtL = () => layer('room/3d-curt', [0, 0, 400, 1200], () => {
  box(0, 0, 400, 1200, CURT, { size: 18, kind: 'soft', a: .8, n: 4200, rot: 1.57, vary: .06, edge: 0, light: (x) => .55 + .25 * Math.sin(x / 26) });
  for (let x = 10; x < 400; x += 34) { line(`M${x + 8},0 Q${x - 6},600 ${x + 6},1200`, rgba('#0A1A12', .4), 3); line(`M${x - 8},0 Q${x - 18},600 ${x - 6},1200`, rgba('#7FAA70', .2), 4); }
}, { res: .5, r: 2 });

// ---------- materials ----------
const ramp4 = (() => { const d = new Uint8Array([70, 130, 195, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const texCache = new Map();
function noiseTex(base, spread = 22) {
  const key = base + ':' + spread; if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#' + new THREE.Color(base).getHexString(); g.fillRect(0, 0, 128, 128);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const k = (r() - .5) * spread; g.fillStyle = `rgba(${k > 0 ? '255,240,210' : '20,30,30'},${Math.abs(k) / 255 * 2.2})`; g.beginPath(); g.ellipse(r() * 128, r() * 128, 2 + r() * 8, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t); return t;
}
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp4, map: o.map || (o.tex === false ? null : noiseTex(color, o.spread)), side: o.side || THREE.FrontSide, ...(o.extra || {}) });
function painted(L, o = {}) { const t = L.c instanceof HTMLCanvasElement ? new THREE.CanvasTexture(L.c) : new THREE.Texture(L.c); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.rep) t.repeat.set(...o.rep); return toon(o.color ?? 0xffffff, { map: t, side: o.side }); }
const outlineMat = new Map();
function outline(w) { if (outlineMat.has(w)) return outlineMat.get(w); const m = new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(2)};`); }; outlineMat.set(w, m); return m; }

// ---------- the scene ----------
let renderer, scene, camera, TW = null, built = false, sashL, sashR, flames = [], bulbs = [], gBulbs = [];
function spriteTex(fn, n = 64) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const E = { ex: 0, eyS: 0, D: 1000, cx: 0, cy: 0, s: 1 };
const FOV = 30 * Math.PI / 180;

function mesh(geo, mat, parent, o = {}) {
  const m = new THREE.Mesh(geo, mat); (parent || scene).add(m);
  if (o.cast !== false) m.castShadow = true; if (o.recv !== false) m.receiveShadow = true;
  if (o.ink) { const g = new THREE.Mesh(geo, outline(o.ink)); g.castShadow = false; m.add(g); }
  return m;
}
/** a box between stage corners (x0, y0, z0) and (x1, y1, z1) */
function slab(x0, y0, z0, x1, y1, z1, mat, parent, o = {}) {
  const m = mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat, parent, { ink: 2.2, ...o });
  m.position.set((x0 + x1) / 2, -(y0 + y1) / 2, (z0 + z1) / 2); return m;
}
// a flat shape on a plane of constant z, in stage coordinates, with uvs spanning rect r
function planeShape(shape, z, mat, r) {
  const g = new THREE.ShapeGeometry(shape, 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), ys = -p.getY(i); uv.setXY(i, (x - r[0]) / r[2], 1 - (ys - r[1]) / r[3]); }
  const m = mesh(g, mat, null, { cast: false }); m.position.z = z; return m;
}

function build() {
  if (built) return; built = true;
  renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a0e08);
  camera = new THREE.PerspectiveCamera(30, 1, 20, 20000);

  // the back wall, with the window cut through it
  const wr = WALL_R, ws = new THREE.Shape(); ws.moveTo(wr[0], -wr[1]); ws.lineTo(wr[0] + wr[2], -wr[1]); ws.lineTo(wr[0] + wr[2], -(wr[1] + wr[3])); ws.lineTo(wr[0], -(wr[1] + wr[3])); ws.closePath();
  const hole = new THREE.Path(); hole.moveTo(WX0, -WY0); hole.lineTo(WX0, -WY1); hole.lineTo(WX1, -WY1); hole.lineTo(WX1, -WY0); hole.closePath(); ws.holes.push(hole);
  planeShape(ws, WALLZ, painted(wallL(), { color: 0xd2b8a4 }), wr);
  // the window's depth: plaster reveals going back into the wall
  const plaster = toon(0xb07a56, { spread: 18 }), RD = 110;
  slab(WX0 - 4, WY0, WALLZ - RD, WX0, WY1, WALLZ, plaster, null, { ink: 0 }); slab(WX1, WY0, WALLZ - RD, WX1 + 4, WY1, WALLZ, plaster, null, { ink: 0 });
  slab(WX0, WY0 - 4, WALLZ - RD, WX1, WY0, WALLZ, plaster, null, { ink: 0 }); slab(WX0, WY1, WALLZ - RD, WX1, WY1 + 4, WALLZ, plaster, null, { ink: 0 });
  // the night outside, far behind the glass, with a few pines in between for parallax
  const o = OUT_R, os = new THREE.Shape(); os.moveTo(o[0], -o[1]); os.lineTo(o[0] + o[2], -o[1]); os.lineTo(o[0] + o[2], -(o[1] + o[3])); os.lineTo(o[0], -(o[1] + o[3])); os.closePath();
  const outM = new THREE.MeshBasicMaterial({ map: painted(outL()).map }); planeShape(os, -1500, outM, o).receiveShadow = false;
  const pm = new THREE.MeshBasicMaterial({ map: painted(pineL()).map, transparent: true, alphaTest: .35, color: 0xb8c4e0 });
  for (const [x, h, z] of [[880, 700, -900], [1140, 560, -1000], [1480, 760, -860], [1700, 600, -1050], [700, 520, -1100]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * .62, h), pm); m.position.set(x, -(1080 - h / 2), z); scene.add(m); }
  // frame, sill, and two casement sashes that really swing into the room
  const fr = toon(0xa0402e, { spread: 16 });
  slab(WX0 - 50, WY0 - 50, WALLZ - 6, WX0, WY1 + 10, WALLZ + 36, fr); slab(WX1, WY0 - 50, WALLZ - 6, WX1 + 50, WY1 + 10, WALLZ + 36, fr);
  slab(WX0 - 50, WY0 - 50, WALLZ - 6, WX1 + 50, WY0, WALLZ + 36, fr);
  slab(WX0 - 80, WY1, WALLZ - 120, WX1 + 80, WY1 + 40, WALLZ + 90, fr);
  const glassM = new THREE.MeshBasicMaterial({ color: 0xbcd0f0, transparent: true, opacity: .12, depthWrite: false });
  const sash = (px, dir) => { const g = new THREE.Group(); g.position.set(px, 0, WALLZ - 60); scene.add(g); const w = (WX1 - WX0) / 2, b = 30, x0 = 0, x1 = dir * w;
    const bar = (a, ys0, c, ys1) => slab(Math.min(a, c), ys0, -16, Math.max(a, c), ys1, 16, fr, g);
    bar(x0, WY0, x0 + dir * b, WY1); bar(x1 - dir * b, WY0, x1, WY1); bar(x0, WY0, x1, WY0 + b); bar(x0, WY1 - b, x1, WY1); bar(x0, WMY - 13, x1, WMY + 13);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, WY1 - WY0), glassM); gl.position.set(dir * w / 2, -(WY0 + WY1) / 2, 0); g.add(gl); return g; };
  sashL = sash(WX0, 1); sashR = sash(WX1, -1);
  // garland over the window: little painted bundles of fir
  const nm = [0x9fb890, 0xc8dcb0, 0x7a9670].map((c) => new THREE.SpriteMaterial({ map: painted(needleL()).map, color: c, alphaTest: .3 }));
  for (let i = 0; i < 160; i++) { const [x, y] = garland(hash(i, 9)); const sp = new THREE.Sprite(nm[i % 3]); sp.scale.setScalar(95 + hash(i, 4) * 50); sp.position.set(x + (hash(i, 5) - .5) * 60, -(y + (hash(i, 6) - .5) * 50), WALLZ + 70 + hash(i, 7) * 40); scene.add(sp); }
  // curtain on the right: a folded cloth
  const cg = new THREE.PlaneGeometry(330, 1150, 60, 1), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i); cp.setZ(i, 26 * Math.sin(x / 26) + 10 * Math.sin(x / 9 + 1)); } cg.computeVertexNormals();
  const cur = mesh(cg, painted(curtL(), { side: THREE.DoubleSide }), null, { cast: false }); cur.position.set(1560 + 165, -(110 + 575), WALLZ + 110);
  const brass = toon(0xc9a24a, { spread: 30 });
  const rod = mesh(new THREE.CylinderGeometry(10, 10, 1250, 12), brass, null, { ink: 1.5 }); rod.rotation.z = Math.PI / 2; rod.position.set(1300, -100, WALLZ + 110);
  // a wreath with a red bow on the wall to the right
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, sp = new THREE.Sprite(nm[i % 3]); sp.scale.setScalar(80 + hash(i, 21) * 30); sp.position.set(2080 + Math.cos(a) * 120, -(560 + Math.sin(a) * 120), WALLZ + 30 + hash(i, 22) * 20); scene.add(sp); }
  for (const sx of [-1, 1]) { const bw = mesh(new THREE.SphereGeometry(34, 12, 8), toon(0xc0302a, { tex: false }), null, { ink: 1.5 }); bw.scale.set(1.4, .8, .5); bw.position.set(2080 + sx * 40, -690, WALLZ + 70); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, b = mesh(new THREE.SphereGeometry(13, 10, 8), toon(i % 2 ? 0xc9a24a : 0xb4322c, { tex: false }), null, { ink: 1 }); b.position.set(2080 + Math.cos(a) * 118, -(560 + Math.sin(a) * 118), WALLZ + 70); }
  // ceiling beam
  slab(-1500, -660, WALLZ, 3900, -540, WALLZ + 180, toon(0x5c3524, { spread: 18 }));
  // floor
  const fm = painted(woodL(), { color: 0x9a7a62, rep: [3, 4] }); const fl = mesh(new THREE.PlaneGeometry(5600, 4200), fm, null, { cast: false }); fl.rotation.x = -Math.PI / 2; fl.position.set(1200, -FLOOR_Y, WALLZ + 2100);
  const rug = mesh(new THREE.CircleGeometry(900, 48), toon(0x8a2a24, { spread: 30 }), null, { cast: false }); rug.rotation.x = -Math.PI / 2; rug.scale.set(1, .55, 1); rug.position.set(1200, -FLOOR_Y + 2, 420);
  // desk: painted wood top, apron with a drawer, legs
  const wood = painted(woodL()), woodD = painted(woodL(), { color: 0xc9a080 });
  slab(DX0, DESK_Y, WALLZ, DX1, DESK_Y + 44, DESK_Z1, wood);
  slab(DX0 + 30, DESK_Y + 44, DESK_Z1 - 40, DX1 - 30, DESK_Y + 300, DESK_Z1 - 10, woodD);
  slab(1040, DESK_Y + 80, DESK_Z1 - 10, 1360, DESK_Y + 250, DESK_Z1 + 6, wood);
  const knob = mesh(new THREE.SphereGeometry(14, 12, 8), brass); knob.position.set(1200, -(DESK_Y + 165), DESK_Z1 + 18);
  for (const x of [DX0 + 40, DX1 - 40]) for (const z of [WALLZ + 40, DESK_Z1 - 40]) slab(x - 32, DESK_Y + 44, z - 32, x + 32, FLOOR_Y, z + 32, woodD);
  // bookshelf against the left wall
  const S0 = -40, S1 = 470, SZ = WALLZ + 270, shelfM = toon(0x6e4128, { spread: 18 });
  slab(S0, 100, WALLZ, S1, 130, SZ, shelfM); slab(S0, 100, WALLZ, S0 + 30, FLOOR_Y, SZ, shelfM); slab(S1 - 30, 100, WALLZ, S1, FLOOR_Y, SZ, shelfM);
  slab(S0, 100, WALLZ, S1, FLOOR_Y, WALLZ + 10, toon(0x2e1a12, { tex: false }), null, { ink: 0 });
  const BK = [0x8a2e28, 0x2e5236, 0x8a6e2a, 0x3f5e86, 0x6a2228, 0x5a3a5a, 0x9a7a40, 0x2a4a5a];
  let n = 0; for (const sy of [430, 760, 1090, 1420, 1750]) { slab(S0 + 30, sy, WALLZ + 10, S1 - 30, sy + 24, SZ, shelfM);
    let x = S0 + 40; while (x < S1 - 60) { const w = 24 + hash(n, 1) * 20, h = 160 + hash(n, 2) * 100, d = 170 + hash(n, 3) * 60, c = BK[Math.floor(hash(n, 4) * BK.length)];
      const b = slab(x, sy - h, SZ - 10 - d, x + w, sy, SZ - 10, toon(c, { spread: 20 }), null, { ink: 1.6 }); if (hash(n, 5) < .08 && x > S0 + 80) { b.rotation.z = -.18; b.position.x += 12; } x += w + 3; n++; } }
  // books, candles, mug and a plate of cookies on the desk
  const top = DESK_Y; let by = top;
  [[0x7a2a26, 62], [0x2e4a32, 58], [0x7a6224, 56], [0x6a2228, 54]].forEach(([c, h], i) => { const w = 250 - i * 8; slab(780 - w / 2 + i * 4, by - h, -250, 780 + w / 2 + i * 4, by, -80, toon(c, { spread: 22 }), null, { ink: 1.8 }); by -= h; });
  const lathe = (pts, mat, x, ys, z) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 24), m = mesh(g, mat, null, { ink: 1.5 }); m.position.set(x, -ys, z); return m; };
  lathe([[0, 0], [60, 0], [58, 12], [24, 30], [16, 80], [26, 100], [30, 120], [0, 120]], brass, 780, by, -165);
  const redC = toon(0xb4322c, { spread: 26 }), yelC = toon(0xe6b444, { spread: 22 });
  const candle = (x, ys0, ys1, r, mat, z) => { const m = mesh(new THREE.CylinderGeometry(r * .94, r, ys0 - ys1, 20), mat, null, { ink: 1.5 }); m.position.set(x, -(ys0 + ys1) / 2, z); return m; };
  candle(780, by - 120, CANDLES[0][1] + 8, 22, redC, -165);
  lathe([[0, 0], [52, 0], [48, 10], [20, 26], [16, 60], [28, 70], [0, 70]], brass, 1580, top, -280); candle(1580, top - 70, CANDLES[1][1] + 6, 17, yelC, -280);
  candle(1730, top, CANDLES[2][1] + 6, 58, redC, -110);
  const mug = mesh(new THREE.CylinderGeometry(70, 64, 120, 24), toon(0xc2362e, { spread: 24 }), null, { ink: 1.8 }); mug.position.set(MUG[0], -(top - 60), MUG[1]);
  const handle = mesh(new THREE.TorusGeometry(36, 11, 8, 16, Math.PI), toon(0xc2362e), null, { ink: 1.5 }); handle.rotation.z = -Math.PI / 2; handle.position.set(MUG[0] + 70, -(top - 62), MUG[1]);
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.SphereGeometry(20, 10, 8), toon(0xf6f0e4, { tex: false })); m.position.set(MUG[0] + (hash(i, 1) - .5) * 70, -(top - 118), MUG[1] + (hash(i, 2) - .5) * 60); }
  const plate = mesh(new THREE.CylinderGeometry(150, 120, 14, 36), toon(0xe8e0d0, { spread: 12 }), null, { ink: 1.5 }); plate.position.set(760, -(top - 7), 180);
  for (let i = 0; i < 5; i++) { const ck = mesh(new THREE.CylinderGeometry(46, 46, 14, 20), toon(0xc07e40, { spread: 40 }), null, { ink: 1.2 }); ck.position.set(760 + Math.cos(i * 1.3) * 70, -(top - 20 - i * 7), 180 + Math.sin(i * 1.3) * 45); ck.rotation.set((hash(i) - .5) * .4, 0, (hash(i, 2) - .5) * .4); }
  // the Christmas tree: a cone of painted fir bundles that turns with the camera like a real one
  const treeM = [0x51704a, 0x6e9264, 0x8fb47e, 0x3c5a3a, 0xa8c890].map((c) => new THREE.SpriteMaterial({ map: painted(needleL()).map, color: c, alphaTest: .3 }));
  for (let i = 0; i < 520; i++) { const q = Math.pow(hash(i, 1), .75), ys = T_TOP + 40 + q * (T_BOT - T_TOP - 120), a = hash(i, 2) * TAU, rr = T_R * q * (.45 + .55 * Math.sqrt(hash(i, 3)));
    const lit = (Math.cos(a - 2.2) * .5 + .5) * (rr / (T_R * q + 1)); const sp = new THREE.Sprite(treeM[lit > .7 ? 4 : lit > .5 ? 2 : lit > .3 ? 1 : lit > .12 ? 0 : 3]);
    sp.scale.setScalar((110 + hash(i, 4) * 80) * (.6 + .6 * q)); sp.position.set(TX + Math.cos(a) * rr, -ys, TZ + Math.sin(a) * rr); scene.add(sp); }
  slab(TX - 28, T_BOT - 60, TZ - 28, TX + 28, T_BOT + 40, TZ + 28, toon(0x5c3524));
  const tub = mesh(new THREE.CylinderGeometry(150, 120, 190, 24), toon(0xa82a24, { spread: 26 }), null, { ink: 2 }); tub.position.set(TX, -(FLOOR_Y - 95), TZ);
  const BB = [0xb4322c, 0xc9a24a, 0x2e6a8a, 0xe8e0d0];
  for (let i = 0; i < 30; i++) { const q = .15 + hash(i, 11) * .8, ys = T_TOP + 60 + q * (T_BOT - T_TOP - 160), a = -Math.PI / 2 + (hash(i, 12) - .5) * 2.6 + Math.PI, rr = T_R * q * .92;
    const b = mesh(new THREE.SphereGeometry(22 + hash(i, 13) * 8, 14, 10), toon(BB[i % 4], { tex: false }), null, { ink: 1.2 }); b.position.set(TX + Math.sin(a) * rr, -ys, TZ - Math.cos(a) * rr); }
  // gifts under the tree
  [[TX - 260, 160, 0x2e6a8a], [TX + 200, 130, 0xc9a24a], [TX - 80, 110, 0xb4322c]].forEach(([x, s, c], i) => { slab(x - s / 2, FLOOR_Y - s, TZ + 260 - s / 2, x + s / 2, FLOOR_Y, TZ + 260 + s / 2, toon(c, { spread: 20 })); slab(x - 9, FLOOR_Y - s - 2, TZ + 260 - s / 2 - 2, x + 9, FLOOR_Y, TZ + 260 + s / 2 + 2, toon(0xf0d890, { tex: false }), null, { ink: 0 }); });

  // the typewriter on the desk
  TW = makeTypewriter({ scene }); TW.group.scale.setScalar(S); TW.group.position.set(1200, -(DESK_Y - .05 * S), TWZ);
  TW.group.traverse((m) => { if (m.isMesh && m.material.side !== THREE.BackSide) { m.castShadow = true; m.receiveShadow = true; } });

  // light: warm room glow, a soft key from the upper left, cool moonlight from the window, three candles
  scene.add(new THREE.AmbientLight(0xffdcc0, .6));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.15); key.position.set(-200, 1600, 2200); key.target.position.set(1200, -1200, -100); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2400, right: 2400, top: 2000, bottom: -2000, near: 100, far: 7000 }); key.shadow.bias = -.0008; key.shadow.radius = 4;
  const moon = new THREE.DirectionalLight(0x9db4ff, .9); moon.position.set(1200, 200, -2400); moon.target.position.set(1200, -1100, 200); scene.add(moon, moon.target);
  // strings of lights as real points in the room, so the typewriter and paper hide the ones behind them
  const gt = spriteTex((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
  const bt = spriteTex((g, n) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(n / 2, n / 2, n * .3, n * .4, 0, 0, 7); g.fill(); });
  const st = spriteTex((g, n) => { g.translate(n / 2, n / 2); g.scale(n / 32, n / 32); const p = new Path2D('M0,-13 L4,-4 L13,-4 L6,2 L9,12 L0,6 L-9,12 L-6,2 L-13,-4 L-4,-4Z'); g.fillStyle = '#F6D06A'; g.fill(p); g.strokeStyle = '#8A6A2A'; g.lineWidth = 2; g.stroke(p); });
  const bulb = (x, y, z, size, tex = bt) => { const b = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0x333333 })); b.scale.set(size, size, 1); b.position.set(x, -y, z); scene.add(b);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); g.scale.set(size * 7, size * 7, 1); g.position.set(x, -y, z + 2); scene.add(g); return { b, g }; };
  bulbs = LIGHTS.map(([x, y, z]) => bulb(x, y + 6, z, 13));
  const wire = new THREE.LineBasicMaterial({ color: 0x142a18 }); let run = [];
  LIGHTS.forEach(([x, y, z, k], i) => { const prev = LIGHTS[i - 1]; if (prev && (prev[3] !== k || Math.hypot(x - prev[0], y - prev[1]) > 160)) { scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(run), wire)); run = []; } run.push(V(x, y, z)); });
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(run), wire));
  gBulbs = Array.from({ length: 35 }, (_, i) => { const [x, y] = garland(i / 34); return { ...bulb(x, y + 10, WALLZ + 125, 10), star: i % 4 === 2 ? bulb(x, y + 32, WALLZ + 128, 30, st) : null }; });
  flames = CANDLES.map(([x, y, sc, z]) => { const l = new THREE.PointLight(0xffb060, 1.6 * sc, 2200, 0); l.position.set(x, -(y - 20), z + 30); scene.add(l); return l; });
}
function garland(u) { // u 0..1: up the left side of the window frame, across the top, and a little way down the right
  if (u < .25) { const k = u / .25; return [WX0 - 60 + Math.sin(k * 3) * 14, 760 - k * 640]; }
  if (u < .85) { const k = (u - .25) / .6; return [WX0 - 60 + k * (WX1 - WX0 + 120), 110 + Math.sin(k * Math.PI) * 40]; }
  const k = (u - .85) / .15; return [WX1 + 60, 110 + k * 280];
}

// ---------- camera: a lens-shifted view so the picture plane matches the 2D framing exactly ----------
function camFrom(v) {
  const W = stage.W, H = stage.H, vh = v.vw * H / W, D = vh / 2 / Math.tan(FOV / 2), lift = D * Math.tan(v.tl || 0), eyS = v.cy - lift;
  camera.position.set(v.cx, -eyS, D); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();
  const n = 20, k = n / D, top = vh / 2 - lift, bot = -vh / 2 - lift; // frame edges, measured up from the eye (which sits above the centre)
  camera.projectionMatrix.makePerspective(-v.vw / 2 * k, v.vw / 2 * k, top * k, bot * k, n, 30000); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  Object.assign(E, { ex: v.cx, eyS, D, cx: v.cx, cy: v.cy, s: W / v.vw });
}
/** stage point (x, y) at depth z -> stage-canvas pixels and the scale there */
export function proj(x, y, z) {
  const d = Math.max(1, E.D - z), k = E.D / d, x0 = E.ex + (x - E.ex) * k, y0 = E.eyS + (y - E.eyS) * k;
  return { x: (x0 - E.cx) * E.s + stage.W / 2, y: (y0 - E.cy) * E.s + stage.H / 2, s: E.s * k };
}
/** the same, in CSS pixels on the page (for buttons over things in the room) */
export function toScreen3(x, y, z) { const p = proj(x, y, z), r = stage.cv.getBoundingClientRect(), k = r.width / stage.W; return { x: r.left + p.x * k, y: r.top + p.y * k, s: p.s * k }; }
/** draw 2D things (flames, glows) at a point in the room: fn draws in stage units around (x, y) */
function at3(x, y, z, fn) { const p = proj(x, y, z); ctx.save(); ctx.setTransform(p.s, 0, 0, p.s, p.x - x * p.s, p.y - y * p.s); fn(); ctx.restore(); }

export function getTW() { build(); return TW; }

// ---------- live lights drawn over the render ----------
const LIGHTS = (() => { // strings of bulbs: [x, y, z, string]
  const pts = [], add = (x, y, z, k) => pts.push([x, y, z, k]);
  for (const [x0, x1] of [[-900, WX0 - 120], [WX1 + 120, 3400]]) { const sw = (x1 - x0) / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const u = j / 8; add(x0 + (i + u) * sw, -500 + Math.sin(u * Math.PI) * 90, WALLZ + 12, 0); } }
  for (let y = WY0; y <= WY1; y += 46) { add(WX0 - 30, y, WALLZ + 40, 1); }
  for (let y = WY0; y <= WY1; y += 46) { add(WX1 + 30, y, WALLZ + 40, 4); }
  for (let x = WX0 - 60; x <= WX1 + 60; x += 46) add(x, WY1 + 54, WALLZ + 95, 5);
  const zz = [[-10, 150], [440, 420], [-10, 750], [440, 1080], [-10, 1400]]; for (let i = 0; i < zz.length - 1; i++) for (let j = 0; j < 9; j++) { const u = j / 9; add(zz[i][0] + (zz[i + 1][0] - zz[i][0]) * u, zz[i][1] + (zz[i + 1][1] - zz[i][1]) * u + Math.sin(u * Math.PI) * 26, WALLZ + 285, 2); }
  return pts;
})();
const TREE_LIGHTS = Array.from({ length: 46 }, (_, i) => { const q = .08 + hash(i, 1) * .88, a = (hash(i, 2) - .5) * 2.4, rr = T_R * q * .95; return [TX + Math.sin(a) * rr, T_TOP + 40 + q * (T_BOT - T_TOP - 140), TZ + Math.cos(a) * rr, q]; });
const BULB = ['#FFD27A', '#FF6A5A', '#7FE08A', '#6AA8FF', '#FF9AE0'];
function lightB(i, t, s) {
  const on = s.lights; if (on <= 0) return 0; const m = s.mode || 0;
  if (m === 1) return on * (.25 + .75 * Math.max(0, Math.sin(t * 6 - i * .55)));
  if (m === 2) return on * (hash(i, Math.floor(t * 5)) > .55 ? 1 : .2);
  return on * (.7 + .3 * Math.sin(t * 2 + i * 1.7));
}
function wallLights(t, s) {
  const set = (o, c, b, k = .55) => { o.b.material.color.set(mix('#2A2A2A', c, .35 + .65 * b)); o.g.material.color.set(c); o.g.material.opacity = k * b; };
  bulbs.forEach((o, i) => set(o, s.mode === 2 ? '#FFF0C8' : BULB[i % 5], lightB(i, t, s)));
  gBulbs.forEach((o, i) => { const b = clamp(s.lights * 40 - i) * (.75 + .25 * Math.sin(t * 2 + i * 1.7)); set(o, '#FFD27A', b, .5); o.b.material.color.set(mix('#6A5A3A', '#FFF2C0', b)); if (o.star) { o.star.b.material.color.set(0xffffff); o.star.g.material.color.set('#FFD27A'); o.star.g.material.opacity = .4 * b; } });
}
function blowingSnow(t, open) {
  if (open <= 0) return;
  at3(WCX, WMY, WALLZ, () => { for (let i = 0; i < 70; i++) { const p = (t * .35 + hash(i)) % 1, sx = WX0 + hash(i, 2) * (WX1 - WX0), sy = WY0 + hash(i, 3) * (WY1 - WY0);
    const x = sx + (sx - WCX) * p * 2.2 + Math.sin(t * 2 + i) * 20 * p, y = sy + (sy - WMY) * p * 1.6 + p * p * 300; dot(x, y, 3 + p * 12, rgba('#FAFCFF', open * .8 * Math.sin(p * Math.PI))); } });
}

/** state: { candles [0..1 x3], snuffed [time x3], open 0..1, lights 0..1, mode 0..2, burst } ; updateTW() steps the typewriter */
export function drawRoom(t, s, updateTW) {
  build(); updateTW?.(t);
  const open = s.open || 0, th = eio(open) * 1.35, cand = Array.isArray(s.candles) ? s.candles : [s.candles, s.candles, s.candles].map((c, i) => clamp(c * 3 - i));
  sashL.rotation.y = -th; sashR.rotation.y = th;
  flames.forEach((l, i) => { l.intensity = 1.6 * CANDLES[i][2] * cand[i] * (1 + .08 * Math.sin(t * 13 + i * 2) + .05 * Math.sin(t * 23 + i)); });
  wallLights(t, s); camFrom(view(1));
  renderer.setPixelRatio(1); renderer.setSize(stage.W, stage.H, false); renderer.render(scene, camera);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(kuw(renderer.domElement, 1.6), 0, 0); ctx.restore();

  // snow falling outside, seen only through the glass
  const q = [[WX0, WY0], [WX1, WY0], [WX1, WY1], [WX0, WY1]].map(([x, y]) => proj(x, y, WALLZ - 60));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.clip();
  at3(WCX, WMY, -800, () => snowfall(t, [WX0 - 500, WY0 - 400, WX1 - WX0 + 1000, WY1 - WY0 + 800], 110, { s: 3.6, v: 50, wind: open > .1 ? -40 : 12 })); ctx.restore();
  // candles lean away from the window's draught, and hard when it is open
  CANDLES.forEach(([x, y, sc, z], i) => { const dir = Math.sign(x - ROOM_WIN.x), lean = dir * (.1 + .04 * Math.sin(t * .7 + i) + .55 * eio(open) * (.8 + .2 * Math.sin(t * 5 + i)));
    at3(x, y, z, () => { flame(x, y, sc, t, cand[i], lean); if (s.snuffed?.[i] !== undefined) smoke(x, y - 8, t - s.snuffed[i], sc); }); });
  // tree lights follow the light show; a tap sends a shimmer up to the star
  const burst = s.burst !== undefined ? t - s.burst : 9;
  TREE_LIGHTS.forEach(([x, y, z, qq], i) => { const wave = burst < 1.6 ? Math.max(0, 1 - Math.abs((1 - qq) - burst / 1.2) * 4) : 0, b = Math.min(1.4, clamp(s.lights * 3 - 1 - qq) * lightB(i + 7, t, s) + wave); if (b <= 0) return;
    const c = s.mode === 2 ? '#FFF0C8' : ['#FFD27A', '#FF8A6A', '#FFE9A0', '#8AB8FF', '#9FE0A0'][i % 5]; at3(x, y, z, () => { glow(x, y, 34 + wave * 30, c, .6 * b); dot(x, y, 5, rgba('#FFF4D0', Math.min(1, b))); }); });
  at3(TX, T_TOP, TZ, () => { ink(`M${TX},${T_TOP - 40} l14,30 l32,3 l-24,21 l8,32 l-30,-17 l-30,17 l8,-32 l-24,-21 l32,-3Z`, '#E8C058', 3, '#7A5A20'); glow(TX, T_TOP, 120, '#FFE08A', .5);
    if (burst < 2.4) glow(TX, T_TOP, 260, '#FFE08A', .7 * Math.sin(Math.min(1, burst / 2.4) * Math.PI)); });
  // steam from the mug
  at3(MUG[0], DESK_Y - 130, MUG[1], () => { ctx.globalAlpha = .3 * Math.max(...cand); for (let k = 0; k < 3; k++) { const x = MUG[0] - 28 + k * 28; line(`M${x},${DESK_Y - 130} q${-16},-30 0,-60 q${16 + Math.sin(t + k) * 6},-30 0,-60`, '#F6EEE0', 4); } });
  blowingSnow(t, open);
}
