window.addEventListener("error", (e) => { document.body.dataset.err = (e.message || "") + " @" + (e.filename || "") + ":" + e.lineno; }); window.addEventListener("unhandledrejection", (e) => { document.body.dataset.err = String(e.reason && e.reason.stack || e.reason); });
// Boot: fonts, stage, painting engine, then hand over to the director.
import { initStage, stage, cam } from './engine/stage.js';
import { initPaint, post, useBaked, bakedKeys } from './engine/paint.js';
import { ctx } from './engine/core.js';
import { director } from './director.js';
import { readLink, drawBell } from './finale.js';
import { audio } from './audio.js';

const cv = document.getElementById('stage');
initStage(cv); initPaint();
await Promise.all(['Fell', 'FellIt', 'FellSC', 'Elite'].map((f) => document.fonts.load(`40px ${f}`)));
const params = new URLSearchParams(location.search);
await director.init(params);
// painted layers baked at build time: wait for the opening scenes, let the rest arrive in the background
if (!params.has('bake') && !params.has('fresh')) { try { const m = await (await fetch('./layers/manifest.json')).json(); await useBaked(m, './layers/', (k) => /^(house|room)\//.test(k) || (location.hash.includes('letter=') && k.startsWith('friend/'))); } catch {} }
if (params.has('bake')) { // build step: paint every layer and hand them over as images
  const { warmFlight } = await import('./scenes/flight.js'), { warmWorkshop } = await import('./scenes/workshop.js'), { warmFriend } = await import('./scenes/friend.js'), { drawRoom } = await import('./scenes/room3d.js');
  director.frame(0); director.seek('intro', 0); director.t0 = -9.6; director.frame(0); drawRoom(0, { candles: 1, lights: 1, open: 1 });
  for (const g of [warmFlight('santa'), warmFlight('friend'), warmWorkshop(), warmFriend()]) for (const _ of g);
  const out = {}; for (const { key, L } of bakedKeys()) { if (key.startsWith('frost/')) continue; out[key] = { url: L.c.toDataURL('image/webp', .86), meta: L.meta ?? null }; }
  const pre = document.createElement('pre'); pre.id = 'bake'; pre.hidden = true; pre.textContent = JSON.stringify(out); document.body.append(pre); document.title = 'baked';
}
// paint every layer up front, behind the loading line, so the story never stalls mid-scene
await new Promise((r) => setTimeout(r, 60));
// sound: starts on the first tap or key, follows the scenes, and answers the story's moments
director.sfx = audio;
const unlock = () => { audio.start(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
director.onPhase = (p) => audio.scene(p === 'pick' ? 'choose' : p);
director.onStart = () => { audio.start(); audio.chime(); };
director.onKey = (ch) => audio.key(ch);
director.onReturn = () => audio.carriage();
director.onPick = () => audio.paper(.4);
director.onOpen = () => audio.start();
director.onRoom = (what, v) => { if (what === 'window') audio.windowOpen(!!v); if (what === 'candle') v ? audio.sparkle(2) : audio.puff(); if (what === 'tree') audio.sparkle(7); };
const link = readLink();
if (link && !params.has('still')) { director.receive(link); director.frame(0); }
else if (!params.has('still')) { director.frame(0); director.seek('intro', 0); director.t0 = -9.6; director.frame(0); director.seek('house', 0); }
document.getElementById('loading').style.opacity = 0;

let last = performance.now(), T = 0, bellR = null, bellHover = false;
const bellBtn = document.createElement('button'); bellBtn.type = 'button'; bellBtn.className = 'hit top'; document.getElementById('ui').append(bellBtn);
const bellLabel = () => bellBtn.setAttribute('aria-label', audio.muted ? 'Turn sound on' : 'Turn sound off'); bellLabel();
bellBtn.addEventListener('click', () => { audio.start(); audio.mute(!audio.muted); bellLabel(); if (!audio.muted) audio.chime(); });
bellBtn.addEventListener('pointerenter', () => (bellHover = true)); bellBtn.addEventListener('pointerleave', () => (bellHover = false));
function frame(now, fixed) {
  const dt = fixed === undefined ? Math.min(.1, (now - last) / 1000) : 1 / 30; last = now; T = fixed ?? T + dt; cam.t = T;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#0A1028'; ctx.fillRect(0, 0, stage.W, stage.H);
  const fx = director.frame(T, dt);
  bellR = drawBell(T, audio.muted, bellHover);
  post(T, fx.vig ?? .26, fx.bloom ?? .38);
  if (bellR) { const r = cv.getBoundingClientRect(), k = r.width / stage.W; Object.assign(bellBtn.style, { left: r.left + (bellR.x - bellR.r) * k + 'px', top: r.top + (bellR.y - bellR.r) * k + 'px', width: bellR.r * 2 * k + 'px', height: bellR.r * 2 * k + 'px' }); }
  director.overlay?.(T);
}
// still frames for review: ?still=<seconds>&at=<state>
if (params.has('bench')) { const { warmFlight } = await import('./scenes/flight.js'); const { DABS } = await import('./engine/paint.js'); const out = ['house ' + DABS.n]; for (const k of ['santa', 'friend']) { const g = warmFlight(k); let t = DABS.n; while (!g.next().done) { out.push(DABS.n - t); t = DABS.n; } } document.body.dataset.err = 'bench ' + out.join(','); }
if (params.has('still')) {
  // review mode: render one moment and expose it as an image (used by the headless capture script)
  const t = +params.get('still'); director.seek(params.get('at') || 'house', t, params); frame(0, t); frame(0, t);
  const pre = document.createElement('pre'); pre.id = 'shot'; pre.textContent = (params.has('postcard') ? (await import('./finale.js')).makePostcard(cv, params.get('to') || 'santa') : cv).toDataURL('image/jpeg', .9); pre.hidden = true; document.body.append(pre); document.title = 'ready';
}
else if (!params.has('auto')) requestAnimationFrame(function loop(n) { frame(n); requestAnimationFrame(loop); });
// test drive: ?auto=santa|friend plays the whole story with scripted input and leaves snapshots (used by the capture script)
if (params.has('auto')) {
  const kind = params.get('auto'), shots = [], snap = (tag) => shots.push(tag + '|' + cv.toDataURL('image/jpeg', .7));
  let at = 0; const d = director, wait = async (s) => { for (let i = 0; i < s * 30; i++) { at += 1 / 30; frame(0, at); if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0)); } };
  (async () => {
    await wait(2); snap('house'); d.lanternBtn.click(); if (params.has('skip')) { await wait(3); d.skipBtn.click(); await wait(.3); snap('skipfade'); await wait(2); snap('desk'); } else { await wait(4.5); snap('push'); await wait(9); snap('desk'); }
    d.envBtn[kind].click(); await wait(2.5);
    const type = (s) => { for (const ch of s) { d.field.value += ch; d.field.dispatchEvent(new Event('input')); } };
    if (kind === 'friend') { type('Maya'); d.next(); }
    type('Thank you for the snowy walks and the cocoa. I hope your Christmas is warm and full of light.'); snap('typed'); d.next(); type('Sam'); d.next();
    await wait(5); snap('fold'); await wait(5); snap('wings'); await wait(5); snap('flight1'); await wait(6); snap('flight2'); await wait(7); snap('arrive1'); await wait(7); snap('arrive2'); await wait(5); snap('end');
    const pre = document.createElement('pre'); pre.id = 'auto'; pre.textContent = shots.join('\n'); pre.hidden = true; document.body.append(pre); document.title = 'done';
  })().catch((e) => (document.body.dataset.err = 'auto ' + e.stack));
}
