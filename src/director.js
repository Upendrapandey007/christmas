// The story's running order: which scene is on screen, its timeline, and the camera.
import { stage, setCam, cam, mixView, toStage, toScreen, layerAt, vhOf } from './engine/stage.js';
import { ctx, clamp, seg, sio, eo, eio } from './engine/core.js';
import { layer, dab, R, ramp, kuw, rgba } from './engine/paint.js';

import { drawHouse, drawCTA, WIN, LANTERN } from './scenes/house.js';
import { drawRoom, TYPE_AT, ROOM_WIN } from './scenes/room.js';
import { makeTypewriter } from './typewriter3d.js';
import { letter, drawSheet, inputField, MAX_BODY, MAX_NAME } from './letter.js';
import { envelopeFront } from './scenes/envelope.js';
import { text, ink, glow, line } from './engine/draw.js';
import { drawSend, S as SEND, clearSparks } from './scenes/send.js';
import { drawFlight, warmFlight, F as FLY } from './scenes/flight.js';
import { drawWorkshop, warmWorkshop, workshopView, WS } from './scenes/workshop.js';

const P = () => stage.portrait;
const framings = {
  house: () => (P() ? { cx: 1760, cy: 1260, vw: 1120 } : { cx: 1800, cy: 1180, vw: 2500 }),
  window: () => (P() ? { cx: WIN.x, cy: WIN.y, vw: 300 } : { cx: WIN.x, cy: WIN.y, vw: 520 }),
  roomWin: () => (P() ? { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 60, vw: 560 } : { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 40, vw: 900 }),
  room: () => (P() ? { cx: 1200, cy: 900, vw: 1120 } : { cx: 1200, cy: 700, vw: 2500 }),
  desk: () => (P() ? { cx: 1200, cy: 1010, vw: 860 } : { cx: 1200, cy: 960, vw: 1650 }),
  choose: () => (P() ? { cx: 1200, cy: 1060, vw: 860 } : { cx: 1200, cy: 1120, vw: 1650 }),
  fold: () => (P() ? { cx: 1200, cy: 660, vw: 760 } : { cx: 1200, cy: 650, vw: 1350 }),
  type: () => (stage.kb ? { cx: 1200, cy: 935, vw: 430 } : P() ? { cx: 1200, cy: 990, vw: 540 } : { cx: 1200, cy: 980, vw: 1000 }),
};
// intro timeline (seconds after the lantern is tapped)
const T_FROST = 7.4, T_SWAP = 9.0, T_REST = 13.2, T_DESK = 15.6;

let TW = null;
const ENV = { santa: { x: 1050, y: 1405 }, friend: { x: 1350, y: 1405 }, rest: { x: 1470, y: 1452 } };
const PROMPT = 'Who is this letter for?';
let sheetKey = '';
function updateSheet(T, prompt) {
  const k = JSON.stringify([letter, prompt]); if (k === sheetKey) return; sheetKey = k;
  TW.paper((g) => { const r = drawSheet(g, TW.PW, TW.PH, letter, prompt); TW._r = r; }, 0, 0); TW.paper(() => {}, TW._r.bottom, TW._r.col);
}
function plaque(T, label, sub, on) { // brass plate in the top-right corner, in screen space
  const u = Math.min(stage.W, stage.H) / 1080, w = 300 * u, h = 112 * u, x = stage.W - w - 34 * u, y = 34 * u + (stage.portrait ? 30 * u : 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = on;
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 6 * u;
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#E8C878'); g.addColorStop(.5, '#B8903E'); g.addColorStop(1, '#8A6626');
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h, 16 * u); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#5A3E14'; ctx.lineWidth = 3 * u; ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.roundRect(x + 7 * u, y + 7 * u, w - 14 * u, h - 14 * u, 11 * u); ctx.stroke();
  for (const [sx, sy] of [[x + 16 * u, y + 16 * u], [x + w - 16 * u, y + 16 * u], [x + 16 * u, y + h - 16 * u], [x + w - 16 * u, y + h - 16 * u]]) { ctx.fillStyle = '#6A4A18'; ctx.beginPath(); ctx.arc(sx, sy, 4 * u, 0, 7); ctx.fill(); }
  text(label, x + w / 2, y + h * .42, 40 * u, { color: '#3A2608' }); text(sub, x + w / 2, y + h * .76, 21 * u, { face: 'fellit', color: 'rgba(58,38,8,.8)' });
  ctx.restore(); return { x, y, w, h };
}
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
    setCam(framings.house()); TW = makeTypewriter();
    this.lanternBtn = button('Light the lantern and begin', 'hit', () => { if (this.phase === 'house') { this.go('intro'); this.onStart?.(); } });
    this.lanternBtn.addEventListener('pointerenter', () => (this.hoverT = 1)); this.lanternBtn.addEventListener('pointerleave', () => (this.hoverT = 0));
    this.skipBtn = button('Skip intro', 'ink', () => { if (this.phase === 'intro') this.t0 = this.now - T_DESK + .01; });
    addEventListener('keydown', (e) => { if (this.phase === 'house' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.lanternBtn.click(); } });
    // choosing the envelope
    this.envBtn = {};
    for (const [kind, label] of [['santa', 'Write to Santa'], ['friend', 'Write to a friend']]) {
      const b = button(label, 'hit', () => this.pick(kind)); b.addEventListener('pointerenter', () => (this.hov = kind)); b.addEventListener('pointerleave', () => (this.hov = null)); b.addEventListener('focus', () => (this.hov = kind)); b.addEventListener('blur', () => (this.hov = null)); this.envBtn[kind] = b; }
    // typing: a hidden field takes the keys; tapping the typewriter focuses it
    this.field = inputField((v) => this.typed(v), (e) => this.key(e));
    this.paperBtn = button('Type your letter', 'hit', () => this.field.focus());
    this.sendBtn = button('Send it off', 'hit', () => this.next());
    const vv = window.visualViewport; this.maxH = innerHeight;
    const kb = () => { this.maxH = Math.max(this.maxH, innerHeight); stage.kb = !!vv && matchMedia('(pointer: coarse)').matches && vv.height < this.maxH * .75; };
    vv?.addEventListener('resize', kb); addEventListener('resize', kb);
  },
  pick(kind) {
    if (this.phase !== 'choose') return; letter.to = kind; letter.toName = ''; letter.fromName = ''; letter.body = ''; letter.step = kind === 'friend' ? 'to' : 'body';
    this.field.value = ''; this.field.maxLength = kind === 'friend' ? MAX_NAME : MAX_BODY; this.field.focus({ preventScroll: true }); this.go('pick');
    if (TW) for (let i = 0; i < 11; i++) setTimeout(() => TW.hit('DEAR SANTA,'[i], this.now), 900 + i * 45);
    this.onPick?.(kind);
  },
  typed(v) {
    const k = { to: 'toName', body: 'body', from: 'fromName' }[letter.step]; if (!k) return;
    const prev = letter[k]; v = v.slice(0, k === 'body' ? MAX_BODY : MAX_NAME); if (k !== 'body') v = v.replace(/\n/g, '');
    letter[k] = v; if (TW && v.length > prev.length) TW.hit(v[v.length - 1], this.now); this.onKey?.(v.length > prev.length ? v[v.length - 1] : '\b');
  },
  key(e) {
    if (e.key !== 'Enter') return;
    if (letter.step === 'to' || letter.step === 'from') { e.preventDefault(); this.next(); }
    else if (letter.step === 'body' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.next(); }
  },
  next() { // move the letter on: name -> body -> signature -> send
    if (this.phase !== 'type') return;
    if (letter.step === 'to') { if (!letter.toName.trim()) return this.field.focus(); letter.toName = letter.toName.trim(); letter.step = 'body'; this.field.value = letter.body; this.field.maxLength = MAX_BODY; }
    else if (letter.step === 'body') { if (!letter.body.trim()) return this.field.focus(); letter.step = 'from'; this.field.value = letter.fromName; this.field.maxLength = MAX_NAME; }
    else if (letter.step === 'from') { if (!letter.fromName.trim()) return this.field.focus(); letter.fromName = letter.fromName.trim(); letter.step = 'done'; this.field.blur(); this.startSend(); return; }
    this.onReturn?.(); this.field.focus();
  },
  overlay(T) {
    if (this.wantSnap) { this.wantSnap = false; this.snap ||= document.createElement('canvas'); this.snap.width = stage.W; this.snap.height = stage.H; this.snap.getContext('2d').drawImage(stage.cv, 0, 0); this.snapT = T; }
    this.hover += ((this.hoverT || 0) - this.hover) * .15;
    const house = this.phase === 'house';
    this.lanternBtn.hidden = !house; if (house) { const p = toScreen(LANTERN.x + 50, LANTERN.y, 1.25); place(this.lanternBtn, p.x, p.y, Math.max(90, 200 * p.s * 1000 / 1000), Math.max(110, 260 * p.s)); }
    const lt = T - this.t0; this.skipBtn.hidden = !(this.phase === 'intro' && lt > 1 && lt < T_DESK - 1.5);
    for (const kind of ['santa', 'friend']) { const b = this.envBtn[kind]; b.hidden = this.phase !== 'choose'; if (!b.hidden) { const p = toScreen(ENV[kind].x, ENV[kind].y); place(b, p.x, p.y, 280 * p.s, 200 * p.s); } }
    this.paperBtn.hidden = this.phase !== 'type'; if (!this.paperBtn.hidden) { const p = toScreen(TYPE_AT.x, TYPE_AT.y - 150); place(this.paperBtn, p.x, p.y, 560 * p.s, 600 * p.s); }
    const r = this.plaqueRect; this.sendBtn.hidden = !r; if (r) { const c = stage.cv.getBoundingClientRect(), k = c.width / stage.W; place(this.sendBtn, c.left + (r.x + r.w / 2) * k, c.top + (r.y + r.h / 2) * k, r.w * k, r.h * k); this.sendBtn.setAttribute('aria-label', letter.step === 'to' ? 'Next' : 'Send it off'); }
  },
  go(phase, dissolve) { this.phase = phase; this.t0 = this.now; if (dissolve) this.wantSnap = true; },
  dissolve(T) { // fade the last frame of the old shot over the new one
    const a = this.snap && this.snapT !== undefined ? 1 - seg(T - this.snapT, 0, .8) : 0; if (a <= 0) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = sio(a); ctx.drawImage(this.snap, 0, 0, stage.W, stage.H); ctx.restore();
  },
  startSend() { // carriage return and bell, then the sheet comes out
    updateSheet(this.now, ''); TW.paper(() => {}, TW._r.bottom, 0); clearSparks(); this.go('send'); this.onSend?.();
  },
  seek(phase, t, q) {
    this.phase = phase; this.t0 = 0; if (!q) return;
    if (q.has('to')) { letter.to = q.get('to'); letter.toName = q.get('name') || ''; letter.body = q.get('body') || ''; letter.fromName = q.get('from') || ''; letter.step = q.get('step') || 'body'; }
    if (phase === 'flight') { this.t0 = 0; return; }
    if (phase === 'arrive') { this.t0 = 0; letter.step = 'done'; updateSheet(0, ''); return; }
    if (phase === 'send') { this.t0 = 0; letter.step = 'done'; updateSheet(0, ''); TW.paper(() => {}, TW._r.bottom, 0); TW.settle(); this.camNow = t < SEND.FLY[0] ? framings.fold() : framings.roomWin(); if (t < 1) this.camNow = framings.type(); return; }
    if (phase !== 'house' && phase !== 'intro') { this.t0 = -5; this.camNow = (phase === 'choose' || phase === 'pick' ? framings.choose : framings.type)(); }
  },
  get tw() { return TW; },
  frame(T, dt = 0) {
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
    if (this.phase === 'flight') {
      if (lt < FLY.OUT && lt + dt * 1.01 >= FLY.OUT) this.wantSnap = true;
      drawFlight(T, Math.min(lt, FLY.END), letter.to, dt); this.dissolve(T); this.plaqueRect = null;
      if (lt > FLY.END) { this.go('arrive', true); clearSparks(); }
      return { vig: .3, bloom: .45 };
    }
    if (this.phase === 'arrive') {
      const U = Math.max(TW._r.bottom + 60, 1100), τ = Math.min(lt, WS.END + 30);
      if (letter.to === 'santa') {
        const v = workshopView(τ, U, TW.PW, vhOf); cam.base = v.from || v; cam.sway = .5; cam.cur = v.from ? mixView(v.from, v, v.mix) : v;
        drawWorkshop(T, τ, TW.paperCanvas, U, dt);
      }
      this.dissolve(T); this.plaqueRect = null;
      return { vig: .3, bloom: .5 };
    }
    // inside the room
    if (this.phase === 'intro' && lt >= T_DESK) { this.go('choose'); }
    const it = this.phase === 'intro' ? lt : 99, pl = T - this.t0;
    const R0 = framings.room(); cam.base = R0; cam.sway = .6;
    if (this.phase === 'intro') { if (it < T_REST) cam.cur = mixView(framings.roomWin(), R0, sio(seg(it, T_SWAP, T_REST))); else cam.cur = mixView(R0, framings.desk(), sio(seg(it, T_REST + .4, T_DESK))); }
    else {
      const goal = this.phase === 'choose' || this.phase === 'pick' ? framings.choose() : this.phase === 'send' ? (pl < .8 ? framings.type() : pl < SEND.FLY[0] + .2 ? framings.fold() : framings.roomWin()) : framings.type();
      this.camNow ||= { ...cam.cur }; this.camNow = mixView(this.camNow, goal, this.phase === 'send' ? .035 : .05); cam.cur = this.camNow;
    }
    if (this.phase === 'intro') this.camNow = null;
    // what the paper says
    if (TW && this.phase !== 'send') {
      if (this.phase === 'choose') { letter.step = 'choose'; letter.n = Math.floor(seg(pl, .3, 1.5) * PROMPT.length); const n0 = this._n || 0; if (letter.n > n0) TW.hit(PROMPT[letter.n - 1], T); this._n = letter.n; }
      if (this.phase === 'intro' && it > T_REST) { letter.step = 'choose'; letter.n = 0; }
      if (letter.step === 'choose') { letter.prompt = PROMPT; }
      const hint = this.phase === 'type' ? { to: "type your friend's name, then press Enter", body: letter.body ? '' : 'type your letter here…', from: 'sign your name, then press Enter' }[letter.step] : '';
      updateSheet(T, hint);
    }
    drawRoom(T, { candles: it > 50 ? 1 : seg(it, 10, 11.6), lights: it > 50 ? 1 : seg(it, 10.8, 13) }, () => typewriter(T));
    // the two envelopes
    if (this.phase === 'choose' || this.phase === 'pick' || this.phase === 'type') layerAt(1, () => {
      const inA = eo(seg(this.phase === 'choose' ? pl : 9, .2, 1.1));
      for (const kind of ['santa', 'friend']) {
        const e = ENV[kind], chosen = letter.to === kind && this.phase !== 'choose', p = this.phase === 'pick' ? eio(seg(pl, 0, .9)) : this.phase === 'type' ? 1 : 0;
        let x = e.x, y = e.y + (1 - inA) * 260, w = 270, r = kind === 'santa' ? -.06 : .05, lift = this.phase === 'choose' ? (this.hov === kind ? 1 : 0) : 0, a = 1;
        if (chosen) { x = e.x + (ENV.rest.x - e.x) * p; y = e.y + (ENV.rest.y - e.y) * p - Math.sin(p * Math.PI) * 60; w = 270 - 100 * p; r = r + (.2 - r) * p; }
        else if (p > 0) { y += p * 420; a = 1 - p; }
        if (a <= 0) continue; ctx.save(); ctx.globalAlpha = a;
        envelopeFront(x, y, w, r, kind, { lift: this._lift?.[kind] || 0, glow: this._lift?.[kind] || 0 }); ctx.restore();
        this._lift ||= {}; this._lift[kind] = (this._lift[kind] || 0) + ((lift) - (this._lift[kind] || 0)) * .2;
      }
    });
    if (this.phase === 'send') {
      TW.showPaper(pl < SEND.RISE0);
      layerAt(1, () => drawSend(pl, TW.paperCanvas, Math.max(TW._r.bottom + 60, 1100), TW.scroll, letter.to, { ...ENV.rest, w: 170, r: .2 }, dt));
      if (pl > SEND.END) { this.go('flight', true); clearSparks(); }
    }
    // paint the flight ahead of time while the visitor types, a little at a time
    if ((this.phase === 'type' || this.phase === 'send') && pl > 1.5 && letter.to) {
      if (this.warmFor !== letter.to) { this.warmFor = letter.to; const k = letter.to; this.warm = (function* () { yield* warmFlight(k); if (k === 'santa') yield* warmWorkshop(); })(); this.warmT = 0; }
      if (this.warm && T - this.warmT > .4) { this.warmT = T; if (this.warm.next().done) this.warm = null; }
    }
    if (this.phase === 'pick' && pl > 1) { this.go('type'); }
    if (this.phase === 'type') {
      const left = letter.step === 'body' ? `${MAX_BODY - letter.body.length} letters left` : letter.step === 'to' ? 'first, their name' : 'then press Enter';
      this.plaqueRect = plaque(T, letter.step === 'from' ? 'Send it off' : letter.step === 'to' ? 'Next' : 'Send it off', left, eo(seg(pl, .3, 1)));
    } else this.plaqueRect = null;
    return { vig: .26, bloom: .42 };
  },
};
