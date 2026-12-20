// Sound, all made in the browser: an original music-box waltz whose instruments come and go with the scenes,
// and small synthesized effects (typewriter keys, the bell, paper, wings, sparkles, wind, the stamp).
const NOTE = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n), base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * Math.pow(2, (base + (+m[3] + 1) * 12 - 69) / 12); };
// the tune: sixteen bars in 3/4, D major. Each bar: [chord tones, melody as [note, beats]]
const BARS = [
  [['D3', 'F#4', 'A4'], [['A4', 2], ['F#4', 1]]], [['B2', 'F#4', 'B4'], [['B4', 2], ['A4', 1]]], [['G2', 'G4', 'B4'], [['G4', 1], ['B4', 1], ['D5', 1]]], [['A2', 'E4', 'C#5'], [['C#5', 3]]],
  [['D3', 'F#4', 'A4'], [['D5', 2], ['A4', 1]]], [['F#2', 'F#4', 'A4'], [['C#5', 2], ['A4', 1]]], [['G2', 'G4', 'B4'], [['B4', 1], ['A4', 1], ['G4', 1]]], [['A2', 'E4', 'G4'], [['E4', 3]]],
  [['B2', 'F#4', 'B4'], [['F#4', 1], ['B4', 1], ['D5', 1]]], [['G2', 'G4', 'B4'], [['D5', 2], ['B4', 1]]], [['D3', 'F#4', 'A4'], [['A4', 1], ['F#4', 1], ['A4', 1]]], [['A2', 'E4', 'C#5'], [['E5', 3]]],
  [['G2', 'G4', 'B4'], [['D5', 1], ['B4', 1], ['G4', 1]]], [['A2', 'E4', 'C#5'], [['C#5', 1], ['E5', 1], ['C#5', 1]]], [['D3', 'F#4', 'A4'], [['D5', 3]]], [['D3', 'A3', 'F#4'], [['D4', 3]]],
];
const BEAT = 60 / 84;
// how loud each part is in each scene
const MIX = {
  house: { box: .55, pad: .35, piano: 0, strings: 0, bass: 0, wind: .25 },
  intro: { box: .5, pad: .3, piano: .45, strings: 0, bass: .3, wind: .12 },
  choose: { box: .3, pad: .25, piano: .4, strings: 0, bass: .25, wind: 0 },
  type: { box: .18, pad: .2, piano: .3, strings: 0, bass: .2, wind: 0 },
  send: { box: .45, pad: .3, piano: .35, strings: .45, bass: .3, wind: 0 },
  flight: { box: .55, pad: .2, piano: .4, strings: .6, bass: .45, wind: .3 },
  arrive: { box: .55, pad: .35, piano: .2, strings: .15, bass: .15, wind: .05 },
  receive: { box: .55, pad: .35, piano: .15, strings: 0, bass: .1, wind: .2 },
};

let A = null, master, music, sfx, verb, parts = {}, windGain, muted = false, nextT = 0, bar = 0, beat = 0, timer = 0;
function impulse(sec = 2.6) { const n = A.sampleRate * sec, b = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } return b; }
let noiseBuf; const noise = () => noiseBuf ||= (() => { const n = A.sampleRate * 2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function osc(type, f, t, dur, peak, dest, a = .005, detune = 0) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune; env(g, t, a, peak, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + a + dur + .05); return o; }

// ---------- instruments ----------
function musicBox(f, t, v = 1) { for (const [m, p, d] of [[1, .5, 1.6], [2.76, .12, .5], [5.4, .05, .25], [4, .06, .4]]) osc('sine', f * m, t, d, p * v, parts.box, .002); }
function piano(f, t, v = 1, d = 1.4) { const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(parts.piano); osc('triangle', f, t, d, .35 * v, lp, .004); osc('sine', f * 2, t, d * .5, .08 * v, lp, .004); }
function bass(f, t) { osc('sine', f, t, 1.2, .45, parts.bass, .01); osc('triangle', f, t, .5, .12, parts.bass, .01); }
function pad(fs, t, dur) { for (const f of fs) { const g = A.createGain(), lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .8); g.gain.linearRampToValueAtTime(0, t + dur + .6);
  for (const dt of [-7, 7]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + .7); } lp.connect(g).connect(parts.pad); } }
function strings(f, t, dur, v = 1) { const g = A.createGain(), lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09 * v, t + .25); g.gain.setValueAtTime(.09 * v, t + dur * .8); g.gain.linearRampToValueAtTime(0, t + dur + .3);
  for (const dt of [-9, 0, 9]) { const o = A.createOscillator(), vib = A.createOscillator(), vg = A.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; vib.frequency.value = 5.2; vg.gain.value = 4; vib.connect(vg).connect(o.detune); o.connect(lp); o.start(t); vib.start(t); o.stop(t + dur + .4); vib.stop(t + dur + .4); }
  lp.connect(g).connect(parts.strings); }

function schedule() { // keep about a quarter second of music queued
  while (nextT < A.currentTime + .25) {
    const [chord, mel] = BARS[bar], t = nextT;
    if (beat === 0) { bass(NOTE(chord[0]), t); pad(chord.slice(1).map((n) => NOTE(n) / 2), t, BEAT * 3); let at = 0; for (const [n, b] of mel) { musicBox(NOTE(n) * 2, t + at * BEAT, .9); strings(NOTE(n), t + at * BEAT, b * BEAT * .95, .9); at += b; } }
    else for (const n of chord.slice(1)) piano(NOTE(n), t, .55, .8);
    beat = (beat + 1) % 3; if (!beat) bar = (bar + 1) % BARS.length; nextT += BEAT;
  }
}

export const audio = {
  get ready() { return !!A; }, get muted() { return muted; },
  start() { // must run inside a tap or key press
    if (A) { A.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; A = new AC();
    master = A.createGain(); master.gain.value = muted ? 0 : .8; master.connect(A.destination);
    verb = A.createConvolver(); verb.buffer = impulse(); const wet = A.createGain(); wet.gain.value = .35; verb.connect(wet).connect(master);
    music = A.createGain(); music.gain.value = .55; music.connect(master); music.connect(verb);
    sfx = A.createGain(); sfx.gain.value = .9; sfx.connect(master); const sv = A.createGain(); sv.gain.value = .25; sfx.connect(sv).connect(verb);
    for (const k of ['box', 'pad', 'piano', 'strings', 'bass']) { parts[k] = A.createGain(); parts[k].gain.value = 0; parts[k].connect(music); }
    // wind: filtered noise that breathes
    const w = A.createBufferSource(); w.buffer = noise(); w.loop = true; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .6;
    const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = .13; lg.gain.value = 260; lfo.connect(lg).connect(bp.frequency); windGain = A.createGain(); windGain.gain.value = 0; w.connect(bp).connect(windGain).connect(master); w.start(); lfo.start();
    nextT = A.currentTime + .1; timer = setInterval(schedule, 60); this.scene(this._scene || 'house');
    document.addEventListener('visibilitychange', () => { if (document.hidden) A.suspend(); else if (!muted) A.resume(); });
  },
  scene(name) { this._scene = name; if (!A) return; const m = MIX[name] || MIX.choose, t = A.currentTime;
    for (const k in parts) parts[k].gain.setTargetAtTime(m[k] ?? 0, t, 1.2); windGain.gain.setTargetAtTime((m.wind ?? 0) * .35 + (this._open ? .25 : 0), t, 1); },
  mute(v) { muted = v; try { localStorage.setItem('cl-muted', v ? '1' : ''); } catch {} if (A) master.gain.setTargetAtTime(v ? 0 : .8, A.currentTime, .1); },
  // ---------- effects ----------
  key(ch) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), hp = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise(); hp.type = 'bandpass'; hp.frequency.value = ch === ' ' ? 900 : 2200 + Math.random() * 900; hp.Q.value = 1.2;
    env(g, t, .001, ch === ' ' ? .5 : .7, .05); s.connect(hp).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + .08); osc('square', 140 + Math.random() * 30, t, .03, .12, sfx, .001); },
  ding() { if (!A) return; const t = A.currentTime; for (const [f, p, d] of [[2093, .35, 1.8], [2093 * 2.4, .1, .7], [2093 * 3.9, .05, .4]]) osc('sine', f, t, d, p, sfx, .002); },
  carriage() { if (!A) return; const t = A.currentTime; for (let i = 0; i < 14; i++) osc('square', 90 + Math.random() * 40, t + i * .03, .02, .05, sfx, .001); this.ding(); },
  paper(len = .5) { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise(); f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.linearRampToValueAtTime(3600, t + len); f.Q.value = .8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + len * .3); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + len + .05); },
  thump(f = 90, v = .8) { if (!A) return; const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f, t + .12); env(g, t, .003, v, .3); o.connect(g).connect(sfx); o.start(t); o.stop(t + .4); },
  flap() { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise(); f.type = 'lowpass'; f.frequency.value = 700; env(g, t, .04, .35, .18); s.connect(f).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + .3); },
  sparkle(n = 5) { if (!A) return; const t = A.currentTime, sc = [2349, 2637, 2960, 3520, 3951, 4699]; for (let i = 0; i < n; i++) osc('sine', sc[Math.floor(Math.random() * sc.length)], t + i * .07 + Math.random() * .03, .6, .07, sfx, .002); },
  chime() { if (!A) return; const t = A.currentTime; [1175, 1480, 1760, 2349].forEach((f, i) => { osc('sine', f, t + i * .09, 1.4, .12, sfx, .003); osc('sine', f * 2.76, t + i * .09, .4, .02, sfx, .003); }); },
  puff() { if (!A) return; const t = A.currentTime, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise(); f.type = 'lowpass'; f.frequency.value = 900; env(g, t, .02, .4, .35); s.connect(f).connect(g).connect(sfx); s.start(t, Math.random()); s.stop(t + .45); },
  windowOpen(open) { if (!A) return; this._open = open; this.scene(this._scene); const t = A.currentTime; for (let i = 0; i < 6; i++) osc('sawtooth', 70 + i * 9 + Math.random() * 6, t + i * .05, .08, .03, sfx, .01); },
};
try { muted = localStorage.getItem('cl-muted') === '1'; } catch {}
