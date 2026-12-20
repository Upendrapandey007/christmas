// Scene 06a: Santa's workshop. The letter flies in through the round window; Santa, seen from behind,
// catches it, reads the visitor's own words, chuckles, stamps it "Received at the North Pole" and pins it to his board.
import { ctx, TAU, clamp, seg, lerp, eo, eio, sio, eob, hash } from '../engine/core.js';
import { layer, put, wash, box, sky, puffs, dab, R, ramp, mix, rgba } from '../engine/paint.js';
import { ink, line, dot, glow, text, flame, at } from '../engine/draw.js';
import { layerAt, stage } from '../engine/stage.js';
import { flyer, drawSparks, spark } from './send.js';
import { envelopeBack } from './envelope.js';

export const WS = { IN: [.4, 3.2], FOLD: [3.0, 3.6], OPEN: [3.6, 4.3], UNF: [4.3, 5.3], READ: [5.4, 10.4], LAUGH: [8.6, 9.8], STAMP: [10.6, 11.9], PIN: [12.2, 14.0], END: 14.6 };
export const LET = { x: 1310, bottom: 1290, w: 380 };            // where the letter is held while Santa reads
export const BOARD = { x: 1960, y: 760 };                     // its place on the corkboard
const WOODW = ['#3A1E14', '#5A2E1C', '#7A4228', '#9A5A36', '#B87648'];
const STONE = ['#2E2626', '#4A3C38', '#66544C', '#847064', '#A08A7A'];
const RED = ['#4A0E0E', '#7A1A18', '#A82822', '#C83A2E', '#E05A44'];
const FUR = ['#B8AC9E', '#D6CCBE', '#EEE6DA', '#FFFFFF'];
const WIN = { x: 1200, y: 400, r: 230 };

// ---------- the room ----------
function backWall() {
  wash('M0,0 H2400 V1360 H0Z', WOODW, { box: [0, 0, 2400, 1360], size: 70, edge: 0, rot: 1.57, light: (x, y) => .55 - Math.abs(x - 1200) / 2400 + (1 - y / 1360) * .1 });
  for (let x = 0; x < 2400; x += 120) line(`M${x + R(-3, 3)},0 V1360`, rgba('#1E0E08', .45), 3);
  // beams
  for (const y of [0, 1330]) box(0, y - 30, 2400, 60, ['#24120A', '#3A1E12', '#52301E'], { edge: .5, lw: 3 });
  box(-20, -40, 2440, 90, ['#24120A', '#3A1E12', '#52301E', '#6A4228'], { edge: .5, lw: 3, light: (x, y) => 1 - (y + 40) / 90 });
  // the round window: night sky, northern lights, snow on the sill
  const { x, y, r } = WIN;
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  const g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#081028'); g.addColorStop(.6, '#183060'); g.addColorStop(1, '#2E4C7C'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < 40; i++) { const u = i / 40; ctx.save(); ctx.translate(x - r + u * 2 * r, y - 60 + Math.sin(u * 7) * 50); ctx.scale(1, 3); dab(0, 0, 60, R() < .7 ? '#3ED890' : '#7A6CE0', 'soft', 0, .18); ctx.restore(); }
  for (let i = 0; i < 90; i++) dot(R(x - r, x + r), R(y - r, y + r * .5), R(1, 3), rgba('#FFF6DA', R(.4, 1)));
  puffs(x, y + r + 60, 2 * r + 200, 150, ['#3A4C7C', '#56689A', '#7A8CB8', '#A8B8D8', '#CCD8EC'], { n: 14, r: .2 });
  ctx.restore();
  ctx.lineWidth = 46; ctx.strokeStyle = '#4A2416'; ctx.beginPath(); ctx.arc(x, y, r + 20, 0, TAU); ctx.stroke();
  wash(new Path2D(`M${x - r - 44},${y} a${r + 44},${r + 44} 0 1,0 ${2 * r + 88},0 a${r + 44},${r + 44} 0 1,0 ${-2 * r - 88},0Z M${x - r},${y} a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 ${-2 * r},0Z`), ['#3E1A10', '#5E2A18', '#7E3E24', '#9E5634'], { box: [x - r - 50, y - r - 50, 2 * r + 100, 2 * r + 100], size: 22, edge: .6, lw: 3, light: (px, py) => .7 - (py - y) / r * .3 });
  for (const a of [0, Math.PI / 2]) line(`M${x - Math.cos(a) * r},${y - Math.sin(a) * r} L${x + Math.cos(a) * r},${y + Math.sin(a) * r}`, '#4A2416', 16);
  // snow drift on the sill
  puffs(x, y + r + 20, r * 1.2, 26, ['#8A7A70', '#B8B0A8', '#E0DCD6', '#F8F6F2'], { n: 8, r: .1 });
}
function fireplace() {
  const x0 = 120, x1 = 640, y0 = 880, y1 = 1370;
  wash(`M${x0},${y1} V${y0} H${x1} V${y1}Z`, STONE, { box: [x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8], size: 34, edge: .6, lw: 4 });
  for (let i = 0; i < 26; i++) { const sx = R(x0 + 10, x1 - 60), sy = R(y0 + 10, y1 - 40); ink(`M${sx},${sy} h${R(40, 80)} v${R(28, 46)} h${-R(40, 80)}Z`, null, 2, rgba('#1E1414', .4)); }
  ink(`M${x0 + 90},${y1} V${y0 + 170} Q${(x0 + x1) / 2},${y0 + 90} ${x1 - 90},${y0 + 170} V${y1}Z`, '#140A08', 4, '#0A0504');
  box(x0 - 40, y0 - 40, x1 - x0 + 80, 50, WOODW, { edge: .6, lw: 3 });
  // logs
  for (const [lx, ly, lw] of [[250, 1330, 260], [300, 1300, 200]]) wash(`M${lx},${ly} h${lw} a18,18 0 0,1 0,36 h${-lw} a18,18 0 0,1 0,-36Z`, ['#2A160C', '#4A2814', '#6A3C20'], { box: [lx - 20, ly - 2, lw + 40, 40], size: 12, edge: .6, lw: 2 });
  // stockings on the mantel
  for (const [sx, c] of [[200, RED], [330, ['#1A3A24', '#245032', '#356844', '#4F8654']], [460, RED], [570, ['#1A3A24', '#245032', '#356844', '#4F8654']]]) {
    wash(`M${sx},${y0 - 10} v90 q0,30 -30,40 l-30,10 q-26,10 -16,32 q12,22 50,6 l56,-26 q20,-10 20,-36 V${y0 - 10}Z`, c, { box: [sx - 90, y0 - 14, 120, 190], size: 14, edge: .6, lw: 2.5 });
    box(sx - 6, y0 - 14, 56, 28, FUR, { edge: .4, lw: 2 }); }
}
function shelves() { // toys waiting on the left wall
  for (const y of [360, 620]) {
    box(60, y, 560, 26, WOODW, { edge: .6, lw: 3 });
    let x = 90; while (x < 580) { const k = Math.floor(R() * 4), s = R(.85, 1.15);
      if (k === 0) { // drum
        const w = 70 * s, h = 64 * s; wash(`M${x},${y} v${-h} h${w} v${h}Z`, RED, { box: [x - 2, y - h - 2, w + 4, h + 4], size: 12, edge: .6, lw: 2 });
        let d = `M${x},${y - h + 8}`; for (let i = 0; i <= 6; i++) d += ` L${x + i * w / 6},${y - h + (i % 2 ? h - 10 : 8)}`; line(d, '#F2D890', 3); dot(x + w / 2, y - h, w / 2, '#E8DCC0', 8); x += w + 20; }
      else if (k === 1) { // teddy bear
        const c = ['#4A2A16', '#6E4224', '#94603A', '#B88054']; puffs(x + 34 * s, y - 4, 70 * s, 70 * s, c, { n: 6, round: 1, r: .35, kind: 'leaf' }); puffs(x + 34 * s, y - 80 * s, 50 * s, 50 * s, c, { n: 5, round: 1, r: .4, kind: 'leaf' });
        for (const e of [-1, 1]) dot(x + 34 * s + e * 20 * s, y - 102 * s, 10 * s, '#5A341C'); dot(x + 34 * s, y - 74 * s, 7 * s, '#2A1A10'); x += 90 * s; }
      else if (k === 2) { // gift box
        const w = 70 * s, h = 56 * s, c = [RED, ['#1A3A24', '#245032', '#356844', '#4F8654'], ['#2A3A6A', '#3E5294', '#5A72B8']][Math.floor(R() * 3)];
        wash(`M${x},${y} v${-h} h${w} v${h}Z`, c, { box: [x - 2, y - h - 2, w + 4, h + 4], size: 12, edge: .6, lw: 2 }); line(`M${x + w / 2},${y} v${-h}`, '#F2D27A', 6); line(`M${x},${y - h / 2} h${w}`, '#F2D27A', 6);
        ink(`M${x + w / 2},${y - h} q-20,-24 -26,-4 q10,6 26,4 q20,-24 26,-4 q-10,6 -26,4Z`, '#F2D27A', 2, '#8A6A2A'); x += w + 18; }
      else { // wooden soldier
        const h = 110 * s; box(x, y - h * .45, 30 * s, h * .45, ['#1A2A5A', '#2A4080', '#3E58A8'], { edge: .5, lw: 2 }); box(x, y - h * .8, 30 * s, h * .35, RED, { edge: .5, lw: 2 });
        dot(x + 15 * s, y - h * .86, 13 * s, '#E8B898'); box(x - 2, y - h - 6, 34 * s, h * .16, ['#101010', '#2A2A2A'], { edge: .5, lw: 2 }); x += 50 * s; } }
  }
}
function board() { // the corkboard full of letters from children everywhere
  const x0 = 1700, y0 = 330, w = 560, h = 760;
  box(x0 - 26, y0 - 26, w + 52, h + 52, WOODW, { edge: .6, lw: 4 });
  wash(`M${x0},${y0} h${w} v${h} h${-w}Z`, ['#6A4424', '#8A5C34', '#A87444', '#C08E5A'], { box: [x0, y0, w, h], size: 16, edge: .5, lw: 3, kind: 'leaf' });
  const slots = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) slots.push([x0 + 70 + c * 140 + R(-20, 20), y0 + 90 + r * 180 + R(-20, 20)]);
  for (const [sx, sy] of slots) { if (Math.hypot(sx - BOARD.x, sy - BOARD.y) < 150) continue;
    const env = R() < .35, a = R(-.18, .18), pw = env ? 120 : R(96, 120), ph = env ? 76 : R(120, 150);
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
    ctx.fillStyle = 'rgba(30,14,6,.35)'; ctx.fillRect(-pw / 2 + 6, -ph / 2 + 8, pw, ph);
    ink(`M${-pw / 2},${-ph / 2} h${pw} v${ph} h${-pw}Z`, env ? '#E6D4B0' : mix('#F2E8D2', '#E8D8B8', R()), 2, '#7A5A3A');
    if (env) { line(`M${-pw / 2},${-ph / 2} L0,4 L${pw / 2},${-ph / 2}`, rgba('#7A5A3A', .6), 2); dot(0, 6, 9, '#A8261F'); }
    else { for (let l = 0; l < 6; l++) line(`M${-pw / 2 + 12},${-ph / 2 + 22 + l * 16} h${R(40, pw - 24)}`, rgba(['#3A3A8A', '#2A2A2A', '#8A2A2A'][Math.floor(R() * 3)], .55), 2.2);
      if (R() < .5) { const c = ['#E04A3A', '#3A9A4A', '#E8B030'][Math.floor(R() * 3)]; ink(`M${pw / 4},${ph / 4} l8,-16 l8,16 l-16,-10 h16Z`, null, 2.4, c); }
      if (R() < .4) ink('M-20,30 q-14,-14 0,-20 q14,6 0,20Z', rgba('#E04A3A', .7), 0); }
    ctx.restore(); dot(sx + R(-6, 6), sy - ph / 2 + 8, 7, '#C8A040'); dot(sx - 2, sy - ph / 2 + 6, 3, '#FFF0C0'); }
  text('Nice List · Letters', x0 + w / 2, y0 - 60, 34, { face: 'fellsc', color: '#F2D890', shadow: 'rgba(0,0,0,.5)', blur: 6 });
}
function garland() {
  let d = 'M-40,90'; for (let x = -40; x < 2460; x += 300) d += ` Q${x + 150},${200} ${x + 300},90`;
  const p = new Path2D(d); ctx.save(); ctx.lineWidth = 60; ctx.strokeStyle = '#1E3A22'; ctx.stroke(p); ctx.restore();
  for (let x = -40; x < 2460; x += 300) for (let i = 0; i < 40; i++) { const u = i / 40, px = x + u * 300, py = 90 + Math.sin(u * Math.PI) * 82 + R(-20, 20); dab(px, py, R(14, 26), ramp(['#0E2414', '#1A3A22', '#2A5432', '#447A44', '#6A9A5A'], R()), 'leaf', R(-1, 1)); }
}
function floorAndDesk() {
  wash('M0,1360 H2400 V2200 H0Z', ['#2A140A', '#40200E', '#5A3018', '#744224'], { box: [0, 1360, 2400, 840], size: 60, edge: 0, light: (x, y) => .7 - (y - 1360) / 1200 });
  // the desk Santa sits at: a broad top and a front lip
  wash('M300,1180 H2100 L2200,1330 H200Z', WOODW, { box: [196, 1176, 2008, 158], size: 40, edge: .6, lw: 4, rot: 0, light: (x, y) => .6 + (y - 1180) / 400 - Math.abs(x - 1200) / 2400 });
  box(200, 1330, 2000, 90, ['#2A140A', '#3E1E10', '#5A3018'], { edge: .6, lw: 4 });
  // things on the desk: a stack of letters, an inkwell and quill, a candle
  for (let i = 0; i < 6; i++) ink(`M${560 + R(-10, 10)},${1240 - i * 10} l150,${R(-6, 6)} l20,-30 l-150,0Z`, mix('#E8DCC0', '#D4C2A0', R()), 2, '#7A5A3A');
  ink('M1700,1250 q-30,0 -30,-40 q0,-30 30,-34 h40 q30,4 30,34 q0,40 -30,40Z', '#141420', 3, '#000'); line('M1730,1180 Q1790,1050 1860,990', '#F2EEE4', 8); line('M1730,1180 Q1790,1050 1860,990', rgba('#8A7A6A', .6), 2);
  box(1500, 1120, 44, 110, ['#C8B890', '#E8DCC0', '#F6F0E0'], { edge: .5, lw: 2 }); box(1480, 1226, 84, 14, ['#8A6A2A', '#B8903E'], { edge: .5, lw: 2 });
}
const roomL = () => layer('ws/room', [0, -100, 2400, 2300], () => { backWall(); garland(); fireplace(); shelves(); board(); floorAndDesk(); }, { res: .8, r: 3 });

// ---------- Santa, from behind, in his big chair ----------
const HEAD = { x: 880, y: 1120 };
const VELVET = ['#3A0A10', '#5A1218', '#7A1C22', '#9A2A2C'];
function santaBack() {
  const { x, y } = HEAD;
  // shoulders and fur collar just showing above the chair
  wash(`M${x - 230},1320 Q${x - 220},${y + 70} ${x},${y + 60} Q${x + 220},${y + 70} ${x + 230},1320Z`, RED, { box: [x - 240, y + 50, 480, 280], size: 26, edge: .6, lw: 3, light: (px) => .45 + (px - x) / 700 });
  puffs(x, y + 92, 360, 70, FUR, { n: 14, r: .12, round: 1 });
  // white hair: the back of his head, falling in soft waves over the collar, beard edges curling out past his cheeks
  const HAIR = ['#8E8478', '#B4AA9E', '#D6CEC4', '#EEE8E0', '#FFFFFF'];
  let d = `M${x - 112},${y - 20} C${x - 120},${y + 40} ${x - 110},${y + 90} ${x - 90},${y + 110}`; for (let i = 0; i <= 8; i++) { const px = x - 90 + i * 22.5; d += ` Q${px + 11},${y + 128 + (i % 2) * 8} ${px + 22.5},${y + 108}`; } d += ` C${x + 120},${y + 80} ${x + 118},${y + 30} ${x + 112},${y - 20} Q${x},${y - 110} ${x - 112},${y - 20}Z`;
  wash(d, HAIR, { box: [x - 124, y - 110, 248, 250], size: 18, kind: 'leaf', rot: 1.57, edge: .45, lw: 2.5, light: (px, py) => .75 - (py - y + 80) / 400 + (px - x) / 500 });
  for (let i = 0; i < 26; i++) { const px = x - 95 + i * 7.6 + R(-3, 3); line(`M${px},${y - 40 + R(-10, 10)} q${R(-8, 8)},${60} ${R(-6, 6)},${R(120, 150)}`, rgba(R() < .5 ? '#8E8478' : '#FFFFFF', .35), 2); }
  for (const sd of [-1, 1]) { const bx = x + sd * 118, by = y + 60;
    wash(`M${bx - sd * 10},${by - 50} q${sd * 40},10 ${sd * 34},60 q${sd * 6},40 ${-sd * 20},60 q${-sd * 20},-10 ${-sd * 24},-40Z`, HAIR, { box: [bx - 50, by - 56, 100, 130], size: 12, kind: 'leaf', edge: .45, lw: 2, light: (px) => .6 + sd * (px - bx) / 100 }); }
  wash(`M${x - 104},${y - 40} C${x - 96},${y - 200} ${x + 40},${y - 250} ${x + 130},${y - 200} C${x + 200},${y - 160} ${x + 210},${y - 60} ${x + 168},${y + 10} L${x + 140},${y - 6} C${x + 160},${y - 70} ${x + 130},${y - 120} ${x + 90},${y - 120} L${x + 98},${y - 40}Z`, RED,
    { box: [x - 110, y - 256, 330, 270], size: 20, edge: .6, lw: 3.5, light: (px, py) => .45 + (px - x) / 400 - (py - y + 200) / 500 });
  puffs(x, y - 34, 236, 60, FUR, { n: 12, r: .14, round: 1 });
  puffs(x + 166, y + 24, 70, 70, FUR, { n: 6, round: 1, r: .38 }); // pom-pom
  // the armchair: carved wooden frame round a red velvet back, studded with brass
  const cx = x, top = 1250;
  const back = `M${cx - 320},2300 V${top + 70} Q${cx - 320},${top} ${cx - 220},${top - 6} Q${cx},${top - 40} ${cx + 220},${top - 6} Q${cx + 320},${top} ${cx + 320},${top + 70} V2300Z`;
  wash(back, WOODW, { box: [cx - 324, top - 44, 648, 1100], size: 30, edge: .7, lw: 4, light: (px, py) => .55 - Math.abs(px - cx) / 700 - (py - top) / 2000 });
  const pad = `M${cx - 270},2300 V${top + 90} Q${cx - 260},${top + 40} ${cx - 190},${top + 36} Q${cx},${top + 10} ${cx + 190},${top + 36} Q${cx + 260},${top + 40} ${cx + 270},${top + 90} V2300Z`;
  wash(pad, VELVET, { box: [cx - 274, top + 6, 548, 1000], size: 34, edge: .5, lw: 3, light: (px, py) => .65 - Math.abs(px - cx) / 500 - (py - top) / 1400 });
  for (let i = 0; i <= 14; i++) { const u = i / 14, px = cx - 262 + u * 524, py = top + 46 + Math.pow(Math.abs(u - .5) * 2, 2) * 46; dot(px, py, 7, '#C8A040'); dot(px - 2, py - 2, 2.5, '#FFF0C0'); }
  for (const [bx, by] of [[cx - 120, 1520], [cx + 120, 1520], [cx, 1660], [cx - 120, 1800], [cx + 120, 1800]]) { dot(bx, by, 9, '#2A0608'); dot(bx - 2, by - 2, 3, rgba('#FFB0A0', .3)); }
  // finials on the corners
  for (const sd of [-1, 1]) { dot(cx + sd * 300, top + 20, 30, '#5A3018'); dot(cx + sd * 296, top + 12, 10, rgba('#E8B080', .5)); }
}
const santaL = () => layer('ws/santa', [520, 850, 760, 1460], santaBack, { res: .9, r: 2 });

// arms are drawn live so the hands can follow the letter; the shoulders sit behind the chair
function glove(x, y, side, s = 1) { // a white glove gripping the paper's edge from behind, fingers curling round to the front
  ctx.save(); ctx.translate(x, y); ctx.scale(side * s, s);
  ink('M-8,-46 Q-46,-44 -50,-6 Q-52,34 -16,46 Q10,50 14,30 L16,-30 Q14,-48 -8,-46Z', '#F2EEE6', 3, '#8A7A6A');
  for (let i = 0; i < 4; i++) { const fy = -34 + i * 20; ink(`M6,${fy} q26,-4 30,8 q2,10 -24,10Z`, '#FAF8F2', 2.5, '#8A7A6A'); }
  line('M-30,-20 q10,20 0,44', rgba('#B8AC9E', .8), 2.5);
  ctx.restore();
}
function arm(sx, sy, hx, hy, side) {
  const ex = lerp(sx, hx, .45) + side * 70, ey = Math.max(sy, hy) + 40;
  ctx.save(); ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(sx, sy, hx, hy); g.addColorStop(0, '#6A1414'); g.addColorStop(1, '#B83026');
  const p = new Path2D(); p.moveTo(sx, sy); p.quadraticCurveTo(ex, ey, hx - side * 34, hy + 22);
  ctx.strokeStyle = '#3A0808'; ctx.lineWidth = 70; ctx.stroke(p); ctx.strokeStyle = g; ctx.lineWidth = 63; ctx.stroke(p);
  ctx.strokeStyle = rgba('#FF9A70', .18); ctx.lineWidth = 16; ctx.translate(-side * 18, -20); ctx.stroke(p); ctx.restore();
}
function gloveArm(sx, sy, hx, hy, side) {
  const ex = lerp(sx, hx, .45) + side * 70, ey = Math.max(sy, hy) + 40;
  const cx = hx - side * 34, cy = hy + 22, ang = Math.atan2(cy - ey, cx - ex);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; dot(Math.cos(a) * 15, Math.sin(a) * 34, 14, mix('#D8CEC0', '#FFFFFF', (Math.sin(a) + 1) / 2)); } ctx.restore();
  glove(hx, hy, side, .8);
}

/** the letter, unfolding: src = typed sheet canvas, U rows in use; returns its rect */
function sheet(src, U, x, top, w, unfold, tilt) {
  const h = w * U / src.width, h3 = h / 3, f = clamp(unfold);
  ctx.save(); ctx.translate(x, top + h / 2); ctx.rotate(tilt); ctx.translate(-x, -(top + h / 2));
  ctx.shadowColor = 'rgba(20,8,2,.45)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18;
  const mid = top + h3; ctx.drawImage(src, 0, U / 3, src.width, U / 3, x - w / 2, mid, w, h3); ctx.shadowColor = 'transparent';
  const c = Math.cos((1 - f) * Math.PI); // top panel swings up about its lower edge, bottom panel down about its upper edge
  for (const [i, hinge, down] of [[0, mid, false], [2, mid + h3, true]]) {
    const hh = h3 * Math.abs(c); if (hh < 1) continue; const front = c >= 0, y = front === down ? hinge : hinge - hh;
    if (front) ctx.drawImage(src, 0, U * i / 3, src.width, U / 3, x - w / 2, y, w, hh); else { ctx.fillStyle = '#DCCEAE'; ctx.fillRect(x - w / 2, y, w, hh); ctx.strokeStyle = rgba('#7A5A3A', .5); ctx.lineWidth = 2; ctx.strokeRect(x - w / 2, y, w, hh); }
  }
  for (const y of [mid, mid + h3]) line(`M${x - w / 2},${y} h${w}`, rgba('#7A5A3A', .25 * f), 2);
  ctx.restore(); return { x, top, w, h };
}
/** the red ink of the North Pole stamp (painted once into its own little canvas, then reused) */
const stampCache = {};
export function stampCanvas(date) {
  if (stampCache[date]) return stampCache[date];
  const c = document.createElement('canvas'); c.width = 640; c.height = 320; const g = c.getContext('2d'), k = 2; g.scale(k, k); g.translate(160, 80);
  const col = '#B8221C'; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.roundRect(-150, -70, 300, 140, 22); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.roundRect(-138, -58, 276, 116, 16); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (t, y, px, max) => { g.font = `${px}px FellSC`; const w = g.measureText(t).width; g.save(); g.translate(0, y); if (w > max) g.scale(max / w, 1); g.fillText(t, 0, 0); g.restore(); };
  fit('RECEIVED AT THE', -32, 22, 240); fit('NORTH POLE', 4, 40, 250); fit('★  ' + date + '  ★', 40, 20, 220);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${.3 + hash(i, 5) * .6})`; g.beginPath(); g.arc(hash(i) * 300 - 150, hash(i, 2) * 140 - 70, hash(i, 3) * 2.6 + .6, 0, TAU); g.fill(); }
  return (stampCache[date] = c);
}
export function stampMark(x, y, s, r, a = 1, date = 'DEC 24') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.globalAlpha *= a * .92; ctx.drawImage(stampCanvas(date), -160, -80, 320, 160); ctx.restore();
}
function rubberStamp(x, y, s) { // the wooden stamp itself
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ink('M-120,-20 h240 v24 h-240Z', '#8A1A16', 3, '#3A0808'); ink('M-110,-70 h220 v50 h-220Z', '#7A4A2A', 3, '#2A160C');
  ink('M-30,-70 v-90 q30,-30 60,0 v90Z', '#9A6A3A', 3, '#2A160C'); dot(0, -170, 46, '#A8261F', 40); dot(-12, -182, 14, rgba('#FFFFFF', .3));
  ctx.restore();
}

export function* warmWorkshop() { roomL(); yield; santaL(); yield; }

const P = () => stage.portrait;
/** camera for the scene at τ: wide on the room, then close on the letter (panning down a long one), then over to the board */
export function workshopView(τ, U, srcW, vhOf) {
  const wide = P() ? { cx: 1150, cy: 980, vw: 1300 } : { cx: 1200, cy: 860, vw: 2300 };
  const lh = LET.w * U / srcW, top = LET.bottom - lh, vw = P() ? 470 : 1150, vh = vhOf(vw);
  const y0 = top + Math.min(lh, vh * .9) / 2 - (P() ? 0 : 20), y1 = Math.max(y0, top + lh - vh * .45 + 40);
  const u = sio(seg(τ, WS.READ[0] + .6, WS.STAMP[0] - .2));
  const read = { cx: LET.x - (P() ? 0 : 80), cy: lerp(y0, y1, u), vw };
  const board = P() ? { cx: 1880, cy: 820, vw: 980 } : { cx: 1560, cy: 800, vw: 2000 };
  if (τ < WS.OPEN[0]) return wide;
  if (τ < WS.PIN[0] + .2) return { ...read, mix: sio(seg(τ, WS.OPEN[0], WS.UNF[1])) , from: wide };
  return { ...board, mix: sio(seg(τ, WS.PIN[0] + .2, WS.PIN[1] + .6)), from: read };
}

/** τ seconds into the scene. src/U = the letter. Returns camera hints. */
export function drawWorkshop(T, τ, src, U, dt) {
  const fire = .8 + .12 * Math.sin(T * 7) + .08 * Math.sin(T * 13.3);
  layerAt(1, () => {
    put(roomL());
    // fire in the hearth, candle on the desk
    const fx = 380, fy = 1300; for (let i = 0; i < 5; i++) { const s = .9 + i * .25; flame(fx - 80 + i * 40 + Math.sin(T * 3 + i) * 6, fy, s * 1.6, T + i, 1); }
    glow(fx, fy - 60, 700 * fire, '#FF8A3A', .35); flame(1522, 1120, .9, T, 1);
    // lights in the garland
    for (let i = 0; i < 34; i++) { const x = -40 + i * 75, u = ((x + 40) % 300) / 300, y = 90 + Math.sin(u * Math.PI) * 82 + 14; const b = .65 + .35 * Math.sin(T * 2 + i * 1.7); glow(x, y, 26, ['#FFD27A', '#FF7A5A', '#9FE0A0', '#8AB8FF'][i % 4], .6 * b); dot(x, y, 4, rgba('#FFF4D0', b)); }
    // a pinned letter that is already there? (drawn once pinned)
  });
  // the letter's journey: in through the window, caught, opened, read, stamped, pinned
  const inn = seg(τ, ...WS.IN), fold = eio(seg(τ, ...WS.FOLD)), open = eio(seg(τ, ...WS.OPEN)), unf = eio(seg(τ, ...WS.UNF)), pin = eio(seg(τ, ...WS.PIN));
  const laugh = seg(τ, ...WS.LAUGH), shake = Math.sin(laugh * Math.PI) * Math.sin(τ * 26) * 7;
  const lw = LET.w, lh = lw * U / src.width, held = { x: LET.x, top: LET.bottom - lh };
  let hand = null; // where Santa's hands are
  layerAt(1, () => {
    if (τ < WS.OPEN[0] + .2) { // envelope in flight, then settling into his hands
      const e = sio(inn), x = lerp(WIN.x, LET.x, e) + Math.sin(inn * Math.PI * 1.6) * 260, y = lerp(WIN.y, LET.bottom - 190, e) - Math.sin(inn * Math.PI) * 120, w = lerp(60, 300, Math.pow(e, 1.2));
      const tilt = Math.sin(inn * Math.PI * 2) * .2 * (1 - inn);
      if (inn < 1 || fold < 1) flyer(x, y, w, tilt, τ * 2.6, 1 - fold, inn < 1 ? dt : 0, 1.3);
      else envelopeBack(x, y, w, 0, { open, seal: 1 - open });
      if (fold > 0 && fold < 1 && dt > 0) for (let i = 0; i < 3; i++) spark(x + (Math.random() - .5) * w * 1.6, y + (Math.random() - .5) * 80, (Math.random() - .5) * 60, -20, 1);
      if (open > 0 && open < .5) glow(x, y + 20, 90, '#FF9A60', .5 * (1 - open * 2));
      hand = inn > .7 ? { x, y: y + 60, w } : null;
    } else if (τ < WS.PIN[0]) {
      sheet(src, U, held.x, held.top + (1 - unf) * lh / 3 + shake * .4, lw, unf, -.04 + shake * .002);
      hand = { x: held.x, y: held.top + lh - 120 + shake * .4, w: lw };
      if (τ > WS.STAMP[0]) { // the stamp comes down, thumps, and lifts away
        const sx = held.x + lw * .12, sy = held.top + Math.min(lh * .72, lh - 90), d = seg(τ, WS.STAMP[0], WS.STAMP[0] + .5), up = seg(τ, WS.STAMP[0] + .75, WS.STAMP[1]);
        if (τ > WS.STAMP[0] + .5) stampMark(sx, sy, .9, -.12, 1);
        const lift = d < 1 ? (1 - eio(d)) * 500 : eio(up) * 600; if (up < 1) rubberStamp(sx, sy - 24 - lift, .9);
        if (d >= 1 && up === 0) glow(sx, sy, 160, '#FFD0A0', .25);
      }
    }
    if (τ >= WS.PIN[0]) { // magic carries the letter to the board
      const x = lerp(held.x, BOARD.x, pin), top = lerp(held.top, BOARD.y - 70, pin) - Math.sin(pin * Math.PI) * 120, w = lerp(lw, 130, pin);
      const r = sheet(src, U, x, top, w, 1, lerp(-.04, .08, pin));
      stampMark(x + w * .12, top + Math.min(w * U / src.width * .72, w * U / src.width - 90 * w / lw), .9 * w / lw, -.12 + lerp(0, .12, pin), 1);
      if (pin > .2 && pin < 1 && dt > 0 && Math.random() < .8) spark(x + (Math.random() - .5) * w, top + Math.random() * r.h, (Math.random() - .5) * 40, 10, 1.2);
      if (pin >= 1) { dot(x, top + 10, 8, '#C8A040'); dot(x - 2, top + 8, 3, '#FFF0C0'); const p = seg(τ, WS.PIN[1], WS.PIN[1] + .6); if (p < 1) glow(x, top + 10, 120, '#FFD27A', .6 * (1 - p)); }
    }
    drawSparks(dt, 1.4);
  });
  // Santa in front of us: his arms reach up to the letter, his head and the chair cover their roots
  layerAt(1, () => {
    const bob = Math.abs(shake) * .6, rest = !hand || τ >= WS.PIN[0];
    const L = rest ? { x: 520, y: 1430 } : { x: hand.x - hand.w * .5 - 6, y: hand.y }, Rr = rest ? { x: 1240, y: 1430 } : { x: hand.x + hand.w * .5 + 6, y: hand.y };
    arm(1060, 1290 - bob, Rr.x, Rr.y, 1); arm(700, 1290 - bob, L.x, L.y, -1);
    ctx.save(); ctx.translate(0, -bob); put(santaL()); ctx.restore();
    gloveArm(1060, 1290 - bob, Rr.x, Rr.y, 1); gloveArm(700, 1290 - bob, L.x, L.y, -1);
  });
  return { fire };
}
