// The story's running order: which scene is on screen, its timeline, and the camera.
import { stage, setCam, cam, mixView, toStage, toScreen, layerAt, vhOf } from './engine/stage.js';
import { ctx, setCtx, clamp, seg, sio, eo, eio } from './engine/core.js';
import { layer, dab, R, ramp, kuw, rgba, mix } from './engine/paint.js';

import { drawHouse, drawCTA, drawTitle, WIN, LHEAD, LS } from './scenes/house.js';
import { drawRoom, TYPE_AT, ROOM_WIN, CANDLES, TREE, WINDOW_HIT, toScreen3, getTW } from './scenes/room3d.js';
import { letter, drawSheet, inputField, MAX_BODY, MAX_NAME } from './letter.js';
import { envelopeFront } from './scenes/envelope.js';
import { text, ink, glow, line } from './engine/draw.js';
import { drawSend, S as SEND, clearSparks } from './scenes/send.js';
import { drawFlight, warmFlight, F as FLY } from './scenes/flight.js';
import { drawWorkshop, warmWorkshop, workshopView, WS } from './scenes/workshop.js';
import { drawFriendWindow, warmFriend, friendView, readRect, FT } from './scenes/friend.js';
import { drawEndCard, makePostcard, savePostcard, magicLink, copyLink, shareLink, readLink } from './finale.js';

const P = () => stage.portrait;
const framings = {
  house: () => (P() ? (() => { const vw = clamp(2500 * stage.W / stage.H, 1180, 1480); return { cx: 1790, cy: Math.min(1400, 2200 - vw * stage.H / stage.W / 2), vw }; })() : { cx: 1800, cy: 1160, vw: 2900 }),
  window: () => (P() ? { cx: WIN.x, cy: WIN.y, vw: 300 } : { cx: WIN.x, cy: WIN.y, vw: 520 }),
  // tl = how far the 3D room camera looks down: level at the window, high over the desk to see the keys
  roomWin: () => (P() ? { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 60, vw: 560, tl: .04 } : { cx: ROOM_WIN.x, cy: ROOM_WIN.y + 60, vw: 1500, tl: .04 }),
  room: () => (P() ? { cx: 1200, cy: 900, vw: 1120, tl: .14 } : { cx: 1200, cy: 700, vw: 2500, tl: .12 }),
  // the desk shots keep the whole window, both candles and the envelopes in view whatever the screen's shape
  desk: () => (P() ? { cx: 1200, cy: 880, vw: Math.max(1000, 2000 * stage.W / stage.H), tl: .42 } : { cx: 1200, cy: 800, vw: Math.max(2750, 1600 * stage.W / stage.H), tl: .4 }),
  choose: () => (P() ? { cx: 1200, cy: 900, vw: Math.max(1000, 2000 * stage.W / stage.H), tl: .42 } : { cx: 1200, cy: 830, vw: Math.max(2750, 1600 * stage.W / stage.H), tl: .4 }),
  fold: () => (P() ? { cx: 1200, cy: 660, vw: 760, tl: .35 } : { cx: 1200, cy: 700, vw: 1900, tl: .32 }),
  type: () => (stage.kb ? { cx: 1200, cy: 900, vw: 560, tl: .55 } : P() ? { cx: 1200, cy: 960, vw: 660, tl: .55 } : { cx: 1200, cy: 900, vw: 2250, tl: .5 }),
};
// intro timeline (seconds after the lantern is tapped)
const T_PUSH = 1.4, T_OPEN = [2.4, 3.8], T_SWAP = 7.0, T_DESK = 11.6;
const eis = (p) => 1 - Math.cos(p * Math.PI / 2), eos = (p) => Math.sin(p * Math.PI / 2);

let TW = null;
const ENV = { santa: { x: 1050, y: 1405 }, friend: { x: 1350, y: 1405 }, rest: { x: 1470, y: 1452 }, w: 270 };
// on wide screens the envelopes stand either side of the typewriter, clear of the hint ribbon; on phones they sit in front of it
const placeEnv = () => { const P = stage.portrait; ENV.w = P ? 270 : 340; Object.assign(ENV.santa, P ? { x: 1050, y: 1405 } : { x: 750, y: 1300 }); Object.assign(ENV.friend, P ? { x: 1350, y: 1405 } : { x: 1650, y: 1300 }); };
const PROMPT = 'Who is it for?';
let sheetKey = '';
function updateSheet(T, prompt) {
  const k = JSON.stringify([letter, prompt]); if (k === sheetKey) return; sheetKey = k;
  TW.paper((g) => { const r = drawSheet(g, TW.PW, TW.PH, letter, prompt); TW._r = r; }, 0, 0); TW.paper(() => {}, TW._r.bottom, TW._r.fx);
}
function plaque(T, label, sub, on, st = {}) { // brass plate in the top-right corner, in screen space; st: hover, press (0..1), ready, flash (0..1)
  const u = Math.min(stage.W, stage.H) / 1080, w = 320 * u, h = 118 * u, x0 = stage.W - w - 34 * u, y0 = 34 * u + (stage.portrait ? 30 * u : 0);
  const hv = st.hover || 0, pr = st.press || 0, k = 1 + .04 * hv - .05 * pr, dim = st.ready === false ? .55 : 1;
  const x = x0 + w / 2 - w * k / 2, y = y0 + h / 2 - h * k / 2 + 4 * u * pr - 3 * u * hv, W2 = w * k, H2 = h * k;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = on;
  if (st.ready !== false) { const pulse = .5 + .5 * Math.sin(T * 3); glow(x + W2 / 2, y + H2 / 2, W2 * (.7 + .1 * pulse + .2 * hv), '#FFD27A', (.18 + .14 * pulse + .25 * hv + .6 * (st.flash || 0)) * on); }
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = (18 - 10 * pr) * u; ctx.shadowOffsetY = (6 - 4 * pr) * u;
  const g = ctx.createLinearGradient(x, y, x, y + H2); g.addColorStop(0, mix('#E8C878', '#FFE6A0', hv * .6)); g.addColorStop(.5, '#B8903E'); g.addColorStop(1, '#8A6626');
  ctx.globalAlpha = on * dim; ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, W2, H2, 16 * u); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#5A3E14'; ctx.lineWidth = 3 * u; ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.roundRect(x + 7 * u, y + 7 * u, W2 - 14 * u, H2 - 14 * u, 11 * u); ctx.stroke();
  for (const [sx, sy] of [[x + 16 * u, y + 16 * u], [x + W2 - 16 * u, y + 16 * u], [x + 16 * u, y + H2 - 16 * u], [x + W2 - 16 * u, y + H2 - 16 * u]]) { ctx.fillStyle = '#6A4A18'; ctx.beginPath(); ctx.arc(sx, sy, 4 * u, 0, 7); ctx.fill(); }
  text(label + '  ➜', x + W2 / 2, y + H2 * .42, 40 * u * k, { color: '#3A2608' }); text(sub, x + W2 / 2, y + H2 * .76, 21 * u * k, { face: 'fellit', color: 'rgba(58,38,8,.85)' });
  ctx.restore(); return { x: x0, y: y0, w, h };
}
function typewriter(t) { TW ||= getTW(); TW.update(t); } // the room renders it, in the same 3D scene

// ---------- real buttons laid over painted things ----------
const ui = document.getElementById('ui');
function button(label, cls, onClick) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.textContent = label; b.addEventListener('click', onClick); ui.append(b); return b; }
function place(b, x, y, w, h) { b.style.left = x - w / 2 + 'px'; b.style.top = y - h / 2 + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px'; }

export const director = {
  phase: 'house', t0: 0, now: 0, hover: 0, plHover: 0, plPress: 0,
  async init() {
    setCam(framings.house()); TW = getTW();
    this.lanternBtn = button('Light the lantern and begin', 'hit', () => { if (this.phase === 'house') { this.go('intro'); this.onStart?.(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.skipIntro(); } });
    this.lanternBtn.addEventListener('pointerenter', () => (this.hoverT = 1)); this.lanternBtn.addEventListener('pointerleave', () => (this.hoverT = 0));
    this.skipBtn = button('Skip intro', 'ink top', () => this.skipIntro());
    addEventListener('keydown', (e) => { if (this.phase === 'house' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.lanternBtn.click(); } });
    // choosing the envelope
    this.envBtn = {};
    for (const [kind, label] of [['santa', 'Write to Santa'], ['friend', 'Write to a friend']]) {
      const b = button(label, 'hit', () => this.pick(kind)); b.addEventListener('pointerenter', () => (this.hov = kind)); b.addEventListener('pointerleave', () => (this.hov = null)); b.addEventListener('focus', () => (this.hov = kind)); b.addEventListener('blur', () => (this.hov = null)); this.envBtn[kind] = b; }
    // typing: a hidden field takes the keys; tapping the typewriter focuses it
    this.field = inputField((v) => this.typed(v), (e) => this.key(e));
    this.paperBtn = button('Type your letter', 'hit', () => this.field.focus());
    this.sendBtn = button('Send it off', 'hit top', () => { const ok = this.stepReady(); if (ok) this.plFlash = this.now; else this.plNudge = this.now; this.next(); });
    this.sendBtn.addEventListener('pointerenter', () => (this.plHoverT = 1)); this.sendBtn.addEventListener('pointerleave', () => { this.plHoverT = 0; this.plPressT = 0; });
    this.sendBtn.addEventListener('pointerdown', () => (this.plPressT = 1)); this.sendBtn.addEventListener('pointerup', () => (this.plPressT = 0));
    this.winBtn = button('Open the window', 'hit obj', () => this.toggleWindow());
    this.endBtns = [0, 1, 2, 3].map((i) => { const b = button('', 'hit', () => { const r = this.endRects?.[i]; if (r) this.endAction(r.id); }); b.addEventListener('pointerenter', () => (this.endHover = this.endRects?.[i]?.id)); b.addEventListener('pointerleave', () => (this.endHover = null)); return b; });
    this.openBtn = button('Open the letter', 'hit', () => { if (this.envRect && this.openT0 == null) { this.openT0 = this.now; this.onOpen?.(); } });
    this.candleBtn = CANDLES.map((c, i) => button('Blow out the candle', 'hit obj', () => this.toggleCandle(i)));
    this.treeBtn = button('Light up the tree', 'hit obj', () => this.tapTree());
    const vv = window.visualViewport; this.maxH = innerHeight;
    const kb = () => { this.maxH = Math.max(this.maxH, innerHeight); stage.kb = !!vv && matchMedia('(pointer: coarse)').matches && vv.height < this.maxH * .75; };
    vv?.addEventListener('resize', kb); addEventListener('resize', kb);
  },
  pick(kind) {
    if (this.phase !== 'choose') return; letter.to = kind; letter.toName = ''; letter.fromName = ''; letter.body = ''; letter.step = kind === 'friend' ? 'to' : 'body';
    if (kind === 'friend' && this.replyTo) { letter.toName = this.replyTo; letter.step = 'body'; } this.replyTo = null;
    this.field.value = ''; this.field.maxLength = letter.step === 'to' ? MAX_NAME : MAX_BODY; this.field.focus({ preventScroll: true }); this.go('pick');
    if (TW) for (let i = 0; i < 11; i++) setTimeout(() => { TW.hit('DEAR SANTA,'[i], this.now); this.onKey?.('DEAR SANTA,'[i]); }, 900 + i * 45);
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
  stepReady() { return letter.step === 'to' ? !!letter.toName.trim() : letter.step === 'body' ? !!letter.body.trim() : letter.step === 'from' ? !!letter.fromName.trim() : false; },
  next() { // move the letter on: name -> body -> signature -> send
    if (this.phase !== 'type') return;
    if (letter.step === 'to') { if (!letter.toName.trim()) return this.field.focus(); letter.toName = letter.toName.trim(); letter.step = 'body'; this.field.value = letter.body; this.field.maxLength = MAX_BODY; }
    else if (letter.step === 'body') { if (!letter.body.trim()) return this.field.focus(); letter.step = 'from'; this.field.value = letter.fromName; this.field.maxLength = MAX_NAME; }
    else if (letter.step === 'from') { if (!letter.fromName.trim()) return this.field.focus(); letter.fromName = letter.fromName.trim(); letter.step = 'done'; this.field.blur(); this.startSend(); return; }
    this.onReturn?.(); this.field.focus();
  },
  overlay(T) {
    if (this.wantScene) { this.wantScene = false; const c = document.createElement('canvas'); c.width = stage.W; c.height = stage.H; c.getContext('2d').drawImage(stage.cv, 0, 0); this.sceneShot = c; }
    if (this.wantSnap) { this.wantSnap = false; this.snap ||= document.createElement('canvas'); this.snap.width = stage.W; this.snap.height = stage.H; this.snap.getContext('2d').drawImage(stage.cv, 0, 0); this.snapT = T; }
    this.hover += ((this.hoverT || 0) - this.hover) * .15;
    const house = this.phase === 'house';
    this.lanternBtn.hidden = !house; if (house) { const p = toScreen(LHEAD.x, LHEAD.y, 1.25); place(this.lanternBtn, p.x, p.y, Math.max(90, 200 * LS * p.s), Math.max(110, 260 * LS * p.s)); }
    const lt = T - this.t0; this.skipBtn.hidden = !(this.phase === 'intro' && lt > 1 && lt < T_DESK - 1.5);
    for (const kind of ['santa', 'friend']) { const b = this.envBtn[kind]; b.hidden = this.phase !== 'choose'; if (!b.hidden) { const p = toScreen(ENV[kind].x, ENV[kind].y); const k = ENV.w / 270; place(b, p.x, p.y, 280 * k * p.s, 200 * k * p.s); } }
    this.paperBtn.hidden = this.phase !== 'type'; if (!this.paperBtn.hidden) { const p = toScreen(TYPE_AT.x, TYPE_AT.y - 150); place(this.paperBtn, p.x, p.y, 560 * p.s, 600 * p.s); }
    const inRoom = ['choose', 'type'].includes(this.phase) || (this.phase === 'intro' && lt > T_SWAP + 1);
    const putW = (b, x, y, w, h, z = 0) => { const p = toScreen3(x, y, z); b.hidden = !inRoom; if (inRoom) place(b, p.x, p.y, w * p.s, h * p.s); };
    putW(this.winBtn, WINDOW_HIT.x, WINDOW_HIT.y - 60, WINDOW_HIT.w * .9, WINDOW_HIT.h * .7, WINDOW_HIT.z); this.winBtn.setAttribute('aria-label', this.room.openTo ? 'Close the window' : 'Open the window');
    CANDLES.forEach(([x, y, sc, z], i) => { putW(this.candleBtn[i], x, y - 20, 110 * sc, 150 * sc, z); this.candleBtn[i].setAttribute('aria-label', this.room.lit[i] ? 'Blow out the candle' : 'Light the candle'); });
    putW(this.treeBtn, TREE.x, TREE.y, TREE.w * .8, TREE.h * .8, TREE.z);
    const c0 = stage.cv.getBoundingClientRect(), kk = c0.width / stage.W;
    this.endBtns.forEach((b, i) => { const r = this.endRects?.[i]; b.hidden = !r; if (r) { place(b, c0.left + r.x * kk, c0.top + r.y * kk, r.w * kk, r.h * kk); b.setAttribute('aria-label', this.endItems()[i]?.label || ''); } });
    this.openBtn.hidden = !this.envRect; if (this.envRect) { const p = toScreen(this.envRect.x, this.envRect.y); place(this.openBtn, p.x, p.y, this.envRect.w * 1.3 * p.s, this.envRect.w * .9 * p.s); }
    const r = this.plaqueRect; this.sendBtn.hidden = !r; if (r) { const c = stage.cv.getBoundingClientRect(), k = c.width / stage.W; place(this.sendBtn, c.left + (r.x + r.w / 2) * k, c.top + (r.y + r.h / 2) * k, Math.max(r.w * k, 140), Math.max(r.h * k, 56)); this.sendBtn.setAttribute('aria-label', { to: 'Next', body: 'Sign the letter', from: 'Send it off' }[letter.step] || 'Send it off'); }
  },
  room: { open: 0, openTo: 0, candles: [1, 1, 1], lit: [1, 1, 1], snuffed: [], mode: 0, burst: undefined },
  roomState(T) { const r = this.room; r.open += (r.openTo - r.open) * .04; for (let i = 0; i < 3; i++) r.candles[i] += (r.lit[i] - r.candles[i]) * (r.lit[i] ? .08 : .35);
    return { candles: r.candles, snuffed: r.snuffed, open: r.open, lights: 1, mode: r.mode, burst: r.burst }; },
  toggleWindow() { this.room.openTo = this.room.openTo ? 0 : 1; this.onRoom?.('window', this.room.openTo); },
  toggleCandle(i) { const r = this.room; r.lit[i] = r.lit[i] ? 0 : 1; if (!r.lit[i]) r.snuffed[i] = this.now; this.onRoom?.('candle', r.lit[i]); },
  tapTree() { const r = this.room; r.mode = (r.mode + 1) % 3; r.burst = this.now; this.onRoom?.('tree', r.mode); },
  roomShot(T, view) { // the room drawn into a spare canvas from a given camera, for the view through the house window
    const c = (this.shotC ||= document.createElement('canvas')); if (c.width !== stage.W || c.height !== stage.H) { c.width = stage.W; c.height = stage.H; }
    const g = c.getContext('2d'), keep = { base: cam.base, cur: cam.cur, sway: cam.sway }, old = ctx;
    setCtx(g); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#2A140C'; g.fillRect(0, 0, c.width, c.height);
    cam.base = view; cam.cur = view; cam.sway = 0;
    try { letter.step = 'choose'; letter.n = 0; letter.prompt = PROMPT; updateSheet(T, ''); drawRoom(T, this.roomState(T), () => typewriter(T)); } finally { setCtx(old); Object.assign(cam, keep); }
    return c;
  },
  hints(T, pl) { // game-style nudges: where to tap, where to type
    const u = Math.min(stage.W, stage.H) / 1080, coarse = matchMedia('(pointer: coarse)').matches;
    if (this.phase === 'choose' && pl > 1.4) layerAt(1, () => { for (const kind of ['santa', 'friend']) { const e = ENV[kind], a = .5 + .5 * Math.sin(T * 3 + (kind === 'santa' ? 0 : Math.PI)); glow(e.x, e.y, 240, '#FFD890', .28 * a); } });
    if (this.phase === 'choose' && pl > 1.6) this.banner(T, coarse ? 'Tap an envelope to choose' : 'Click an envelope to choose', eo(seg(pl, 1.6, 2.4)), stage.portrait);
    if (this.phase !== 'type') { this.hintA = 0; return; }
    const k = { to: 'toName', body: 'body', from: 'fromName' }[letter.step], empty = k && !letter[k], focused = document.activeElement === this.field;
    const show = (coarse ? !stage.kb : true) && (empty || !focused) && pl > .8;
    this.hintA = this.still ? +show : (this.hintA || 0) + ((show ? 1 : 0) - (this.hintA || 0)) * .1; if (this.hintA < .01) return;
    const p = toStage(TYPE_AT.x, TYPE_AT.y + 60), w = Math.min(600 * p.s, stage.W * .94), h = Math.min(260 * p.s, w * .45), a = this.hintA * (.55 + .45 * Math.sin(T * 3.2));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.strokeStyle = '#FFE0A0'; ctx.lineWidth = 6 * u; ctx.shadowColor = '#FFB050'; ctx.shadowBlur = 30 * u;
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - h / 2, w, h, 40 * p.s); ctx.stroke(); ctx.restore();
    const msg = !focused && coarse ? 'Tap the typewriter to write' : { to: "Type your friend's name", body: 'Start typing your letter', from: 'Sign your name' }[letter.step];
    this.banner(T, msg, this.hintA, !stage.portrait); // on wide screens the ribbon sits at the top, clear of the keys
  },
  banner(T, msg, a, top) { // a painted ribbon of words near the bottom (or top) of the screen
    if (!msg || a <= 0) return; const u = Math.min(stage.W, stage.H) / 1080, W = stage.W, y = top ? (stage.portrait ? 150 : 90) * u : stage.H - (stage.kb ? 60 : 110) * u;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.font = `${44 * u}px FellIt`; const tw = ctx.measureText(msg).width + 90 * u, h = 76 * u, x = W / 2 - tw / 2;
    const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, '#F4E6C4'); g.addColorStop(1, '#DCC69A'); ctx.fillStyle = g; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 5 * u;
    ctx.beginPath(); ctx.moveTo(x, y - h / 2); ctx.lineTo(x + tw, y - h / 2); ctx.lineTo(x + tw - 18 * u, y); ctx.lineTo(x + tw, y + h / 2); ctx.lineTo(x, y + h / 2); ctx.lineTo(x + 18 * u, y); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#7A5A30'; ctx.lineWidth = 2.5 * u; ctx.stroke();
    text(msg, W / 2, y + 2 * u, 44 * u, { face: 'fellit', color: '#4A2E14' }); ctx.restore();
  },
  lift(e) { const a = sio(seg(e, 0, 1.4)); if (a > 0) cam.cur = { ...cam.cur, cy: cam.cur.cy + a * vhOf(cam.cur.vw) * .2 }; }, // make room for the end card
  endItems() {
    if (this.phase === 'receive') return [{ id: 'reply', label: 'Write one back', icon: '✎' }, { id: 'save', label: 'Save the postcard', icon: '✉' }];
    if (letter.to === 'santa') return [{ id: 'save', label: 'Save your postcard', icon: '✉' }, { id: 'again', label: 'Write another letter', icon: '✎', color: '#2F5A3A' }];
    return [{ id: 'link', label: 'Copy the magic link', icon: '❦' }, ...(navigator.share ? [{ id: 'share', label: 'Send it', icon: '➶', color: '#2F5A3A' }] : []), { id: 'save', label: 'Save the postcard', icon: '✉' }, { id: 'again', label: 'Write another', icon: '✎', color: '#5A4A1A' }];
  },
  endCard(T, e) {
    const a = e > 0 ? seg(e, 0, .9) : 0; if (e > -.3 && !this.sceneShot && !this.wantScene) this.wantScene = true;
    if (a > 0 && !this._chimed) { this._chimed = true; this.sfx?.chime(); }
    if (a <= 0) { this.endRects = []; return; }
    const title = this.phase === 'receive' ? `With love, from ${letter.fromName || 'a friend'}` : letter.to === 'santa' ? "Your letter is on Santa's board" : `Your letter is waiting on ${letter.toName || 'their'}'s windowsill`;
    const sub = this.phase === 'receive' ? 'Keep it, or write a letter back.' : letter.to === 'santa' ? 'Stamped and received at the North Pole.' : 'Send them the magic link so they can open it.';
    this.endRects = drawEndCard(T, a, title, sub, this.endItems(), this.endHover, this.phase === 'receive' && !stage.portrait);
    if (this.toast && T - this.toast.t < 2.4) this.banner(T, this.toast.msg, Math.min(1, (2.4 - (T - this.toast.t)) * 2), true);
  },
  async endAction(id) {
    const kind = this.phase === 'receive' ? 'friend' : letter.to, say = (msg) => msg && (this.toast = { msg, t: this.now });
    if (id === 'save') { const r = await savePostcard(makePostcard(this.sceneShot || stage.cv, kind)); say(r === 'saved' ? 'Postcard saved' : r === 'shared' ? 'Postcard shared' : ''); }
    if (id === 'link') say((await copyLink(magicLink())) && 'Magic link copied');
    if (id === 'share') say(await shareLink(magicLink(), letter.toName) === 'copied' ? 'Magic link copied' : '');
    if (id === 'again' || id === 'reply') this.restart(id === 'reply' ? letter.fromName : null);
    this.onEnd?.(id);
  },
  restart(replyTo) { // back to the desk for another letter, without the intro
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    this.replyTo = replyTo || null; this.openT0 = null; this._opened = false; this._chimed = false; this.sceneShot = null; this.endRects = []; clearSparks();
    letter.toName = ''; letter.fromName = ''; letter.body = ''; letter.step = 'choose'; this._n = 0; this.warmFor = null;
    TW.showPaper(true); TW.paper(() => {}, 0, 0); this.camNow = framings.desk(); this.go('choose', true);
  },
  receive(L) { // a friend opened a magic link: straight to their window
    letter.to = 'friend'; letter.toName = L.toName; letter.body = L.body; letter.fromName = L.fromName; letter.step = 'done'; updateSheet(0, ''); this.go('receive');
  },
  skipIntro() { if (this.phase === 'intro') { this.t0 = this.now - T_DESK + .01; this.snap ||= document.createElement('canvas'); this.snap.width = stage.W; this.snap.height = stage.H; this.snap.getContext('2d').drawImage(stage.cv, 0, 0); this.snapT = this.now; } },
  go(phase, dissolve) { this.phase = phase; this.t0 = this.now; this.cueAt = -1; if (dissolve) this.wantSnap = true; this.onPhase?.(phase); },
  cues(τ, list) { // fire sound cues as the scene's clock passes them
    const prev = this.cueAt ?? -1; this.cueAt = τ; if (!this.sfx || τ <= prev) return;
    for (const [at, fn] of list) if (prev < at && at <= τ) fn(this.sfx);
  },
  every(τ, from, to, step, fn) { const prev = this.cueEvery ?? -1; this.cueEvery = τ; if (!this.sfx || τ < from || τ > to) return; if (Math.floor((τ - from) / step) !== Math.floor((prev - from) / step)) fn(this.sfx); },
  dissolve(T) { // fade the last frame of the old shot over the new one
    const a = this.snap && this.snapT !== undefined ? 1 - seg(T - this.snapT, 0, .8) : 0; if (a <= 0) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = sio(a); ctx.drawImage(this.snap, 0, 0, stage.W, stage.H); ctx.restore();
  },
  startSend() { // carriage return and bell, then the sheet comes out
    updateSheet(this.now, ''); TW.paper(() => {}, TW._r.bottom, 0); clearSparks(); this.go('send'); this.onSend?.();
  },
  seek(phase, t, q) {
    this.phase = phase; this.t0 = 0; this.still = !!q?.has('still'); if (!q) return;
    if (q.has('open')) this.room.open = this.room.openTo = +q.get('open'); if (q.has('snuff')) { this.room.lit[1] = this.room.candles[1] = 0; this.room.snuffed[1] = t - +q.get('snuff'); } if (q.has('mode')) { this.room.mode = +q.get('mode'); this.room.burst = t - .5; }
    if (q.has('to')) { letter.to = q.get('to'); letter.toName = q.get('name') || ''; letter.body = q.get('body') || ''; letter.fromName = q.get('from') || ''; letter.step = q.get('step') || 'body'; }
    if (phase === 'flight') { this.t0 = 0; return; }
    if (phase === 'arrive' || phase === 'receive') { this.t0 = 0; letter.step = 'done'; updateSheet(0, ''); if (q.has('opened')) this.openT0 = t - +q.get('opened'); return; }
    if (phase === 'send') { this.t0 = 0; letter.step = 'done'; updateSheet(0, ''); TW.paper(() => {}, TW._r.bottom, 0); TW.settle(); this.camNow = t < SEND.FLY[0] ? framings.fold() : framings.roomWin(); if (t < 1) this.camNow = framings.type(); return; }
    if (phase !== 'house' && phase !== 'intro') { this.t0 = -5; this.camNow = (phase === 'choose' || phase === 'pick' ? framings.choose : framings.type)(); }
  },
  get tw() { return TW; },
  frame(T, dt = 0) {
    this.now = T; placeEnv(); const lt = T - this.t0;
    if (this.phase === 'house' || (this.phase === 'intro' && lt < T_SWAP)) {
      const it = this.phase === 'intro' ? lt : -1;
      const B = framings.house(); cam.base = B; cam.sway = it < 0 ? 1 : 1 - seg(it, T_PUSH, T_SWAP);
      // one unbroken move: zoom straight toward the gable window until its glass fills the screen
      const vwEnd = Math.min(WIN.w, WIN.h * stage.W / stage.H) * .985, p = it < 0 ? 0 : seg(it, T_PUSH, T_SWAP), vw = B.vw * Math.pow(vwEnd / B.vw, eis(p));
      const k = (vw - vwEnd) / (B.vw - vwEnd);
      cam.cur = { cx: WIN.x + (B.cx - WIN.x) * k, cy: WIN.y + (B.cy - WIN.y) * k, vw };
      const hs = {
        lit: it < 0 ? 0 : seg(it, .3, 1.3) * (it < 1.3 ? (.75 + .25 * Math.sin(it * 40)) : 1),
        lights: it < 0 ? eo(seg(T, .4, 2.4)) : 1,
        title: it < 0 ? eo(seg(T, .2, 2.2)) : 1 - seg(it, .3, 1.5),
        cta: it < 0 ? eo(seg(T, 1.2, 3)) : 1, lantern: it < 0 ? this.hover : 1, ctaOut: it < 0 ? 0 : seg(it, 0, .8),
        open: it < 0 ? 0 : eio(seg(it, ...T_OPEN)), insideA: it < 0 ? 0 : seg(it, T_OPEN[0] - .4, T_OPEN[1]),
      };
      if (hs.insideA > 0) { // render the room as it will look once we are inside, and show it through the glass
        const R0 = framings.room(), W = stage.W, H = stage.H, iw = WIN.w / WIN.h > W / H ? WIN.w : WIN.h * W / H, sEnd = iw / vwEnd;
        const view = { ...R0, vw: R0.vw * (1 + (sEnd - 1) * Math.pow(p, 3)) }, img = this.roomShot(T, view);
        hs.inside = (x, y, w, h) => { const cw = w / h > W / H ? w : h * W / H, ch = cw * H / W; ctx.drawImage(img, x + w / 2 - cw / 2, y + h / 2 - ch / 2, cw, ch); };
      }
      drawHouse(T, hs); drawCTA(T, hs); drawTitle(T, hs);
      return { vig: .16, bloom: .4 };
    }
    if (this.phase === 'flight') {
      if (lt < FLY.OUT && lt + dt * 1.01 >= FLY.OUT) this.wantSnap = true;
      drawFlight(T, Math.min(lt, FLY.END), letter.to, dt); this.dissolve(T); this.plaqueRect = null;
      this.cues(lt, [[.2, (a) => a.sparkle(6)], [FLY.OUT + .3, (a) => a.sparkle(4)]]); this.every(lt, 0, FLY.END, .5, (a) => a.flap());
      if (lt > FLY.END) { this.go('arrive', true); clearSparks(); }
      return { vig: .3, bloom: .45 };
    }
    if (this.phase === 'arrive' || this.phase === 'receive') {
      const U = Math.max(TW._r.bottom + TW.PW * .06, TW.PW * 1.07), τ = Math.min(lt, 120); let endAt;
      if (this.phase === 'arrive' && letter.to === 'santa') {
        const v = workshopView(τ, U, TW.PW, vhOf); cam.base = v.from || v; cam.sway = .5; cam.cur = v.from ? mixView(v.from, v, v.mix) : v; endAt = WS.END; this.lift(τ - endAt);
        drawWorkshop(T, τ, TW.paperCanvas, U, dt);
        this.cues(τ, [[.4, (a) => a.sparkle(5)], [WS.IN[1], (a) => a.thump(160, .3)], [WS.OPEN[0] + .1, (a) => { a.thump(220, .4); a.paper(.3); }], [WS.UNF[0], (a) => a.paper(.6)], [WS.LAUGH[0], (a) => a.thump(110, .25)], [WS.STAMP[0] + .5, (a) => a.thump(55, 1)], [WS.PIN[0], (a) => a.sparkle(6)], [WS.PIN[1], (a) => { a.thump(300, .25); a.chime(); }]]);
      } else {
        const recv = this.phase === 'receive', ot = this.openT0 != null ? T - this.openT0 : null, rr = readRect(U, TW.PW);
        const v = friendView(τ, recv, ot != null ? { t: ot, cy: rr.cy, vw: rr.vw } : null); cam.base = v.from; cam.sway = .5; cam.cur = mixView(v.from, v, v.mix); if (!recv) this.lift(τ - FT.END);
        if (recv && ot != null) { // once the reply card rises, step back so the whole letter sits above it
          const e = ot - (4.5 + letter.body.length / 30), k = sio(seg(e, -.4, 1.2));
          if (k > 0 && !stage.portrait) cam.cur = mixView(cam.cur, { ...cam.cur, cx: 1200 + cam.cur.vw * .24 }, k); // wide screens: the letter slides left, the card stands to its right
          else if (k > 0) { const vh0 = vhOf(cam.cur.vw), vh1 = Math.max(vh0, rr.h / .52), vw1 = vh1 * stage.W / stage.H, cy1 = rr.top - vh1 * .05 + vh1 / 2;
            cam.cur = mixView(cam.cur, { cx: cam.cur.cx, cy: cy1, vw: vw1 }, k); } }
        const ready = recv && ot == null && τ > FT.TURN[1];
        const r = drawFriendWindow(T, τ, { name: letter.toName, from: letter.fromName, src: TW.paperCanvas, U, openT: ot, dt, hint: ready });
        this.envRect = ready ? r.env : null;
        this.cues(τ, [[.4, (a) => a.sparkle(5)], [FT.IN[1], (a) => a.thump(180, .3)], [FT.TURN[0] + .3, (a) => a.sparkle(5)]]); if (ot != null && ot < .1 && !this._opened) { this._opened = true; this.sfx?.thump(220, .4); this.sfx?.paper(.8); setTimeout(() => this.sfx?.paper(.6), 1500); }
        if (recv && τ > .4 && ot == null) this.banner(T, ready ? 'Tap the envelope to open it' : `A letter has arrived for ${letter.toName || 'you'}`, eo(seg(τ, .4, 1.2)), true);
        endAt = recv ? (ot != null ? τ - ot + 4.5 + letter.body.length / 30 : 1e9) : FT.END;
      }
      this.dissolve(T); this.plaqueRect = null;
      this.endCard(T, τ - endAt);
      return { vig: .3, bloom: .5 };
    }
    // inside the room
    if (this.phase === 'intro' && lt >= T_DESK) { this.go('choose'); }
    const it = this.phase === 'intro' ? lt : 99, pl = T - this.t0;
    const R0 = framings.room(); cam.base = R0; cam.sway = .6;
    if (this.phase === 'intro') cam.cur = mixView(R0, framings.desk(), eos(seg(it, T_SWAP, T_DESK)));
    else {
      const goal = this.phase === 'choose' || this.phase === 'pick' ? framings.choose() : this.phase === 'send' ? (pl < .8 ? framings.type() : pl < SEND.FLY[0] + .2 ? framings.fold() : framings.roomWin()) : framings.type();
      this.camNow ||= { ...cam.cur }; this.camNow = mixView(this.camNow, goal, this.phase === 'send' ? .035 : .05); cam.cur = this.camNow;
    }
    if (this.phase === 'intro') this.camNow = null;
    // what the paper says
    if (TW && this.phase !== 'send') {
      if (this.phase === 'choose') { letter.step = 'choose'; letter.n = Math.floor(seg(pl, .3, 1.5) * PROMPT.length); const n0 = this._n || 0; if (letter.n > n0) { TW.hit(PROMPT[letter.n - 1], T); this.onKey?.(PROMPT[letter.n - 1]); } this._n = letter.n; }
      if (this.phase === 'intro' && it > T_DESK - 1) { letter.step = 'choose'; letter.n = 0; }
      if (letter.step === 'choose') { letter.prompt = PROMPT; }
      const hint = this.phase === 'type' ? { to: "type your friend's name, then press Enter", body: letter.body ? '' : 'type your letter here…', from: 'sign your name, then press Enter' }[letter.step] : '';
      updateSheet(T, hint);
    }
    drawRoom(T, this.roomState(T), () => typewriter(T));
    // the two envelopes
    if (this.phase === 'choose' || this.phase === 'pick' || this.phase === 'type') layerAt(1, () => {
      const inA = eo(seg(this.phase === 'choose' ? pl : 9, .2, 1.1));
      for (const kind of ['santa', 'friend']) {
        const e = ENV[kind], chosen = letter.to === kind && this.phase !== 'choose', p = this.phase === 'pick' ? eio(seg(pl, 0, .9)) : this.phase === 'type' ? 1 : 0;
        let x = e.x, y = e.y + (1 - inA) * 260, w = ENV.w, r = kind === 'santa' ? -.06 : .05, lift = this.phase === 'choose' ? (this.hov === kind ? 1 : 0) : 0, a = 1;
        if (chosen) { x = e.x + (ENV.rest.x - e.x) * p; y = e.y + (ENV.rest.y - e.y) * p - Math.sin(p * Math.PI) * 60; w = ENV.w - (ENV.w - 170) * p; r = r + (.2 - r) * p; }
        else if (p > 0) { y += p * 420; a = 1 - p; }
        if (a <= 0) continue; ctx.save(); ctx.globalAlpha = a;
        envelopeFront(x, y, w, r, kind, { lift: this._lift?.[kind] || 0, glow: this._lift?.[kind] || 0 }); ctx.restore();
        this._lift ||= {}; this._lift[kind] = (this._lift[kind] || 0) + ((lift) - (this._lift[kind] || 0)) * .2;
      }
    });
    if (this.phase === 'send') {
      TW.showPaper(pl < SEND.RISE0);
      layerAt(1, () => drawSend(pl, TW.paperCanvas, Math.max(TW._r.bottom + TW.PW * .06, TW.PW * 1.07), TW.scroll, letter.to, { ...ENV.rest, w: 170, r: .2 }, dt));
      this.cues(pl, [[.05, (a) => a.carriage()], [SEND.RISE0, (a) => a.paper(1)], [SEND.F1[0], (a) => a.paper(.6)], [SEND.F2[0], (a) => a.paper(.6)], [SEND.ENV[0], (a) => a.flap()], [SEND.IN[0], (a) => a.paper(.5)], [SEND.FLAP[0], (a) => a.paper(.3)],
        [SEND.SEAL[0] + .15, (a) => a.thump(70, .9)], [SEND.LIFT[0], (a) => a.sparkle(3)], [SEND.WING[0], (a) => { a.chime(); a.sparkle(6); }], [SEND.FLY[0] + 1.9, (a) => a.sparkle(8)]]);
      this.every(pl, SEND.WING[0] + .6, SEND.FLY[1], .42, (a) => a.flap());
      if (pl > SEND.END) { this.go('flight', true); clearSparks(); }
    }
    // paint the flight ahead of time while the visitor types, a little at a time
    if ((this.phase === 'type' || this.phase === 'send') && pl > 1.5 && letter.to) {
      if (this.warmFor !== letter.to) { this.warmFor = letter.to; const k = letter.to; this.warm = (function* () { yield* warmFlight(k); if (k === 'santa') yield* warmWorkshop(); else yield* warmFriend(); })(); this.warmT = 0; }
      if (this.warm && T - this.warmT > .4) { this.warmT = T; if (this.warm.next().done) this.warm = null; }
    }
    if (this.phase === 'pick' && pl > 1) { this.go('type'); }
    if (this.phase === 'type') {
      // the plate says what it will do next; it glows when it can, and reads dim with a reason when it cannot
      const ready = this.stepReady(), nudge = this.plNudge != null && T - this.plNudge < 1.6, coarse = matchMedia('(pointer: coarse)').matches;
      const label = { to: 'Next', body: 'Sign it', from: 'Send it off' }[letter.step] || 'Send it off';
      const sub = nudge ? { to: 'type their name first', body: 'write a few words first', from: 'sign your name first' }[letter.step]
        : letter.step === 'body' ? `${MAX_BODY - letter.body.length} letters left${coarse ? '' : ' · Ctrl+Enter'}` : coarse ? 'tap when ready' : 'or press Enter';
      this.plHover += ((this.plHoverT || 0) - (this.plHover || 0)) * .25; this.plPress += ((this.plPressT || 0) - (this.plPress || 0)) * .4;
      const shake = nudge ? Math.sin((T - this.plNudge) * 40) * (1 - (T - this.plNudge) / 1.6) * 6 : 0;
      ctx.save(); ctx.translate(shake, 0);
      this.plaqueRect = plaque(T, label, sub || '', eo(seg(pl, .3, 1)), { hover: this.plHover, press: this.plPress, ready, flash: this.plFlash != null ? Math.max(0, 1 - (T - this.plFlash) * 2) : 0 });
      ctx.restore();
    } else this.plaqueRect = null;
    this.hints(T, pl); if (this.phase === 'choose' || this.phase === 'intro') this.dissolve(T);
    return { vig: .26, bloom: .42 };
  },
};
