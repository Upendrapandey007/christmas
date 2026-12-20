// The story's running order: which scene is on screen, its timeline, and the camera.
import { stage, setCam, cam, mixView, toStage, toScreen } from './engine/stage.js';
import { ctx, clamp, seg, sio, eo, eio } from './engine/core.js';
import { layer, dab, R, ramp, kuw, rgba } from './engine/paint.js';
import { line } from './engine/draw.js';
import { drawHouse, drawCTA, WIN, LANTERN } from './scenes/house.js';
import { drawRoom, TYPE_AT, ROOM_WIN } from './scenes/room.js';
import { makeTypewriter } from './typewriter3d.js';

const P = () => stage.portrait;
const framings = {
  house: () => (P() ? { cx: 1760, cy: 1260, vw: 1120 } : { cx: 1800, cy: 1180, vw: 2500 }),
  window: () => (P() ? { cx: WIN.x, cy: WIN.y, vw: 300 } : { cx: WIN.x, cy: WIN.y, vw: 520 }),
  roomWin: () => (P() ? { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 60, vw: 560 } : { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 40, vw: 900 }),
  room: () => (P() ? { cx: 1200, cy: 900, vw: 1120 } : { cx: 1200, cy: 700, vw: 2500 }),
  desk: () => (P() ? { cx: 1200, cy: 1010, vw: 860 } : { cx: 1200, cy: 960, vw: 1650 }),
};
// intro timeline (seconds after the lantern is tapped)
const T_FROST = 7.4, T_SWAP = 9.0, T_REST = 13.2, T_DESK = 15.6;

let TW = null;
function frost(a) { // frost blooming over the whole screen during the pass through the glass
  if (a <= 0) return; const fw = stage.fw, fh = stage.fh;
  const L = layer('frost/' + fw + 'x' + fh, [0, 0, fw, fh], () => {
    for (let i = 0; i < 2600; i++) { const x = R(0, fw), y = R(0, fh), e = Math.min(x, y, fw - x, fh - y) / Math.min(fw, fh); if (R() < e * 1.6) continue; dab(x, y, R(20, 70), ramp(['#9FB2D6', '#C6D4EA', '#E6EEF8', '#FFFFFF'], R(.3, 1)), 'soft', 0, .55); }
    for (let i = 0; i < 160; i++) { let x = R(0, fw), y = R(0, fh), a0 = R(0, 6.28); for (let k = 0; k < 6; k++) { const l = R(20, 60), x2 = x + Math.cos(a0) * l, y2 = y + Math.sin(a0) * l; line(`M${x},${y} L${x2},${y2}`, rgba('#FFFFFF', .5), 2); for (const s of [-1, 1]) line(`M${(x + x2) / 2},${(y + y2) / 2} l${Math.cos(a0 + s * .8) * l * .4},${Math.sin(a0 + s * .8) * l * .4}`, rgba('#FFFFFF', .4), 1.5); x = x2; y = y2; a0 += R(-.6, .6); } }
  }, { res: .5, r: 2 });
  ctx.save(); ctx.setTransform(stage.W / fw, 0, 0, stage.H / fh, 0, 0);
  ctx.globalAlpha = clamp(a * 1.3); ctx.drawImage(L.c, 0, 0, fw, fh);
  ctx.globalAlpha = clamp(a * 1.6 - .6); ctx.fillStyle = '#DCE6F4'; ctx.fillRect(0, 0, fw, fh); ctx.restore();
}
function typewriter(t) {
  TW ||= makeTypewriter();
  const p = toStage(TYPE_AT.x, TYPE_AT.y); TW.size(stage.W, stage.H); TW.view(p.x, p.y, TYPE_AT.w * p.s);
  const c = TW.render(t); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(kuw(c, 1.2), 0, 0); ctx.restore();
}

// ---------- real buttons laid over painted things ----------
const ui = document.getElementById('ui');
function button(label, cls, onClick) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.textContent = label; b.addEventListener('click', onClick); ui.append(b); return b; }
function place(b, x, y, w, h) { b.style.left = x - w / 2 + 'px'; b.style.top = y - h / 2 + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px'; }

export const director = {
  phase: 'house', t0: 0, now: 0, hover: 0,
  async init() {
    setCam(framings.house());
    this.lanternBtn = button('Light the lantern and begin', 'hit', () => { if (this.phase === 'house') { this.go('intro'); this.onStart?.(); } });
    this.lanternBtn.addEventListener('pointerenter', () => (this.hoverT = 1)); this.lanternBtn.addEventListener('pointerleave', () => (this.hoverT = 0));
    this.skipBtn = button('Skip intro', 'ink', () => { if (this.phase === 'intro') this.t0 = this.now - T_DESK + .01; });
    addEventListener('keydown', (e) => { if (this.phase === 'house' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.lanternBtn.click(); } });
  },
  overlay(T) {
    this.hover += ((this.hoverT || 0) - this.hover) * .15;
    const house = this.phase === 'house';
    this.lanternBtn.hidden = !house; if (house) { const p = toScreen(LANTERN.x + 50, LANTERN.y, 1.25); place(this.lanternBtn, p.x, p.y, Math.max(90, 200 * p.s * 1000 / 1000), Math.max(110, 260 * p.s)); }
    const lt = T - this.t0; this.skipBtn.hidden = !(this.phase === 'intro' && lt > 1 && lt < T_DESK - 1.5);
  },
  go(phase) { this.phase = phase; this.t0 = this.now; },
  seek(phase) { this.phase = phase; this.t0 = 0; },
  get tw() { return TW; },
  frame(T) {
    this.now = T; const lt = T - this.t0;
    if (this.phase === 'house' || (this.phase === 'intro' && lt < T_SWAP)) {
      const it = this.phase === 'intro' ? lt : -1;
      const B = framings.house(); cam.base = B; cam.sway = 1;
      cam.cur = it < 0 ? B : mixView(B, framings.window(), sio(seg(it, 1.6, T_SWAP + .2)));
      const hs = {
        lit: it < 0 ? 0 : seg(it, .5, 1.9) * (it < 1.9 ? (.75 + .25 * Math.sin(it * 40)) : 1),
        lights: it < 0 ? 0 : seg(it, 1.4, 3.6),
        title: it < 0 ? eo(seg(T, .2, 2.2)) : 1 - seg(it, .3, 1.5),
        cta: it < 0 ? eo(seg(T, 1.2, 3)) : 1, lantern: it < 0 ? this.hover : 1, ctaOut: it < 0 ? 0 : seg(it, 0, .8),
      };
      drawHouse(T, hs); drawCTA(T, hs);
      if (it > 0) frost(seg(it, T_FROST, T_SWAP));
      return { vig: .3, bloom: .4 };
    }
    // inside the room
    if (this.phase === 'intro' && lt >= T_DESK) { this.phase = 'choose'; this.t0 = T; }
    const it = this.phase === 'intro' ? lt : 99;
    const R0 = framings.room(); cam.base = R0; cam.sway = .6;
    if (it < T_REST) cam.cur = mixView(framings.roomWin(), R0, sio(seg(it, T_SWAP, T_REST)));
    else cam.cur = mixView(R0, framings.desk(), sio(seg(it, T_REST + .4, T_DESK)));
    drawRoom(T, { candles: it > 50 ? 1 : seg(it, 10, 11.6), lights: it > 50 ? 1 : seg(it, 10.8, 13) }, () => typewriter(T));
    if (it < T_SWAP + 2) frost(1 - eo(seg(it, T_SWAP, T_SWAP + 1.8)));
    return { vig: .26, bloom: .42 };
  },
};
