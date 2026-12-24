// The output canvas, its size for this screen, and the camera that maps a scene's world onto it.
import { setCtx, ctx, lerp } from './core.js';

export const stage = { cv: null, W: 1080, H: 1920, q: 1, aspect: 9 / 16, portrait: true, cssW: 1, cssH: 1 };

export function initStage(cv) {
  stage.cv = cv; setCtx(cv.getContext('2d'));
  const fit = () => {
    const w = window.innerWidth, h = window.innerHeight, a = w / h; stage.cssW = w; stage.cssH = h;
    stage.portrait = a < 1 || (matchMedia('(pointer: coarse)').matches && w < 820); stage.aspect = a;
    // work in a fixed "frame" size whose short side is 1080, matching the screen's shape
    const short = 1080, r = Math.min(2.4, Math.max(stage.portrait ? .55 : 1.25, stage.portrait ? 1 / a : a));
    const fw = stage.portrait ? short : Math.round(short * r), fh = stage.portrait ? Math.round(short * r) : short;
    // keep the pixel count reasonable on big or dense screens
    stage.q = Math.min(1, Math.sqrt(1.7e6 / (fw * fh)), (Math.max(w, h) * Math.min(2, devicePixelRatio || 1)) / Math.max(fw, fh));
    stage.W = Math.round(fw * stage.q); stage.H = Math.round(fh * stage.q); stage.fw = fw; stage.fh = fh;
    cv.width = stage.W; cv.height = stage.H;
  };
  fit(); window.addEventListener('resize', fit);
}

// ---------- camera ----------
// A framing is { cx, cy, vw } in world units: the centre of the view and how much world width it shows.
// `base` is the scene's resting framing; layers with depth k < 1 move and zoom less than the camera (parallax).
export const cam = { base: { cx: 0, cy: 0, vw: 1000 }, cur: { cx: 0, cy: 0, vw: 1000 }, sway: 1, t: 0 };
export function setCam(base, cur = base) { cam.base = { ...base }; cam.cur = { ...cur }; }
// tl: how far the 3D room camera looks down onto the scene (radians), carried along with the framing
export const mixView = (a, b, t) => ({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), vw: a.vw * Math.pow(b.vw / a.vw, t), tl: lerp(a.tl || 0, b.tl || 0, t) });
export function view(k = 1) {
  const B = cam.base, C = cam.cur, s = cam.sway * (C.vw / 1000);
  const hx = Math.sin(cam.t * .37) * 3 * s, hy = Math.cos(cam.t * .29) * 2.2 * s;
  return { cx: B.cx + (C.cx - B.cx) * k + hx * k, cy: B.cy + (C.cy - B.cy) * k + hy * k, vw: B.vw * Math.pow(C.vw / B.vw, k), tl: C.tl || 0 };
}
/** set the canvas transform for a layer at depth k (1 = moves with the camera) */
export function apply(k = 1) {
  const v = view(k), s = stage.W / v.vw;
  ctx.setTransform(s, 0, 0, s, stage.W / 2 - v.cx * s, stage.H / 2 - v.cy * s);
}
export const layerAt = (k, fn) => { ctx.save(); apply(k); fn(); ctx.restore(); };
/** world point -> CSS pixels on screen (for placing real buttons over painted ones) */
/** world point to stage-canvas pixels (not CSS pixels) */
export function toPx(x, y, k = 1) { const v = view(k), s = stage.W / v.vw; return { x: (x - v.cx) * s + stage.W / 2, y: (y - v.cy) * s + stage.H / 2, s }; }
export function toScreen(x, y, k = 1) {
  const v = view(k), s = stage.W / v.vw, px = (x - v.cx) * s + stage.W / 2, py = (y - v.cy) * s + stage.H / 2;
  const r = stage.cv.getBoundingClientRect(); return { x: r.left + px / stage.W * r.width, y: r.top + py / stage.H * r.height, s: s / stage.W * r.width };
}
/** visible world height for a world width vw on this screen */
export const vhOf = (vw) => vw * stage.H / stage.W;
/** world point -> stage canvas pixels */
export function toStage(x, y, k = 1) { const v = view(k), s = stage.W / v.vw; return { x: (x - v.cx) * s + stage.W / 2, y: (y - v.cy) * s + stage.H / 2, s }; }
