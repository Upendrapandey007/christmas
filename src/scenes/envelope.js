// The envelope, drawn crisp (ink + flat colour + a little paper texture) so it can move and fold every frame.
import { ctx, TAU, clamp } from '../engine/core.js';
import { rgba, mix } from '../engine/paint.js';
import { ink, line, dot, glow, text } from '../engine/draw.js';

const PAPER = '#EFE3C6', SHADE = '#D9C8A2', EDGE = '#7A5A3A';
/** front of the envelope (address side). kind 'santa' | 'friend'. (x, y) centre, w width, r rotation */
export function envelopeFront(x, y, w, r, kind, o = {}) {
  const h = w * .62; ctx.save(); ctx.translate(x, y); ctx.rotate(r); const s = w / 300; ctx.scale(s, s);
  if (o.shadow !== 0) { ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = rgba('#1A0C06', .45 * (o.shadow ?? 1)); ctx.fillRect(-146 + (o.lift || 0) * 10, -86 + 14 + (o.lift || 0) * 26, 296, 186); ctx.restore(); }
  ctx.translate(0, -(o.lift || 0) * 18);
  ink('M-150,-93 H150 V93 H-150Z', PAPER, 3, EDGE);
  const g = ctx.createLinearGradient(-150, -93, 150, 93); g.addColorStop(0, 'rgba(255,250,235,.35)'); g.addColorStop(1, 'rgba(120,90,50,.18)'); ctx.fillStyle = g; ctx.fillRect(-150, -93, 300, 186);
  // faint back-flap lines showing through
  line('M-150,-93 L0,8 L150,-93', rgba(EDGE, .18), 2);
  // stamp
  ctx.save(); ctx.translate(104, -50);
  const sc = kind === 'santa' ? '#A8322A' : '#2F6A48';
  ink('M-30,-36 H30 V36 H-30Z', '#F6EEDA', 0); for (let i = -30; i <= 30; i += 7.5) for (const [px, py] of [[i, -36], [i, 36], [-30, i * 1.2], [30, i * 1.2]]) dot(px, py, 2.6, PAPER);
  ink('M-24,-30 H24 V30 H-24Z', sc, 1.5, mix(sc, '#000000', .4));
  if (kind === 'santa') { ink('M0,-16 l4,9 l10,1 l-8,6 l3,10 l-9,-6 l-9,6 l3,-10 l-8,-6 l10,-1Z', '#F6E2A0', 1, '#6A1A14'); text('NORTH POLE', 0, 20, 8.5, { face: 'fellsc', color: '#F6E2A0' }); }
  else { ink('M0,12 C-22,-4 -14,-22 0,-10 C14,-22 22,-4 0,12Z', '#D8483C', 1.2, '#6A1A14'); text('WITH LOVE', 0, 22, 8.5, { face: 'fellsc', color: '#F6E2A0' }); }
  ctx.restore();
  // postmark rings
  ctx.save(); ctx.globalAlpha = .45; ctx.strokeStyle = '#3A2A3A'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(62, -42, 24, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(62, -42, 17, 0, TAU); ctx.stroke();
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(84, -54 + k * 8); ctx.bezierCurveTo(100, -60 + k * 8, 114, -48 + k * 8, 136, -54 + k * 8); ctx.stroke(); } ctx.restore();
  // address, hand-lettered
  const a = o.address || (kind === 'santa' ? ['Santa Claus', 'The Workshop, North Pole'] : ['A friend', 'wherever they are']);
  text(a[0], -14, 26, 30, { face: 'fellit', color: '#3A2620' }); text(a[1], -14, 58, 17, { face: 'fellit', color: rgba('#3A2620', .75) });
  line('M-110,72 H90', rgba('#3A2620', .2), 1.2);
  if (o.glow) { ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = rgba('#FFD890', .5 * o.glow); ctx.lineWidth = 8; ctx.strokeRect(-152, -95, 304, 190); }
  ctx.restore();
}

/** back of the envelope with its flap; open 0 = sealed shut, 1 = flap fully open (folded up behind) */
export function envelopeBack(x, y, w, r, o = {}) {
  const s = w / 300; ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s);
  const open = clamp(o.open ?? 0);
  // flap folded up (drawn behind the body when open)
  if (open > .5) { const k = (open - .5) * 2; ink(`M-150,-93 L0,${-93 - 120 * k} L150,-93Z`, SHADE, 3, EDGE); }
  ink('M-150,-93 H150 V93 H-150Z', SHADE, 3, EDGE);
  // the letter inside, if any
  if (o.inside) o.inside();
  // side and bottom flaps
  ink('M-150,-93 L-20,6 L-150,93Z', mix(PAPER, SHADE, .3), 2.5, EDGE); ink('M150,-93 L20,6 L150,93Z', mix(PAPER, SHADE, .4), 2.5, EDGE);
  ink('M-150,93 L0,-6 L150,93Z', PAPER, 2.5, EDGE);
  // top flap closing down
  if (open <= .5) { const k = 1 - open * 2; ink(`M-150,-93 L0,${-93 + 118 * k} L150,-93Z`, mix(PAPER, '#FFFFFF', .15), 3, EDGE); }
  if (o.seal) { const sk = clamp(o.seal); ctx.save(); ctx.translate(0, 22); ctx.scale(sk, sk);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; dot(Math.cos(a) * 26, Math.sin(a) * 26, 9, '#8E1E1A'); }
    dot(0, 0, 30, '#A8261F'); dot(-6, -7, 14, rgba('#E26050', .5)); ink('M0,-14 l4,9 l10,1 l-8,6 l3,10 l-9,-6 l-9,6 l3,-10 l-8,-6 l10,-1Z', '#7A1612', 0); ctx.restore(); }
  ctx.restore();
}
