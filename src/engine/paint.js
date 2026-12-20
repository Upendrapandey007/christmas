// Watercolour / gouache engine: brush dabs on cached layers, a Kuwahara "paint" pass per layer, a paper + wobble pass per frame.
import { ctx, setCtx, clamp, lerp, TAU } from './core.js';
// bounds of the layer being painted (world units); brushes that fill 'everything' use these
export let BX = 0, BY = 0, BW = 1000, BH = 1000;
export const DABS = { n: 0 };
export const INK = '#46302F';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// seeded random, reset for every layer so a layer always paints the same way
let sd = 1; export const seed = (n) => { sd = (n * 2654435761) >>> 0 || 1; };
export const R = (a = 0, b = 1) => { sd = (sd + 0x6D2B79F5) >>> 0; let x = Math.imul(sd ^ (sd >>> 15), 1 | sd); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return a + (b - a) * (((x ^ (x >>> 14)) >>> 0) / 4294967296); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hx = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hx(p.map((v, i) => lerp(v, q[i], t))); };
export const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
/** colour on a ramp [dark..light], quantised so tinted brushes can be cached */
export const ramp = (p, t) => { t = Math.round(clamp(t) * 14) / 14 * (p.length - 1); const i = Math.min(p.length - 2, Math.floor(t)); return mix(p[i], p[i + 1], t - i); };

// ---------- brushes ----------
const N = 8, S = 96; const masks = {}, tints = new Map();
function buildMasks() {
  for (const kind of ['dab', 'leaf', 'soft']) {
    masks[kind] = [];
    for (let k = 0; k < N; k++) {
      seed(77 + k * 13 + kind.length * 101 + kind.charCodeAt(0)); const c = mk(S, S), g = c.getContext('2d'); g.translate(S / 2, S / 2); g.fillStyle = '#000';
      if (kind === 'soft') { const q = g.createRadialGradient(0, 0, 0, 0, 0, 47); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(.5, 'rgba(0,0,0,.35)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-48, -48, 96, 96); }
      else if (kind === 'dab') { for (let i = 0; i < 46; i++) { const a = R(0, TAU), r = Math.sqrt(R()) * 30; g.globalAlpha = R(.35, .9); g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r * .8, R(5, 15), R(3, 9), R(-.5, .5), 0, TAU); g.fill(); } }
      else for (let i = 0; i < 13; i++) { const a = R(0, TAU), r = Math.sqrt(R()) * 36; g.globalAlpha = R(.75, 1); g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, R(6, 11), R(3, 5.5), R(0, TAU), 0, TAU); g.fill(); }
      masks[kind].push(c);
    }
  }
}
export function dab(x, y, size, col, kind = 'dab', rot = R(-.5, .5), a = 1) {
  DABS.n++;
  const k = Math.floor(R() * N), key = kind + k + col; let c = tints.get(key);
  if (!c) { c = mk(S, S); const g = c.getContext('2d'); g.drawImage(masks[kind][k], 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, S, S); tints.set(key, c); if (tints.size > 2600) tints.clear(); }
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(c, -size, -size, size * 2, size * 2); ctx.restore();
}

// ---------- painted things ----------
export function sky(stops, y1 = H, tex = 260) {
  const g = ctx.createLinearGradient(0, BY, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); ctx.fillStyle = g; ctx.fillRect(BX, BY, BW, BH);
  for (let i = 0; i < tex; i++) { const y = R(BY, y1), o = clamp((y - BY) / (y1 - BY)); let k = 0; while (k < stops.length - 2 && stops[k + 1][0] < o) k++; const c = mix(stops[k][1], stops[k + 1][1], clamp((o - stops[k][0]) / (stops[k + 1][0] - stops[k][0]) + R(-.25, .25))); dab(R(BX, BX + BW), y, R(90, 240), c, 'soft', R(-.2, .2), .5); }
}
/** puffy mass lit from `sun`: cumulus clouds (kind dab) and tree crowns / bushes (kind leaf) */
export function puffs(x, y, w, h, pal, o = {}) {
  const n = o.n || 26, kind = o.kind || 'dab', sx = (o.sun || [-.55, -.83])[0], sy = (o.sun || [-.55, -.83])[1], list = [];
  for (let i = 0; i < n; i++) { const u = R(-1, 1), top = Math.pow(1 - u * u, o.pow || .7); const v = Math.pow(R(), .8); const pr = (o.r || .15) * w * R(.6, 1.15) * (1 - .45 * Math.abs(u)); list.push([x + u * w / 2, y - top * h * v, pr, v * top]); }
  if (o.round) for (const p of list) { const a = R(0, TAU), q = Math.sqrt(R()); p[0] = x + Math.cos(a) * q * w / 2; p[1] = y - h / 2 + Math.sin(a) * q * h / 2; p[3] = clamp(.5 - Math.sin(a) * q * .5); }
  list.sort((a, b) => a[1] - b[1]);
  for (const [px, py, r, v] of list) {
    const m = o.dense || 34, ds = []; for (let i = 0; i < m; i++) { const a = R(0, TAU), q = Math.sqrt(R()); ds.push([Math.cos(a) * q, Math.sin(a) * q]); }
    ds.sort((a, b) => (a[0] * sx + a[1] * sy) - (b[0] * sx + b[1] * sy));
    for (const [dx, dy] of ds) { const l = .42 + .42 * (dx * sx + dy * sy) + .3 * (v - .4) + R(-.07, .07); dab(px + dx * r, py + dy * r * .86, r * (o.ds || .42) * R(.7, 1.15), ramp(pal, l), kind, R(-.6, .6)); }
  }
}
export const CLOUD = { day: ['#7FA6CF', '#A9C4E2', '#D8E4F0', '#FBF6EA', '#FFFFFF'], gold: ['#A07C9E', '#D79A9A', '#F6BE94', '#FFE3B0', '#FFF8E2'], dusk: ['#3E4A7C', '#5A628F', '#8378A0', '#C493A4', '#F2B9A0'], snow: ['#4D5E86', '#63759C', '#7F90B4', '#9DABC8', '#BAC5DA'] };
export const LEAF = { summer: ['#1F4A3A', '#2F6B3F', '#4E8F45', '#86B84E', '#CFE07A'], gold: ['#3B4A2C', '#5E6B2E', '#92903A', '#D0B048', '#FBE08A'], autumn: ['#6A2F26', '#A3482B', '#D0742F', '#EDA245', '#FBD27A'], dusk: ['#1C2C4A', '#27405A', '#3A5C66', '#5C7F76', '#9BAA80'] };
/** fill a path with brushwork: pal dark..light, light = fn(x,y) 0..1 */
export function wash(d, pal, o = {}) {
  const p = typeof d === 'string' ? new Path2D(d) : d, b = o.box || [BX, BY, BW, BH], li = o.light || ((x, y) => 1 - (y - b[1]) / b[3]);
  ctx.save(); ctx.clip(p); ctx.fillStyle = ramp(pal, .5); ctx.fillRect(b[0], b[1], b[2], b[3]);
  const s = o.size || 60, n = o.n || Math.round(b[2] * b[3] / (s * s) * 2.2);
  for (let i = 0; i < n; i++) { const x = R(b[0], b[0] + b[2]), y = R(b[1], b[1] + b[3]); dab(x, y, s * R(.7, 1.4), ramp(pal, li(x, y) + R(-1, 1) * (o.vary ?? .14)), o.kind || 'dab', (o.rot || 0) + R(-.3, .3), o.a ?? .85); }
  ctx.restore();
  if (o.edge !== 0) { ctx.strokeStyle = rgba(o.edgeCol || INK, o.edge ?? .55); ctx.lineWidth = o.lw || 4; ctx.lineJoin = 'round'; ctx.stroke(p); }
  return p;
}
export const box = (x, y, w, h, pal, o = {}) => wash(`M${x},${y}h${w}v${h}h${-w}Z`, pal, { box: [x - 4, y - 4, w + 8, h + 8], size: Math.max(14, Math.min(w, h) * .3), ...o });
/** rolling ground from height function f(x) */
export function ground(f, pal, o = {}) {
  let d = `M${BX},${BY + BH}`, top = 1e9; for (let x = BX; x <= BX + BW + 20; x += 20) { const y = f(x); top = Math.min(top, y); d += `L${x},${y.toFixed(1)}`; } d += `L${BX + BW + 20},${BY + BH}Z`;
  wash(d, pal, { box: [BX, top - 10, BW + 20, BY + BH - top + 10], size: 60, light: (x, y) => 1 - clamp((y - f(x)) / (o.deep || 420)) * .8, edge: 0, ...o });
}
export function grass(f, pal, n, o = {}) {
  const l = []; for (let i = 0; i < n; i++) { const x = R(BX, BX + BW); l.push([x, f(x) + Math.pow(R(), o.bias || 1) * (o.deep || 600)]); } l.sort((a, b) => a[1] - b[1]);
  ctx.lineCap = 'round';
  for (const [x, y] of l) { const s = (o.h || 40) * (.45 + (y - f(x)) / (o.deep || 600)) * R(.6, 1.3), b = R(-.6, .7) * s; ctx.strokeStyle = ramp(pal, R(.2, 1)); ctx.lineWidth = Math.max(2, s * .09); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + b * .2, y - s * .6, x + b, y - s); ctx.stroke(); }
}
export function flowers(f, cols, n, deep = 600, size = 9) { for (let i = 0; i < n; i++) { const x = R(BX, BX + BW), q = R(), y = f(x) + q * deep, s = size * (.5 + q); const c = cols[Math.floor(R() * cols.length)]; for (let k = 0; k < 5; k++) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + Math.cos(k * 1.257) * s * .7, y + Math.sin(k * 1.257) * s * .6, s * .6, s * .5, k, 0, TAU); ctx.fill(); } ctx.fillStyle = '#F0A63A'; ctx.beginPath(); ctx.arc(x, y, s * .35, 0, TAU); ctx.fill(); } }
export function trunk(d, pal = ['#3E2B2B', '#6A4A3A', '#9A7350', '#CDA877'], b) { wash(d, pal, { box: b, size: 26, rot: 1.5, light: (x) => 1 - (x - b[0]) / b[2], edge: .5 }); }
export function town(y, n, o = {}) { // little roofs on a far shore
  for (let i = 0; i < n; i++) { const x = lerp(BX, BX + BW, (i + R(-.4, .4)) / n), w = R(34, 70) * (o.s || 1), h = R(34, 110) * (o.s || 1), yy = y + R(-12, 22), wl = mix(o.wall || '#F3E4C8', '#C9B6A8', R()), rf = (o.roofs || ['#B5533F', '#C96E4B', '#8A5A6A', '#5E7C8C'])[Math.floor(R() * 4)];
    ctx.fillStyle = wl; ctx.fillRect(x, yy - h, w, h + 60); ctx.fillStyle = rgba('#5A5A86', .28); ctx.fillRect(x + w * .62, yy - h, w * .38, h + 60); ctx.fillStyle = rf; ctx.beginPath(); ctx.moveTo(x - 6, yy - h); ctx.lineTo(x + w / 2, yy - h - w * .55); ctx.lineTo(x + w + 6, yy - h); ctx.fill();
    ctx.fillStyle = o.win || '#6C6A86'; for (let q = yy - h + 12; q < yy; q += 24) { ctx.fillRect(x + w * .2, q, 8, 11); ctx.fillRect(x + w * .6, q, 8, 11); } }
}

// ---------- WebGL passes ----------
const VS = 'attribute vec2 p; varying vec2 u; void main(){u=p*.5+.5; gl_Position=vec4(p,0,1);}';
const KUW = `precision highp float; varying vec2 u; uniform sampler2D a; uniform vec2 px; uniform float r;
void main(){ vec4 best=vec4(0); float bv=1e9; for(int s=0;s<4;s++){ vec2 d=vec2(s==0||s==2?-1.:1., s<2?-1.:1.); vec4 m=vec4(0); vec3 q=vec3(0);
 for(int i=0;i<6;i++)for(int j=0;j<6;j++){ vec4 c=texture2D(a,u+d*vec2(float(i),float(j))*px*r/5.); m+=c; q+=c.rgb*c.rgb; }
 m/=36.; q=abs(q/36.-m.rgb*m.rgb); float v=q.r+q.g+q.b; if(v<bv){bv=v;best=m;} }
 gl_FragColor=best; }`;
const PAPER = `precision highp float; varying vec2 u; uniform sampler2D a; uniform vec2 px; uniform float t; uniform float vig;
float h(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2;}
void main(){ vec2 P=u/px; vec2 w=vec2(n(P/34.+t*7.1),n(P/34.+40.+t*5.3))-.5; vec2 q=u+w*3.2*px;
 vec3 c=texture2D(a,q).rgb; vec3 b=vec3(0); for(int i=0;i<8;i++){float k=float(i)*.785; b+=texture2D(a,q+vec2(cos(k),sin(k))*px*7.).rgb;} b/=8.;
 float e=dot(b-c,vec3(.33)); c-=max(e,0.)*.22;                         // pigment gathers at edges
 float g=fb(P/3.2), bl=fb(P/190.); float lum=dot(c,vec3(.3,.59,.11));
 c*=1.+(g-.5)*mix(.17,.07,lum); c*=1.+(bl-.5)*.11;                     // granulation, uneven wash
 c+= (n(P/1.6)-.5)*.022;
 c=mix(c,c*vec3(1.035,1.0,.955),.6);
 vec2 v=(u-.5)*vec2(.9,1.); c*=1.-vig*smoothstep(.25,.75,length(v));
 gl_FragColor=vec4(c,1); }`;
let gl, cvg, progs = {};
function initGL() {
  cvg = mk(64, 64); gl = cvg.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  for (const [k, f] of [['kuw', KUW], ['paper', PAPER]]) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); progs[k] = p; }
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
}
function pass(src, prog, uni) {
  if (cvg.width !== src.width || cvg.height !== src.height) { cvg.width = src.width; cvg.height = src.height; }
  gl.viewport(0, 0, src.width, src.height); const p = progs[prog]; gl.useProgram(p); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(p, 'px'), 1 / src.width, 1 / src.height); for (const k in uni) gl.uniform1f(gl.getUniformLocation(p, k), uni[k]);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); return cvg;
}
export function initPaint() { buildMasks(); initGL(); }

// ---------- layers: painted once, cached by key ----------
// A layer covers the world rect [x, y, w, h]; `res` = pixels per world unit. fn() paints in world units.
const cache = new Map();
// layers painted ahead of time (at build) arrive as images; until one has loaded, it is painted here instead
const baked = new Map();
export function useBaked(manifest, base, first = () => true) {
  const loads = [];
  for (const [key, m] of Object.entries(manifest)) { const img = new Image(); img.decoding = 'async'; const p = new Promise((r) => { img.onload = () => { baked.set(key, { img, meta: m.meta }); r(); }; img.onerror = r; }); img.src = base + m.file; if (first(key)) loads.push(p); }
  return Promise.all(loads);
}
export const bakedKeys = () => [...cache.entries()].map(([k, L]) => ({ key: k, L }));
export function layer(key, [x, y, w, h], fn, o = {}) {
  let L = cache.get(key); if (L) return L;
  const b = baked.get(key); if (b) { L = { c: b.img, x, y, w, h, meta: b.meta, baked: true }; cache.set(key, L); return L; }
  const res = o.res || 1, c = mk(Math.ceil(w * res), Math.ceil(h * res)), g = c.getContext('2d'), old = ctx;
  g.scale(res, res); g.translate(-x, -y); setCtx(g); [BX, BY, BW, BH] = [x, y, w, h];
  let hh = 7; for (const ch of key) hh = (hh * 31 + ch.charCodeAt(0)) >>> 0; seed(hh % 100000 + 1);
  let meta; try { meta = fn(); } finally { setCtx(old); }
  const r = o.r ?? 3; if (r) { const out = pass(c, 'kuw', { r: r * res }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(out, 0, 0); }
  L = { c, x, y, w, h, meta }; cache.set(key, L); return L;
}
export const dropLayers = (prefix) => { for (const k of [...cache.keys()]) if (k.startsWith(prefix)) { const L = cache.get(k); if (!L.baked) L.c.width = L.c.height = 0; cache.delete(k); } };
export const put = (L) => ctx.drawImage(L.c, L.x, L.y, L.w, L.h);

let tmp;
/** final pass over the whole output canvas: bloom around lights, then paper grain, wobble and edge pigment */
export function post(t, vig = .22, bloom = .34) {
  const cv = ctx.canvas, W = cv.width, H = cv.height;
  if (!tmp || tmp.width !== Math.round(W / 4)) tmp = mk(Math.round(W / 4), Math.round(H / 4));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = tmp.getContext('2d'); g.globalCompositeOperation = 'copy'; g.filter = 'brightness(.92) contrast(1.5) blur(9px)'; g.drawImage(cv, 0, 0, tmp.width, tmp.height); g.filter = 'none';
  ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = bloom; ctx.drawImage(tmp, 0, 0, W, H); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = bloom * .4; ctx.drawImage(tmp, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const o = pass(cv, 'paper', { t: Math.floor(t * 6) % 24, vig }); ctx.drawImage(o, 0, 0); ctx.restore();
}
export const kuw = (c, r) => pass(c, 'kuw', { r });
