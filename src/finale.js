// The end of the story: a painted card with wax-seal buttons (save the postcard, copy the magic link, write another),
// the postcard itself, and the magic link that carries a friend's letter in the address (nothing is stored anywhere).
import { ctx, clamp, seg, eo } from './engine/core.js';
import { stage } from './engine/stage.js';
import { text } from './engine/draw.js';
import { letter, MAX_BODY, MAX_NAME } from './letter.js';
import { stampCanvas } from './scenes/workshop.js';

// ---------- magic link ----------
const b64u = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
export function magicLink(L = letter) {
  const data = b64u(JSON.stringify({ n: L.toName, b: L.body, f: L.fromName }));
  return `${location.origin}${location.pathname}#letter=${data}`;
}
/** the letter packed into this page's address, if any (cleaned and capped, since anyone can make such a link) */
export function readLink() {
  const m = /[#&]letter=([A-Za-z0-9_-]+)/.exec(location.hash); if (!m) return null;
  try { const o = JSON.parse(unb64u(m[1])), str = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000B-\u001F]/g, '').slice(0, n);
    const r = { toName: str(o.n, MAX_NAME), body: str(o.b, MAX_BODY), fromName: str(o.f, MAX_NAME) }; return r.body ? r : null; } catch { return null; }
}

// ---------- the postcard ----------
function wrap(g, s, max) { const out = []; for (const para of s.split('\n')) { let ln = ''; for (const w of para.split(' ')) { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > max && ln) { out.push(ln); ln = w; } else ln = t; } out.push(ln); } return out; }
/** a 1600 x 1000 postcard: the painted scene on the left, the letter on the right, stamped and addressed */
export function makePostcard(scene, kind, L = letter) {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1000; const g = c.getContext('2d');
  g.fillStyle = '#EFE3C6'; g.fillRect(0, 0, 1600, 1000);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(150,120,80,${r() * .05})`; g.fillRect(r() * 1600, r() * 1000, 2 + r() * 50, 2 + r() * 4); }
  // the picture, cropped to fill its frame
  const px = 50, py = 50, pw = 760, ph = 900, k = Math.max(pw / scene.width, ph / scene.height), sw = pw / k, sh = ph / k;
  g.save(); g.shadowColor = 'rgba(40,20,6,.35)'; g.shadowBlur = 18; g.fillStyle = '#FFFFFF'; g.fillRect(px - 12, py - 12, pw + 24, ph + 24); g.restore();
  g.drawImage(scene, (scene.width - sw) / 2, (scene.height - sh) / 2, sw, sh, px, py, pw, ph);
  // divider, stamp, postmark
  g.strokeStyle = 'rgba(122,90,58,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(880, 90); g.lineTo(880, 910); g.stroke();
  g.save(); g.translate(1470, 140); g.fillStyle = '#F6EEDA'; g.fillRect(-62, -76, 124, 152); g.fillStyle = kind === 'santa' ? '#A8322A' : '#2F6A48'; g.fillRect(-50, -64, 100, 128);
  g.fillStyle = '#F6E2A0'; g.font = '64px Fell'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind === 'santa' ? '★' : '♥', 0, -8); g.font = '13px FellSC'; g.fillText(kind === 'santa' ? 'NORTH POLE' : 'WITH LOVE', 0, 46); g.restore();
  g.strokeStyle = 'rgba(58,42,58,.45)'; g.lineWidth = 3; for (const rr of [46, 34]) { g.beginPath(); g.arc(1320, 130, rr, 0, 7); g.stroke(); }
  // the letter
  const who = kind === 'santa' ? 'Dear Santa,' : `Dear ${L.toName || 'friend'},`;
  g.fillStyle = '#2A1E1A'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let size = 30, lines; for (;;) { g.font = `${size}px Elite`; lines = wrap(g, L.body.replace(/^\s*dear santa,?\s*/i, ''), 620); if (lines.length * size * 1.45 < 560 || size <= 18) break; size -= 2; }
  g.font = '34px Elite'; g.fillText(who, 920, 280); g.font = `${size}px Elite`; lines.forEach((ln, i) => g.fillText(ln, 920, 340 + i * size * 1.45));
  const yEnd = 340 + lines.length * size * 1.45 + 30; g.font = '30px FellIt'; g.fillText('With love,', 920, Math.min(yEnd, 860)); g.font = '40px FellIt'; g.fillText(L.fromName || '', 920, Math.min(yEnd + 46, 906));
  if (kind === 'santa') stampOn(g, 1380, 820);
  g.font = '24px FellIt'; g.fillStyle = 'rgba(58,38,30,.7)'; g.textAlign = 'right'; g.fillText(location.host || 'the-christmas-letter', 1550, 960);
  g.textAlign = 'left'; g.fillText('The Christmas Letter', 50, 990);
  return c;
}
function stampOn(g, x, y) { g.save(); g.translate(x, y); g.rotate(-.12); g.globalAlpha = .92; g.drawImage(stampCanvas('DEC 24'), -160, -80, 320, 160); g.restore(); }

export async function savePostcard(canvas) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', .92)), name = 'christmas-letter-postcard.jpg';
  const file = new File([blob], name, { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [file], title: 'The Christmas Letter' }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return ''; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved';
}
export async function copyLink(url) {
  try { await navigator.clipboard.writeText(url); return 'copied'; } catch { const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); return 'copied'; }
}
export async function shareLink(url, name) {
  if (navigator.share) { try { await navigator.share({ title: 'A letter for ' + (name || 'you'), text: 'I wrote you a Christmas letter. Open it here:', url }); return 'shared'; } catch (e) { return ''; } }
  return copyLink(url);
}

// ---------- the painted end card ----------
/** draw the card (screen space). items: [{ label, id }]. Returns the seal rects so real buttons can sit on them. */
export function drawEndCard(T, a, title, sub, items, focus, side = false) { // side: card stands on the right half, beside a letter being read
  if (a <= 0) return []; const u = Math.min(stage.W, stage.H) / 1080, W = stage.W, H = stage.H, P = stage.portrait;
  const n = items.length, gap = (P ? 230 : 250) * u, cw = Math.min(side ? W * .42 : W - 60 * u, Math.max(n * gap + 80 * u, (P ? 900 : 1100) * u)), ch = 360 * u, x = side ? W * .55 + (W * .42 - Math.min(cw, W * .42)) / 2 : (W - cw) / 2, y = side ? (H - ch) / 2 : H - ch - 40 * u + (1 - eo(a)) * 120 * u;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30 * u; ctx.shadowOffsetY = 10 * u;
  const g = ctx.createLinearGradient(0, y, 0, y + ch); g.addColorStop(0, '#F4E8CC'); g.addColorStop(1, '#E2CEA2'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x + 20 * u, y); for (let i = 0; i <= 20; i++) ctx.lineTo(x + 20 * u + (cw - 40 * u) * i / 20, y + Math.sin(i * 2.3) * 3 * u); ctx.lineTo(x + cw, y + 30 * u); ctx.lineTo(x + cw - 8 * u, y + ch); ctx.lineTo(x + 6 * u, y + ch - 4 * u); ctx.lineTo(x, y + 26 * u); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(122,90,48,.55)'; ctx.lineWidth = 2.5 * u; ctx.stroke();
  const fit = (str, f, face) => { ctx.font = `${f}px ${face}`; const w = ctx.measureText(str).width; return Math.min(f, f * (cw - 70 * u) / w); };
  text(title, (x + cw / 2), y + 62 * u, fit(title, (P ? 46 : 48) * u, 'Fell'), { color: '#3A2412' });
  if (sub) text(sub, (x + cw / 2), y + 112 * u, fit(sub, 30 * u, 'FellIt'), { face: 'fellit', color: 'rgba(58,36,18,.8)' });
  const rects = []; const x0 = (x + cw / 2) - (n - 1) * gap / 2, sy = y + 228 * u;
  items.forEach((it, i) => { const sx = x0 + i * gap, hov = focus === it.id, s = (hov ? 1.08 : 1) * (1 + .03 * Math.sin(T * 2.5 + i)), r = 62 * u * s;
    // a wax seal: wobbly rim, domed face, a little emblem
    ctx.save(); ctx.translate(sx, sy); ctx.fillStyle = it.color || '#9E2420';
    ctx.beginPath(); for (let k = 0; k <= 28; k++) { const ang = k / 28 * Math.PI * 2, rr = r * (1 + .07 * Math.sin(k * 3.7 + i)); ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } ctx.closePath(); ctx.fill();
    const dg = ctx.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r * .8); dg.addColorStop(0, 'rgba(255,170,150,.6)'); dg.addColorStop(1, 'rgba(0,0,0,.15)'); ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(0, 0, r * .78, 0, 7); ctx.fill();
    text(it.icon, 0, 3 * u, 50 * u * s, { color: 'rgba(255,226,190,.9)' }); ctx.restore();
    text(it.label, sx, sy + 98 * u, 28 * u, { face: 'fellit', color: '#3A2412' });
    rects.push({ id: it.id, x: sx, y: sy + 20 * u, w: gap * .92, h: 200 * u }); });
  ctx.restore(); return rects;
}

/** the brass bell in the top-left corner that turns the sound on and off */
export function drawBell(T, muted, hover) {
  const u = Math.min(stage.W, stage.H) / 1080, x = 70 * u, y = (stage.portrait ? 96 : 70) * u, s = u * (hover ? 1.1 : 1), sw = muted ? 0 : Math.sin(T * 3) * .12;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(x, y - 26 * s); ctx.rotate(sw); ctx.translate(0, 26 * s);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10 * u;
  const g = ctx.createLinearGradient(-30 * s, 0, 30 * s, 0); g.addColorStop(0, '#8A6626'); g.addColorStop(.45, '#F0D27A'); g.addColorStop(1, '#7A5418'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-30 * s, 22 * s); ctx.quadraticCurveTo(-26 * s, -28 * s, 0, -30 * s); ctx.quadraticCurveTo(26 * s, -28 * s, 30 * s, 22 * s); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#4A3008'; ctx.lineWidth = 2.5 * u; ctx.stroke(); ctx.fillStyle = '#B8903E'; ctx.fillRect(-34 * s, 20 * s, 68 * s, 7 * s); ctx.strokeRect(-34 * s, 20 * s, 68 * s, 7 * s);
  ctx.beginPath(); ctx.arc(0, 32 * s, 7 * s, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -34 * s, 6 * s, 0, 7); ctx.stroke();
  ctx.restore();
  if (muted) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = 'rgba(160,30,20,.9)'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 36 * u, y - 36 * u); ctx.lineTo(x + 36 * u, y + 36 * u); ctx.stroke(); ctx.restore(); }
  return { x, y, r: 50 * u };
}
