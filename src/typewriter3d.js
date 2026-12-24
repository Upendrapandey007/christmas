// A real 3D typewriter, rendered with stepped "painted" shading and brown ink outlines,
// drawn into the painted room before the shared paper/grain pass so it lives on the same surface.
import * as THREE from 'three';

const INK = 0x46302f;
const ROWS = ['1234567890-', 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,.'];

function noiseTex(base, spread = 26, scale = 256) { // mottled paint colour, like gouache in a flat area
  const c = document.createElement('canvas'); c.width = c.height = scale; const g = c.getContext('2d');
  const col = new THREE.Color(base); g.fillStyle = '#' + col.getHexString(); g.fillRect(0, 0, scale, scale);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) { const k = (r() - .5) * spread; g.fillStyle = `rgba(${k > 0 ? '255,240,210' : '20,30,30'},${Math.abs(k) / 255 * 2.2})`; g.beginPath(); g.ellipse(r() * scale, r() * scale, 4 + r() * 14, 3 + r() * 8, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ramp = (() => { const d = new Uint8Array([60, 120, 185, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, map: o.tex === false ? null : noiseTex(color, o.spread), ...o.extra });
const outline = (w) => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${w.toFixed(4)};`); }; return m; };

function rrect(w, h, r) { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; }
const ext = (shape, depth, bev = .03) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 24 }); g.computeVertexNormals(); return g; };

function keyTex(ch) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(54, 50, 10, 64, 64, 64); gr.addColorStop(0, '#FBF4E0'); gr.addColorStop(.7, '#EFE3C4'); gr.addColorStop(1, '#D8C9A2'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2A1C16'; g.font = 'bold 76px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.center.set(.5, .5); t.rotation = Math.PI / 2; t.repeat.set(1, -1); return t;
}

/** opt.scene: build the machine inside another scene (the 3D room), which renders and lights it */
export function makeTypewriter(opt = {}) {
  const shared = !!opt.scene; let W = 2, H = 2;
  const canvas = shared ? null : document.createElement('canvas');
  const renderer = shared ? null : new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (renderer) { renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace; }
  const scene = shared ? new THREE.Group() : new THREE.Scene(); if (shared) opt.scene.add(scene);
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 80);
  const add = (geo, mat, parent = scene, ow = .012) => { const m = new THREE.Mesh(geo, mat); parent.add(m); if (ow) { const o = new THREE.Mesh(geo, outline(ow)); m.add(o); } return m; };

  const TEAL = 0x3f98a2, DARK = 0x2a1d14, BLACK = 0x1c1c1c, CREAM = 0xefe3c4, SILVER = 0xb8bebe;
  const body = new THREE.Group(); scene.add(body);
  const teal = toon(TEAL, { spread: 14 });

  // base tray: a rounded slab
  const base = add(ext(rrect(2.1, 1.55, .22), .1, .05), teal, body); base.rotation.x = -Math.PI / 2; base.position.set(0, 0, 0);
  // side walls: side profile (z, y) extruded in x
  const prof = new THREE.Shape(); prof.moveTo(.74, .05); prof.lineTo(.74, .16); prof.quadraticCurveTo(.5, .2, -.1, .44); prof.lineTo(-.72, .5); prof.quadraticCurveTo(-.78, .5, -.78, .42); prof.lineTo(-.78, .05); prof.closePath();
  for (const sx of [-1, 1]) { const w = add(ext(prof, .14, .04), teal, body); w.rotation.y = Math.PI / 2 * (sx > 0 ? 1 : 1); w.position.set(sx > 0 ? .9 : -1.04, 0, 0); }
  // hood with the arched scoop over the type basket (front-view shape with a hole), extruded back
  const hood = rrect(2.08, .46, .12); const hole = new THREE.Path(); hole.moveTo(.5, -.23); hole.absarc(0, -.23, .5, 0, Math.PI, false); hole.lineTo(.5, -.23); hood.holes.push(hole);
  const hm = add(ext(hood, .3, .05), teal, body); hm.position.set(0, .4, -.74); hm.rotation.x = -.2;
  // inner dark basket floor and keyboard deck (open frame)
  const deck = add(new THREE.PlaneGeometry(1.82, 1.05), toon(DARK, { spread: 20 }), body, 0); deck.rotation.x = -Math.PI / 2 + .3; deck.position.set(0, .2, .2);
  const floor = add(new THREE.PlaneGeometry(1.4, .7), toon(0x2a1d14, { tex: false }), body, 0); floor.rotation.x = -Math.PI / 2; floor.position.set(0, .17, -.45);
  // typebars fanning in the basket
  const barMat = toon(0xd0d6d6, { tex: false });
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (.05 + i / 40 * .9), P = (r) => new THREE.Vector3(Math.cos(a) * r, .24 + Math.sin(a) * r * .55, -.4 - Math.sin(a) * r * .45);
    const p0 = P(.14), p1 = P(.5), b = add(new THREE.CylinderGeometry(.007, .007, p0.distanceTo(p1), 5), barMat, body, 0); b.position.copy(p0).lerp(p1, .5); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); }
  const seg = add(new THREE.CylinderGeometry(.13, .13, .05, 24, 1, false, -Math.PI / 2, Math.PI), toon(SILVER, { tex: false }), body); seg.rotation.x = Math.PI / 2; seg.position.set(0, .3, -.5);
  for (const sx of [-1, 1]) { const sp = add(new THREE.CylinderGeometry(.09, .09, .05, 24), toon(0x8e2a24, { tex: false }), body); sp.position.set(sx * .36, .62, -.55); }
  // badge
  const badge = add(new THREE.CylinderGeometry(.07, .07, .01, 24), toon(0xc9a24a, { tex: false }), body, .006); badge.scale.set(1.6, 1, .5); badge.position.set(.6, .55, -.3); badge.rotation.x = .3;

  // carriage: rail, platen, knobs, paper, lever, bail
  const carriage = new THREE.Group(); body.add(carriage); carriage.position.set(0, .66, -.82);
  add(new THREE.BoxGeometry(2.4, .08, .16), teal, carriage).position.set(0, -.06, .02);
  const platen = add(new THREE.CylinderGeometry(.12, .12, 2.12, 32), toon(BLACK, { spread: 14 }), carriage); platen.rotation.z = Math.PI / 2; platen.position.set(0, .08, 0);
  for (const sx of [-1, 1]) { const k = add(new THREE.CylinderGeometry(.1, .1, .1, 24), toon(0x111111, { tex: false }), carriage); k.rotation.z = Math.PI / 2; k.position.set(sx * 1.13, .08, 0); }
  const bail = add(new THREE.CylinderGeometry(.012, .012, 1.9, 8), toon(SILVER, { tex: false }), carriage, .004); bail.rotation.z = Math.PI / 2; bail.position.set(0, .14, .13);
  const lever = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.15, .16, 0), new THREE.Vector3(-1.3, .22, .05), new THREE.Vector3(-1.5, .2, .12)]), 12, .02, 8), toon(SILVER, { tex: false }), carriage, .005);
  // paper: a canvas texture we can type onto, bent around the front of the platen
  // the paper is a long sheet; the visible part above the platen scrolls up as lines are typed
  const PW = 1024, PH = 4096, VIS = 704, PAPER_W = 1.95; /* texture kept within 4096 for older phones */ const pc = document.createElement('canvas'); pc.width = PW; pc.height = PH; const pg = pc.getContext('2d');
  const paperTex = new THREE.CanvasTexture(pc); paperTex.colorSpace = THREE.SRGBColorSpace; paperTex.repeat.set(1, VIS / PH);
  const pgeo = new THREE.PlaneGeometry(PAPER_W, PAPER_W * VIS / PW); pgeo.translate(0, PAPER_W * VIS / PW / 2, 0);
  const paper = add(pgeo, new THREE.MeshBasicMaterial({ map: paperTex, color: 0xe8dcc4, side: THREE.DoubleSide }), carriage, .004); paper.position.set(0, .1, -.06); paper.rotation.x = -.18;

  // keys: terraced rows, back rows higher, each a stem + a thick cap with its letter
  const keys = {}; const stemMat = toon(0x161210, { tex: false }), sideMat = toon(0xc8b78c, { tex: false });
  const capGeo = new THREE.CylinderGeometry(.062, .062, .035, 28);
  ROWS.forEach((s, r) => { const n = s.length, z = -.06 + r * .19, y = .4 - r * .065, w = .155, x0 = -(n - 1) * w / 2 + [0, .02, .05, .09][r];
    for (let i = 0; i < n; i++) { const g = new THREE.Group(); body.add(g); g.position.set(x0 + i * w, y, z);
      const stem = add(new THREE.CylinderGeometry(.008, .008, .22, 6), stemMat, g, 0); stem.position.y = -.11; stem.rotation.x = -.5;
      const cap = add(capGeo, [sideMat, new THREE.MeshToonMaterial({ map: keyTex(s[i]), gradientMap: ramp }), sideMat], g, .008);
      keys[s[i]] = { g, y, t: -9 }; } });
  const space = add(ext(rrect(.95, .07, .03), .05, .015), toon(CREAM, { tex: false }), body, .006); space.rotation.x = -Math.PI / 2 + .25; space.position.set(0, .2, .68);
  keys[' '] = { g: space, y: .2, t: -9 };

  // light: warm candles left and right, cool window rim from behind, low warm ambient
  if (!shared) {
  scene.add(new THREE.AmbientLight(0xffe2c0, .9));
  const l1 = new THREE.PointLight(0xffb060, 9, 0, 1.4); l1.position.set(-2.4, 1.6, 1.0); scene.add(l1);
  const l2 = new THREE.PointLight(0xffc070, 6, 0, 1.4); l2.position.set(2.2, 1.3, .6); scene.add(l2);
  const rim = new THREE.DirectionalLight(0x9db4ff, 1.4); rim.position.set(0, 2, -3); scene.add(rim);
  const key = new THREE.DirectionalLight(0xfff0d8, 1.7); key.position.set(-.6, 3, 2.5); scene.add(key);
  }

  let col = 0, colS = 0, scroll = 0, scrollS = 0, hidden = false;
  const api = {
    canvas, keys, carriage, group: scene, paper3d: paper, PW, PH, VIS, paperCanvas: pc,
    /** redraw the sheet: fn(ctx2d) paints the full PW x PH page; `bottom` = y (px on the sheet) to keep just above the platen; `c` = carriage column */
    paper(fn, bottom, c) { fn(pg); paperTex.needsUpdate = true; scroll = Math.max(0, Math.min(PH - VIS, bottom - VIS + 80)); col = c; },
    hit(ch, t) { const k = keys[(ch || ' ').toUpperCase()] || keys[' ']; if (k) k.t = t; },
    get scroll() { return scrollS; },
    settle() { scrollS = scroll; colS = col; },
    showPaper(v) { hidden = !v; paper.visible = v; },
    size(w, h) { if (shared) return; if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); cam.aspect = w / h; },
    view(px, py, pw, tilt = .55) { if (shared) return; // centre of the machine at (px, py) in a W x H frame, about pw px wide
      const visW = 2.15 / (pw / W), visH = visW * H / W, d = visH / 2 / Math.tan(cam.fov / 2 * Math.PI / 180);
      const up = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt)), right = new THREE.Vector3(1, 0, 0);
      const tgt = new THREE.Vector3(0, .3, 0).addScaledVector(up, (py - H / 2) / H * visH).addScaledVector(right, -(px - W / 2) / W * visW);
      cam.position.copy(tgt).add(new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(d)); cam.up.copy(up); cam.lookAt(tgt); cam.updateProjectionMatrix();
    },
    render(t) { api.update(t); renderer.render(scene, cam); return canvas; },
    update(t) {
      for (const k of Object.values(keys)) { const d = t - k.t, p = d >= 0 && d < .16 ? Math.sin(d / .16 * Math.PI) : 0; k.g.position.y = k.y - p * .04; }
      colS += (col - colS) * (col < colS - .1 ? .12 : .5); scrollS += (scroll - scrollS) * .25; carriage.position.x = (colS - .5) * -PAPER_W * .6;
      paperTex.offset.y = 1 - VIS / PH - scrollS / PH;
    },
  };
  return api;
}
