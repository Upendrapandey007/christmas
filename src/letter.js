// The letter itself: what the visitor types, how it is laid out on the sheet, and the hidden field that
// collects keystrokes (so phone keyboards, autocorrect, paste and backspace all work).
export const MAX_BODY = 600, MAX_NAME = 24, COLS = 21;
export const letter = { to: 'santa', toName: '', fromName: '', body: '', step: 'to' };

/** word-wrap text to COLS columns, keeping the visitor's own line breaks */
export function wrap(s, cols = COLS) {
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      if ((line + word).length <= cols) { line += word; continue; }
      if (line.trim()) out.push(line.replace(/\s+$/, '')); line = '';
      let w = word.replace(/^\s+/, ''); while (w.length > cols) { out.push(w.slice(0, cols)); w = w.slice(cols); } line = w;
    }
    out.push(line);
  }
  return out;
}
/** the lines that go on the paper, in order, and where the typing point is */
export function layout(L = letter) {
  const lines = [];
  if (L.step === 'choose') { const s = (L.prompt || '').slice(0, L.n ?? 99); return { lines: [s], row: 0, col: s.length }; }
  if (L.to === 'santa') lines.push('Dear Santa,', '');
  else lines.push('To: ' + L.toName + (L.step === 'to' ? '' : ''), ...(L.step === 'to' ? [] : ['', `Dear ${L.toName || 'friend'},`, '']));
  if (L.step !== 'to') lines.push(...wrap(L.body));
  if (L.step === 'from' || L.step === 'done') lines.push('', 'With love,', L.fromName);
  const last = lines[lines.length - 1] ?? '';
  return { lines, row: lines.length - 1, col: last.length };
}
export function drawSheet(g, PW, PH, L = letter, prompt) {
  // everything scales with the sheet: 21 columns of Special Elite (advance .623 em) between margins
  const X0 = PW * .06, CW = (PW - 2 * X0) / COLS, FS = CW / .623, LH = FS * 1.42, Y0 = FS * 2;
  g.fillStyle = '#F3EAD2'; g.fillRect(0, 0, PW, PH);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(150,120,80,${r() * .05})`; g.fillRect(r() * PW, r() * PH, 3 + r() * 50, 2 + r() * 4); }
  const { lines, row, col } = layout(L), F = L.step === 'choose' ? 1.1 : 1; // the opening question is short, so it is typed a touch larger
  g.font = `${FS * F}px Elite`; g.textBaseline = 'alphabetic';
  lines.forEach((ln, i) => { // ink varies a little per letter, like a real ribbon
    for (let k = 0; k < ln.length; k++) { const v = Math.sin(i * 31 + k * 7.7) * .5 + .5; g.fillStyle = `rgba(${34 + v * 10},${26 + v * 6},${24},${.84 + v * .16})`; g.fillText(ln[k], X0 + k * CW * F, Y0 * F + i * LH + (v - .5) * 2); }
  });
  // where the next letter lands
  const cx = X0 + col * CW * F, cy = Y0 * F + row * LH;
  if (L.step !== 'done') { g.fillStyle = 'rgba(160,40,30,.55)'; g.fillRect(cx, cy + FS * .2, CW * F - 4, FS * .1); }
  if (prompt) { g.font = `${FS * .62}px FellIt`; g.fillStyle = 'rgba(90,60,40,.65)'; g.fillText(prompt, X0, cy + LH * .95); }
  return { bottom: cy + LH * (L.step === 'done' ? 3.4 : 1.6), col, fx: (cx + CW * F / 2) / PW };
}

// ---------- the hidden field ----------
let field = null;
export function inputField(onChange, onEnter) {
  if (field) return field;
  field = document.createElement('textarea');
  Object.assign(field.style, { position: 'fixed', left: '0', bottom: '0', width: '1px', height: '1px', opacity: '0', border: '0', padding: '0', fontSize: '16px', resize: 'none' });
  field.setAttribute('aria-label', 'Your letter'); field.autocapitalize = 'sentences'; field.spellcheck = true;
  field.addEventListener('input', () => onChange(field.value));
  field.addEventListener('keydown', (e) => onEnter(e));
  document.body.append(field); return field;
}
