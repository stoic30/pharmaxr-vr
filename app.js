// PharmaXR Module 1 — WebXR demo route for Meta Quest 3 (Browser > Enter VR) and desktop.
// Route (Build Guide p.3): S00 start -> S01 clinic -> S06 convergence -> S07 pump -> S08 omeprazole + pull-back -> S09 challenge -> S10 cards -> reset.
// Every scene starts from a clean snapshot, so skip and reset always land in a correct state.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const VERSION = 'v0.15 · 5 Dec 2026';
const CANCEL = Symbol('cancel');

// ------------------------------------------------------------------ narration (verbatim, Module 1 Build Guide)
const LINES = {
  'S00-N01': 'Welcome to PharmaXR.',
  'S00-N04': 'Point and select to interact.',
  'S01-P01': "For some weeks now I've had this burning in my chest, especially after I eat.",
  'S01-N02': "To understand how we treat it, let's follow the acid back to where it's made.",
  'S06-N00': 'Three signals are reaching this acid-making stomach cell.',
  'S06-N01': 'Different signals can reach the same cell.',
  'S06-N03': 'Now the cell switches on.',
  'S06-N04': 'The sacs carrying the proton pumps move to the secretory membrane and fuse with it.',
  'S06-N05': 'The pumps are now in place to secrete acid.',
  'S07-N03': 'This is the proton pump, the hydrogen ion, potassium ion ATPase.',
  'S07-N04': 'Hydrogen ions move out of the cell. Potassium moves in.',
  'S07-N05': 'The pump uses ATP to drive this exchange. This is the final step of acid secretion.',
  'S08-N01': 'Now we introduce omeprazole.',
  'S08-N02': 'The drug reaches the parietal cell through the blood.',
  'S08-N03': 'It becomes concentrated in the acidic secretory channel.',
  'S08-N04': 'There, the acid activates it.',
  'S08-N05': 'The activated drug binds to cysteine on the proton pump.',
  'S08-N06': 'The pump is now blocked.',
  'S08-N07': 'Notice what has changed.',
  'S08-N08': 'The signals are still active.',
  'S08-N09': 'But the final step, the proton pump, has been blocked. So acid secretion falls.',
  'S09-N01': 'Your turn. Make a prediction, then run it.',
  'S09-N02': 'Not quite. Look at the other signals.',
  'S09-N03': 'H2 is one route into the cell. Other signals can still drive some acid secretion.',
  'S10-N01': 'Acid secretion is controlled by several signals that meet on the parietal cell.',
  'S10-N02': 'Omeprazole reduces acid secretion by blocking the proton pump, the final step.',
  'L02-N02': 'Could we simply tighten that ring of muscle? Surgery to do this exists, but it is kept for people whose symptoms continue despite medicine.',
  'L02-N03': 'For most people, the first step is to make what comes up far less acidic, so it stops burning, and the esophagus can heal.',
  'L08-N01': 'Now we know where the acid comes from. Back to our patient. He needs a medicine that lowers how much acid his stomach makes.',
  'L08-N02': 'On the table are three options. Pick up the one you would give him.',
  'L08-A': "An antacid neutralises acid that is already in the stomach. It works fast, but only for a short time, and it doesn't reduce how much acid the cells make. It suits occasional heartburn, not weeks of symptoms like his.",
  'L08-B': 'Famotidine blocks the H2 receptor, so histamine can no longer signal. Acid falls, but acetylcholine and gastrin can still drive the pump. It helps, but it is not the strongest choice for persistent reflux.',
  'L08-C': "Omeprazole blocks the proton pump itself, the final step that all the signals lead to. For persistent reflux like his, a proton pump inhibitor is the usual first choice. Let's give it to him.",
  'L08-N03': 'He takes it with water, about thirty minutes before breakfast, and swallows the capsule whole.',
  'L09-N01': "Let's follow the capsule. It travels down the esophagus into the stomach.",
  'L09-N02': 'Inside the capsule are tiny granules. Omeprazole is destroyed by acid, so each granule has an enteric coating that protects it in the stomach.',
  'L09-N03': 'In the small intestine, where it is less acidic, the coating dissolves and omeprazole is absorbed into the blood.',
  'L09-N04': 'The blood takes it first to the liver, where some of it is broken down, mainly by an enzyme called CYP2C19. The rest travels on in the circulation.',
  'L09-N05': 'The blood carries omeprazole to the stomach wall, where it enters the parietal cell.',
  'L11-N01': 'Omeprazole leaves the blood within about an hour, yet its effect lasts much longer. The pumps it has bonded to stay blocked, and acid returns only as the cell makes new ones.',
  'L11-N02': 'It can only block pumps that are working. That is why it is taken before a meal, when food switches the pumps on.',
  'L12-N01': 'Over the next few days, his symptoms ease. Reflux can still happen, but what comes up is far less acidic, so the esophagus can heal.',
  'L12-P03': "It's much better now. The burning has stopped.",
  'L05-N09': 'Two messengers now carry the message inside the cell: cAMP, which switches on PKA, and calcium, which works with PKC.',
};

// ------------------------------------------------------------------ renderer, scene, player
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.localClippingEnabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFoveation(0.5);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0e1216);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x2a2f36, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-2, 4, 2); scene.add(sun);

const rig = new THREE.Group(); scene.add(rig);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.02, 100);
camera.position.set(0, 1.6, 0);
rig.add(camera);

const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0x161c22, roughness: 0.95 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; scene.add(floor);

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ------------------------------------------------------------------ tiny tween/sequence engine (cancellable)
let epoch = 0;
const tweens = new Set();
const updaters = new Set();          // per-frame ambient animation (floaty, pulse, billboards)
let speed = 1;                       // window.PXR_SPEED for testing
function tween(dur, f) {
  const my = epoch;
  return new Promise((res, rej) => tweens.add({ t: 0, dur: Math.max(dur, 1e-4), f, res, rej, my }));
}
const wait = (s) => tween(s, () => {});
const go = (p) => { p.catch(() => {}); return p; };   // fire and forget
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const all = (...ps) => Promise.all(ps);

function tickTweens(dt) {
  for (const t of [...tweens]) {
    if (t.my !== epoch) { tweens.delete(t); t.rej(CANCEL); continue; }
    t.t += dt;
    const k = Math.min(1, t.t / t.dur);
    try { t.f(k); } catch (e) { console.error(e); }
    if (k >= 1) { tweens.delete(t); t.res(); }
  }
}

// ------------------------------------------------------------------ helpers: find, world transforms, tint
const find = (root, prefix) => { let r = null; root?.traverse((o) => { if (!r && o.name.startsWith(prefix)) r = o; }); return r; };
const findAll = (root, prefix) => { const a = []; root?.traverse((o) => { if (o.name.startsWith(prefix)) a.push(o); }); return a.sort((x, y) => x.name.localeCompare(y.name)); };
const wpos = (o) => o.getWorldPosition(new THREE.Vector3());
const wquat = (o) => o.getWorldQuaternion(new THREE.Quaternion());
const wscale = (o) => o.getWorldScale(new THREE.Vector3()).x;
const up = (o) => new THREE.Vector3(0, 1, 0).applyQuaternion(wquat(o));
function setWorldPos(o, p) { o.position.copy(o.parent ? o.parent.worldToLocal(p.clone()) : p); }
function setWorldScale(o, s) { const ps = o.parent ? wscale(o.parent) : 1; o.scale.setScalar(s / ps); }

function moveTo(o, to, dur) {
  const from = o.position.clone(), target = o.parent ? o.parent.worldToLocal(to.clone()) : to.clone();
  return tween(dur, (k) => o.position.lerpVectors(from, target, smooth(k)));
}
function catmull(p, u) {
  const n = p.length - 1, f = Math.min(Math.max(u, 0), 1) * n, i = Math.min(Math.floor(f), n - 1), t = f - i;
  const p0 = p[Math.max(i - 1, 0)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(i + 2, n)];
  const r = new THREE.Vector3();
  for (const ax of ['x', 'y', 'z']) r[ax] = 0.5 * (2 * p1[ax] + (-p0[ax] + p2[ax]) * t + (2 * p0[ax] - 5 * p1[ax] + 4 * p2[ax] - p3[ax]) * t * t + (-p0[ax] + 3 * p1[ax] - 3 * p2[ax] + p3[ax]) * t * t * t);
  return r;
}
function moveLocal(o, to, dur) { const from = o.position.clone(); return tween(dur, (k) => o.position.lerpVectors(from, to, smooth(k))); }
function movePath(o, pts, dur) { const L = pts.map((p) => (o.parent ? o.parent.worldToLocal(p.clone()) : p.clone())); return tween(dur, (k) => o.position.copy(catmull(L, smooth(k)))); }
function scaleTo(o, s, dur) { const from = o.scale.x; return tween(dur, (k) => o.scale.setScalar(from + (s - from) * smooth(k))); }

function morph(root, name, v) {
  root?.traverse((m) => { if (m.morphTargetDictionary && name in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[name]] = v; });
}
function morphGet(root, name) { let v = 0; root?.traverse((m) => { if (m.morphTargetDictionary && name in m.morphTargetDictionary) v = m.morphTargetInfluences[m.morphTargetDictionary[name]]; }); return v; }
function morphTo(root, name, v, dur) { const from = morphGet(root, name); return tween(dur, (k) => morph(root, name, from + (v - from) * smooth(k))); }

// Tint: each mesh gets its own material copy once, so dimming one object never affects another.
function own(m) {
  if (m.userData.own) return;
  m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
  for (const mat of [].concat(m.material)) { mat.userData.c0 = mat.color ? mat.color.clone() : null; mat.userData.e0 = mat.emissive ? mat.emissive.clone() : null; }
  m.userData.own = true;
}
function tint(objs, k, glow = 0) {
  for (const o of [].concat(objs)) o?.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    own(m);
    for (const mat of [].concat(m.material)) {
      if (mat.userData.c0) mat.color.copy(mat.userData.c0).multiplyScalar(k);
      if (mat.userData.e0) mat.emissive.copy(mat.userData.e0).multiplyScalar(Math.min(k, 1)).addScalar(glow);
    }
  });
}
function tintTo(objs, from, to, dur, glowTo = 0) { return tween(dur, (k) => tint(objs, from + (to - from) * smooth(k), glowTo * smooth(k))); }

// ------------------------------------------------------------------ UI: canvas-texture panels in the world
const UI_FONT = 'system-ui, -apple-system, Roboto, "Segoe UI", sans-serif';
const COL = { panel: 'rgba(15,20,27,0.92)', teal: '#2bb8a8', tealHi: '#57e0d1', ink: '#eef2f4', muted: '#9aa6af', dark: '#04201d' };
const pressables = [];
function panel(wm, hm, draw, px = 900) {
  const cv = document.createElement('canvas');
  cv.width = px; cv.height = Math.round(px * hm / wm);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wm, hm), mat);
  mesh.renderOrder = 10;
  mesh.userData.redraw = (...a) => { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); draw(g, cv.width, cv.height, ...a); tex.needsUpdate = true; };
  mesh.userData.redraw();
  return mesh;
}
function roundRect(g, x, y, w, h, r, fill) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); }
function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = ''; const lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line);
  const y0 = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => g.fillText(l, x, y0 + i * lh));
}
function button(label, wm, hm, onPress, fontPx = 64) {
  const b = panel(wm, hm, (g, W, H, hover = false, enabled = true) => {
    roundRect(g, 4, 4, W - 8, H - 8, H * 0.22, enabled ? (hover ? COL.tealHi : COL.teal) : '#3a444d');
    g.fillStyle = COL.dark; g.font = `700 ${fontPx}px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    wrapText(g, label, W / 2, H / 2, W - 60, fontPx * 1.15);
  }, 700);
  b.userData.onPress = onPress; b.userData.enabled = true; b.renderOrder = 22; b.material.depthTest = false;
  b.userData.hover = (h) => b.userData.redraw(h, b.userData.enabled);
  b.userData.setLabel = (t) => { if (t !== label) { label = t; b.userData.redraw(false, b.userData.enabled); } };
  pressables.push(b);
  return b;
}
function face(o, from = new THREE.Vector3(0, 1.55, 0)) { o.lookAt(from); }
function placeUI(o, x, y, z) { o.position.set(x, y, z); face(o); scene.add(o); return o; }

// subtitles: lazy-follow panel below the eye line (Build Guide: subtitles ON by default)
let subText = '', subWho = '';
let subsOn = true;                          // set per mode at the start: full lesson OFF (narration carries it), showcase ON (noisy hall)
const subtitle = panel(0.86, 0.17, (g, W, H) => {
  if (!subText) return;
  const pat = subWho === 'Patient';
  roundRect(g, 0, 0, W, H, 22, 'rgba(8,12,16,0.62)');
  g.font = `800 24px ${UI_FONT}`; g.textBaseline = 'middle'; g.textAlign = 'center';
  const chip = pat ? 'PATIENT' : 'NARRATOR', cw = g.measureText(chip).width + 40;
  roundRect(g, 22, 12, cw, 38, 19, pat ? '#f2994a' : COL.teal); g.fillStyle = '#0b1016'; g.fillText(chip, 22 + cw / 2, 32);
  g.fillStyle = '#fff'; g.font = `500 38px ${UI_FONT}`;
  wrapText(g, subText, W / 2, 58 + (H - 58) / 2, W - 60, 44);
}, 1100);
subtitle.renderOrder = 20; subtitle.material.depthTest = false; subtitle.visible = false; scene.add(subtitle);
// Captions: each scene pins them to a spot ABOVE its action (caption board), so they never cover what the learner watches.
let capAnchor = null;                       // { pos: Vector3, w: metres }
function setCaption(pos, w = 0.95) { capAnchor = pos ? { pos: pos.clone(), w } : null; }
function subTarget() {
  if (capAnchor) return capAnchor.pos.clone();
  const head = wpos(camera); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(wquat(camera)); f.y = 0;
  if (f.lengthSq() < 1e-3) f.set(0, 0, -1); f.normalize();
  return head.add(f.multiplyScalar(1.5)).add(new THREE.Vector3(0, -0.62, 0));   // low in the view, out of the action
}
function showSub(text, who = '') {
  if (!subsOn) return;
  subText = text; subWho = who; subtitle.userData.redraw();
  subtitle.scale.setScalar(capAnchor ? capAnchor.w / 0.86 : 1);
  if (!subtitle.visible || capAnchor) { subtitle.position.copy(subTarget()); subtitle.lookAt(wpos(camera)); }
  subtitle.visible = true;
}
function hideSub() { subtitle.visible = false; }
updaters.add((dt) => {
  if (!subtitle.visible) return;
  if (capAnchor) { subtitle.position.copy(capAnchor.pos); subtitle.lookAt(wpos(camera)); return; }
  subtitle.position.lerp(subTarget(), 1 - Math.exp(-3 * dt));
  const q = subtitle.quaternion.clone(); subtitle.lookAt(wpos(camera)); const q2 = subtitle.quaternion.clone();
  subtitle.quaternion.copy(q).slerp(q2, 1 - Math.exp(-4 * dt));
});

// narration: plays assets/narration/<ID>.mp3 if it exists, otherwise timed subtitles
const audioCache = {};
let currentAudio = null;
let audioUnlocked = false;
// ONE shared audio element for all narration. (The Quest browser allows only a limited number of media players per page;
// one player per clip went over that limit and later clips stayed silent.) Clips are pre-fetched into the HTTP cache instead.
const SHARED_AUDIO = new Audio(); SHARED_AUDIO.preload = 'auto';
function unlockAudio() {
  if (audioUnlocked) return; audioUnlocked = true;
  const a = SHARED_AUDIO;
  try { a.muted = true; a.src = './assets/narration/S00.mp3'; const p = a.play(); const done = () => { if (currentAudio !== a || a.muted) { a.pause(); } a.muted = false; }; if (p) p.then(done).catch(done); else done(); } catch (e) {}
  // warm the browser cache so each clip starts quickly later (fetch() uses no media player)
  const ids = [...Object.keys(CLIPS), ...Object.keys(LINES)];
  (async () => { for (const id of ids) { try { await fetch(`./assets/narration/${id}.mp3`); } catch (e) {} } })();
}
addEventListener('pointerdown', unlockAudio, true); addEventListener('keydown', unlockAudio, true); addEventListener('touchstart', unlockAudio, true);
function tryAudio(id) {
  return new Promise((res) => {
    const a = SHARED_AUDIO; let done = false;
    const fin = (v) => { if (done) return; done = true; a.removeEventListener('loadedmetadata', ok); a.removeEventListener('error', er); res(v); };
    const ok = () => fin(a), er = () => fin(null);
    try { a.pause(); } catch (e) {}
    a.muted = false; a.addEventListener('loadedmetadata', ok); a.addEventListener('error', er);
    a.src = `./assets/narration/${id}.mp3`;
    try { a.load(); } catch (e) {}
    setTimeout(ok, 2500);                       // some headset browsers only fetch when play() is called: hand it over anyway
  });
}
async function say(id, pause = 0.35, cues = null) {
  const text = LINES[id] || id;
  const who = id.includes('-P') ? 'Patient' : '', my = epoch;
  const a = await tryAudio(id);
  if (my !== epoch) throw CANCEL;
  const dur = a && isFinite(a.duration) ? a.duration : Math.max(1.6, text.split(' ').length / 2.6);
  showSub(text, who);
  if (who === 'Patient') PT.talk = a && ENV[id] ? { audio: a, env: ENV[id] } : { fake: true, until: performance.now() / 1000 + dur / speed };
  if (a) { try { currentAudio?.pause(); a.userData = null; a.muted = false; a.currentTime = 0; a.playbackRate = Math.min(speed, 4); currentAudio = a; a.play().catch(() => {}); } catch (e) {} }
  if (cues) for (const [t, f] of Object.entries(cues)) go((async () => { await wait(Number(t) / speed); try { f(); } catch (e) { console.error(e); } })());
  const est = Math.max(1.6, text.split(' ').length / 2.6), t0 = performance.now(); let started = false;
  try {
    for (;;) {
      await wait(0.05);
      if (a && !a.paused && a.currentTime > 0) started = true;
      if (started) { if (a.ended || a.paused) break; continue; }
      if (((performance.now() - t0) / 1000) * speed >= (a && isFinite(a.duration) ? a.duration : est)) break;   // no sound: reading time
    }
    await wait(pause / speed);
  } finally { hideSub(); }
}


// ---------- Sodeeq's recorded narration (assets/narration/*.mp3). Subtitles = his exact words; times in seconds from clip start.
const CLIPS = {
  S00: { dur: 17.6, subs: [[0, 'Welcome to PharmaXR.'], [2.5, 'Take a moment to look around before we begin.'], [5.8, 'Make sure you are comfortable. You can look around naturally.'], [9.1, 'Use your controller to interact with the environment.'], [12.4, 'Take a few seconds to get familiar with the controls.'], [15.4, "When you're ready, let's begin."]] },
  S01_P01: { dur: 5.6, who: 'Patient', subs: [[0, "For some weeks now I've had this burning in my chest, especially after I eat."]] },
  S01_P02: { dur: 4.2, who: 'Patient', subs: [[0, "It's worse at night when I lie down, and sometimes I taste something sour."]] },
  S01_N01: { dur: 11.0, subs: [[0, 'Burning behind the breastbone after meals, worse when lying down, with a sour taste.'], [6.2, 'These are typical symptoms of acid reflux, called GERD.']] },
  S01_N02: { dur: 4.6, subs: [[0, "To understand how we treat it, let's follow the acid back to where it's made."]] },
  S06a: { dur: 31.5, subs: [[0, 'Now look at the whole cell: two signalling pathways.'], [4.1, 'Histamine has activated the cAMP pathway.'], [7.0, 'Acetylcholine and gastrin have contributed to the calcium pathway.'], [11.4, 'Different signals, different routes, but they are converging on the same target: the proton pump.'], [17.6, 'Watch closely. This is the key idea: different signals, one goal.'], [23.7, 'Many of them were stored inside the cell, within tubulovesicles.'], [27.9, 'The cell was ready, but it has not yet been activated.']] },
  S06b: { dur: 10.0, subs: [[0, 'Now the cell switches on.'], [2.1, 'The sacs carrying the proton pumps move to the secretory membrane and fuse with it.'], [7.1, 'The pumps are now in place to secrete acid.']] },
  S02_reflux: { dur: 14.7, subs: [[0, 'Normally, a ring of muscle keeps stomach contents down.'], [3.8, 'In reflux, acidic stomach contents move back up into the food pipe.'], [9.2, "That's the burning the patient feels."], [12.2, 'So where does this acid come from?']] },
  S03a: { dur: 7.03, subs: [[0, "Let's start where acid is made."], [3.4, "We're moving from the stomach wall into a gastric gland."]] },
  S03b: { dur: 4.49, subs: [[0, 'This is a parietal cell, one of the cells that make stomach acid.']] },
  S05_1: { dur: 5.38, subs: [[0, 'Gastrin, a hormone in the blood, stimulates the ECL cell.']] },
  S05_2: { dur: 5.04, subs: [[0, 'The ECL cell releases histamine, which acts on the H2 receptor.']] },
  S05_3: { dur: 6.24, subs: [[0, 'The signal passes through Gs to adenylyl cyclase, to make cAMP.']] },
  S05_4: { dur: 2.14, subs: [[0, 'cAMP activates PKA.']] },
  S05_5: { dur: 2.43, subs: [[0, 'A second signal comes from a nerve.']] },
  S05_6: { dur: 5.75, subs: [[0, 'Acetylcholine activates the M3 receptor, through Gq and PLC.']] },
  S05_7: { dur: 4.73, subs: [[0, 'IP3 moves into the cell, while DAG stays in the membrane.']] },
  S05_8: { dur: 2.64, subs: [[0, 'IP3 opens the calcium store.']] },
  S05_9: { dur: 3.53, subs: [[0, 'Calcium and DAG activate PKC.']] },
  S05_10: { dur: 6.11, subs: [[0, 'Gastrin can also act directly on the cell, through CCK2 receptors, raising calcium.']] },
  S03_descent: { dur: 11.5, subs: [[0, "Let's start where acid is made."], [3.4, "We're moving from the stomach wall into a gastric gland."], [7.1, 'This is a parietal cell, one of the cells that make stomach acid.']] },
  S04_rest: { dur: 53.0, subs: [[0, 'Take a moment and look closely.'], [3.4, 'This is a gastric parietal cell. Right now, the cell is at rest.'], [9.1, 'Notice the different surfaces of the cell.'], [12.0, 'The basolateral surface faces the surrounding tissue and blood supply.'], [16.5, 'Here we find receptors. They receive signals from outside the cell:'], [21.0, 'the H2 receptor,'], [23.0, 'the M3 receptor,'], [25.0, 'and the CCK2 receptor.'], [27.7, 'Now look at the opposite side. This is the apical canaliculus,'], [32.7, 'the surface where acid will eventually be secreted into the stomach.'], [37.7, 'But something important is missing. The proton pumps are not yet sitting in this membrane.'], [43.8, 'Instead, many of them are stored inside the cell, within tubulovesicles.'], [49.1, 'The cell is ready, but it has not yet been activated.']] },
  S05_signals: { dur: 43.7, subs: [[0, 'Gastrin, a hormone in the blood, stimulates the ECL cell.'], [5.4, 'The ECL cell releases histamine, which acts on the H2 receptor.'], [10.4, 'The signal passes through Gs to adenylyl cyclase, to make cAMP.'], [16.6, 'cAMP activates PKA.'], [18.7, 'A second signal comes from a nerve.'], [21.1, 'Acetylcholine activates the M3 receptor, through Gq and PLC.'], [26.8, 'IP3 moves into the cell, while DAG stays in the membrane.'], [31.5, 'IP3 opens the calcium store.'], [34.1, 'Calcium and DAG activate PKC.'], [37.6, 'Gastrin can also act directly on the cell, through CCK2 receptors, raising calcium.']] },
  S07a1: { dur: 8.18, subs: [[0, "Now let's look at where the protons come from."], [3.25, "Inside the parietal cell, carbon dioxide combines with water."]] },
  S07a2: { dur: 5.04, subs: [[0, "An enzyme called carbonic anhydrase helps convert them into carbonic acid,"]] },
  S07a3: { dur: 3.84, subs: [[0, "which quickly gives rise to hydrogen ions and bicarbonate."]] },
  S07a4: { dur: 8.41, subs: [[0, "Watch the hydrogen ions move toward the proton pump."], [4.15, "But the cell must also maintain its electrical and chemical balance."]] },
  S07a5: { dur: 5.04, subs: [[0, "Bicarbonate leaves through the basolateral membrane, while chloride enters."]] },
  S07a6: { dur: 2.98, subs: [[0, "The chloride then moves into the canaliculus."]] },
  S07a7: { dur: 8.59, subs: [[0, "Now watch the canaliculus."], [2.3, "Hydrogen ions and chloride ions accumulate here, and the space becomes increasingly acidic."]] },
  S07_acid: { dur: 41.9, subs: [[0, "Now let's look at where the protons come from."], [3.4, 'Inside the parietal cell, carbon dioxide combines with water.'], [8.3, 'An enzyme called carbonic anhydrase helps convert them into carbonic acid,'], [13.4, 'which quickly gives rise to hydrogen ions and bicarbonate.'], [17.1, 'Watch the hydrogen ions move toward the proton pump.'], [21.1, 'But the cell must also maintain its electrical and chemical balance.'], [25.5, 'Bicarbonate leaves through the basolateral membrane, while chloride enters.'], [30.5, 'The chloride then moves into the canaliculus.'], [33.4, 'Now watch the canaliculus.'], [35.7, 'Hydrogen ions and chloride ions accumulate here, and the space becomes increasingly acidic.']] },
  S07_watchH: { dur: 4.0, subs: [[0, 'Watch the hydrogen ions move toward the proton pump.']] },
  S08a: { dur: 26.0, subs: [[0, 'Now we introduce omeprazole.'], [2.7, 'Watch what happens after it reaches the parietal cell.'], [6.0, 'Omeprazole can cross cell membranes.'], [8.4, 'But look at where it ends up: the secretory canaliculus is highly acidic.'], [13.6, 'This acidic environment changes the drug.'], [16.6, 'Omeprazole becomes protonated and becomes trapped within the canaliculus.'], [21.5, 'It can no longer freely leave. The drug becomes concentrated here.']] },
  S08b: { dur: 20.0, subs: [[0, 'Now something important happens.'], [2.4, 'Omeprazole is converted into its active sulfenamide form.'], [6.3, 'Watch the structure change.'], [8.1, 'And now look at the proton pump.'], [11.7, 'The activated drug reacts with the cysteine residue on the pump.'], [15.5, 'A covalent bond forms.'], [17.5, 'The pump is inhibited.']] },
  S08c: { dur: 22.8, subs: [[0, 'Now pull back. Look carefully.'], [2.5, 'Histamine is still binding.'], [4.5, 'Acetylcholine is still signalling.'], [6.8, 'cAMP is still present.'], [9.4, 'Calcium signalling is still active.'], [11.9, 'The upstream signals have not disappeared, but acid secretion has fallen.'], [16.6, 'That is the important pharmacological fact:'], [19.6, 'omeprazole has acted at the final common target.']] },
  S09_N01: { dur: 3.5, subs: [[0, 'Your turn. Make a prediction, then run it.']] },
  S09_N02: { dur: 3.8, subs: [[0, 'Not quite. Look at the other signals.']] },
  S09_N03: { dur: 7.1, subs: [[0, "That's right. H2 is one route into the cell."], [3.6, 'Other signals can still drive some acid secretion.']] },
  S10s1: { dur: 5.15, subs: [[0, "Parietal cells receive different signals that tell them to produce stomach acid."]] },
  S10s2: { dur: 3.74, subs: [[0, "Blocking just one signal doesn't stop the others,"]] },
  S10s3: { dur: 7.6, subs: [[0, "but all the signals eventually lead to one final step: the proton pump, which moves acid into the stomach."]] },
  S10s4: { dur: 7.68, subs: [[0, "Omeprazole blocks this pump,"], [2.35, "so even when the signals are still active, the cells can no longer release as much acid."]] },
  S10s5: { dur: 7.0, subs: [[0, "That's the key idea: different signals, one final pump."], [4.3, "And that's how omeprazole reduces stomach acid."]] },
  S10s6: { dur: 2.77, subs: [[0, "Thank you for exploring PharmaXR."]] },
  S10: { dur: 33.7, subs: [[0, 'Parietal cells receive different signals that tell them to produce stomach acid.'], [5.2, "Blocking just one signal doesn't stop the others,"], [9.1, 'but all the signals eventually lead to one final step: the proton pump, which moves acid into the stomach.'], [16.4, 'Omeprazole blocks this pump,'], [18.7, 'so even when the signals are still active, the cells can no longer release as much acid.'], [24.0, "That's the key idea: different signals, one final pump."], [28.3, "And that's how omeprazole reduces stomach acid."], [31.0, 'Thank you for exploring PharmaXR.']] },
};
// Plays a recorded clip; shows his words as subtitles in sync; fires cues {seconds: fn} at those moments.
async function play(id, cues = {}, from = 0, to = 0) {             // from/to: play only part of a recording (seconds)
  const c = CLIPS[id], my = epoch;
  const a = await tryAudio(id);
  if (my !== epoch) throw CANCEL;                                     // scene changed while the audio was loading
  const dur = to || (a && isFinite(a.duration) ? a.duration : c.dur);
  if (a) { try { currentAudio?.pause(); a.userData = null; a.muted = false; a.currentTime = from; a.playbackRate = Math.min(speed, 4); currentAudio = a; a.play().catch(() => {}); } catch (e) {} }
  if (c.who === 'Patient') PT.talk = a ? { audio: a, env: ENV[id] } : { fake: true, until: performance.now() / 1000 + dur / speed };
  const times = Object.keys(cues).map(Number).sort((x, y) => x - y); let ci = 0, si = -1, t = from;
  const playing = () => a && !a.paused && !a.ended && a.currentTime > 0;
  try {
    while (t < dur) {
      await wait(0.05);
      t = playing() ? a.currentTime : (a && a.ended ? dur : t + 0.05 * speed);
      let s = si; while (s + 1 < c.subs.length && c.subs[s + 1][0] <= t) s++;
      if (s !== si) { si = s; showSub(c.subs[s][1], c.who || ''); }
      while (ci < times.length && times[ci] <= t) { try { cues[times[ci]](); } catch (e) { console.error(e); } ci++; }
    }
    while (ci < times.length) { try { cues[times[ci]](); } catch (e) {} ci++; }
    if (to && a) { try { a.pause(); } catch (e) {} }
  } finally { hideSub(); }
}

// acid gauge
let acid = 0.15, acidTarget = 0.15;
const gauge = panel(0.22, 0.62, (g, W, H) => {
  roundRect(g, 0, 0, W, H, 30, COL.panel);
  g.fillStyle = COL.ink; g.font = `700 34px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('ACID', W / 2, 60); g.fillText('SECRETION', W / 2, 100);
  const x = W / 2 - 45, y = 150, h = H - 290;
  roundRect(g, x, y, 90, h, 14, 'rgba(255,255,255,0.08)');
  const c1 = [64, 140, 242], c2 = [242, 89, 46], k = acid;
  const col = `rgb(${c1.map((c, i) => Math.round(c + (c2[i] - c) * k)).join(',')})`;
  roundRect(g, x, y + h * (1 - k), 90, h * k, 14, col);
  g.fillStyle = COL.muted; g.font = `600 34px ${UI_FONT}`;
  g.fillText(k < 0.33 ? 'LOW' : k < 0.66 ? 'MEDIUM' : 'HIGH', W / 2, H - 80);
}, 300);
gauge.visible = false;
const GAUGE_HOME = new THREE.Vector3(0.66, 1.02, -0.88);
placeUI(gauge, GAUGE_HOME.x, GAUGE_HOME.y, GAUGE_HOME.z); gauge.scale.setScalar(0.85); gauge.material.depthTest = false; gauge.renderOrder = 16;
let acidRate = 0.22;
updaters.add((dt) => { if (Math.abs(acid - acidTarget) > 0.001) { acid += Math.sign(acidTarget - acid) * Math.min(Math.abs(acidTarget - acid), acidRate * dt * speed); gauge.userData.redraw(); } });
// big changes are announced next to the gauge (and an arrow points to it if it is out of view), and happen slowly enough to watch
const gaugeNote = labelPanel('', 0.3, 'rgba(242,89,46,0.95)'); gaugeNote.visible = false; scene.add(gaugeNote);
let gaugeNoteText = '';
function setAcid(v, instant = false, note = '') {
  const big = Math.abs(v - acidTarget) > 0.3; acidTarget = v; acidRate = big && !instant ? 0.09 : 0.22;
  if (instant) { acid = v; gauge.userData.redraw(); return; }
  if (big && gauge.visible) {
    const txt = note || (v < acid ? 'Acid secretion falling \u2193' : 'Acid secretion rising \u2191');
    if (txt !== gaugeNoteText) { gaugeNoteText = txt; const np = labelPanel(txt, 0.3, v < acid ? 'rgba(43,140,200,0.95)' : 'rgba(242,89,46,0.95)'); gaugeNote.geometry = np.geometry; gaugeNote.material = np.material; }
    gaugeNote.position.copy(gauge.position).add(new THREE.Vector3(0, -0.33, 0)); gaugeNote.renderOrder = 17; gaugeNote.visible = true; attend(gauge, 4);
    const s0 = gauge.scale.x; go(tween(0.8, (k) => gauge.scale.setScalar(s0 * (1 + 0.12 * Math.sin(k * Math.PI)))));
    const my = ++gaugeNoteSeq; setTimeout(() => { if (my === gaugeNoteSeq) gaugeNote.visible = false; }, 6000 / speed);
  }
}
let gaugeNoteSeq = 0;

// ---------- route colours: one colour per signal route, used for the receptor, its glowing signal line and the pathway board
const ROUTE_COL = { H2: '#4aa3ff', ACh: '#f0b13b', Gas: '#e46fa8' };
function paint(obj, hex, mix = 0.75) {
  const c = new THREE.Color(hex);
  obj?.traverse((m) => { if (!m.isMesh || !m.material) return; own(m); for (const mat of [].concat(m.material)) { if (!mat.color) continue; mat.color.lerp(c, mix); mat.userData.c0 = mat.color.clone(); if (mat.emissive) { mat.emissive.copy(c).multiplyScalar(0.12); mat.userData.e0 = mat.emissive.clone(); } } });
}
// A glowing line with an arrowhead from one thing to the next (it grows from a to b): shows the order of the signal steps.
// a and b can be objects (followed as they move) or world points. Thickness follows the stage zoom.
const linkGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), linkCone = new THREE.ConeGeometry(1, 1, 14);
function link(a, b, color, ref = stages.cell, base = 0.0065) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.9, toneMapped: false });
  const g = new THREE.Group(); scene.add(g); spawned.push(g);
  const cyl = new THREE.Mesh(linkGeo, mat), cone = new THREE.Mesh(linkCone, mat); cyl.renderOrder = 12; cone.renderOrder = 12; g.add(cyl, cone);
  const st = { k: 0, mat };
  const Y = new THREE.Vector3(0, 1, 0);
  const u = (dt) => {
    if (!g.parent) { updaters.delete(u); return; }
    g.visible = !!ref.visible && (a.isVector3 || isShown(a)) && (b.isVector3 || isShown(b));
    if (!g.visible) return;
    st.k = Math.min(1, st.k + dt * speed / 0.8);
    const pa = a.isVector3 ? a : wpos(a), pbF = b.isVector3 ? b : wpos(b);
    const r = base * wscale(ref), cl = r * 4.2, full = pbF.clone().sub(pa), L = full.length();
    if (L < cl * 1.5) { g.visible = false; return; }
    const dir = full.clone().normalize(), start = pa.clone().add(dir.clone().multiplyScalar(Math.min(L * 0.18, r * 5))), end = pbF.clone().sub(dir.clone().multiplyScalar(Math.min(L * 0.18, r * 5)));
    const tip = start.clone().lerp(end, smooth(st.k)), seg = tip.distanceTo(start) - cl;
    const q = new THREE.Quaternion().setFromUnitVectors(Y, dir);
    cyl.visible = seg > 1e-4; cyl.quaternion.copy(q); cyl.scale.set(r, Math.max(1e-4, seg), r); cyl.position.copy(start).add(dir.clone().multiplyScalar(seg / 2));
    cone.quaternion.copy(q); cone.scale.set(r * 2.4, cl, r * 2.4); cone.position.copy(tip).sub(dir.clone().multiplyScalar(cl / 2));
  };
  u.temp = true; updaters.add(u);
  g.userData.dim = (on) => { mat.opacity = on ? 0.22 : 0.9; mat.color.set(on ? 0x6b7681 : color); };
  return g;
}
function chain(objs, color, ref, stagger = 0.35) { const ls = []; objs.filter(Boolean).forEach((o, i, arr) => { if (i) go((async () => { await wait(S(stagger * (i - 1))); ls.push(link(arr[i - 1], o, color, ref)); })()); }); return ls; }
// ---------- the pathway strip: the whole cascade at a glance; each step lights up as it is narrated
const CASCADE = [
  { name: 'Histamine route', col: '#4aa3ff', steps: ['Gastrin', 'ECL cell', 'Histamine', 'H2', 'Gs', 'Adenylyl cyclase', 'cAMP', 'PKA'] },
  { name: 'Nerve route', col: '#f0b13b', steps: ['Nerve', 'Acetylcholine', 'M3', 'Gq', 'PLC', 'IP3 + DAG', 'Ca²⁺ store', 'Ca²⁺', 'PKC'] },
  { name: 'Gastrin route', col: '#e46fa8', steps: ['Gastrin', 'CCK2', 'Gq', 'PLC', 'Ca²⁺'] },
];
const casc = { lit: [-1, -1, -1], cur: null, end: false, blocked: false };
const strip = panel(1.24, 0.27, (g, W, H) => {
  roundRect(g, 0, 0, W, H, 34, 'rgba(12,17,23,0.9)');
  g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 3; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 32); g.stroke();
  const rowH = (H - 40) / 3, x0 = 300, xEnd = W - 330;
  CASCADE.forEach((r, ri) => {
    const y = 20 + rowH * ri + rowH / 2;
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 34px ${UI_FONT}`; g.fillStyle = casc.lit[ri] >= 0 ? r.col : '#5d6973'; g.fillText(r.name, 34, y);
    g.font = `700 30px ${UI_FONT}`;
    const ws = r.steps.map((s) => g.measureText(s).width + 40), gap = 30, total = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
    const k = Math.min(1, (xEnd - x0) / total); let x = x0;
    r.steps.forEach((s, si) => {
      const w = ws[si] * k, on = si <= casc.lit[ri], cur = casc.cur && casc.cur[0] === ri && casc.cur[1] === si;
      if (cur) { roundRect(g, x - 6, y - 32, w + 12, 64, 32, '#ffffff'); }
      roundRect(g, x, y - 26, w, 52, 26, on ? r.col : 'rgba(255,255,255,0.07)');
      g.fillStyle = on ? '#0b1016' : '#7d8a94'; g.textAlign = 'center'; g.font = `700 ${Math.round(30 * Math.max(0.8, k))}px ${UI_FONT}`; g.fillText(s, x + w / 2, y + 1);
      x += w;
      if (si < r.steps.length - 1) { g.strokeStyle = on ? r.col : '#3b454e'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + gap * k - 8, y); g.stroke(); }
      x += gap * k;
    });
    g.strokeStyle = casc.lit[ri] >= r.steps.length - 1 ? r.col : '#3b454e'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - gap * k + 8, y); g.lineTo(xEnd + 40, H / 2); g.stroke();
  });
  roundRect(g, xEnd + 40, H / 2 - 56, W - xEnd - 70, 112, 30, casc.end ? '#2bb8a8' : 'rgba(43,184,168,0.18)');
  g.fillStyle = casc.end ? '#04201d' : '#7fd8ce'; g.textAlign = 'center'; g.font = `800 36px ${UI_FONT}`; g.fillText('Proton pump', xEnd + 40 + (W - xEnd - 70) / 2, H / 2 - 14);
  g.font = `600 26px ${UI_FONT}`; g.fillText('acid secretion', xEnd + 40 + (W - xEnd - 70) / 2, H / 2 + 24);
  if (casc.blocked) { const x0 = xEnd + 40, w = W - xEnd - 70; g.strokeStyle = '#ff6b5b'; g.lineWidth = 12; g.beginPath(); g.moveTo(x0 + 20, H / 2 - 46); g.lineTo(x0 + w - 20, H / 2 + 46); g.moveTo(x0 + w - 20, H / 2 - 46); g.lineTo(x0 + 20, H / 2 + 46); g.stroke();
    roundRect(g, x0 + 10, H / 2 + 62, w - 20, 44, 22, '#b9a5e6'); g.fillStyle = '#1b1030'; g.font = `800 26px ${UI_FONT}`; g.fillText('OMEPRAZOLE', x0 + w / 2, H / 2 + 85); }
}, 2400);
const STRIP_HOME = new THREE.Vector3(0, 0.9, -0.98);
strip.visible = false; strip.material.depthTest = false; strip.renderOrder = 16; placeUI(strip, STRIP_HOME.x, STRIP_HOME.y, STRIP_HOME.z); strip.scale.setScalar(0.8);
function cstep(r, i) { casc.lit[r] = Math.max(casc.lit[r], i); casc.cur = [r, i]; strip.userData.redraw(); }
function cascReset(on = true) { casc.lit = [-1, -1, -1]; casc.cur = null; casc.end = false; casc.blocked = false; strip.position.copy(STRIP_HOME); strip.scale.setScalar(0.8); face(strip); strip.visible = on; strip.userData.redraw(); }

// ---------- "you are here": stomach → wall → gland → cell → flat view (always in the same corner, never in the way)
let mapLvl = -1;
const MAP_NAMES = ['Stomach', 'Stomach wall', 'Gland', 'Parietal cell', 'Cell, opened flat'];
const minimap = panel(0.5, 0.11, (g, W, H) => {
  if (mapLvl < 0) return;
  roundRect(g, 0, 0, W, H, 26, 'rgba(12,17,23,0.82)');
  const n = 4, w = (W - 40) / n;
  const idx = Math.min(mapLvl, 3);
  for (let i = 0; i < n; i++) {
    const x = 20 + i * w + w / 2, y = H / 2 - 8, on = i === idx, done = i < idx;
    g.strokeStyle = on ? '#57e0d1' : done ? '#7d8a94' : '#3b454e'; g.fillStyle = on ? 'rgba(87,224,209,0.25)' : 'rgba(255,255,255,0.04)'; g.lineWidth = on ? 6 : 4;
    g.beginPath();
    if (i === 0) { g.ellipse(x, y, 34, 24, -0.5, 0, Math.PI * 2); }                                            // stomach
    else if (i === 1) { g.rect(x - 36, y - 20, 72, 40); }                                                       // wall
    else if (i === 2) { g.rect(x - 38, y - 12, 76, 24); }                                                       // gland
    else { g.moveTo(x, y - 26); g.quadraticCurveTo(x + 34, y + 4, x + 18, y + 24); g.lineTo(x - 18, y + 24); g.quadraticCurveTo(x - 34, y + 4, x, y - 26); }   // pear-shaped cell
    g.fill(); g.stroke();
    g.fillStyle = on ? '#57e0d1' : '#7d8a94'; g.font = `700 24px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(i === 3 && mapLvl === 4 ? 'Cell (flat)' : MAP_NAMES[i], x, H - 22);
    if (i < n - 1) { g.fillStyle = '#3b454e'; g.fillText('›', 20 + (i + 1) * w, y); }
  }
}, 1100);
minimap.material.depthTest = false; minimap.renderOrder = 17; minimap.visible = false; placeUI(minimap, -0.74, 2.04, -1.42);
function mapLevel(l) { mapLvl = l; minimap.visible = l >= 0; minimap.userData.redraw(); }

// colour key for the drug journey (what each colour is)
let keyItems = [];
const colourKey = panel(0.42, 0.2, (g, W, H) => {
  roundRect(g, 0, 0, W, H, 26, 'rgba(12,17,23,0.88)');
  g.font = `700 26px ${UI_FONT}`; g.fillStyle = '#7d8a94'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('COLOUR KEY', 24, 28);
  keyItems.forEach(([col, ring, text], i) => { const y = 72 + i * 46; g.beginPath(); g.arc(44, y, 15, 0, Math.PI * 2); g.fillStyle = col; g.fill(); if (ring) { g.lineWidth = 7; g.strokeStyle = ring; g.stroke(); } g.fillStyle = COL.ink; g.font = `600 28px ${UI_FONT}`; g.fillText(text, 78, y); });
}, 700);
colourKey.material.depthTest = false; colourKey.renderOrder = 17; colourKey.visible = false; placeUI(colourKey, 0.7, 1.52, -1.15);
function showKey(items) { keyItems = items; colourKey.visible = !!items.length; colourKey.userData.redraw(); }
// cell state tag
let tagText = 'PARIETAL CELL · RESTING';
const tag = panel(0.62, 0.11, (g, W, H) => { roundRect(g, 0, 0, W, H, 24, COL.panel); g.fillStyle = COL.ink; g.font = `700 44px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tagText, W / 2, H / 2 + 2); }, 900);
tag.visible = false; tag.material.depthTest = false; tag.renderOrder = 16; placeUI(tag, 0.66, 1.33, -0.88); tag.scale.setScalar(0.4);
const setTag = (t) => { tagText = t; tag.userData.redraw(); };

// tooltip for H+, K+, ATP (S07)
let tipText = '';
const tip = panel(0.5, 0.12, (g, W, H) => { if (!tipText) return; roundRect(g, 0, 0, W, H, 22, COL.panel); g.fillStyle = COL.ink; g.font = `500 34px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; wrapText(g, tipText, W / 2, H / 2, W - 40, 40); }, 900);
tip.visible = false; tip.renderOrder = 30; scene.add(tip);

// ---------- labels: every molecule and structure is named, appearing as the narration mentions it
function labelPanel(text, w = 0.22, color = 'rgba(12,18,24,0.9)') {
  const h = w * 0.24;
  const p = panel(w, h, (g, W, H) => {
    roundRect(g, 2, 2, W - 4, H - 4, (H - 4) * 0.5, color);
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 3; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, (H - 6) * 0.5); g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = Math.round(H * 0.5); g.font = `600 ${fs}px ${UI_FONT}`; while (g.measureText(text).width > W - H && fs > 10) { fs -= 2; g.font = `600 ${fs}px ${UI_FONT}`; }
    g.fillText(text, W / 2, H / 2 + 2);
  }, 720);
  p.renderOrder = 15; p.material.depthTest = false; p.userData.billboard = true; return p;   // annotations always readable, never hidden inside a model
}
// A tag floating above its target with a thin leader line. follow=true keeps it on a moving target.
// Labels keep a constant apparent size (scaled with distance) and only the group being narrated is shown, so they never pile up.
const pinsAll = new Set();
let pinSeq = 0;
let activeGroups = new Set(['places', 'always']);
function focus(...names) {
  activeGroups = new Set(['always', ...names]);
  // a label group brought back into focus shows again (its fade timer restarts)
  for (const r of pinsAll) if (names.includes(r.group) && r.group !== 'places') r.age = 0;
}
// labels that tell the learner WHERE they are stay; labels for things already explained fade after a while
const LABEL_LIFE = 10;
const KEEP_LABEL = /BLOOD|INSIDE|STOMACH|To the stomach|Gland channel|CANALICULUS|Basolateral|Canalicular|blocked|Still signalling|This one|Esophagus|Stomach|sphincter|Secretory canaliculus/;
// Labels: re-placed every frame (they stay a fixed size and distance from their target even when the scene zooms or turns),
// and never overlap: later labels step out of the way of earlier ones.
updaters.add((dt) => {
  const cam = wpos(camera), cq = wquat(camera);
  const R = new THREE.Vector3(1, 0, 0).applyQuaternion(cq), U = new THREE.Vector3(0, 1, 0).applyQuaternion(cq), Fw = new THREE.Vector3(0, 0, -1).applyQuaternion(cq);
  const placed = [];
  const list = [...pinsAll].sort((a, b) => a.id - b.id);
  for (const r of list) {
    if (!r.g.parent) { pinsAll.delete(r); continue; }
    r.g.visible = activeGroups.has(r.group) && r.enabled;
    if (!r.g.visible || !r.target.parent) continue;
    r.age = (r.age || 0) + dt * speed;
    const fadeOut = !r.keep && r.age > LABEL_LIFE;
    r.life = Math.max(0, Math.min(1, (r.life ?? 1) + (fadeOut ? -1.5 : 3) * dt));
    if (r.life <= 0.01) { r.g.visible = false; continue; }
    const t = wpos(r.target), lp = t.clone().add(new THREE.Vector3(r.dx, r.dy, 0));
    const v = lp.clone().sub(cam), fz = Math.max(0.05, v.dot(Fw)), d = v.length();
    const sc = Math.min(1.9, Math.max(0.5, d / 1.5)), hw = (r.w * sc) / 2 / fz, hh = (r.w * 0.24 * sc) / 2 / fz + 0.012;
    const x = v.dot(R) / fz; let y = v.dot(U) / fz + r.off / fz;
    // avoid every label already placed (screen-space boxes)
    for (let it = 0; it < 6; it++) {
      const hit = placed.find((q) => Math.abs(q.x - x) < q.hw + hw && Math.abs(q.y - y) < q.hh + hh);
      if (!hit) break;
      y = y >= hit.y ? hit.y + hit.hh + hh : hit.y - hit.hh - hh;
    }
    placed.push({ x, y, hw, hh });
    const want = (y - v.dot(U) / fz) * fz;
    r.off += (want - r.off) * Math.min(1, dt * 6);
    const ps = wscale(r.g) || 1;
    r.p.position.copy(r.g.worldToLocal(lp.clone().add(U.clone().multiplyScalar(r.off))));
    r.p.scale.setScalar((r.grow * r.life * sc) / ps);
    const lineTop = lp.clone().add(U.clone().multiplyScalar(r.off - r.w * 0.12 * sc));
    r.geo.setFromPoints([r.g.worldToLocal(lineTop), r.g.worldToLocal(t.clone())]);
    r.dot.position.copy(r.g.worldToLocal(t.clone())); r.dot.scale.setScalar((0.006 * r.life * sc) / ps); r.line.material.opacity = 0.7 * r.life;
  }
});
function pin(target, text, o = {}) {
  if (!target) return null;
  const { dy = 0.14, dx = 0, w = 0.22, parent = stages.cell, group = 'always' } = o;
  const g = new THREE.Group(); parent.add(g); spawned.push(g);
  const p = labelPanel(text, w); g.add(p);
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.7, depthTest: false }));
  line.renderOrder = 14; g.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false })); dot.renderOrder = 14; g.add(dot);
  const rec = { id: ++pinSeq, g, p, geo, dot, line, target, dx, dy, w, off: 0, group, grow: 0.001, enabled: true, age: 0, life: 1, keep: o.keep ?? KEEP_LABEL.test(text) }; pinsAll.add(rec); g.userData.pinRec = rec;
  go(tween(0.35, (k) => { rec.grow = Math.max(0.001, smooth(k)); }));
  if (activeGroups.has(group)) attend(target);
  return g;
}

// ---------- view: bring what is being explained to the front at eye level; the learner can turn and zoom it
const VIEW = { F: new THREE.Vector3(0, 1.4, -1.15), stage: null, attn: null, attnUntil: 0 };
const CAP_SPOT = new THREE.Vector3(0, 1.88, -1.35);
const stageHomes = new Map();
const homeOf = (st) => { if (!stageHomes.has(st)) stageHomes.set(st, { p: st.position.clone(), q: st.quaternion.clone(), s: st.scale.x }); return stageHomes.get(st); };
// Glide (translate + scale) a stage so that a world point lands in front of the learner. Slow and eased for comfort.
function frameTo(st, worldPt, zoom = 1, dur = 2.4, at = VIEW.F) {
  homeOf(st); VIEW.stage = st;
  const L = st.worldToLocal(worldPt.clone()), s0 = st.scale.x, s1 = homeOf(st).s * zoom, p0 = st.position.clone();
  const p1 = at.clone().sub(L.clone().multiplyScalar(s1).applyQuaternion(st.quaternion));
  if (dur <= 0) { st.position.copy(p1); st.scale.setScalar(s1); return Promise.resolve(); }
  return tween(S(dur), (k) => { const e = smooth(k); st.position.lerpVectors(p0, p1, e); st.scale.setScalar(s0 + (s1 - s0) * e); });
}
function userTurn(da, dz) {
  const st = VIEW.stage; if (!st || !st.visible) return;
  const F = VIEW.F, h = homeOf(st);
  if (da) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), da); st.position.sub(F).applyQuaternion(q).add(F); st.quaternion.premultiply(q); }
  if (dz) { const s = THREE.MathUtils.clamp(st.scale.x * (1 + dz), h.s * 0.35, h.s * 6), f = s / st.scale.x; st.position.sub(F).multiplyScalar(f).add(F); st.scale.setScalar(s); }
}
// "Look here": when the part being explained is outside your view, an arrow at the edge of your view points to it.
function attend(o, secs = 5) { VIEW.attn = o; VIEW.attnUntil = performance.now() / 1000 + secs; }
const lookArrow = new THREE.Group();
{
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 24), new THREE.MeshBasicMaterial({ color: 0x57e0d1, transparent: true, depthTest: false }));
  m.rotation.z = -Math.PI / 2; m.renderOrder = 40; lookArrow.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.036, 32), new THREE.MeshBasicMaterial({ color: 0x57e0d1, transparent: true, opacity: 0.6, depthTest: false })); ring.renderOrder = 40; lookArrow.add(ring);
  lookArrow.visible = false; camera.add(lookArrow);
}
updaters.add((dt, t) => {
  const o = VIEW.attn;
  if (!o || !o.parent || performance.now() / 1000 > VIEW.attnUntil || !isShown(o)) { lookArrow.visible = false; return; }
  const l = camera.worldToLocal(wpos(o));
  const ang = Math.atan2(Math.hypot(l.x, l.y), -l.z);
  if (l.z < 0 && ang < 0.42) { lookArrow.visible = false; return; }
  let dx = l.x, dy = l.y; if (Math.hypot(dx, dy) < 1e-3) dx = 1; const n = Math.hypot(dx, dy); dx /= n; dy /= n;
  lookArrow.visible = true; lookArrow.position.set(dx * 0.3, dy * 0.2, -0.9); lookArrow.rotation.z = Math.atan2(dy, dx);
  lookArrow.children[0].position.x = 0.01 * Math.sin(t * 6);
});
// eye height: content is designed for a 1.6 m eye line; seated or standing, the learner sees it the same way
function fitEyeHeight() {
  if (!renderer.xr.isPresenting) return;
  const h = wpos(camera).y - rig.position.y; if (h < 0.6 || h > 2.3) return;
  const want = THREE.MathUtils.clamp(1.6 - h, -0.45, 0.8);
  if (Math.abs(want - rig.position.y) > 0.07) rig.position.y = want;
}

// ------------------------------------------------------------------ asset loading
const ASSETS = ['A01_ParietalCell_Kit', 'A03_ProtonPump_HK_ATPase', 'A03_ProtonPump_HK_ATPase_LOD1', 'A03_MembraneSlab_CloseUp',
  'A02_Receptor_H2', 'A02_Receptor_M3', 'A02_Receptor_CCK2', 'A15_Gs', 'A15_Gq', 'A15_AdenylylCyclase', 'A15_PLC', 'A15_IP3',
  'A06_Histamine', 'A06_Acetylcholine', 'A06_Gastrin', 'A07_cAMP', 'A07_Ca2plus', 'A07_PKA', 'A07_PKC',
  'A08_Hplus', 'A08_Kplus', 'A08_ATP', 'A08_ADP', 'A09_Omeprazole_Inactive', 'A09_Sulfenamide_Active', 'A10_SS_Bond_1m', 'A11_Clinic_Room_Patient',
  'A14_BloodVessel_Segment', 'A16_CarbonicAnhydrase', 'A16_Clminus', 'A16_HCO3minus', 'A15_DAG',
  'A01b_ParietalCell_Cutaway', 'A12_Oesophagus_Stomach_Torso', 'A14_ECL_Cell', 'A14_Nerve_Ending', 'A11b_Patient', 'A12b_Heart', 'A12c_Villi', 'A13b_Gland'];
const T = {};          // templates
let clinicAnim = null;
async function loadAll() {
  const loader = new GLTFLoader(); let done = 0;
  const bar = document.querySelector('#prog i');
  const one = async (n) => {
    let lastErr = null;
    for (const ext of ['.glb', '.gltf.json']) {                       // .glb on GitHub Pages; .gltf.json where .glb can't be served
      for (let attempt = 0; attempt < 2; attempt++) {
        try { return await loader.loadAsync(`./assets/${n}${ext}`); } catch (e) { lastErr = e; }
      }
    }
    throw new Error(`${n}: ${lastErr?.message || lastErr}`);
  };
  // load a few at a time (gentler on the headset's network and memory)
  const queue = [...ASSETS];
  const worker = async () => { while (queue.length) { const n = queue.shift(); const g = await one(n); T[n] = g.scene; T[n].userData.animations = g.animations; bar.style.width = `${(++done / ASSETS.length) * 100}%`; } };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
function clone(n) { return T[n].clone(true); }

// ------------------------------------------------------------------ build the stages
const stages = {};
const MS = 0.4;              // pumps inside the cell kit
const RMS = 0.92;            // receptors, G proteins and signals: shown larger so they read at table distance (not to scale)
const ROFF = RMS / 0.7;      // keep their spacing in proportion
const CELL = 0.45;           // 6 m kit -> 2.7 m table-top diorama
let vessel = null, clinicCap = null;
let kit, sockets = {}, pumps = [], pumpSockets = [], sacs = [], microvilli, rec = {};
let closeUp, closeUpPump, closeUpSlab;
let mixer = null;

const LOGO_PXR = Object.assign(new Image(), { src: './assets/logo_pharmaxr_dark.png' }), LOGO_BPS = Object.assign(new Image(), { src: './assets/logo_bps_dark.png' }), LOGO_MARK = Object.assign(new Image(), { src: './assets/logo_pharmaxr_mark.png' });
let creditsPanel = null;
function buildStages() {
  for (const n of ['start', 'intro', 'clinic', 'torso', 'gland', 'cutaway', 'villi', 'cell', 'closeUp', 'transport', 'cards', 'credits']) { stages[n] = new THREE.Group(); stages[n].name = 'Stage_' + n; scene.add(stages[n]); }

  // S01 clinic: player spawn at the origin, patient straight ahead
  const clinic = clone('A11_Clinic_Room_Patient'); stages.clinic.add(clinic);
  clinic.updateMatrixWorld(true);
  const spawn = find(clinic, 'A11_Spawn_Player'), patient = find(clinic, 'A11_Patient_Body') || find(clinic, 'A11_Patient_Rig');
  if (spawn) { const sp = wpos(spawn); clinic.position.x -= sp.x; clinic.position.z -= sp.z; clinic.updateMatrixWorld(true); }
  if (patient) {
    const d = new THREE.Box3().setFromObject(patient).getCenter(new THREE.Vector3()); d.y = 0;
    const ang = Math.atan2(d.x, -d.z);           // rotate so the patient is at -Z
    const pivot = new THREE.Group(); stages.clinic.add(pivot); pivot.add(clinic); pivot.rotation.y = ang;
    pivot.updateMatrixWorld(true);
    const pc = new THREE.Box3().setFromObject(patient).getCenter(new THREE.Vector3());
    pivot.position.z += Math.max(0, -pc.z - 2.0);          // bring the patient to about 2 m in front of the learner
  }
  stages.clinic.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clinic); clinic.position.y -= box.min.y;
  stages.clinic.updateMatrixWorld(true);
  clinicPatient = patient;
  if (patient) { const pb = new THREE.Box3().setFromObject(patient); const c = pb.getCenter(new THREE.Vector3()); clinicCap = new THREE.Vector3(c.x, pb.max.y + 0.42, c.z + 0.25); }
  const head = buildPatient(patient);
  if (head && head !== PT.root) { const hp = wpos(head); clinicPatient = head; clinicCap = new THREE.Vector3(hp.x, hp.y + 0.5, hp.z + 0.25); }
  clinic.traverse((o) => { if (o.isMesh && o.material && o.material.transparent === false) o.material.side = THREE.FrontSide; });
  const clips = T['A11_Clinic_Room_Patient'].userData.animations;
  if (clips && clips.length) { mixer = new THREE.AnimationMixer(clinic); mixer.clipAction(clips[0]).play(); }

  // S06 cell diorama
  kit = clone('A01_ParietalCell_Kit'); kit.scale.setScalar(CELL); kit.position.set(0, 0.75, -1.9); stages.cell.add(kit);
  kit.updateMatrixWorld(true);
  const canal = find(kit, 'A01_Lumen_Canaliculus');
  // blood side (receptors) towards the learner, acid channel away (-Z)
  if (canal) {
    const bb = new THREE.Box3().setFromObject(canal), d = bb.getCenter(new THREE.Vector3()).sub(kit.position); d.y = 0;
    if (d.lengthSq() > 1e-4) { kit.rotation.y += Math.atan2(d.x, -d.z); kit.updateMatrixWorld(true); }
  }
  kit.rotation.x = 0.72; kit.updateMatrixWorld(true);     // tilted towards the learner: you look down into the cell, nothing hides behind its wall
  for (const n of ['H2', 'M3', 'CCK2']) sockets[n] = find(kit, 'A01_Socket_' + n);
  const atSocket = (asset, sock, off = [0, 0, 0], sc = RMS) => { if (!sock) return null; const o = clone(asset); o.position.set(...off); o.scale.setScalar(sc); sock.add(o); return o; };
  rec.H2 = atSocket('A02_Receptor_H2', sockets.H2); rec.M3 = atSocket('A02_Receptor_M3', sockets.M3); rec.CCK2 = atSocket('A02_Receptor_CCK2', sockets.CCK2);
  // G proteins on the inner leaflet next to their receptor; adenylyl cyclase in the membrane; PLC just inside
  const o3 = (a) => a.map((v) => v * ROFF);
  rec.Gs = atSocket('A15_Gs', sockets.H2, o3([-0.33, -0.2, 0.12]));
  rec.AC = atSocket('A15_AdenylylCyclase', sockets.H2, o3([-0.72, 0, 0]));
  rec.GqM3 = atSocket('A15_Gq', sockets.M3, o3([-0.33, -0.2, 0.12]));
  rec.PLCM3 = atSocket('A15_PLC', sockets.M3, o3([-0.72, -0.22, 0.08]));
  rec.GqCCK2 = atSocket('A15_Gq', sockets.CCK2, o3([-0.33, -0.2, 0.12]));
  rec.PLCCCK2 = atSocket('A15_PLC', sockets.CCK2, o3([-0.72, -0.22, 0.08]));
  // each receptor wears its route's colour, the same colour as its signal line and the pathway board
  paint(rec.H2, ROUTE_COL.H2); paint(rec.M3, ROUTE_COL.ACh); paint(rec.CCK2, ROUTE_COL.Gas);
  // the cell membrane wall is see-through, so the proteins on its inner side (G proteins, adenylyl cyclase, PLC) are never hidden
  for (const n of ['A01_Membrane_Wall_1', 'A01_Membrane_Wall_2']) find(kit, n)?.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.42; m.material.depthWrite = false; } });
  pumpSockets = findAll(kit, 'A01_Socket_Pump_');
  pumps = pumpSockets.map((s) => atSocket('A03_ProtonPump_HK_ATPase_LOD1', s, [0, 0, 0], MS));
  sacs = findAll(kit, 'A04_Tubulovesicle_').filter((s) => !s.name.includes('StoredPump') && /A04_Tubulovesicle_\d\d$/.test(s.name));
  microvilli = find(kit, 'A05_Canaliculus_Microvilli');
  // the canaliculus wall is see-through too, so the drug and the acid inside the channel can be watched
  microvilli?.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.5; m.material.depthWrite = false; } });
  // capillary along the blood side: the drug (and the signals) arrive from here
  vessel = clone('A14_BloodVessel_Segment'); kit.add(vessel); vessel.scale.setScalar(0.75); vessel.position.set(0, 0.3, 3.15);
  const rbc = find(vessel, 'A14_RedBloodCells');
  if (rbc) { const x0 = rbc.position.x; updaters.add((dt, t) => { if (stages.cell.visible) rbc.position.x = x0 + ((t * 0.25) % 1.2) - 0.6; }); }

  // S07/S08 pump close-up, 1:1 molecular scale
  closeUp = stages.closeUp; closeUp.position.set(0, 1.45, -1.7);
  closeUpPump = clone('A03_ProtonPump_HK_ATPase'); closeUp.add(closeUpPump);
  closeUpSlab = clone('A03_MembraneSlab_CloseUp'); closeUp.add(closeUpSlab);
  closeUpSlab.scale.set(1, 1, 0.5); closeUpSlab.position.z = -0.75;   // cut edge runs through the pump: side-on cross-section
  addCloseUpLabels();

  buildTransport();
  buildBody();
  buildGut();
  buildChoice();
  buildJourney();

  // S00 start screen: PharmaXR logo, title, the two routes, BPS acknowledgement
  const logo = (img, g, cx, y, h) => { if (img.complete && img.naturalWidth) { const w = (h * img.naturalWidth) / img.naturalHeight; g.drawImage(img, cx - w / 2, y, w, h); } };
  const start = panel(1.0, 0.72, (g, W, H) => {
    roundRect(g, 0, 0, W, H, 34, COL.panel);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    logo(LOGO_PXR, g, W / 2, 28, 236);
    g.fillStyle = COL.ink; g.font = `600 42px ${UI_FONT}`; g.fillText('Module 1 · How omeprazole lowers stomach acid', W / 2, 312);
    g.fillStyle = COL.muted; g.font = `500 30px ${UI_FONT}`; g.fillText('Point at a button and pull the trigger  ·  Press A to continue', W / 2, 640);
    g.font = `500 25px ${UI_FONT}`; g.fillText('Raise your left hand for the menu: Back · Replay · Subtitles · Next', W / 2, 682);
    logo(LOGO_BPS, g, W / 2, 708, 108);
    g.font = `400 22px ${UI_FONT}`; g.fillText('Teaching scenario · simplified for learning · ' + VERSION, W / 2, H - 22);
  }, 1200);
  start.position.set(0, 1.52, -1.6); face(start); stages.start.add(start);
  for (const im of [LOGO_PXR, LOGO_BPS]) im.addEventListener('load', () => { start.userData.redraw(); creditsPanel?.userData.redraw(); });
  const b1 = button('SHOWCASE · 3 MIN', 0.42, 0.11, () => { mode = 'showcase'; pressed = true; }, 52);
  b1.position.set(-0.23, 1.43, -1.58); face(b1); stages.start.add(b1);
  const b2 = button('FULL LESSON · SELF-PACED', 0.42, 0.11, () => { mode = 'full'; pressed = true; }, 46);
  b2.position.set(0.23, 1.43, -1.58); face(b2); stages.start.add(b2);

  // S10 cards
  const card = (txt, x) => { const c = panel(0.52, 0.3, (g, W, H) => { roundRect(g, 0, 0, W, H, 30, COL.panel); g.fillStyle = COL.ink; g.font = `800 62px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; wrapText(g, txt, W / 2, H / 2, W - 80, 74); }, 800); c.position.set(x, 1.6, -1.6); face(c); stages.cards.add(c); };
  card('DIFFERENT SIGNALS. ONE PUMP.', -0.28); card('THE DRUG IS ACTIVATED WHERE ITS TARGET IS.', 0.28);
  // credits (grant agreement 6.1: the acknowledgement statement appears on all public material)
  const cr = creditsPanel = panel(1.1, 0.84, (g, W, H) => {
    roundRect(g, 0, 0, W, H, 34, COL.panel); g.textAlign = 'center'; g.textBaseline = 'middle';
    logo(LOGO_PXR, g, W / 2, 26, 170);
    g.fillStyle = COL.muted; g.font = `500 34px ${UI_FONT}`; g.fillText('Module 1 · How omeprazole lowers stomach acid', W / 2, 232);
    const L = [['Created by', 'Sodeeq Adebayo Adeniran, University of Ibadan'], ['Pharmacology supervisor', 'Dr O. Akinola'], ['Narration', 'Sodeeq Adebayo Adeniran'], ['3D patient', 'Microsoft Rocketbox (MIT licence)']];
    L.forEach(([a, b], i) => { g.fillStyle = COL.muted; g.font = `500 26px ${UI_FONT}`; g.fillText(a, W / 2, 296 + i * 66); g.fillStyle = COL.ink; g.font = `600 32px ${UI_FONT}`; g.fillText(b, W / 2, 328 + i * 66); });
    logo(LOGO_BPS, g, W / 2, 566, 150);
    g.fillStyle = COL.teal; g.font = `600 30px ${UI_FONT}`; g.fillText('This work was supported by the British Pharmacological Society', W / 2, 744);
    g.fillStyle = COL.muted; g.font = `400 24px ${UI_FONT}`; g.fillText('Teaching prototype · simplified for learning · not yet evaluated · ' + VERSION, W / 2, H - 44);
  }, 1400);
  cr.position.set(0, 1.6, -1.7); face(cr); stages.credits.add(cr);
  const resetBtn = button('START AGAIN', 0.36, 0.11, () => { pressed = true; }); resetBtn.position.set(0, 1.08, -1.66); face(resetBtn); stages.credits.add(resetBtn);
}

function labelAt(text, bg, pos, wm = 0.3, hm = 0.1) {
  const p = panel(wm, hm, (g, W, H) => { roundRect(g, 0, 0, W, H, 22, bg); g.fillStyle = '#fff'; g.font = `700 ${Math.round(H * 0.46)}px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; wrapText(g, text, W / 2, H / 2 + 2, W - 30, H * 0.5); }, 600);
  p.position.copy(pos); p.userData.billboard = true; return p;
}
function addCloseUpLabels() {
  const L = new THREE.Group(); L.name = 'Labels'; closeUp.add(L);
  closeUp.updateMatrixWorld(true);
  const hL = find(closeUpPump, 'A03_Path_H_Lumen'), kC = find(closeUpPump, 'A03_Path_K_Cyto');
  const loc = (o) => closeUp.worldToLocal(wpos(o));
  if (hL) L.add(labelAt('H+ OUT ↑', 'rgba(190,46,40,0.92)', loc(hL).add(new THREE.Vector3(-0.34, 0.24, 0.05))));
  if (kC) L.add(labelAt('K+ IN ↓', 'rgba(38,140,76,0.92)', loc(kC).add(new THREE.Vector3(0.38, -0.22, 0.05))));
  L.add(labelAt('Secretory channel (stomach side)', 'rgba(15,20,27,0.85)', new THREE.Vector3(-0.75, 0.45, 0), 0.5, 0.08));
  L.add(labelAt('Inside the cell', 'rgba(15,20,27,0.85)', new THREE.Vector3(-0.75, -0.45, 0), 0.3, 0.08));
}
updaters.add(() => { scene.traverseVisible((o) => { if (o.userData.billboard) o.lookAt(wpos(camera)); }); });

// interactive UI living outside the stages
let pressed = false, answer = -1;
const activateBtn = button('ACTIVATE CELL', 0.46, 0.13, () => { pressed = true; });
placeUI(activateBtn, -0.78, 1.25, -1.1); activateBtn.visible = false;
const question = new THREE.Group(); scene.add(question); question.visible = false;
{
  const q = panel(0.78, 0.66, (g, W, H) => { roundRect(g, 0, 0, W, H, 30, COL.panel); g.fillStyle = COL.ink; g.font = `700 48px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; wrapText(g, 'What would happen if we block the H2 receptor?', W / 2, 90, W - 80, 58); }, 1000);
  q.position.set(-0.9, 1.42, -1.25); face(q); question.add(q);
  const opts = ['Acid secretion stops completely', 'Acid secretion falls, but other signals still work', 'Acid secretion increases'];
  opts.forEach((t, i) => { const b = button(t, 0.7, 0.115, () => { answer = i; }, 44); b.position.set(-0.9, 1.53 - i * 0.145, -1.24); face(b); b.translateZ(0.004); question.add(b); });
}

// ------------------------------------------------------------------ snapshot / clean world
let snapshot = [];
const spawned = [];
function takeSnapshot() {
  snapshot = [];
  for (const s of Object.values(stages)) s.traverse((o) => snapshot.push({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible, m: o.morphTargetInfluences ? [...o.morphTargetInfluences] : null }));
}
function cleanWorld() {
  epoch++;
  for (const t of [...tweens]) { tweens.delete(t); t.rej(CANCEL); }
  for (const o of spawned) o.removeFromParent();
  spawned.length = 0;
  for (const u of [...updaters]) if (u.temp) updaters.delete(u);
  for (const r of snapshot) { r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); r.o.visible = r.v; if (r.m) r.o.morphTargetInfluences.splice(0, r.m.length, ...r.m); }
  for (const s of Object.values(stages)) tint(s, 1);
  currentAudio?.pause(); hideSub();
  showStage(null);
  for (const u of [activateBtn, question, gauge, tag, tip, strip, minimap, colourKey, gaugeNote]) u.visible = false;
  gauge.position.copy(GAUGE_HOME); face(gauge); gauge.scale.setScalar(0.85);
  VIEW.attn = null; lookArrow.visible = false;
  if (typeof contBtn !== 'undefined') { contBtn.visible = false; waitingContinue = false; }
  capAnchor = null;
  if (typeof pinsAll !== 'undefined') { pinsAll.clear(); activeGroups = new Set(['places', 'always']); }
  pressed = false; answer = -1; pumpFrozen = true;
  routes = { H2: [], Ca: [] };
}
function cleanWorldKeepRun() {
  for (const o of spawned) o.removeFromParent(); spawned.length = 0;
  for (const u of [...updaters]) if (u.temp) updaters.delete(u);
  for (const r of snapshot) { r.o.position.copy(r.p); r.o.quaternion.copy(r.q); r.o.scale.copy(r.s); r.o.visible = r.v; if (r.m) r.o.morphTargetInfluences.splice(0, r.m.length, ...r.m); }
  for (const st of Object.values(stages)) tint(st, 1);
  pinsAll.clear(); activeGroups = new Set(['places', 'always']);
}
function showStage(name) { for (const [n, s] of Object.entries(stages)) s.visible = n === name; VIEW.stage = ['torso', 'gland', 'cutaway', 'villi', 'cell', 'closeUp', 'transport'].includes(name) ? stages[name] : null; if (name === 'cell' && kit) cellOverview(0); if (typeof mapLevel === 'function') mapLevel({ torso: 0, gland: 2, cutaway: 3, cell: 4, closeUp: 4, transport: 4 }[name] ?? -1); }
// the whole flat cell, tilted towards you, at a comfortable distance
const CELL_VIEW = new THREE.Vector3(0, 1.2, -1.45);
function cellOverview(dur = 2.4) { const st = stages.cell; if (dur <= 0) { const h = homeOf(st); st.position.copy(h.p); st.quaternion.copy(h.q); st.scale.setScalar(h.s); st.updateMatrixWorld(true); } const c = new THREE.Box3().setFromObject(kit).getCenter(new THREE.Vector3()); return frameTo(st, c, 0.52, dur, CELL_VIEW); }

function spawn(name, worldPos, worldScale, parent = stages.cell, opts = {}) {
  const o = clone(name); parent.add(o); spawned.push(o);
  setWorldPos(o, worldPos); setWorldScale(o, worldScale);
  if (opts.random !== false) o.quaternion.random();
  if (opts.floaty) addFloaty(o, opts.floaty);
  if (opts.pulse) addPulse(o);
  if (opts.info) o.userData.info = opts.info;
  return o;
}
function addFloaty(o, amp) {
  const base = o.position.clone(), ph = Math.random() * 10;
  const u = (dt, t) => { if (!o.parent) return updaters.delete(u); o.position.y = base.y + Math.sin(t * 1.3 + ph) * amp; o.rotateY(0.35 * dt); };
  u.temp = true; updaters.add(u); o.userData.floaty = u;
}
function addPulse(o) {
  const s0 = o.scale.x;
  const u = (dt, t) => { if (!o.parent) return updaters.delete(u); o.scale.setScalar(s0 * (1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 3)))); };
  u.temp = true; updaters.add(u); o.userData.pulse = u;
}

// ------------------------------------------------------------------ cell states
const cellScale = () => wscale(kit);
const anchor = (n) => find(kit, 'A01_Anchor_' + n);
function setResting() { pumps.forEach((p) => p && p.scale.setScalar(0)); sacs.forEach((s) => (s.visible = true)); morph(microvilli, 'Active', 0); setTag('PARIETAL CELL · RESTING'); }
function setActive() { pumps.forEach((p) => p && p.scale.setScalar(MS)); sacs.forEach((s) => (s.visible = false)); morph(microvilli, 'Active', 1); setTag('PARIETAL CELL · ACTIVE'); }
let routes = { H2: [], Ca: [] };
function lightRoutes() {
  const cs = cellScale(), ms = RMS * cs, amp = 0.012;
  const pocket = (r, n) => find(r, `A02_Receptor_${n}_LigandPocket`);
  routes.H2.push(spawn('A06_Histamine', wpos(pocket(rec.H2, 'H2') || sockets.H2), ms, stages.cell, { pulse: true }));
  routes.Ca.push(spawn('A06_Acetylcholine', wpos(pocket(rec.M3, 'M3') || sockets.M3), ms, stages.cell, { pulse: true }));
  routes.Ca.push(spawn('A06_Gastrin', wpos(pocket(rec.CCK2, 'CCK2') || sockets.CCK2), ms, stages.cell, { pulse: true }));
  routes.H2.push(rec.H2, rec.Gs, rec.AC); routes.Ca.push(rec.M3, rec.CCK2, rec.GqM3, rec.PLCM3, rec.GqCCK2, rec.PLCCCK2);
  const rnd = (r) => new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).multiplyScalar(r);
  const camp = wpos(anchor('cAMP_Region')), cas = wpos(anchor('CaStore'));
  for (let i = 0; i < 5; i++) routes.H2.push(spawn('A07_cAMP', camp.clone().add(rnd(0.08)), ms, stages.cell, { floaty: amp }));
  for (let i = 0; i < 9; i++) routes.Ca.push(spawn('A07_Ca2plus', cas.clone().add(rnd(0.09)), ms, stages.cell, { floaty: amp }));
  const mid = cas.clone().lerp(wpos(sockets.M3), 0.5);
  for (let i = 0; i < 2; i++) routes.Ca.push(spawn('A15_IP3', mid.clone().add(rnd(0.04)), ms, stages.cell, { floaty: amp }));
}
function cellBackground() {
  const list = [];
  kit.traverse((o) => { if (!o.isMesh) return; let p = o; while (p && p !== kit) { if (p.name.startsWith('A01_Socket')) return; p = p.parent; } list.push(o); });
  return list;
}

// ------------------------------------------------------------------ pump cycle (S07/S08)
let pumpFrozen = true;
async function pumpLoop(P = closeUpPump, parent = closeUp) {
  const hC = find(P, 'A03_Path_H_Cyto'), hL = find(P, 'A03_Path_H_Lumen'), kL = find(P, 'A03_Path_K_Lumen'), kC = find(P, 'A03_Path_K_Cyto'), atpS = find(P, 'A03_ATP_Site');
  const U = up(P), L = 0.35 * wscale(P);
  const ions = [];
  const ion = (n, pos, info) => { const o = spawn(n, pos, wscale(P), parent, { random: false, info }); ions.push(o); return o; };
  const flyAway = (o, dir, dist, dur) => { const from = wpos(o), to = from.clone().add(dir.clone().multiplyScalar(dist)), s0 = o.scale.x; return go(tween(dur, (k) => { setWorldPos(o, from.clone().lerp(to, smooth(k))); if (k > 0.6) o.scale.setScalar(s0 * (1 - (k - 0.6) / 0.4)); }).then(() => o.removeFromParent())); };
  pumpFrozen = false;
  const stopped = () => { if (!pumpFrozen) return false; for (const o of ions) go(scaleTo(o, 0, 0.3)); return true; };
  while (!pumpFrozen) {
    const a = ion('A08_ATP', wpos(atpS).sub(U.clone().multiplyScalar(L)), 'ATP: the energy source that drives the pump');
    go(moveTo(a, wpos(atpS), 0.45 / speed));
    const h = ion('A08_Hplus', wpos(hC).sub(U.clone().multiplyScalar(L * 0.6)), 'H+ (hydrogen ion): pumped OUT of the cell into the secretory channel');
    await moveTo(h, wpos(hC), 0.4 / speed); if (stopped()) return;
    go(morphTo(P, 'Conformation_E2', 1, 0.5 / speed));                    // E1 -> E2
    await moveTo(h, wpos(hL), 0.65 / speed); if (stopped()) return;
    flyAway(h, U, L * 1.6, 1.6 / speed);
    const ap = wpos(a); a.removeFromParent();
    flyAway(ion('A08_ADP', ap, 'ADP: what is left after ATP is used'), U.clone().negate(), L, 1.4 / speed);
    const k = ion('A08_Kplus', wpos(kL).add(U.clone().multiplyScalar(L * 0.6)), 'K+ (potassium ion): brought IN to the cell in exchange');
    await moveTo(k, wpos(kL), 0.35 / speed); if (stopped()) return;
    go(morphTo(P, 'Conformation_E2', 0, 0.5 / speed));                    // E2 -> E1
    await moveTo(k, wpos(kC), 0.65 / speed); if (stopped()) return;
    flyAway(k, U.clone().negate(), L * 1.4, 1.6 / speed);
    await wait(0.4 / speed); ions.length = 0;
  }
  stopped();
}

// ------------------------------------------------------------------ fade
const fadeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1, depthTest: false, depthWrite: false, side: THREE.BackSide });
const fadeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), fadeMat); fadeSphere.renderOrder = 999; camera.add(fadeSphere);
const fadeTo = (a, d) => { const f = fadeMat.opacity; return tween(d, (k) => { fadeMat.opacity = f + (a - f) * k; fadeSphere.visible = fadeMat.opacity > 0.001; }); };
const fadeIn = () => fadeTo(0, 0.6);

let mode = 'showcase', waitingContinue = false;
const contBtn = button('CONTINUE  ›', 0.3, 0.075, () => { pressed = true; }, 52);
contBtn.visible = false; contBtn.renderOrder = 21; scene.add(contBtn);
const contTarget = () => subTarget().add(new THREE.Vector3(0, -(capAnchor ? 0.12 * capAnchor.w / 0.86 : 0.12), 0));
updaters.add((dt) => { if (!contBtn.visible) return; contBtn.scale.setScalar(capAnchor ? capAnchor.w / 0.86 : 1); contBtn.position.lerp(contTarget(), 1 - Math.exp(-3 * dt)); contBtn.lookAt(wpos(camera)); });
// Full lesson: every beat waits for the learner (trigger anywhere, or the CONTINUE button). Showcase: short pause only.
async function step(showcasePause = 0.6, label = 'CONTINUE  \u203a') {
  if (mode !== 'full') { await wait(S(showcasePause)); return; }
  pressed = false; waitingContinue = true; contBtn.userData.setLabel(label);
  contBtn.position.copy(contTarget()); contBtn.visible = true;
  try { while (!pressed) await wait(0.1); } finally { contBtn.visible = false; waitingContinue = false; pressed = false; }
}
// ---------- quick checks: one short question at a key moment, a friendly answer, then on (learner-paced)
// ---------- key points: after each part (full lesson only), the main facts stay on screen until the learner continues
const KP = {     // short on purpose: two or three facts per part (less to read; the scene already showed it)
  S02: ['The LES is a ring of muscle at the lower end of the esophagus, where it joins the stomach.', 'In GERD it relaxes when it should not, so acid flows back up and burns.'],
  S03: ['Acid is made in gastric glands in the stomach wall, by parietal cells.'],
  S04: ['At rest, the proton pumps are stored inside the cell, in small sacs (tubulovesicles).', 'Receptors sit on the blood side. Acid leaves through the canaliculus.'],
  S05: ['Histamine \u2192 H2 \u2192 Gs \u2192 adenylyl cyclase \u2192 cAMP \u2192 PKA', 'Acetylcholine (M3) and gastrin (CCK2) \u2192 Gq \u2192 PLC \u2192 calcium \u2192 PKC', 'Tip: Histamine goes with cAMP. ACh and Gastrin go with Calcium.'],
  S06: ['Switched on, the sacs fuse with the canaliculus. The pumps are now in place.'],
  S07: ['Carbonic anhydrase: CO\u2082 + H\u2082O \u2192 H\u207a + HCO\u2083\u207b', 'The pump uses ATP to move H\u207a out (and K\u207a in). Cl\u207b follows: together, hydrochloric acid.'],
  S08choice: ['Omeprazole is a proton pump inhibitor (PPI): it blocks the final step, the pump.'],
  S08journey: ['Each granule has an enteric coating, because acid destroys omeprazole.', 'It is absorbed in the small intestine and reaches the parietal cell in the blood.'],
  S08: ['In the acidic canaliculus omeprazole picks up H\u207a, is trapped, and becomes its active form (a sulfenamide).', 'The active form bonds permanently (covalent bond to cysteine) to the pump. Signals still arrive, but acid falls.'],
  S08daily: ['Blocked pumps stay blocked. Acid returns only as new pumps are made, so once a day works.', 'It blocks working pumps, so take it 30 to 60 minutes before breakfast.'],
  S08better: ['One capsule 30 to 60 minutes before breakfast, swallowed whole with water.', 'The full effect builds up over a few days.'],
  S09: ['An H2 blocker stops only the histamine route; acetylcholine and gastrin still work.', 'Omeprazole blocks the pump itself, the step every route shares.'],
  PREVIEW: ['The full lesson takes about 12 minutes, at the learner\u2019s own pace, with narration.',
    'It covers: GERD and the LES; the parietal cell; the three signals (H2 and cAMP; M3, CCK2 and calcium); how acid is made; choosing a medicine; omeprazole\u2019s journey; activation and irreversible block; once-daily dosing.',
    'Built from a survey of 417 students. Expert review and a full study come next.'],
  S10: ['GERD: the LES lets stomach acid flow back up.', 'Three signals switch on the parietal cell: histamine (cAMP), acetylcholine and gastrin (calcium).', 'All of them lead to one final step: the proton pump (H\u207a out, K\u207a in).', 'Omeprazole is activated in the acidic canaliculus and blocks the pump permanently.', 'So: once a day, 30 to 60 minutes before breakfast.'],
};
const KP_TITLE = { S02: 'Reflux', S03: 'Where acid is made', S04: 'The parietal cell', S05: 'Three signals', S06: 'The cell switches on', S07: 'Making acid', S08choice: 'The medicine', S08journey: 'The drug\u2019s journey', S08: 'Omeprazole at work', S08daily: 'Why once a day', S08better: 'Pharmacist\u2019s advice to the patient', S09: 'H2 blocker vs omeprazole', S10: 'What you learned', PREVIEW: 'This was a 3-minute preview' };
async function recap(key, label = 'CONTINUE  \u203a', showFor = 0) {
  if ((mode !== 'full' && !showFor) || !KP[key]) { await step(0.3, label); return; }
  const lines = KP[key], W = 1500, padX = 56, lh = 50, maxW = W - padX * 2 - 40;
  const mc = document.createElement('canvas').getContext('2d'); mc.font = `600 40px ${UI_FONT}`;
  const wrap = (t) => { const out = []; let line = ''; for (const w of t.split(' ')) { const s = line ? line + ' ' + w : w; if (mc.measureText(s).width > maxW && line) { out.push(line); line = w; } else line = s; } out.push(line); return out; };
  const wrapped = lines.map(wrap), nLines = wrapped.reduce((a, l) => a + l.length, 0);
  const Hpx = 150 + nLines * lh + (lines.length - 1) * 22 + 40, wm = 0.92, hm = wm * Hpx / W;
  const p = panel(wm, hm, (g, Wc, Hc) => {
    roundRect(g, 0, 0, Wc, Hc, 36, 'rgba(12,17,23,0.96)'); g.strokeStyle = 'rgba(87,224,209,0.65)'; g.lineWidth = 5; g.beginPath(); g.roundRect(3, 3, Wc - 6, Hc - 6, 34); g.stroke();
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#57e0d1'; g.font = `800 30px ${UI_FONT}`; g.fillText(key === 'PREVIEW' ? 'PHARMAXR \u00b7 MODULE 1' : 'KEY POINTS', padX, 56);
    g.fillStyle = COL.ink; g.font = `800 44px ${UI_FONT}`; g.fillText(KP_TITLE[key] || '', padX, 104);
    let y = 160 + lh / 2; g.font = `600 40px ${UI_FONT}`;
    wrapped.forEach((ls) => { g.fillStyle = '#57e0d1'; g.beginPath(); g.arc(padX + 10, y, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = COL.ink; ls.forEach((l) => { g.fillText(l, padX + 40, y); y += lh; }); y += 22; });
  }, W);
  p.material.depthTest = false; p.renderOrder = 22;
  const head = wpos(camera), f = new THREE.Vector3(0, 0, -1).applyQuaternion(wquat(camera)); f.y = 0; if (f.lengthSq() < 1e-3) f.set(0, 0, -1); f.normalize();
  const c = head.clone().add(f.clone().multiplyScalar(1.05)); c.y = head.y - 0.02 + Math.max(0, hm / 2 - 0.25);
  p.position.copy(c); p.lookAt(head); scene.add(p); spawned.push(p);
  p.scale.setScalar(0.01); go(scaleTo(p, 1, S(0.35)));
  const prevCap = capAnchor; capAnchor = { pos: c.clone().add(new THREE.Vector3(0, -hm / 2 + 0.06, 0)).add(f.clone().multiplyScalar(0.02)), w: 0.86 };
  try { await step(showFor || 0.3, label); } finally { capAnchor = prevCap; p.visible = false; }
}
async function ask(qText, opts, correct, why, at = new THREE.Vector3(0, 1.42, -1.05)) {
  if (mode !== 'full') return;
  const G = new THREE.Group(); scene.add(G); spawned.push(G);
  let fb = '', ok = null;
  const head = panel(0.84, 0.2, (g, W, H) => {
    roundRect(g, 0, 0, W, H, 30, 'rgba(12,17,23,0.95)'); g.strokeStyle = 'rgba(87,224,209,0.6)'; g.lineWidth = 4; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 28); g.stroke();
    g.fillStyle = '#57e0d1'; g.font = `800 28px ${UI_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('QUICK CHECK', 36, 34);
    g.fillStyle = COL.ink; g.font = `700 40px ${UI_FONT}`; wrapText2(g, qText, 36, H / 2 + 22, W - 72, 48);
  }, 1300);
  head.material.depthTest = false; head.renderOrder = 21; head.position.copy(at).add(new THREE.Vector3(0, 0.27, 0)); face(head); G.add(head);
  const btns = opts.map((t, i) => { const b = button(t, 0.8, 0.095, () => { if (ok === null) answer = i; }, 30); b.position.copy(at).add(new THREE.Vector3(0, 0.07 - i * 0.115, 0.01)); face(b); G.add(b); return b; });
  const fbP = panel(0.84, 0.26, (g, W, H) => { if (!fb) return; roundRect(g, 0, 0, W, H, 30, ok ? 'rgba(20,80,70,0.96)' : 'rgba(90,40,30,0.96)'); g.fillStyle = '#ffffff'; g.font = `800 44px ${UI_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(ok ? 'Yes, that’s it.' : 'Not quite. Here’s why:', 36, 48); g.font = `600 38px ${UI_FONT}`; wrapText2(g, why, 36, H / 2 + 30, W - 72, 46); }, 1300);
  fbP.material.depthTest = false; fbP.renderOrder = 21; fbP.visible = false; G.add(fbP);
  answer = -1; let t = 0;
  while (answer < 0 && t < 90) { await wait(0.1); t += 0.1 * speed; }
  const a = answer < 0 ? correct : answer; ok = a === correct;
  btns.forEach((b, i) => { b.userData.enabled = false; b.userData.redraw(false, i === correct); });
  fb = why; fbP.position.copy(at).add(new THREE.Vector3(0, 0.07 - opts.length * 0.115 - 0.06, 0.01)); face(fbP); fbP.visible = true; fbP.userData.redraw();
  await step(0, 'GOT IT  ›');
  G.visible = false;
}
async function waitPress(auto = 0) { pressed = false; let t = 0; while (!pressed && (!auto || t < auto)) { await wait(0.1); t += 0.1 * speed; } pressed = false; }
const S = (s) => s / speed;     // scaled seconds


// ------------------------------------------------------------------ S07 (full lesson): how the cell makes acid — a molecular cross-section
// blood side | basolateral membrane (Cl-/HCO3- exchanger) | cytoplasm (carbonic anhydrase) | canalicular membrane (pump, K+ channel, Cl- channel) | canaliculus
let tp = null;   // references for the transport scene
function atom(color, r) { return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ color, roughness: 0.35 })); }
function molecule(kind) {
  const g = new THREE.Group();
  const C = 0x3b4048, O = 0xe8453c, H = 0xf2f2f2;
  if (kind === 'CO2') { g.add(atom(C, 0.045)); for (const sx of [-1, 1]) { const o = atom(O, 0.042); o.position.x = sx * 0.075; g.add(o); } }
  if (kind === 'H2O') { const o = atom(O, 0.045); g.add(o); for (const a of [-52, 52]) { const h = atom(H, 0.028); const r = a * Math.PI / 180; h.position.set(Math.sin(r) * 0.06, -Math.cos(r) * 0.06, 0); g.add(h); } }
  if (kind === 'H2CO3') { g.add(atom(C, 0.045)); [[0, 0.08], [-0.07, -0.04], [0.07, -0.04]].forEach(([x, y], i) => { const o = atom(O, 0.042); o.position.set(x, y, 0); g.add(o); if (i) { const h = atom(H, 0.026); h.position.set(x * 1.75, y * 1.9, 0.01); g.add(h); } }); }
  return g;
}
function channel(color, n = 8, ring = 0.1, len = 0.34) {        // a membrane transporter drawn as a barrel of helices (schematic)
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 6, 12), mat); c.rotation.z = Math.PI / 2; c.position.set(0, Math.cos(a) * ring, Math.sin(a) * ring); g.add(c); }
  return g;
}
function buildTransport() {
  const T0 = stages.transport; T0.position.set(0, 1.42, -2.25); T0.scale.setScalar(0.62);
  const mem = (x) => { const m = clone('A03_MembraneSlab_CloseUp'); m.rotation.z = Math.PI / 2; m.scale.set(0.8, 0.8, 0.13); m.position.set(x, 0, 0); T0.add(m); return m; };
  const baso = mem(-1.05), apical = mem(1.05);
  const plane = (x, w, color, op) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); p.position.set(x, 0, -0.55); T0.add(p); return p; };
  const blood = plane(-1.85, 1.3, 0x8e1f2b, 0.35), lumen = plane(1.85, 1.3, 0x2a4a5a, 0.35);
  const pumpT = clone('A03_ProtonPump_HK_ATPase'); pumpT.rotation.z = -Math.PI / 2; pumpT.position.set(1.05, 0, 0); T0.add(pumpT);
  const ae = channel(0xe08a3a, 12, 0.16, 0.36); ae.position.set(-1.05, 0, 0); T0.add(ae);
  const kch = channel(0x2ecc71, 6, 0.07, 0.36); kch.position.set(1.05, 0.72, 0.05); T0.add(kch);
  const clch = channel(0xf4d03f, 6, 0.07, 0.36); clch.position.set(1.05, -0.72, 0.05); T0.add(clch);
  const ca = clone('A16_CarbonicAnhydrase'); ca.position.set(-0.25, -0.15, 0.05); ca.scale.setScalar(0.9); T0.add(ca);
  tp = { T0, baso, apical, blood, lumen, pumpT, ae, kch, clch, ca };
}
async function S07full() {
  // start in the SAME parietal cell (now switched on), mark the strip we zoom into: blood side -> inside the cell -> canaliculus
  showStage('cell'); setActive(); tag.visible = false; tint(cellBackground(), 0.6);
  await fadeIn();
  {
    const a = wpos(vessel), b = new THREE.Box3().setFromObject(find(kit, 'A01_Lumen_Canaliculus')).getCenter(new THREE.Vector3());
    const band = link(a, b, '#57e0d1', stages.cell, 0.035); band.children.forEach((m) => { m.material.opacity = 0.5; });
    const mid = new THREE.Object3D(); stages.cell.add(mid); spawned.push(mid); setWorldPos(mid, a.clone().lerp(b, 0.5));
    pin(mid, 'Zooming into this strip of the same cell', { dy: 0.16, w: 0.42 });
    await wait(S(3.2));
    const P = stages.cell, f = a.clone().lerp(b, 0.5), p0 = P.position.clone(), s0 = P.scale.x;
    go(tween(S(1.4), (k) => { const g = 1 + 0.9 * smooth(k); P.scale.setScalar(s0 * g); P.position.copy(f.clone().add(p0.clone().sub(f).multiplyScalar(g))); }));
    await wait(S(0.8)); await fadeTo(1, S(0.5));
    cleanWorldKeepRun();
  }
  showStage('transport'); gauge.visible = true; setAcid(0.3, true); setCaption(new THREE.Vector3(0, 1.98, -1.5), 0.9);
  const ST = stages.transport, AT = new THREE.Vector3(0, 1.38, -1.4);
  const look = (x, y, z) => go(frameTo(ST, L(x, y), z, 2.4, AT));
  const done = (g, obj) => { if (g?.userData.pinRec) g.userData.pinRec.enabled = false; if (obj) go(tintTo([obj], 1, 0.35, S(0.8))); };   // explained: step back (coherence)
  const T0 = tp.T0, L = (x, y, z = 0.12) => T0.localToWorld(new THREE.Vector3(x, y, z));
  const lab = (obj, text, o = {}) => pin(obj, text, { parent: T0, w: 0.3, ...o });
  const put = (kind, x, y, s = 1) => { const m = molecule(kind); T0.add(m); spawned.push(m); m.position.set(x, y, 0.12); m.scale.setScalar(s); return m; };
  const asset = (n, x, y, s = 1) => { const o = spawn(n, L(x, y), s * wscale(T0), T0, { random: false }); return o; };
  const travel = (o, pts, dur) => movePath(o, pts.map(([x, y]) => L(x, y)), S(dur));
  frameTo(ST, L(0, 0), 1.0, 0, AT);
  await fadeIn();
  lab(tp.blood, 'BLOOD', { dy: 0.62, dx: 0, w: 0.2 }); lab(tp.lumen, 'CANALICULUS → gland → STOMACH', { dy: 0.62, w: 0.46 });
  { const mid = new THREE.Object3D(); T0.add(mid); spawned.push(mid); mid.position.set(0, 0, 0.12); lab(mid, 'INSIDE THE PARIETAL CELL', { dy: 0.62, w: 0.4 }); }
  lab(tp.baso, 'Basolateral membrane', { dy: -1.0, w: 0.34 }); lab(tp.apical, 'Canalicular membrane', { dy: -1.0, w: 0.34 });
  let co2, h2o, h2co3, hs = [], hco3, cl, lCO2, lH2O, lCA, lH2CO3, lHCO3, lAE, lCl, lClCh;
  // split into steps with short pauses, so each chemical step can be seen before the next one starts
  await play('S07a1', {
    3.4: () => {                                                      // CO2 diffuses in from the blood; water is already in the cell
      co2 = put('CO2', -1.75, 0.25); h2o = put('H2O', 0.2, 0.35);
      lCO2 = lab(co2, 'CO\u2082', { dy: 0.16, w: 0.14 }); lH2O = lab(h2o, 'H\u2082O', { dy: 0.16, w: 0.14 }); look(-0.8, 0.1, 1.15);
      go(travel(co2, [[-1.75, 0.25], [-1.05, 0.12], [-0.55, 0.0], [-0.38, -0.05]], 4.2)); go(travel(h2o, [[0.2, 0.35], [-0.05, 0.1], [-0.12, -0.05]], 4.2));
    },
  });
  await wait(S(1.2));
  await play('S07a2', {
    0.15: () => { look(-0.25, 0.0, 1.3); glowPulse([tp.ca], 3); lCA = lab(tp.ca, 'Carbonic anhydrase (enzyme)', { dy: -0.38, w: 0.36 }); },
    3.65: () => {                                                      // CO2 + H2O -> H2CO3 at the enzyme
      for (const m of [co2, h2o]) if (m) go(scaleTo(m, 0, S(0.5))); done(lCO2); done(lH2O);
      h2co3 = put('H2CO3', -0.25, 0.02, 0.001); go(scaleTo(h2co3, 1, S(0.6)));
      lH2CO3 = lab(h2co3, 'H\u2082CO\u2083 (carbonic acid)', { dy: 0.18, w: 0.32 });
    },
  });
  await wait(S(2.0));
  await play('S07a3', {
    0.85: () => {                                                     // H2CO3 -> H+ + HCO3-
      if (h2co3) go(scaleTo(h2co3, 0, S(0.4))); done(lH2CO3);
      const h = asset('A08_Hplus', -0.25, 0.05); hs.push(h); hco3 = asset('A16_HCO3minus', -0.25, 0.0);
      go(travel(h, [[-0.25, 0.05], [0.0, 0.3]], 1.2)); go(travel(hco3, [[-0.25, 0.0], [-0.45, -0.3]], 1.2));
      lab(h, 'H\u207a', { dy: 0.14, w: 0.1 }); lHCO3 = lab(hco3, 'HCO\u2083\u207b (bicarbonate)', { dy: 0.15, w: 0.3 });
    },
  });
  await wait(S(2.5));
  await play('S07a4', {
    0.15: () => { done(lCA, tp.ca); look(0.4, 0.1, 1.15); if (hs[0]) go(travel(hs[0], [[0.0, 0.3], [0.45, 0.2], [0.72, 0.05]], 3.0)); },      // H+ to the pump (cytoplasmic side),
  });
  await wait(S(1.5));
  await play('S07a5', {
    0.17: () => {                                                     // Cl-/HCO3- exchanger: bicarbonate out, chloride in
      look(-1.05, 0.0, 1.2); glowPulse([tp.ae], 2); lAE = lab(tp.ae, 'Cl\u207b/HCO\u2083\u207b exchanger', { dy: 0.42, w: 0.34 });
      if (hco3) go(travel(hco3, [[-0.45, -0.3], [-0.85, -0.05], [-1.05, 0], [-1.6, 0.15]], 3.4));
      cl = asset('A16_Clminus', -1.7, -0.2); lCl = lab(cl, 'Cl\u207b', { dy: 0.14, w: 0.1 });
      go(travel(cl, [[-1.7, -0.2], [-1.25, -0.05], [-1.05, 0], [-0.8, -0.2], [-0.2, -0.45]], 4.2));
    },
  });
  await wait(S(2.0));
  await play('S07a6', {
    0.17: () => {                                                     // chloride exits through the Cl- channel into the canaliculus
      done(lAE, tp.ae); done(lHCO3); look(0.9, -0.3, 1.15); glowPulse([tp.clch], 2); lClCh = lab(tp.clch, 'Cl\u207b channel', { dy: -0.22, w: 0.2 });
      if (cl) go(travel(cl, [[-0.2, -0.45], [0.6, -0.68], [1.05, -0.72], [1.55, -0.55]], 3.0));
    },
  });
  await wait(S(1.5));
  await play('S07a7', {
    0.13: () => {                                                     // the pump runs: H+ out, K+ in; K+ returns to the lumen through the K+ channel
      if (hs[0]) go(scaleTo(hs[0], 0, S(0.4))); done(lClCh, tp.clch);
      look(1.05, 0.1, 1.25);
      lab(tp.pumpT, 'Proton pump', { dy: 0.0, dx: 0, w: 0.22 });
      lab(tp.kch, 'K\u207a channel', { dy: 0.22, w: 0.2 });
      go(pumpLoop(tp.pumpT, T0));
    },
    2.43: () => {                                                     // H+ and Cl- accumulate in the canaliculus; it becomes acidic (no "HCl" particle is drawn)
      for (let i = 0; i < 14; i++) { const n = i % 2 ? 'A16_Clminus' : 'A08_Hplus'; const o = asset(n, 1.4 + Math.random() * 0.7, (Math.random() - 0.5) * 1.6, 0.0001); go(scaleTo(o, 1, S(0.6 + i * 0.12))); addFloaty(o, 0.01); if (i < 2) lab(o, i ? 'Cl\u207b (chloride)' : 'H\u207a (hydrogen ion)', { dy: 0.14, w: 0.26 }); }
      go(tween(S(5), (k) => { tp.lumen.material.color.setRGB(0.16 + 0.7 * k, 0.29 - 0.08 * k, 0.35 - 0.25 * k); }));
      for (let i = 0; i < 2; i++) { const k = asset('A08_Kplus', 0.7, 0.72 + i * 0.05); go((async () => { await wait(S(1 + i * 1.5)); await travel(k, [[0.7, 0.72], [1.05, 0.72], [1.5, 0.8]], 2.2); })()); }   // K+ recycles to the lumen
      setAcid(0.85);
    },
  });
  await wait(S(1.0));
  await say('S07-N05', 0.4);
  if (mode === 'full') await recap('S07', 'BACK TO THE PATIENT  \u203a'); else await wait(S(3));
}


// ------------------------------------------------------------------ full lesson: body -> gland -> cell (S02 reflux, S03 descent, S04 cell at rest)
let bodyRef = null;
function buildBody() {
  // torso with oesophagus and stomach, centred in front of the learner at real size
  const torso = clone('A12_Oesophagus_Stomach_Torso'); stages.torso.add(torso);
  stages.torso.updateMatrixWorld(true);
  const tb = new THREE.Box3().setFromObject(torso), tc = tb.getCenter(new THREE.Vector3());
  torso.position.x -= tc.x; torso.position.z -= tc.z + 0.85; stages.torso.updateMatrixWorld(true);
  const les = find(torso, 'A12_Anchor_LowerOesophagus'), stom = find(torso, 'A12_Anchor_StomachBody');
  const lesP = les ? wpos(les) : new THREE.Vector3(0, 1.25, -0.85), stomP = stom ? wpos(stom) : lesP.clone().add(new THREE.Vector3(0.03, -0.12, 0));
  // lower oesophageal sphincter: a muscle ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.007, 12, 32), new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.5, emissive: 0x330a06 }));
  ring.rotation.x = Math.PI / 2; ring.position.copy(lesP); stages.torso.add(ring);
  // oesophagus lining overlay that lights up when acid burns it
  const oeso = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xff5a1f, emissive: 0xff3a00, emissiveIntensity: 0, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  oeso.position.copy(lesP).add(new THREE.Vector3(0, 0.05, 0)); stages.torso.add(oeso);
  // stomach acid: warning-orange droplets (colour is a teaching code, not the real colour)
  const acidMat = new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff4500, emissiveIntensity: 0.7, roughness: 0.3 });
  const acid = []; const acidG = new THREE.Group(); stages.torso.add(acidG);
  for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), acidMat); m.position.copy(stomP).add(new THREE.Vector3((Math.random() - 0.5) * 0.07, (Math.random() - 0.7) * 0.05, (Math.random() - 0.5) * 0.05)); acidG.add(m); acid.push(m); }
  // gland (stomach wall) and the cutaway parietal cell
  const gland = clone('A13b_Gland'); gland.scale.setScalar(0.3); stages.gland.add(gland);
  stages.gland.updateMatrixWorld(true); const gb = new THREE.Box3().setFromObject(gland), gc = gb.getCenter(new THREE.Vector3());
  gland.position.sub(gc).add(new THREE.Vector3(0, 1.3, -1.7));
  gland.traverse((o) => { if (o.isMesh && /Lumen/.test(o.name)) { o.material.transparent = true; o.material.opacity = 0.3; o.material.depthWrite = false; } });
  const cut = clone('A01b_ParietalCell_Cutaway');
  cut.traverse((o) => { if (o.isMesh && /GlandLumen|Neighbour/.test(o.name)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = /Lumen/.test(o.name) ? 0.3 : 0.14; o.material.depthWrite = false; } }); cut.scale.setScalar(0.56); cut.position.set(0.05, 1.22, -1.7); cut.rotation.y = -Math.PI / 4; stages.cutaway.add(cut);
  bodyRef = { torso, ring, oeso, acid, acidMat, lesP, stomP, gland, cut };
}
// ---------- the gut, measured from the model itself: esophagus centre line, stomach lumen, acid pool, LES muscle band, reflux column
let GUT = null;
function buildGut() {
  const T = bodyRef.torso, st = find(T, 'A12_Oesophagus_Stomach'); if (!st?.geometry) return;
  T.updateMatrixWorld(true);
  const toT = (o) => T.worldToLocal(wpos(o));
  const pa = st.geometry.attributes.position, V = [];
  for (let i = 0; i < pa.count; i++) V.push(new THREE.Vector3().fromBufferAttribute(pa, i));
  const topY = Math.max(...V.map((v) => v.y));
  // where the esophagus meets the stomach, measured from the model: the first level (going down) where the organ suddenly widens.
  // (The model's anchor sat half-way down the esophagus; the sphincter belongs at its lower end, at the junction with the stomach.)
  const widthAt = (y) => { const sl = V.filter((v) => Math.abs(v.y - y) < 0.0035); if (sl.length < 4) return null; const xs = sl.map((v) => v.x); return Math.max(...xs) - Math.min(...xs); };
  const ws = []; for (let y = topY - 0.006; y > topY - 0.06; y -= 0.004) { const w = widthAt(y); if (w) ws.push(w); }
  const w0 = ws.sort((a, b) => a - b)[Math.floor(ws.length / 2)] || 0.016;
  let jY = toT(find(T, 'A12_Anchor_LowerOesophagus')).y;
  for (let y = topY - 0.08; y > topY - 0.3; y -= 0.002) { const w = widthAt(y); if (w && w > 2.6 * w0) { jY = y + 0.004; break; } }
  const les = new THREE.Vector3(0, jY, 0);
  // centre line of the esophagus, slice by slice from the top down to just below the sphincter
  const line = [], radii = []; let prev = null;
  for (let k = 0; k <= 18; k++) {
    const y = topY - 0.004 - (k * (topY - 0.004 - (les.y - 0.004))) / 18;
    let sl = V.filter((v) => Math.abs(v.y - y) < 0.004);
    if (prev) sl = sl.filter((v) => Math.hypot(v.x - prev.x, v.z - prev.z) < 0.028);
    if (sl.length < 4) continue;
    const c = sl.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / sl.length); c.y = y;
    radii.push(sl.reduce((a, v) => a + Math.hypot(v.x - c.x, v.z - c.z), 0) / sl.length); line.push(c); prev = c;
  }
  const r = radii.slice(0, -3).reduce((a, b) => a + b, 0) / Math.max(1, radii.length - 3);
  const below = V.filter((v) => v.y < les.y - 0.035), sc = below.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / below.length);
  const minY = Math.min(...below.map((v) => v.y)), level = minY + (les.y - minY) * 0.42;
  const curve = new THREE.CatmullRomCurve3(line);
  // acid pool: the stomach's own shape, slightly smaller, filled up to a level (clipped) — the acid really sits inside the stomach
  const g = st.geometry.clone(); g.translate(-sc.x, -sc.y, -sc.z); g.scale(0.9, 0.9, 0.9); g.translate(sc.x, sc.y, sc.z);
  const plane = new THREE.Plane();
  const acidMat = new THREE.MeshPhysicalMaterial({ color: 0xff6a00, emissive: 0xff4a00, emissiveIntensity: 0.35, roughness: 0.15, transmission: 0, transparent: true, opacity: 0.62, side: THREE.DoubleSide, clippingPlanes: [plane], depthWrite: false });
  const pool = new THREE.Mesh(g, acidMat); pool.visible = false; pool.renderOrder = 3; T.add(pool);
  // the surface of the liquid
  const surfPts = V.filter((v) => Math.abs(v.y - level) < 0.004 && v.y < les.y - 0.02);
  let surf = null, surfC = null;
  if (surfPts.length > 6) {
    const cx = surfPts.reduce((a, v) => a + v.x, 0) / surfPts.length, cz = surfPts.reduce((a, v) => a + v.z, 0) / surfPts.length;
    surfC = new THREE.Vector3(cx, level, cz);
    const rx = Math.max(...surfPts.map((v) => Math.abs(v.x - cx))) * 0.88, rz = Math.max(...surfPts.map((v) => Math.abs(v.z - cz))) * 0.88;
    surf = new THREE.Mesh(new THREE.CircleGeometry(1, 48), acidMat.clone()); surf.material.clippingPlanes = []; surf.material.opacity = 0.5;
    surf.rotation.x = -Math.PI / 2; surf.scale.set(rx, rz, 1); surf.position.set(cx, level, cz); surf.visible = false; T.add(surf);
  }
  // lower esophageal sphincter: a thickened band of smooth muscle in the wall where the esophagus meets the stomach
  const n = line.length, bandPts = line.slice(Math.max(0, n - 4));
  const band = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bandPts), 24, r * 1.32, 28, false), new THREE.MeshStandardMaterial({ color: 0xb4453c, roughness: 0.55, emissive: 0x2a0806, transparent: true, opacity: 0.92 }));
  band.visible = false; T.add(band);
  const bandC = bandPts.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / bandPts.length);
  // refluxed acid inside the esophagus (drawn up from the stomach as it happens)
  const up = new THREE.CatmullRomCurve3([...line].reverse());
  const colGeo = new THREE.TubeGeometry(up, 60, r * 0.62, 12, false); colGeo.setDrawRange(0, 0);
  const column = new THREE.Mesh(colGeo, new THREE.MeshPhysicalMaterial({ color: 0xff6a00, emissive: 0xff4a00, emissiveIntensity: 0.5, transparent: true, opacity: 0.75, depthWrite: false }));
  column.renderOrder = 4; column.visible = false; T.add(column);
  // irritated lining (the burning)
  const lining = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.slice(0, Math.max(2, n - 3))), 48, r * 1.04, 20, false), new THREE.MeshStandardMaterial({ color: 0xff3b1f, emissive: 0xff2a00, emissiveIntensity: 0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  lining.visible = false; T.add(lining);
  const marker = (p) => { const o = new THREE.Object3D(); o.position.copy(p); T.add(o); return o; };
  try {
    const si = find(T, 'A12_SmallIntestine'); si.updateMatrixWorld(true);
    const M = new THREE.Matrix4().copy(st.matrixWorld).invert().multiply(si.matrixWorld), sp = si.geometry.attributes.position, I = [];
    for (let i = 0; i < sp.count; i++) I.push(new THREE.Vector3().fromBufferAttribute(sp, i).applyMatrix4(M));
    const sMin = Math.min(...V.map((v) => v.y)), bot = V.filter((v) => v.y < sMin + 0.007), bc = bot.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / bot.length);
    const upper = V.filter((v) => Math.abs(v.y - (sMin + 0.03)) < 0.004 && Math.hypot(v.x - bc.x, v.z - bc.z) < 0.03), uc = upper.length ? upper.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / upper.length) : bc.clone().add(new THREE.Vector3(0, 0.02, 0));
    let bv = I[0], bd = 1e9; for (const v of I) { const d = v.distanceTo(bc); if (d < bd) { bd = d; bv = v; } }
    const ring = I.filter((v) => v.distanceTo(bv) < 0.012), rc = ring.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / ring.length);
    const toSI = (v) => si.worldToLocal(st.localToWorld(v.clone()));
    const sleeve = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([uc, bc, rc].map(toSI)), 16, 0.0102 / wscale(si) * wscale(st), 20, false), si.material);
    sleeve.name = 'A12_Duodenum_Join'; si.add(sleeve);
  } catch (e) { console.warn('duodenum join', e); }
  GUT = { T, line, curve, r, les, sc, level, pool, surf, plane, acidMat, band, bandC: marker(bandC), column, colGeo, lining, stomachC: marker(surfC ? surfC.clone().setY(level - 0.012) : sc.clone()), esoMid: marker(line[Math.floor(n * 0.35)] || les), mouth: marker(line[0]) };
  // keep the liquid's clipping plane level with the model as the scene glides and zooms
  updaters.add(() => { if (!pool.visible) return; const p0 = T.localToWorld(new THREE.Vector3(sc.x, level, sc.z)), p1 = T.localToWorld(new THREE.Vector3(sc.x, level + 1, sc.z)); plane.setFromNormalAndCoplanarPoint(p0.clone().sub(p1).normalize(), p0); });
}
function showAcid(on) { if (!GUT) return; GUT.pool.visible = on; if (GUT.surf) GUT.surf.visible = on; }
function setAcidColour(k) { if (!GUT) return; const c = new THREE.Color(0xff6a00).lerp(new THREE.Color(0xd9e6a8), k); for (const m of [GUT.acidMat, GUT.surf?.material, GUT.column.material]) if (m) { m.color.copy(c); m.emissiveIntensity = 0.45 * (1 - k); } }
async function refluxUp(dur = 2.6, frac = 0.75) { const G = GUT; G.column.visible = true; const total = G.colGeo.index.count; await tween(S(dur), (k) => G.colGeo.setDrawRange(0, Math.floor((total * frac * smooth(k)) / 6) * 6)); }

async function zoomInto(focus, fromStage, toStage, dur = 4.5) {
  // Moving to the next level: a short, gentle glide towards the part we are entering, a soft fade, and the next level appears.
  // (No "balloon" swelling past the learner: learners found that distracting.)
  const fp0 = fromStage.position.clone(), fs0 = fromStage.scale.x, g1 = 1.8;
  const glide = Math.min(1.6, dur * 0.4);
  go(tween(S(glide), (k) => { const g = 1 + (g1 - 1) * smooth(k); fromStage.scale.setScalar(fs0 * g); fromStage.position.copy(focus.clone().add(fp0.clone().sub(focus).multiplyScalar(g))); }));
  await wait(S(glide * 0.55)); await fadeTo(1, S(0.5));
  fromStage.visible = false; fromStage.position.copy(fp0); fromStage.scale.setScalar(fs0);
  toStage.visible = true;
  await fadeTo(0, S(0.6));
}
async function S02() {
  showStage('torso'); const B = bodyRef, G = GUT, P = stages.torso, J = journey;
  const TA = new THREE.Vector3(0, 1.28, -0.95);
  setCaption(new THREE.Vector3(0, 1.84, -1.15), 0.8);
  resetJourneyLooks(); showCirculation(false); B.acid.forEach((m) => (m.visible = false)); B.ring.visible = false; B.oeso.visible = false;
  go(seeThrough(J.liver, 0.18, 0.01));
  setAcidColour(0); showAcid(true); G.band.visible = true; G.colGeo.setDrawRange(0, 0); G.column.visible = false;
  go(seeThrough(J.stomach, 0.3, 0.01)); go(seeThrough(J.ghost, 0.08, 0.01));
  frameTo(P, wpos(G.bandC).lerp(wpos(G.stomachC), 0.45), 1.7, 0, TA);
  await fadeIn();
  pin(G.esoMid, 'Esophagus (food pipe)', { parent: P, dy: 0.05, dx: -0.16, w: 0.26, group: 'r1' });
  pin(G.stomachC, 'Stomach (with its acid)', { parent: P, dy: -0.08, dx: 0.18, w: 0.3, group: 'r1' }); focus('r1');
  await play('S02_reflux', {
    0.1: () => { focus('r1', 'r2'); go(frameTo(P, wpos(G.bandC), 3.0, 2.6, TA)); glowPulse([G.band], 3); pin(G.bandC, 'Lower esophageal sphincter (LES): a thickened band of muscle in the wall', { parent: P, dy: -0.07, dx: -0.2, w: 0.5, group: 'r2' }); },
    3.8: () => {                                                                         // in reflux the sphincter relaxes and acid moves up
      focus('r2', 'r3');
      go(tween(S(1.2), (k) => { G.band.material.opacity = 0.92 - 0.45 * k; G.band.scale.setScalar(1); }));
      go(refluxUp(3.0, 0.8));
      go(frameTo(P, wpos(G.bandC).lerp(wpos(G.esoMid), 0.5), 2.6, 3.2, TA));
      go((async () => { await wait(S(1.6)); pin(G.esoMid, 'Acid moving up into the esophagus', { parent: P, dy: 0.06, dx: 0.2, w: 0.42, group: 'r3' }); })());
    },
    9.2: () => { G.lining.visible = true; go(tween(S(2.4), (k) => { G.lining.material.opacity = 0.45 * Math.min(1, k * 3); G.lining.material.emissiveIntensity = 0.9 * Math.sin(k * Math.PI * 3) ** 2; })); },   // the burning
    12.2: () => { focus('r1'); go(frameTo(P, wpos(G.bandC).lerp(wpos(G.stomachC), 0.45), 1.7, 2.4, TA)); glowPulse([J.stomach], 2); },
  });
  if (mode === 'full') {
    G.band.material.opacity = 0.92;
    await say('L02-N03', 0.6, { 3.4: () => go(tween(S(3), (k) => setAcidColour(k))), 4.2: () => pin(G.stomachC, 'Far less acidic', { parent: P, dy: 0.06, dx: -0.2, w: 0.22, group: 'r1' }) });
  }
  await recap('S02', 'WHERE IS THE ACID MADE?  \u203a');
}
async function S03() {
  showStage('torso'); const B = bodyRef; setCaption(new THREE.Vector3(0, 1.78, -1.0), 0.8);
  showCirculation(false); B.acid.forEach((m) => (m.visible = false)); B.ring.visible = false; B.oeso.visible = false; GUT.band.visible = true;
  mapLevel(0);
  await fadeIn();
  const G = stages.gland, gl = B.gland, A = (n) => find(gl, 'A13b_Anchor_' + n);
  await play('S03a', {
    2.6: () => go((async () => { setCaption(new THREE.Vector3(0, 1.95, -1.6), 0.9); await zoomInto(wpos(GUT.stomachC), stages.torso, G, 4.2); mapLevel(2); VIEW.stage = G;
      pin(A('Pit'), 'To the stomach (inside)', { parent: G, dy: 0.16, dx: 0.05, w: 0.3, group: 'g' }); pin(find(gl, 'A13b_Lumen'), 'Gland channel (lumen)', { parent: G, dy: 0.2, dx: -0.3, w: 0.28, group: 'g' }); focus('g'); })()),
    5.9: () => { pin(find(gl, 'A13b_ParietalCells'), 'Parietal cells (make the acid)', { parent: G, dy: 0.3, dx: -0.1, w: 0.32, group: 'g' }); },
  });
  // hold on the gland so it can be taken in, then pick out one parietal cell
  await wait(S(2.4));
  const chosen = A('ChosenParietal');
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.125, 48), new THREE.MeshBasicMaterial({ color: 0x57e0d1, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })); halo.renderOrder = 15; G.add(halo); spawned.push(halo);
  setWorldPos(halo, wpos(chosen)); halo.lookAt(wpos(camera)); pin(chosen, 'This one', { parent: G, dy: -0.14, w: 0.14, group: 'g' });
  await frameTo(G, wpos(chosen), 1.05, 2.4, new THREE.Vector3(0, 1.3, -1.35));
  halo.visible = false;
  await both2(play('S03b'), (async () => { await zoomInto(wpos(chosen), G, stages.cutaway, 3.4); mapLevel(3); VIEW.stage = stages.cutaway; setCaption(new THREE.Vector3(0, 1.92, -1.4), 0.85); })());
  await wait(S(0.8));
  await step(0.3, 'SHOW ME INSIDE  \u203a');
}
const both2 = (...ps) => Promise.all(ps);
async function S04() {
  showStage('cutaway'); const B = bodyRef, P = stages.cutaway; const CAP = new THREE.Vector3(0, 1.92, -1.4); setCaption(CAP, 0.85);
  tag.visible = false;
  const A = (n) => find(B.cut, 'A01b_Anchor_' + n), part = (n) => find(B.cut, 'A01b_' + n);
  const PARTS = ['Membrane', 'Canaliculus', 'Microvilli', 'Mitochondria', 'Nucleus', 'Tubulovesicles', 'Capillary', 'RBCs'];
  // only what is being described stays bright; the rest steps back
  const spot = (...keep) => { for (const n of PARTS) { const o = part(n); if (o) go(tintTo([o], o.userData.k ?? 1, keep.length && !keep.includes(n) ? 0.3 : 1, S(0.8), keep.includes(n) ? 0.12 : 0)); if (o) o.userData.k = keep.length && !keep.includes(n) ? 0.3 : 1; } };
  const TA = new THREE.Vector3(0, 1.32, -1.2);
  const centre = new THREE.Box3().setFromObject(B.cut).getCenter(new THREE.Vector3());
  frameTo(P, centre, 0.85, 0, TA);
  await fadeIn();
  const recs = [];
  const side = (o, text, dy, dx, col) => { const t = new THREE.Object3D(); P.add(t); spawned.push(t); setWorldPos(t, wpos(o)); pin(t, text, { parent: P, dy, dx, w: 0.3, group: 'always' }); };
  await play('S04_rest', {
    3.4: () => { focus('c1'); pin(B.cut, 'Parietal cell (at rest)', { parent: P, dy: -0.55, w: 0.3 }); },
    9.1: () => { side(part('Capillary'), 'BLOOD SIDE', -0.2, -0.12); side(A('ToStomach'), 'To the stomach →', 0.12, 0.05); side(A('Lumen'), 'Gland channel: acid flows out here', 0.14, -0.05); },
    12.0: () => { spot('Membrane', 'Capillary', 'RBCs'); go(frameTo(P, wpos(A('Basolateral')).lerp(wpos(part('Capillary')), 0.3), 1.15, 2.4, TA)); glowPulse([part('Capillary')], 2); pin(A('Basolateral'), 'Basolateral surface (faces the blood)', { parent: P, dy: 0.14, dx: -0.12, w: 0.4, group: 'c1' }); },
    16.5: () => {                                                                       // receptors on the basolateral membrane
      // larger, on the outside of the membrane and turned towards the learner, so they are seen without turning the cell
      const base = wpos(A('Receptors')), toCam = wpos(camera).sub(base).normalize();
      [['A02_Receptor_H2', 0.15, ROUTE_COL.H2], ['A02_Receptor_M3', 0.0, ROUTE_COL.ACh], ['A02_Receptor_CCK2', -0.15, ROUTE_COL.Gas]].forEach(([n, dy, col], i) => {
        const r = spawn(n, base.clone().add(toCam.clone().multiplyScalar(0.05)).add(new THREE.Vector3(-0.02, dy * P.scale.x, 0)), 0.19 * P.scale.x, P, { random: false }); r.rotation.z = Math.PI / 2; paint(r, col); recs.push(r);
        r.scale.multiplyScalar(0.01); go(scaleTo(r, r.scale.x * 100, S(0.6)));
      });
    },
    21.0: () => { pin(recs[0], 'H2 receptor', { parent: P, dy: 0.05, dx: -0.2, w: 0.2, group: 'c1' }); glowPulse([recs[0]], 2); },
    23.0: () => { pin(recs[1], 'M3 receptor', { parent: P, dy: 0.0, dx: -0.22, w: 0.2, group: 'c1' }); glowPulse([recs[1]], 2); },
    25.0: () => { pin(recs[2], 'CCK2 receptor', { parent: P, dy: -0.05, dx: -0.2, w: 0.22, group: 'c1' }); glowPulse([recs[2]], 2); },
    27.7: () => { focus('c2'); spot('Canaliculus', 'Microvilli', 'Membrane'); go(frameTo(P, wpos(A('Canaliculus')), 1.15, 2.4, TA)); glowPulse([part('Canaliculus'), part('Microvilli')], 3); pin(A('Canaliculus'), 'Apical canaliculus (acid is secreted here)', { parent: P, dy: 0.18, dx: 0.2, w: 0.44, group: 'c2' }); },
    37.7: () => pin(A('Apical'), 'No pumps in this membrane yet', { parent: P, dy: 0.12, dx: -0.15, w: 0.34, group: 'c2' }),
    43.8: () => { focus('c3'); spot('Tubulovesicles'); go(frameTo(P, wpos(A('Tubulovesicles')), 1.2, 2.4, TA)); glowPulse([part('Tubulovesicles')], 3); pin(A('Tubulovesicles'), 'Tubulovesicles: pumps are stored here', { parent: P, dy: 0.16, dx: -0.15, w: 0.42, group: 'c3' }); },
    49.1: () => { spot(); go(frameTo(P, centre, 0.85, 2.6, TA)); },
  }, 3.3);                                                                 // starts after "Take a moment and look closely."
  // bridge: the same cell, opened out flat, so the signals inside can be followed
  const bridge = labelPanel('Next: the same cell, opened out flat', 0.46, 'rgba(43,184,168,0.92)'); bridge.position.set(0, 1.72, -1.3); scene.add(bridge); spawned.push(bridge);
  await wait(S(1.2));
  await wait(S(1.0));
  await recap('S04', 'SHOW ME THE SIGNALS  \u203a');
}
// S05 (full lesson): the three signals — one step at a time, each with its own pause. Every signal moves forward, from the
// blood side towards the canaliculus. The narration is split into step-sized pieces so nothing is rushed (segmenting).
const STEP_AT = new THREE.Vector3(0, 1.28, -1.12), STRIP_CAP = new THREE.Vector3(0, 2.02, -1.45);
function token(color, r, parent) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.8, roughness: 0.3 })); parent.add(m); spawned.push(m); return m; }
// a small glowing pulse that travels forward along a path (world points, captured now)
function pulse(pts, color, P, dur = 1.6, r = 0.012) { const t = token(color, r * cellScale() / 0.45 / P.scale.x, P); setWorldPos(t, pts[0]); return movePath(t, pts, S(dur)).then(() => { t.visible = false; }); }
function keepFlowing(ptsFn, color, P, every = 1.3) { go((async () => { for (;;) { go(pulse(ptsFn(), color, P, 1.8)); await wait(S(every)); } })()); }
async function S05() {
  showStage('cell'); setResting(); gauge.visible = true; setAcid(0.12, true); tag.visible = true;
  setCaption(STRIP_CAP, 0.9);
  const bg = cellBackground(); tint(bg, 0.5);
  cascReset(false);
  await fadeIn();
  labelPlaces();
  const cs = cellScale(), P = stages.cell;
  const look = (o, z = 0.76) => frameTo(P, o.isVector3 ? o.clone() : wpos(o), z, 1.8, STEP_AT);
  const ecl = spawn('A14_ECL_Cell', kitPt(1.75, 0.3, 2.95), 0.16 * cs, P, { random: false });
  const nerve = spawn('A14_Nerve_Ending', kitPt(-1.75, 0.4, 2.9), 0.2 * cs, P, { random: false });
  const pocket = (r, n) => find(r, `A02_Receptor_${n}_LigandPocket`) || r;
  const ms = RMS * cs, msM = ms * 1.6, rnd = (r) => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(r * cellScale() / 0.45);
  const deep = () => wpos(anchor('Convergence'));
  const mark = (p) => { const o = new THREE.Object3D(); P.add(o); spawned.push(o); setWorldPos(o, p.isVector3 ? p : wpos(p)); return o; };   // a fixed point in the cell (moves with it)
  const B = ROUTE_COL.H2, O = ROUTE_COL.ACh, K = ROUTE_COL.Gas, L = (a, b, c) => link(a, b, c, P);
  const deepM = mark(deep());
  const hold = (s) => wait(S(s));
  const both = (...ps) => Promise.all(ps);
  // ---- 1. gastrin in the blood reaches the ECL cell
  focus('places', 's1'); await look(kitPt(1.2, 0.3, 3.0), 0.72);
  const gastrins = [];
  await both(play('S05_1', {
    0.1: () => { cstep(0, 0); for (let i = 0; i < 3; i++) { const g = spawn('A06_Gastrin', kitPt(-1.3 + i * 0.25, 0.32, 3.15), ms, P); gastrins.push(g); go(movePath(g, [wpos(g), kitPt(0.6 + i * 0.2, 0.32, 3.15), kitPt(1.3, 0.32, 3.1)], S(3.0))); } pin(gastrins[0], 'Gastrin (in the blood)', { dy: 0.1, w: 0.28, group: 's1' }); },
    3.2: () => { cstep(0, 1); pin(ecl, 'ECL cell', { dy: 0.22, w: 0.16, group: 's1' }); glowPulse([ecl], 2); for (const g of gastrins) go(moveTo(g, wpos(ecl).add(rnd(0.05)), S(1.8))); L(mark(kitPt(0.7, 0.32, 3.15)), ecl, B); },
  }));
  await hold(0.55);
  // ---- 2. histamine travels to the H2 receptor
  focus('places', 's2'); await look(wpos(ecl).lerp(wpos(rec.H2), 0.5), 0.74);
  const hist = [];
  await both(play('S05_2', {
    0.2: () => { cstep(0, 2); for (let i = 0; i < 4; i++) { const h = spawn('A06_Histamine', wpos(ecl).add(rnd(0.04)), ms, P); hist.push(h); go(movePath(h, [wpos(h), wpos(pocket(rec.H2, 'H2')).add(new THREE.Vector3(0, 0.06, 0.1)).add(rnd(0.05)), wpos(pocket(rec.H2, 'H2')).add(rnd(0.015))], S(3.4 + i * 0.25))); } pin(hist[0], 'Histamine', { dy: 0.08, w: 0.16, group: 's2' }); },
  }), hold(3.9));
  cstep(0, 3); glowPulse([rec.H2], 3); pin(rec.H2, 'H2 receptor', { dy: 0.24, dx: 0.12, w: 0.2, group: 's2' }); L(ecl, rec.H2, B);
  await hold(0.77);
  // ---- 3. Gs passes the signal to adenylyl cyclase, which makes cAMP
  focus('places', 's3'); await look(wpos(rec.Gs).lerp(wpos(rec.AC), 0.5), 0.9);
  const camp = [];
  await both(play('S05_3', {
    0.2: () => { cstep(0, 4); glowPulse([rec.Gs], 3); pin(rec.Gs, 'Gs protein', { dy: 0.12, w: 0.16, group: 's3' }); L(rec.H2, rec.Gs, B); },
    1.0: () => { const a = token(0xffb347, 0.018 * cs / 0.45 / P.scale.x, P); setWorldPos(a, wpos(rec.Gs)); go(moveTo(a, wpos(rec.AC), S(1.6)).then(() => { a.visible = false; })); },
    2.6: () => { cstep(0, 5); glowPulse([rec.AC], 3); pin(rec.AC, 'Adenylyl cyclase', { dy: 0.22, w: 0.22, group: 's3' }); L(rec.Gs, rec.AC, B); },
    3.8: () => { cstep(0, 6); const cp = wpos(rec.AC).lerp(deep(), 0.3); for (let i = 0; i < 5; i++) { const c = spawn('A07_cAMP', wpos(rec.AC), msM, P); camp.push(c); go(moveTo(c, cp.clone().add(rnd(0.1)), S(1.8 + i * 0.2))); } pin(camp[0], 'cAMP', { dy: 0.1, w: 0.12, group: 's3' }); L(rec.AC, mark(cp), B); },
  }));
  await hold(0.66);
  // ---- 4. cAMP switches on PKA (further into the cell)
  focus('places', 's4');
  const pkaAt = wpos(rec.AC).lerp(deep(), 0.55);
  await look(pkaAt, 0.84);
  let pka;
  await both(play('S05_4', {
    0.1: () => { cstep(0, 7); pka = spawn('A07_PKA', pkaAt, ms * 1.25, P, { random: false }); pka.lookAt(wpos(camera)); for (const c of camp) go(moveTo(c, pkaAt.clone().add(rnd(0.05)), S(1.4))); },
    1.4: () => { glowPulse([pka], 3); pin(pka, 'PKA', { dy: 0.1, w: 0.1, group: 's4' }); },
  }), hold(2.6));
  L(pka, deepM, B);
  await hold(0.88);
  // ---- 5. a nerve
  focus('places', 's5'); await look(nerve, 0.76);
  await both(play('S05_5', { 0.1: () => { cstep(1, 0); glowPulse([nerve], 3); pin(nerve, 'Nerve ending', { dy: 0.22, w: 0.18, group: 's5' }); } }));
  await hold(0.44);
  // ---- 6. acetylcholine → M3 → Gq → PLC
  focus('places', 's6'); await look(wpos(nerve).lerp(wpos(rec.M3), 0.6), 0.76);
  const ach = [];
  await both(play('S05_6', {
    0.1: () => { cstep(1, 1); for (let i = 0; i < 4; i++) { const a = spawn('A06_Acetylcholine', wpos(nerve).add(rnd(0.04)), ms, P); ach.push(a); go(movePath(a, [wpos(a), wpos(pocket(rec.M3, 'M3')).add(new THREE.Vector3(0, 0.06, 0.1)).add(rnd(0.05)), wpos(pocket(rec.M3, 'M3')).add(rnd(0.015))], S(2.2 + i * 0.2))); } pin(ach[0], 'Acetylcholine', { dy: 0.08, w: 0.2, group: 's6' }); },
    2.0: () => { cstep(1, 2); glowPulse([rec.M3], 3); pin(rec.M3, 'M3 receptor', { dy: 0.24, dx: -0.08, w: 0.2, group: 's6' }); L(nerve, rec.M3, O); go(look(wpos(rec.GqM3).lerp(wpos(rec.PLCM3), 0.5), 0.9)); },
    3.6: () => { cstep(1, 3); glowPulse([rec.GqM3], 3); pin(rec.GqM3, 'Gq protein', { dy: 0.12, w: 0.16, group: 's6' }); L(rec.M3, rec.GqM3, O); const a = token(0xf0b13b, 0.018 * cs / 0.45 / P.scale.x, P); setWorldPos(a, wpos(rec.GqM3)); go(moveTo(a, wpos(rec.PLCM3), S(1.2)).then(() => { a.visible = false; })); },
    4.8: () => { cstep(1, 4); glowPulse([rec.PLCM3], 3); pin(rec.PLCM3, 'Phospholipase C', { dy: 0.2, w: 0.22, group: 's6' }); L(rec.GqM3, rec.PLCM3, O); },
  }));
  await hold(0.66);
  // ---- 7. IP3 moves in; DAG stays in the membrane
  focus('places', 's7'); await look(wpos(rec.PLCM3).lerp(wpos(anchor('CaStore')), 0.45), 0.8);
  const ip3s = [], dags = [];
  await both(play('S05_7', {
    0.1: () => { cstep(1, 5); const ip = wpos(rec.PLCM3).lerp(wpos(anchor('CaStore')), 0.75); for (let i = 0; i < 3; i++) { const t = spawn('A15_IP3', wpos(rec.PLCM3), msM, P); ip3s.push(t); go(moveTo(t, ip.clone().add(rnd(0.05)), S(3.2 + i * 0.3))); } pin(ip3s[0], 'IP3', { dy: 0.08, w: 0.1, group: 's7' }); L(rec.PLCM3, mark(ip), O); },
    2.4: () => { for (let i = 0; i < 2; i++) { const d = spawn('A15_DAG', wpos(rec.PLCM3).add(new THREE.Vector3(0.05 * (i ? 1 : -1), 0.0, -0.01)), ms * 1.3, P, { random: false }); dags.push(d); } glowPulse(dags, 3); pin(dags[0], 'DAG (stays in the membrane)', { dy: -0.07, w: 0.3, group: 's7' }); },
  }));
  await hold(0.55);
  // ---- 8. IP3 opens the calcium store
  focus('places', 's8'); await look(anchor('CaStore'), 0.84);
  const cas = [];
  await both(play('S05_8', {
    0.1: () => { cstep(1, 6); for (const t of ip3s) go(moveTo(t, wpos(anchor('CaStore')).add(rnd(0.04)), S(1.2))); pin(anchor('CaStore'), 'Calcium store', { dy: 0.2, w: 0.2, group: 's8' }); L(ip3s[0], anchor('CaStore'), O); },
    1.3: () => { cstep(1, 7); glowPulse([find(kit, 'A01_CalciumStore_ER')], 3); for (let i = 0; i < 10; i++) { const c = spawn('A07_Ca2plus', wpos(anchor('CaStore')), msM, P); cas.push(c); go(moveTo(c, wpos(anchor('CaStore')).add(rnd(0.28)), S(1.4 + i * 0.1))); } pin(cas[0], 'Ca²⁺', { dy: 0.08, w: 0.1, group: 's8' }); },
  }), hold(3.0));
  await hold(0.44);
  // ---- 9. calcium + DAG switch on PKC (at the membrane, then the signal runs forward)
  focus('places', 's9');
  const pkcAt = wpos(dags[0] || rec.PLCM3).lerp(deep(), 0.3);
  await look(pkcAt, 0.84);
  let pkc;
  await both(play('S05_9', {
    0.1: () => { pkc = spawn('A07_PKC', pkcAt, ms * 1.25, P, { random: false }); pkc.lookAt(wpos(camera)); for (let i = 0; i < 4; i++) go(moveTo(cas[i], pkcAt.clone().add(rnd(0.05)), S(1.5))); L(anchor('CaStore'), pkc, O); },
    1.7: () => { cstep(1, 8); glowPulse([pkc], 3); pin(pkc, 'PKC', { dy: 0.1, w: 0.1, group: 's9' }); },
  }), hold(3.0));
  L(pkc, deepM, O);
  await hold(0.77);
  // ---- 10. gastrin also acts directly through CCK2 (raising calcium)
  focus('places', 's10'); await look(rec.CCK2, 0.78);
  await both(play('S05_10', {
    0.2: () => { cstep(2, 0); const g = spawn('A06_Gastrin', kitPt(0.4, 0.32, 3.15), ms, P); go(moveTo(g, wpos(pocket(rec.CCK2, 'CCK2')), S(2.4))); pin(g, 'Gastrin', { dy: 0.08, w: 0.14, group: 's10' }); L(mark(kitPt(0.4, 0.32, 3.15)), rec.CCK2, K); },
    2.4: () => { cstep(2, 1); glowPulse([rec.CCK2], 3); pin(rec.CCK2, 'CCK2 receptor', { dy: 0.24, w: 0.22, group: 's10' }); },
    3.4: () => { cstep(2, 2); cstep(2, 3); glowPulse([rec.GqCCK2, rec.PLCCCK2], 3); L(rec.CCK2, rec.GqCCK2, K); L(rec.GqCCK2, rec.PLCCCK2, K); },
    4.6: () => { cstep(2, 4); const cp = wpos(rec.PLCCCK2).lerp(deep(), 0.4); for (let i = 0; i < 5; i++) { const c = spawn('A07_Ca2plus', wpos(rec.PLCCCK2), msM, P); go(moveTo(c, cp.clone().add(rnd(0.12)), S(1.6 + i * 0.15))); } const m = mark(cp); L(rec.PLCCCK2, m, K); L(m, deepM, K); },
  }));
  await hold(0.66);
  // ---- the two messengers, together
  go(cellOverview(2.6));
  strip.visible = true; strip.scale.setScalar(0.01); go(scaleTo(strip, 0.8, S(0.6)));
  if (mode === 'full') await say('L05-N09', 0.5, { 0.1: () => { focus('places'); casc.cur = [0, 7]; strip.userData.redraw(); }, 3.6: () => { if (pka) glowPulse([...camp, pka], 3); }, 8.1: () => { casc.cur = [1, 8]; strip.userData.redraw(); if (pkc) glowPulse([...cas, pkc], 3); } });
  focus('places'); casc.cur = null; casc.end = true; strip.userData.redraw();
  await ask('Which messenger does the H2 receptor use?', ['cAMP (via Gs and adenylyl cyclase)', 'Calcium (via Gq and PLC)', 'DAG only'], 0, 'H2 \u2192 Gs \u2192 adenylyl cyclase \u2192 cAMP \u2192 PKA. The M3 and CCK2 receptors use Gq \u2192 PLC \u2192 calcium.');
  await recap('S05', 'NEXT: THE CELL SWITCHES ON  \u203a');
}



// ------------------------------------------------------------------ "how to use" practice (full lesson): one minute, learner-paced
let introCard = null, introText = '', introSub = '';
async function S00b() {
  showStage('intro'); const P = stages.intro;
  setCaption(new THREE.Vector3(0, 1.73, -1.3), 0.8);          // the CONTINUE button sits just under the instruction card
  if (!introCard) {
    introCard = panel(0.9, 0.24, (g, W, H) => {
      roundRect(g, 0, 0, W, H, 36, 'rgba(12,17,23,0.94)');
      g.strokeStyle = 'rgba(87,224,209,0.5)'; g.lineWidth = 4; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 34); g.stroke();
      g.fillStyle = '#57e0d1'; g.font = `800 34px ${UI_FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(introSub, 44, 50);
      g.fillStyle = COL.ink; g.font = `600 44px ${UI_FONT}`; wrapText2(g, introText, 44, H / 2 + 30, W - 88, 54);
      g.textAlign = 'left';
    }, 1400);
    introCard.material.depthTest = false; introCard.renderOrder = 21;
  }
  introCard.position.set(0, 1.86, -1.3); introCard.lookAt(0, 1.6, 0); scene.add(introCard); spawned.push(introCard);
  const card = (sub, text) => { introSub = sub; introText = text; introCard.userData.redraw(); };
  // 1. the A button (no aiming needed), shown on a drawing of the controller
  const ctl = panel(0.7, 0.46, (g, W, H) => drawController(g, W, H), 1200);
  ctl.material.depthTest = false; ctl.renderOrder = 18; P.add(ctl); spawned.push(ctl); setWorldPos(ctl, new THREE.Vector3(0, 1.2, -1.22)); ctl.lookAt(wpos(camera));
  VIEW.stage = P;
  await fadeIn();
  card('GETTING STARTED  \u00b7  1 of 4', 'Press the A button to continue. You do not need to point at anything.');
  await step(0, 'PRESS A  \u203a');
  ctl.visible = false;
  card('GETTING STARTED  \u00b7  2 of 4', 'Listen: the narrator explains each step. Prefer to read as well? Raise your left hand and choose SUBS.');
  await step(0);
  // 3. turn and zoom
  const pump = sized('A03_ProtonPump_HK_ATPase', 0.34, P); setWorldPos(pump, new THREE.Vector3(0, 1.2, -1.15));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.02, 48), new THREE.MeshStandardMaterial({ color: 0x1b2630, roughness: 0.6 })); P.add(disc); spawned.push(disc); disc.position.set(0, 0.99, -1.15);
  card('GETTING STARTED  \u00b7  3 of 4', 'Turn and zoom: push the right thumbstick left or right to turn the model, up or down to zoom. Try it now.');
  await step(0);
  card('GETTING STARTED  \u00b7  4 of 4', 'If something is explained outside your view, this arrow shows you where to look.');
  const m = sized('A06_Histamine', 0.12, P); setWorldPos(m, new THREE.Vector3(1.4, 1.45, -0.6)); const ov = pin(m, 'Over here', { parent: P, dy: 0.12, w: 0.18 });
  await step(0);
  for (const o of [m, pump, disc, ov]) if (o) o.visible = false;
  if (ov?.userData.pinRec) ov.userData.pinRec.enabled = false;
  // pre-training: meet the 3D models that can look unfamiliar, one at a time, before the lesson uses them
  const models = [
    ['A13b_Gland', 0.5, 'Gastric gland', 'A tiny tube in the stomach wall. Cells lining it make the acid.', []],
    ['A01b_ParietalCell_Cutaway', 0.5, 'Parietal cell (cut open)', 'The cell that makes acid. Inside: an acid channel and many small sacs that store the pumps.', [['A01b_Anchor_Canaliculus', 'Acid channel (canaliculus)'], ['A01b_Anchor_Tubulovesicles', 'Sacs storing pumps']]],
    ['A01_ParietalCell_Kit', 0.66, 'The same cell, opened out flat', 'Like a tray, so you can see inside. Blood side at the front; acid channel at the back.', [['A01_Lumen_Canaliculus', 'Acid channel']]],
    ['A02_Receptor_H2', 0.26, 'Receptor', 'A docking site on the cell surface. A signal binds to it and switches the cell on.', []],
    ['A03_ProtonPump_HK_ATPase', 0.34, 'Proton pump (H\u207a/K\u207a-ATPase)', 'The final step: it pumps H\u207a out of the cell to make acid.', []],
    ['A09_Omeprazole_Inactive', 0.32, 'Omeprazole (the medicine)', 'Acid turns it into its active form, which locks the pump.', []],
    ['A08_Hplus', 0.12, 'H\u207a (hydrogen ion)', 'What makes acid acidic. Shown in orange.', []],
  ];
  for (const [i, [n, size, name, line, labs]] of models.entries()) {
    card(`MEET THE 3D MODELS  \u00b7  ${i + 1} of ${models.length}`, 'You will see each of these in the lesson. Take a good look.');
    const o = sized(n, size, P);
    if (n === 'A01b_ParietalCell_Cutaway') o.traverse((x) => { if (x.isMesh && /GlandLumen|Neighbour/.test(x.name)) x.visible = false; });
    if (n === 'A01_ParietalCell_Kit') { o.rotation.set(0.72, kit.rotation.y, 0); }
    if (n === 'A02_Receptor_H2') paint(o, ROUTE_COL.H2);
    setWorldPos(o, new THREE.Vector3(0, 1.28, -1.2));
    { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); o.position.add(o.parent.worldToLocal(new THREE.Vector3(0, 1.28, -1.2)).sub(o.parent.worldToLocal(c))); }
    const s1 = o.scale.x; o.scale.multiplyScalar(0.01); go(scaleTo(o, s1, S(0.5)));
    const spinIt = n !== 'A01_ParietalCell_Kit', sp = (dt) => { if (spinIt) o.rotation.y += 0.28 * dt; }; sp.temp = true; updaters.add(sp);
    const c = panel(0.62, 0.17, (g, W, H) => { roundRect(g, 0, 0, W, H, 26, 'rgba(12,17,23,0.94)'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#57e0d1'; g.font = `800 52px ${UI_FONT}`; g.fillText(name, W / 2, 52); g.fillStyle = COL.ink; g.font = `600 38px ${UI_FONT}`; wrapText2(g, line, W / 2, 140, W - 70, 46); }, 1300);
    c.material.depthTest = false; c.renderOrder = 18; P.add(c); spawned.push(c); setWorldPos(c, new THREE.Vector3(0, 0.98, -1.05)); c.lookAt(wpos(camera));
    const pins = [];
    await wait(S(0.6));
    labs.forEach(([an, t], k) => { const tg = find(o, an); if (tg) pins.push(pin(tg, t, { parent: P, dy: 0.12 + k * 0.02, dx: k ? -0.2 : 0.2, w: 0.3 })); });
    await step(0, i < models.length - 1 ? 'NEXT  \u203a' : 'CONTINUE  \u203a');
    o.visible = false; c.visible = false; updaters.delete(sp);
    for (const pp of pins) if (pp?.userData.pinRec) pp.userData.pinRec.enabled = false;
  }
  // the plan: what will happen, so nothing comes as a surprise
  card('GETTING STARTED', 'This is what you will do in the lesson.');
  const plan = panel(0.86, 0.5, (g, W, H) => {
    roundRect(g, 0, 0, W, H, 30, 'rgba(12,17,23,0.95)'); g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#57e0d1'; g.font = `800 36px ${UI_FONT}`; g.fillText('YOUR LESSON, STEP BY STEP  (about 12 minutes)', 56, 58);
    const st = ['Meet a patient with heartburn (GERD)', 'Go inside his stomach to the cell that makes acid', 'See the 3 signals that switch the cell on', 'Watch the cell make acid', 'Choose a medicine and follow it through the body', 'See how omeprazole blocks the pump'];
    g.font = `600 40px ${UI_FONT}`; st.forEach((t, i) => { g.fillStyle = '#57e0d1'; g.fillText(String(i + 1), 60, 130 + i * 62); g.fillStyle = COL.ink; g.fillText(t, 110, 130 + i * 62); });
    g.fillStyle = '#9aa6af'; g.font = `500 32px ${UI_FONT}`; g.fillText('A few short questions along the way. Press A when you are ready to go on.', 56, H - 44);
  }, 1500);
  plan.material.depthTest = false; plan.renderOrder = 18; P.add(plan); spawned.push(plan); setWorldPos(plan, new THREE.Vector3(0, 1.3, -1.2)); plan.lookAt(wpos(camera));
  await step(0, 'START THE LESSON  \u203a');
}
// a simple drawing of a Quest controller: which button does what
function drawController(g, W, H) {
  roundRect(g, 0, 0, W, H, 34, 'rgba(12,17,23,0.95)');
  const cx = W * 0.3, cy = H * 0.52;
  g.fillStyle = '#2a333c'; g.beginPath(); g.ellipse(cx, cy, 190, 230, 0, 0, Math.PI * 2); g.fill();                     // controller face
  g.strokeStyle = '#4b5763'; g.lineWidth = 16; g.beginPath(); g.ellipse(cx, cy - 20, 230, 250, -0.3, Math.PI * 1.05, Math.PI * 1.95); g.stroke();   // tracking ring
  const btn = (x, y, r, fill, label, ring) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); if (ring) { g.lineWidth = 8; g.strokeStyle = ring; g.stroke(); } g.fillStyle = '#0b1016'; g.font = `800 ${Math.round(r * 0.9)}px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 2); };
  btn(cx - 70, cy - 70, 58, '#5d6973', '', null);                                                                     // thumbstick
  g.fillStyle = '#3b454e'; g.beginPath(); g.arc(cx - 70, cy - 70, 34, 0, Math.PI * 2); g.fill();
  btn(cx + 70, cy + 40, 48, '#57e0d1', 'A', '#ffffff');                                                               // A (highlighted)
  btn(cx + 10, cy + 120, 40, '#7d8a94', 'B', null);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  const row = (y, chip, col, t) => { roundRect(g, W * 0.56, y - 30, 90, 60, 30, col); g.fillStyle = '#0b1016'; g.font = `800 34px ${UI_FONT}`; g.textAlign = 'center'; g.fillText(chip, W * 0.56 + 45, y + 2); g.textAlign = 'left'; g.fillStyle = COL.ink; g.font = `600 36px ${UI_FONT}`; wrapText2(g, t, W * 0.56 + 110, y, W * 0.4 - 120, 42); };
  row(H * 0.24, 'A', '#57e0d1', 'Continue (no need to point)');
  row(H * 0.5, 'Trig', '#f0b13b', 'Point and pull the trigger to choose an answer');
  row(H * 0.76, 'Stick', '#9aa6af', 'Turn and zoom the model');
}
// chapter title + progress at the start of each scene (fades away by itself)
let chapterText = '', chapterK = 0;
const chapter = panel(0.7, 0.14, (g, W, H) => {
  roundRect(g, 0, 0, W, H, 30, 'rgba(12,17,23,0.9)');
  if (LOGO_MARK.complete && LOGO_MARK.naturalWidth) { const h = 62, w = h * LOGO_MARK.naturalWidth / LOGO_MARK.naturalHeight; g.globalAlpha = 0.95; g.drawImage(LOGO_MARK, 30, (H - 22 - h) / 2, w, h); g.globalAlpha = 1; }
  g.fillStyle = COL.ink; g.font = `800 46px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(chapterText, W / 2 + 60, H / 2 - 12);
  roundRect(g, 60, H - 30, W - 120, 8, 4, 'rgba(255,255,255,0.12)'); roundRect(g, 60, H - 30, (W - 120) * chapterK, 8, 4, '#2bb8a8');
}, 1000);
chapter.material.depthTest = false; chapter.renderOrder = 23; chapter.visible = false; scene.add(chapter);
function showChapter(i, n, name) {
  chapterText = name; chapterK = n > 1 ? i / (n - 1) : 1; chapter.userData.redraw();
  const head = wpos(camera); chapter.position.set(0, head.y + 0.22, -1.4); chapter.lookAt(head); chapter.visible = true; chapter.material.opacity = 1;
  const t0 = performance.now();
  const u = () => { const e = (performance.now() - t0) / 1000; if (e > 3.2) { chapter.visible = false; updaters.delete(u); return; } chapter.material.opacity = e < 2.4 ? 1 : 1 - (e - 2.4) / 0.8; };
  updaters.add(u);
}

// ------------------------------------------------------------------ the patient: Microsoft Rocketbox avatar (MIT), seated idles, hand on chest, drinking, lip movement from the recorded voice
const ENV = {"S01_P01": "0013;WHJOOJXXWVWWXUXWS<?PODDOSSRNPSUO;6:@QS@=MVNE234300039:=BMXXXXQHFFFDACAA79A?96UXUH?:AC8>:3322211115>BJKG:0CVVF<>8EDECNPG:;8<BAAD<43=DIF<9773000000111111111111111000", "S01_P02": "1111<B;B5>BTXXWFKLXD;MTOWXTR?9CQLMLLEDHNMJE=@HLPNJECB?;42111115:@=AF<TPG8=:TQJHBMOM601<2EOH?BE@K@33LC@:CEDB;:>@AC?;76641000000", "L12-P03": "00027QXWG?97654332222212123NM4BI:@JNRUWXXROH5EE81PXPAIG?>@B?@@<732100011111111111101<XL;80SWOUWNROFBEFE=><;<52URJNPRK=31=D41000000"};
const PT = { root: null, mixer: null, acts: {}, cur: null, body: null, dict: null, glass: null, talk: null, mood: 'pain', blinkT: 2 };
const UPPER = /Spine2|Neck|Head|Clavicle|UpperArm|Forearm|Hand|Finger/;
function buildPatient(old) {
  const tpl = T['A11b_Patient']; if (!tpl || !old) return null;
  const root = tpl; stages.clinic.add(root);                    // single instance: used directly (skinned meshes are not cloned)
  const clips = tpl.userData.animations || [];
  const mixer = new THREE.AnimationMixer(root);
  const get = (n) => clips.find((c) => c.name === n);
  for (const n of ['sit_nervous', 'sit_chest', 'sit_relaxed', 'sit_talk']) if (get(n)) PT.acts[n] = mixer.clipAction(get(n));
  // seated drinking: the drink animation's upper body (one sip) on top of the seated legs
  const dr = get('drink'), base = get('sit_nervous');
  if (dr && base) {
    const sip = THREE.AnimationUtils.subclip(dr, 'sip', 75, 330, 30);
    const up = sip.tracks.filter((t) => UPPER.test(t.name.split('.')[0]));
    const low = base.tracks.filter((t) => !UPPER.test(t.name.split('.')[0]));
    PT.acts.drink = mixer.clipAction(new THREE.AnimationClip('drink_seated', sip.duration, [...low, ...up]));
    PT.acts.drink.setLoop(THREE.LoopOnce, 1); PT.acts.drink.clampWhenFinished = true;
  }
  PT.root = root; PT.mixer = mixer;
  root.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; if (o.morphTargetDictionary && !PT.body) { PT.body = o; PT.dict = o.morphTargetDictionary; } } });
  PT.glass = find(root, 'Patient_Glass'); if (PT.glass) PT.glass.visible = false;
  PT.glass?.traverse((o) => { if (!o.isMesh) return; const water = /Water/.test(o.name) || /Water/.test(o.parent?.name || '');
    o.material = new THREE.MeshPhysicalMaterial(water ? { color: 0x7cc4f0, roughness: 0.1, transparent: true, opacity: 0.75 } : { color: 0xe8f6ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.38, depthWrite: false }); });
  // sit him exactly where the old seated patient sat: same hips, same facing, feet on the floor
  const olds = findAll(stages.clinic, 'A11_Patient_'), pts = [];
  stages.clinic.updateMatrixWorld(true);
  for (const m of olds) if (m.isMesh) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(m.matrixWorld)); }
  const floorY = Math.min(...pts.map((p) => p.y));
  const avg = (a) => a.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, a.length));
  const feet = avg(pts.filter((p) => p.y < floorY + 0.1)), band = pts.filter((p) => p.y > floorY + 0.42 && p.y < floorY + 0.62);
  const fwd = feet.clone().sub(avg(band)); fwd.y = 0; fwd.normalize();
  const proj = band.map((p) => p.dot(fwd)).sort((a, b) => a - b), cut = proj[Math.floor(proj.length * 0.15)] ?? 0;
  const hips = avg(band.filter((p) => p.dot(fwd) <= cut)).add(fwd.clone().multiplyScalar(0.1));
  olds.forEach((o) => (o.visible = false));
  PT.acts.sit_nervous?.play(); mixer.update(0.01);
  root.rotation.y = Math.atan2(fwd.x, fwd.z);
  root.updateMatrixWorld(true);
  const pel = wpos(find(root, 'Bip01_Pelvis') || root);
  root.position.x += hips.x - pel.x; root.position.z += hips.z - pel.z;
  root.updateMatrixWorld(true); PT.body?.computeBoundingBox();
  const nb = new THREE.Box3().setFromObject(root, true); root.position.y += floorY - nb.min.y;
  root.updateMatrixWorld(true);
  PT.cur = PT.acts.sit_nervous;
  updaters.add(patientTick);
  return find(root, 'Bip01_Head') || root;
}
function pose(name, fade = 0.8) {
  const a = PT.acts[name]; if (!a || a === PT.cur) return a;
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play();
  if (PT.cur) PT.cur.crossFadeTo(a, fade, false);
  PT.cur = a; return a;
}
function morph1(n, v) { const i = PT.dict?.[n]; if (i !== undefined) PT.body.morphTargetInfluences[i] = v; }
let _open = 0;
function patientTick(dt, t) {
  if (!PT.root || !stages.clinic.visible) return;
  PT.mixer.update(dt);
  // mouth: follows the loudness of his recorded voice (or a gentle pattern for lines not yet recorded)
  let target = 0; const k = PT.talk;
  if (k) {
    if (k.audio && !k.audio.paused && k.env) { const i = Math.floor(k.audio.currentTime * 30); target = i < k.env.length ? (k.env.charCodeAt(i) - 48) / 40 : 0; }
    else if (k.fake && performance.now() / 1000 < k.until) target = 0.35 + 0.3 * Math.sin(t * 13) * Math.sin(t * 5.3);
  }
  _open += (target - _open) * Math.min(1, dt * 18);
  const o = Math.max(0, _open);
  morph1('AK_25_JawOpen', o * 0.55); morph1('AA_VI_10_aa', o * 0.5); morph1('AA_VI_13_O', o * 0.25 * (0.5 + 0.5 * Math.sin(t * 7)));
  morph1('AA_VI_11_E', o * 0.2 * (0.5 + 0.5 * Math.cos(t * 9)));
  // expression: discomfort while he complains; at ease when he is better
  const pain = PT.mood === 'pain' ? 1 : 0, ok = PT.mood === 'better' ? 1 : 0;
  // mild discomfort only (a strong frown with wide eyes looked frightening in the headset); soft, relaxed eyelids
  morph1('AK_03_BrowInnerUp', 0.2 * pain); morph1('AK_30_MouthFrownLeft', 0.1 * pain); morph1('AK_31_MouthFrownRight', 0.1 * pain);
  morph1('AK_44_MouthSmileLeft', 0.45 * ok + 0.06 * pain); morph1('AK_45_MouthSmileRight', 0.45 * ok + 0.06 * pain);
  // blink every few seconds
  PT.blinkT -= dt; let bl = 0;
  if (PT.blinkT < 0.15) bl = Math.sin(Math.max(0, PT.blinkT) / 0.15 * Math.PI);
  if (PT.blinkT <= 0) PT.blinkT = 2.5 + Math.random() * 3;
  const lid = 0.22; morph1('AK_09_EyeBlinkLeft', Math.max(lid, bl)); morph1('AK_10_EyeBlinkRight', Math.max(lid, bl));
}

// ------------------------------------------------------------------ full lesson: choose the medicine, the drug's journey, once a day, back to the patient
let clinicPatient = null, choice = null, journey = null, choiceOpen = false;
const sized = (name, size, parent) => {                       // clone an asset scaled so its largest side = size (m)
  const o = clone(name); parent.add(o); spawned.push(o);
  const b = new THREE.Box3().setFromObject(o), d = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(size / Math.max(d.x, d.y, d.z, 1e-6)); return o;
};
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// A generic teaching pack (no brand): white carton, coloured band, generic name and class.
function packFront(band, title, line1, line2, count) {
  return canvasTex(1024, 512, (g, W, H) => {
    g.fillStyle = '#f7f8f9'; g.fillRect(0, 0, W, H);
    g.fillStyle = band; g.fillRect(0, 0, W, H * 0.2); g.fillRect(0, H * 0.93, W, H * 0.07);
    g.fillStyle = '#ffffff'; g.font = `700 52px ${UI_FONT}`; g.textBaseline = 'middle'; g.fillText(count, 40, H * 0.1);
    g.fillStyle = '#16202a'; g.font = `800 112px ${UI_FONT}`; g.fillText(title, 40, H * 0.38);
    g.fillStyle = '#33414d'; g.font = `600 54px ${UI_FONT}`; g.fillText(line1, 40, H * 0.58);
    g.fillStyle = band; g.font = `700 50px ${UI_FONT}`; g.fillText(line2, 40, H * 0.73);
    g.fillStyle = '#8a96a0'; g.font = `500 30px ${UI_FONT}`; g.fillText('PharmaXR teaching model', 40, H * 0.86);
  });
}
function packBox(w, h, d, band, title, l1, l2, count) {
  const side = new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.55 });
  const top = new THREE.MeshStandardMaterial({ color: new THREE.Color(band), roughness: 0.5 });
  const front = new THREE.MeshStandardMaterial({ map: packFront(band, title, l1, l2, count), roughness: 0.45 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, front, side]); m.position.y = h / 2; return m;
}
function makeCapsule(len = 0.02, r = 0.0035, capCol = 0x9b86d6, bodyCol = 0xf2efe9) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, len * 0.55, 8, 20), new THREE.MeshPhysicalMaterial({ color: bodyCol, roughness: 0.25, clearcoat: 0.6, transparent: true }));
  body.position.y = -len * 0.12;
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(r * 1.07, len * 0.38, 8, 20), new THREE.MeshPhysicalMaterial({ color: capCol, roughness: 0.25, clearcoat: 0.6, transparent: true }));
  cap.position.y = len * 0.2;
  g.add(body, cap); g.userData.cap = cap; g.userData.body = body; return g;
}
function makeGranule(r = 0.012) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.7 }));
  const coat = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 1.38, 3), new THREE.MeshPhysicalMaterial({ color: 0xa78be0, roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.62, depthWrite: false }));
  g.add(core, coat); g.userData.coat = coat; g.userData.core = core; return g;
}
// The table: three options in front of the learner, between them and the patient.
function buildChoice() {
  const P = stages.clinic, root = new THREE.Group(); root.visible = false; P.add(root);
  const tw = 1.05, td = 0.5, th = 0.74, z0 = -0.85;
  const topM = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.035, td), new THREE.MeshStandardMaterial({ color: 0xe9e6e0, roughness: 0.42 }));
  topM.position.set(0, th, z0); root.add(topM);
  const legM = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.4, metalness: 0.6 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, th - 0.02, 12), legM); l.position.set(sx * (tw / 2 - 0.05), (th - 0.02) / 2, z0 + sz * (td / 2 - 0.05)); root.add(l); }
  const items = [];
  const place = (g, x) => { g.position.set(x, th + 0.0175, z0 + 0.02); g.rotation.y = -x * 0.35; root.add(g); return g; };
  // A: antacid bottle + chewable tablets
  const A = new THREE.Group();
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.115, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.4 })); bottle.position.y = 0.0575; A.add(bottle);
  const capA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.026, 40), new THREE.MeshStandardMaterial({ color: 0x2f9e6e, roughness: 0.45 })); capA.position.y = 0.128; A.add(capA);
  const lab = canvasTex(1024, 512, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2f9e6e'; g.fillRect(0, 0, W, H * 0.18); g.fillStyle = '#16202a'; g.font = `800 120px ${UI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Antacid', W / 2, H * 0.42); g.fillStyle = '#33414d'; g.font = `600 52px ${UI_FONT}`; g.fillText('Calcium carbonate · chewable', W / 2, H * 0.66); g.fillStyle = '#8a96a0'; g.font = `500 30px ${UI_FONT}`; g.fillText('PharmaXR teaching model', W / 2, H * 0.86); });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0385, 0.07, 48, 1, true, -1.35, 2.7), new THREE.MeshStandardMaterial({ map: lab, roughness: 0.5 })); label.position.y = 0.06; A.add(label);
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 24), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.85 })); t.position.set(0.06 + i * 0.018, 0.003, 0.05 - i * 0.012); A.add(t); }
  items.push(place(A, -0.34));
  // B: famotidine carton + blister of tablets
  const B = new THREE.Group(); B.add(packBox(0.15, 0.08, 0.04, '#2f6fb4', 'Famotidine', '20 mg film-coated tablets', 'H2-receptor antagonist', '28 tablets'));
  const blis = (pillMaker) => { const s = new THREE.Group(); const foil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.003, 0.05), new THREE.MeshStandardMaterial({ color: 0xd6dade, metalness: 0.8, roughness: 0.3 })); s.add(foil); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const p = pillMaker(); p.position.set(-0.044 + i * 0.022, 0.004, -0.012 + j * 0.024); s.add(p); } return s; };
  const bB = blis(() => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0d8c8, roughness: 0.6 })); p.scale.y = 0.45; return p; });
  bB.position.set(0.02, 0.003, 0.075); bB.rotation.y = 0.2; B.add(bB);
  items.push(place(B, 0));
  // C: omeprazole carton + blister of capsules
  const C = new THREE.Group(); C.add(packBox(0.15, 0.08, 0.04, '#6b4fb0', 'Omeprazole', '20 mg gastro-resistant capsules', 'Proton pump inhibitor (PPI)', '28 capsules'));
  const bC = blis(() => { const c = makeCapsule(0.017, 0.0032); c.rotation.x = Math.PI / 2; c.position.y = 0.004; return c; });
  bC.position.set(-0.02, 0.003, 0.075); bC.rotation.y = -0.2; C.add(bC);
  items.push(place(C, 0.34));
  // invisible hit boxes make each option pressable (hover lifts it)
  const names = ['Antacid', 'Famotidine (H2 antagonist)', 'Omeprazole (proton pump inhibitor)'];
  items.forEach((g, i) => {
    g.userData.home = g.position.clone(); g.userData.homeRot = g.rotation.y;
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hb.position.y = 0.08; g.add(hb);
    hb.userData.enabled = true; hb.userData.onPress = () => { if (choiceOpen) answer = i; };
    hb.userData.hover = (h) => { if (!choiceOpen) return; g.position.y = g.userData.home.y + (h ? 0.025 : 0); tint([g], 1, h ? 0.25 : 0); };
    pressables.push(hb); g.userData.name = names[i];
  });
  // where each medicine acts: a clean schematic board beside the table
  let state = 'none';
  const board = panel(0.92, 0.6, (g, W, H) => drawActsBoard(g, W, H, state), 1300);
  board.position.set(0.8, 1.38, -1.45); board.lookAt(0, 1.4, 0); board.visible = false; root.add(board);
  const setBoard = (s) => { state = s; board.userData.redraw(); };
  const glass = new THREE.Group();
  const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.031, 0.11, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }));
  const gb2 = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.006, 32), gl.material); gb2.position.y = -0.052;
  const wa = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.03, 0.075, 32), new THREE.MeshPhysicalMaterial({ color: 0x7cc4f0, roughness: 0.1, transparent: true, opacity: 0.7 })); wa.position.y = -0.016;
  glass.add(gl, gb2, wa); glass.position.set(0.5, th + 0.0175 + 0.056, z0 - 0.06); root.add(glass);
  const gLab = labelPanel('Glass of water', 0.2); gLab.position.set(0.5, th + 0.2, z0 - 0.06); root.add(gLab);
  choice = { root, items, board, setBoard, table: topM, th, z0, glass, gLab };
}
function drawActsBoard(g, W, H, s) {
  roundRect(g, 0, 0, W, H, 40, 'rgba(12,17,23,0.94)');
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = COL.ink; g.font = `800 54px ${UI_FONT}`; g.fillText('Where each medicine acts', 50, 70);
  const off = '#3b454e', on = { H2: '#4aa3ff', ACh: '#f0b13b', Gas: '#e46fa8' }, pumpC = '#2bb8a8';
  const dimH2 = s === 'famo', dimPump = s === 'ome';
  const srcY = [210, 380, 550], src = [['Histamine', on.H2, 'ECL cell'], ['Acetylcholine', on.ACh, 'nerve'], ['Gastrin', on.Gas, 'blood']], recp = ['H2', 'M3', 'CCK2'];
  const pill = (x, y, w, h, fill, text, sub, tc = '#0b1016') => { roundRect(g, x - w / 2, y - h / 2, w, h, h / 2, fill); g.textAlign = 'center'; g.fillStyle = tc; g.font = `700 40px ${UI_FONT}`; g.fillText(text, x, sub ? y - 12 : y); if (sub) { g.font = `500 26px ${UI_FONT}`; g.fillText(sub, x, y + 24); } };
  const arrow = (x1, y1, x2, y2, c, w = 8) => { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 24 * Math.cos(a - 0.45), y2 - 24 * Math.sin(a - 0.45)); g.lineTo(x2 - 24 * Math.cos(a + 0.45), y2 - 24 * Math.sin(a + 0.45)); g.fill(); };
  const px = 820, py = 380;
  for (let i = 0; i < 3; i++) {
    const c = i === 0 && dimH2 ? off : src[i][1];
    pill(190, srcY[i], 270, 96, c, src[i][0], src[i][2]);
    arrow(330, srcY[i], 430, srcY[i], c);
    pill(510, srcY[i], 150, 80, c, recp[i]);
    arrow(590, srcY[i], px - 120, py + (srcY[i] - py) * 0.25, c, 7);
    if (i === 0 && dimH2) { g.strokeStyle = '#ff6b5b'; g.lineWidth = 12; g.beginPath(); g.moveTo(455, srcY[0] - 45); g.lineTo(565, srcY[0] + 45); g.moveTo(565, srcY[0] - 45); g.lineTo(455, srcY[0] + 45); g.stroke(); }
  }
  pill(px, py, 230, 130, dimPump ? off : pumpC, 'Proton pump', 'H⁺/K⁺-ATPase');
  if (dimPump) { g.strokeStyle = '#ff6b5b'; g.lineWidth = 14; g.beginPath(); g.moveTo(px - 90, py - 70); g.lineTo(px + 90, py + 70); g.moveTo(px + 90, py - 70); g.lineTo(px - 90, py + 70); g.stroke(); }
  const acidC = s === 'ome' ? off : '#f2592e';
  arrow(px + 120, py, px + 200, py, acidC);
  pill(px + 285, py, 150, 96, acidC, 'Acid', s === 'anta' ? '' : 'H⁺ out');
  if (s === 'anta') { roundRect(g, px + 200, py + 60, 170, 64, 32, '#4aa3ff'); g.fillStyle = '#0b1016'; g.font = `700 28px ${UI_FONT}`; g.textAlign = 'center'; g.fillText('neutralised', px + 285, py + 92); }
  const msg = { none: 'Three signals → one final pump → acid.',
    anta: 'Antacid: neutralises acid already made. The pump keeps working. Fast but short-lived.',
    famo: 'Famotidine: blocks H2 only. Acetylcholine and gastrin can still drive the pump.',
    ome: 'Omeprazole: blocks the pump itself, the final step all signals lead to.' }[s];
  g.textAlign = 'left'; g.fillStyle = s === 'ome' ? '#57e0d1' : COL.ink; g.font = `600 36px ${UI_FONT}`; wrapText2(g, msg, 50, H - 95, W - 100, 46);
}
function wrapText2(g, text, x, y, maxW, lh) {
  const words = text.split(' '); let line = ''; const lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); lines.forEach((l, i) => g.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
}
async function S08choice() {
  showStage('clinic'); setCaption(clinicCap, 0.9); PT.mood = 'pain'; pose('sit_nervous', 0.01); const C = choice;
  C.root.visible = true; C.board.visible = false;
  await fadeIn();
  await say('L08-N01', 0.5);
  C.board.visible = true; C.setBoard('none');
  const tags = C.items.map((g) => pin(g, g.userData.name, { parent: stages.clinic, dy: 0.24, w: 0.3 }));
  await say('L08-N02', 0.2);
  const hint = labelPanel('Point at a medicine and pull the trigger', 0.5, 'rgba(43,184,168,0.92)'); hint.position.set(0, 1.08, -0.85); stages.clinic.add(hint); spawned.push(hint);
  const lines = ['L08-A', 'L08-B', 'L08-C'], states = ['anta', 'famo', 'ome'];
  const tried = new Set();
  for (;;) {
    choiceOpen = true; answer = -1;
    while (answer < 0) await wait(0.1);
    choiceOpen = false; hint.visible = false;
    const i = answer, g = C.items[i]; tried.add(i); tint([g], 1, 0);
    // pick it up: it floats towards the learner and turns slowly while it is explained
    const home = g.userData.home.clone();
    await moveTo(g, new THREE.Vector3(home.x * 0.5, 1.12, -0.55), S(1.2));
    const spin = (dt) => { g.rotation.y += 0.25 * dt; }; spin.temp = true; updaters.add(spin);
    C.setBoard(states[i]);
    await say(lines[i], 0.6);
    updaters.delete(spin);
    if (i === 2) { tags.forEach((t) => (t.visible = false)); go(scaleTo(C.board, 0.001, S(0.6)).then(() => { C.board.visible = false; C.board.scale.setScalar(1); })); break; }
    await moveTo(g, home, S(1.0)); g.rotation.y = g.userData.homeRot; tint([g], 0.55);
    hint.visible = true; hint.userData.redraw?.();
  }
  // he takes it: one capsule leaves the pack for the patient (with water, before breakfast, swallowed whole)
  const cap = makeCapsule(0.024, 0.0045); stages.clinic.add(cap); spawned.push(cap);
  setWorldPos(cap, wpos(C.items[2]).add(new THREE.Vector3(0, 0.08, 0)));
  const mouth = (() => { const hp = wpos(clinicPatient || stages.clinic), f = hp.clone().multiplyScalar(-1); f.y = 0; f.normalize(); return hp.add(f.multiplyScalar(0.11)).add(new THREE.Vector3(0, 0.028, 0)); })();   // the lips (the head joint sits at jaw level)
  pin(cap, 'Omeprazole 20 mg capsule', { parent: stages.clinic, dy: 0.08, w: 0.28, follow: true });
  go((async () => {
    await movePath(cap, [wpos(cap), wpos(cap).add(new THREE.Vector3(0, 0.25, -0.2)), mouth.clone().add(new THREE.Vector3(0, 0.05, 0.25)), mouth], S(3.5));
    cap.visible = false;
    if (PT.acts.drink) {
      const tg = C.glass, home = tg.position.clone(); C.gLab.visible = false;
      pose('drink', 0.6);
      if (PT.glass) { await wait(0.5); await moveTo(tg, wpos(PT.glass), S(0.7)); tg.visible = false; PT.glass.visible = true; }
      await wait(PT.acts.drink.getClip().duration - 1.4); pose('sit_nervous', 0.9);
      if (PT.glass) { setWorldPos(tg, wpos(PT.glass)); tg.visible = true; PT.glass.visible = false; await moveLocal(tg, home, S(0.8)); }
    }
  })());
  await say('L08-N03', 0.6);
  await wait(S(4));
  await step(0.3, 'FOLLOW THE CAPSULE  \u203a');
}
// ---- the drug's journey through the body
// ---- the drug's journey (realistic route): swallowed → stomach (coated granules resist acid) → small intestine (absorbed through the villi)
//      → mesenteric veins → portal vein → liver (first pass) → hepatic vein → inferior vena cava → heart (via the lungs) → aorta
//      → coeliac trunk → left gastric artery → stomach wall → parietal cell. The drug moves inside the vessels; the scene zooms to each stage.
const BL = (x, y, z) => new THREE.Vector3(x, z, -y);       // Blender torso coordinates -> torso model space
function buildJourney() {
  const B = bodyRef, T = B.torso;
  ['A12_PortalVein', 'A12_HepaticVein_IVC', 'A12_GastricArtery'].forEach((n) => { const o = find(T, n); if (o) o.visible = false; });
  const heart = clone('A12b_Heart'); T.add(heart); heart.position.y += 0.035;
  const vein = new THREE.MeshPhysicalMaterial({ color: 0x3d50a6, roughness: 0.35, clearcoat: 0.5, transparent: true, opacity: 0.7, depthWrite: false });
  const portal = new THREE.MeshPhysicalMaterial({ color: 0x5b4aa5, roughness: 0.35, clearcoat: 0.5, transparent: true, opacity: 0.7, depthWrite: false });
  const artery = new THREE.MeshPhysicalMaterial({ color: 0xb3261e, roughness: 0.35, clearcoat: 0.5, transparent: true, opacity: 0.7, depthWrite: false });
  const V = {};
  const vessel = (name, pts, r, m) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => BL(...p))); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 64, r, 12, false), m); t.name = 'J_' + name; T.add(t); const mid = new THREE.Object3D(); mid.position.copy(c.getPoint(0.5)); T.add(mid); V[name] = { c, mesh: t, mid }; return c; };
  vessel('mes1', [[1.84, -0.02, 0.90], [1.865, -0.012, 0.95], [1.895, 0.0, 1.0]], 0.0028, portal);
  vessel('mes2', [[1.95, -0.02, 0.92], [1.925, -0.01, 0.965], [1.895, 0.0, 1.0]], 0.0028, portal);
  vessel('mes3', [[1.90, -0.03, 0.86], [1.90, -0.015, 0.93], [1.895, 0.0, 1.0]], 0.0028, portal);
  vessel('portal', [[1.895, 0.0, 1.0], [1.89, 0.01, 1.06], [1.875, 0.01, 1.12], [1.85, 0.005, 1.19], [1.83, 0.0, 1.22]], 0.0065, portal);
  vessel('hepatic', [[1.83, 0.0, 1.22], [1.85, 0.03, 1.25], [1.875, 0.04, 1.27]], 0.0055, vein);
  vessel('ivc', [[1.875, 0.05, 0.95], [1.875, 0.045, 1.1], [1.875, 0.04, 1.27], [1.89, 0.02, 1.35], [1.915, -0.02, 1.385]], 0.0105, vein);
  vessel('aorta', [[1.93, -0.02, 1.425], [1.925, 0.0, 1.455], [1.93, 0.04, 1.465], [1.94, 0.07, 1.435], [1.94, 0.075, 1.33], [1.937, 0.075, 1.21], [1.935, 0.075, 0.95]], 0.0105, artery);
  // the stomach wall point: nearest stomach surface to the front of the lesser curvature
  const st = find(T, 'A12_Oesophagus_Stomach'); let wall = BL(1.935, -0.03, 1.19);
  if (st?.geometry) { const pa = st.geometry.attributes.position, g = BL(1.945, -0.05, 1.185); let best = 1e9; const v = new THREE.Vector3(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); const d = v.distanceTo(g); if (d < best) { best = d; wall = v.clone(); } } }
  vessel('gastric', [[1.937, 0.075, 1.21], [1.935, 0.045, 1.215], [1.93, 0.02, 1.24], [1.925, 0.0, 1.225], [wall.x, -wall.z, wall.y]], 0.0032, artery);
  // villi stage (magnified intestinal wall)
  const vs = stages.villi; const patch = clone('A12c_Villi'); patch.position.set(0, 1.08, -0.95); patch.rotation.x = 0.5; patch.scale.setScalar(1.6); patch.position.set(0, 1.02, -0.95); vs.add(patch);
  const col = (n, c, op = 1) => find(patch, n)?.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.5, clearcoat: 0.3, transparent: op < 1, opacity: op, depthWrite: op >= 1 }); } });
  col('A12c_Villi', 0xe9a69c, 0.6); col('A12c_Mucosa', 0xc8716a); col('A12c_Capillaries', 0xb3261e); col('A12c_Venule', 0x3d50a6);
  const loops = [1, 3, 5].map((i) => [0, 1, 2, 3, 4, 5].map((k) => find(patch, `A12c_Loop${i}_${k}`)).filter(Boolean));
  const hc = new THREE.Object3D(); hc.position.copy(BL(1.935, -0.035, 1.405)); T.add(hc);
  const circ = [heart, ...Object.values(V).map((v) => v.mesh)];
  journey = { circ, heartC: hc, heart, V, wall, patch, loops, ghost: find(T, 'A12_Torso_Ghost'), stomach: st, liver: find(T, 'A12_Liver'), si: find(T, 'A12_SmallIntestine') };
  for (const k of ['ghost', 'stomach', 'liver', 'si']) { const o = journey[k]; o?.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.userData.op0 = m.material.opacity; m.userData.tr0 = m.material.transparent; } }); }
  journey.heart.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.userData.op0 = 1; m.userData.tr0 = false; } });
}
function seeThrough(o, op, dur = 1.0) {      // make an organ see-through (or solid again) so we can watch inside it
  const ms = []; o?.traverse((m) => { if (m.isMesh) ms.push(m); });
  const from = ms.map((m) => m.material.opacity);
  ms.forEach((m) => { m.material.transparent = true; m.material.depthWrite = op >= 0.99; });
  return tween(S(dur), (k) => ms.forEach((m, i) => { m.material.opacity = from[i] + (op - from[i]) * smooth(k); if (k >= 1 && op >= 0.99) { m.material.transparent = m.userData.tr0; } }));
}
function showCirculation(on) { journey.circ.forEach((o) => (o.visible = on)); }
function resetJourneyLooks() { const J = journey; for (const k of ['ghost', 'stomach', 'liver', 'si', 'heart']) J[k]?.traverse((m) => { if (m.isMesh) { m.material.opacity = m.userData.op0 ?? 1; m.material.transparent = m.userData.tr0 ?? false; m.material.depthWrite = !m.material.transparent; } }); }
// follow a vessel (torso-model curve), part of it from u0 to u1, as world points right now
const along = (c, u0 = 0, u1 = 1, n = 24) => Array.from({ length: n + 1 }, (_, i) => bodyRef.torso.localToWorld(c.getPoint(u0 + ((u1 - u0) * i) / n)));
// dive into / out of a magnified view around a focus point (one level of zoom), with a soft fade at the crossover
async function dive(fromSt, toSt, focus, dur = 3.0, out = false) {
  // into (or back out of) a magnified view: a short glide towards the spot, a soft fade, then the other view
  const a = fromSt, aP = a.position.clone(), aS = a.scale.x;
  if (!out) go(tween(S(1.2), (k) => { const g = 1 + 0.8 * smooth(k); a.scale.setScalar(aS * g); a.position.copy(focus.clone().add(aP.clone().sub(focus).multiplyScalar(g))); }));
  await wait(S(out ? 0.1 : 0.7)); await fadeTo(1, S(0.45));
  a.visible = false; a.position.copy(aP); a.scale.setScalar(aS);
  toSt.visible = true; VIEW.stage = toSt;
  await fadeTo(0, S(0.6));
}
async function S08journey() {
  showStage('torso'); const B = bodyRef, J = journey, P = stages.torso, T = B.torso, Vv = J.V; mapLevel(-1);
  const TA = new THREE.Vector3(0, 1.3, -0.95), CAP = new THREE.Vector3(0, 1.86, -1.15);
  setCaption(CAP, 0.85); resetJourneyLooks();
  B.acid.forEach((m) => (m.visible = false)); B.ring.visible = false; B.oeso.visible = false; showCirculation(false);
  setAcidColour(0); showAcid(true); GUT.band.visible = true; GUT.column.visible = false;
  go(seeThrough(J.stomach, 0.3, 0.01)); go(seeThrough(J.liver, 0.25, 0.01)); go(seeThrough(J.ghost, 0.08, 0.01));
  const tw = (x, y, z) => T.localToWorld(BL(x, y, z));
  const anW = (n) => wpos(find(T, 'A12_Anchor_' + n));
  const lesW = wpos(GUT.bandC), sbW = wpos(GUT.stomachC);
  frameTo(P, wpos(GUT.mouth).lerp(sbW, 0.5), 1.9, 0, TA);
  await fadeIn();
  // 1. swallowed: the oesophagus squeezes the capsule down (peristalsis)
  const cap = makeCapsule(0.024, 0.0042); P.add(cap); spawned.push(cap); setWorldPos(cap, wpos(GUT.mouth));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(GUT.r * 1.12, GUT.r * 0.3, 10, 32), new THREE.MeshStandardMaterial({ color: 0xd35b4f, roughness: 0.5, transparent: true, opacity: 0.85 }));
  ring.rotation.x = Math.PI / 2; P.add(ring); spawned.push(ring);
  const swallow = [...GUT.line.map((p) => T.localToWorld(p.clone())), sbW.clone().add(new THREE.Vector3(0, 0.012, 0)), sbW];
  pin(cap, 'Omeprazole capsule', { parent: P, dy: 0.05, dx: -0.12, w: 0.24, group: 'j1' }); focus('j1');
  go(movePath(cap, swallow, S(5.2)));
  go((async () => { const t0 = performance.now(); while (true) { await wait(0.03); const c = wpos(cap); setWorldPos(ring, c.clone().add(new THREE.Vector3(0, 0.022, 0))); const s = (0.85 + 0.15 * Math.sin((performance.now() - t0) / 120)); ring.scale.setScalar(s); if (T.worldToLocal(c.clone()).y < GUT.les.y - 0.004) { ring.visible = false; break; } } })());
  await say('L09-N01', 0.4);
  // 2. inside the stomach: the shell dissolves; enteric-coated granules resist the acid
  go(seeThrough(J.ghost, 0.05, 1.5)); go(seeThrough(J.stomach, 0.22, 1.5));
  await frameTo(P, wpos(cap), 4.2, 2.4, TA);
  const grans = [], hs = [];
  const sc = 1;
  for (let i = 0; i < 18; i++) { const g = makeGranule(0.0021); P.add(g); spawned.push(g); setWorldPos(g, wpos(cap)); g.scale.setScalar(0.01 * sc); grans.push(g); }
  focus('j2');
  showKey([['#f3efe4', '#a78be0', 'Coated granule (omeprazole)'], ['#ff6a00', null, 'Acid (H\u207a)']]);
  pin(cap, 'Capsule opens', { parent: P, dy: 0.07, dx: -0.1, w: 0.2, group: 'j2' });
  go((async () => {
    await wait(S(0.4));
    go(tween(S(2.4), (k) => { cap.userData.cap.material.opacity = 1 - k; cap.userData.body.material.opacity = 1 - k; cap.userData.cap.position.y = 0.0042 + 0.004 * k; cap.userData.body.position.y = -0.0025 - 0.003 * k; }));
    const c0 = wpos(cap);
    grans.forEach((g) => { const d = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.6) * 0.8, (Math.random() - 0.5) * 0.6).normalize().multiplyScalar((0.012 + Math.random() * 0.02) * (P.scale.x / 4.2) * 4.2 / P.scale.x); go(scaleTo(g, sc, S(1.2))); go(moveTo(g, c0.clone().add(d.multiplyScalar(P.scale.x)), S(2.4 + Math.random()))); });
    await wait(S(1.6));
    pin(grans[0], 'Coated granules', { parent: P, dy: 0.07, dx: 0.12, w: 0.22, group: 'j2' });
    await wait(S(2.2));
    // acid (H+) in the stomach strikes the coating and is turned away
    for (let i = 0; i < 16; i++) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.0008, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff4500, emissiveIntensity: 0.8 }));
      P.add(h); spawned.push(h); hs.push(h); const g = grans[i % grans.length], gp = wpos(g), dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      setWorldPos(h, gp.clone().add(dir.clone().multiplyScalar(0.05)));
      go((async () => { await wait(S(i * 0.22)); const hit = wpos(g).add(dir.clone().multiplyScalar(0.0021 * 1.4 * P.scale.x)); await moveTo(h, hit, S(0.8));
        go(tintTo([g.userData.coat], 1, 1.8, S(0.2), 0.4).then(() => tintTo([g.userData.coat], 1.8, 1, S(0.4))));
        await moveTo(h, hit.clone().add(dir.clone().multiplyScalar(0.045)), S(1.0)); h.visible = false; })());
    }
    await wait(S(2.0));
    pin(grans[5], 'Coating blocks the acid', { parent: P, dy: -0.06, dx: 0.1, w: 0.28, group: 'j2' });
  })());
  await say('L09-N02', 0.8);
  // 3. the stomach empties: granules pass the pylorus into the small intestine
  focus('j3');
  const cl = new THREE.Object3D(); P.add(cl); spawned.push(cl); setWorldPos(cl, wpos(grans[0]));
  pin(cl, 'On to the small intestine', { parent: P, dy: 0.07, w: 0.3, group: 'j3' });
  // follow the real exit only as far as the duodenum (no straight lines across the intestinal loops); the next view is the magnified intestinal wall
  const route = [anW('StomachBody'), anW('Pylorus'), anW('Duodenum')];
  go(frameTo(P, anW('Pylorus'), 3.6, 3.4, TA));
  grans.forEach((g, i) => go((async () => { await wait(S(i * 0.08)); const off = new THREE.Vector3((Math.random() - 0.5) * 0.006, (Math.random() - 0.5) * 0.006, (Math.random() - 0.5) * 0.006); await movePath(g, [wpos(g), ...route.map((p) => p.clone().add(off))], S(4.2)); await scaleTo(g, 0.001, S(0.8)); })()));
  go((async () => { while (true) { await wait(0.03); setWorldPos(cl, wpos(grans[0])); } })());
  go(seeThrough(J.si, 0.3, 2)); go(seeThrough(J.stomach, 0.5, 3));
  await wait(S(4.6));
  showKey([['#f3efe4', '#a78be0', 'Coated granule'], ['#e8e8ee', null, 'Omeprazole (released)'], ['#b3261e', null, 'Blood capillary']]);
  // 4. magnified intestinal wall: coating dissolves; omeprazole crosses into the villus capillaries
  const VS = stages.villi; setCaption(CAP, 0.85);
  focus('j4');
  const diveAt = anW('SmallIntestine');
  const n3 = go(say('L09-N03', 0.6));
  await dive(P, VS, diveAt, 2.8);
  const g2 = [], mols = [];
  const tips = J.loops.map((L) => L[2] ? wpos(L[2]).lerp(wpos(L[3]), 0.5) : wpos(J.patch));
  pin(find(J.patch, 'A12c_Villi'), 'Small intestine wall (villi)', { parent: VS, dy: 0.2, dx: -0.22, w: 0.32, group: 'j4' });
  for (let i = 0; i < 6; i++) { const g = makeGranule(0.03); VS.add(g); spawned.push(g); const t = tips[i % tips.length]; setWorldPos(g, t.clone().add(new THREE.Vector3((i - 2.5) * 0.04, 0.42, 0.05))); g2.push(g); go(moveTo(g, t.clone().add(new THREE.Vector3((i % 2 - 0.5) * 0.05, 0.07, 0.04)), S(2.2 + i * 0.15))); }
  await wait(S(1.4));
  pin(g2[0], 'Coating dissolves here', { parent: VS, dy: 0.1, w: 0.28, group: 'j4' });
  await tween(S(1.4), (k) => g2.forEach((g) => { g.userData.coat.material.opacity = 0.62 * (1 - k); g.userData.core.scale.setScalar(1 - 0.75 * k); }));
  g2.forEach((g, i) => { for (let j = 0; j < 2; j++) { const m = sized('A09_Omeprazole_Inactive', 0.13, VS); setWorldPos(m, wpos(g).add(new THREE.Vector3((j - 0.5) * 0.03, 0, 0))); m.rotation.z = Math.random() * 3; mols.push({ m, L: J.loops[i % J.loops.length] }); } g.visible = false; });
  pin(mols[0].m, 'Omeprazole into the blood', { parent: VS, dy: 0.07, w: 0.3, group: 'j4' });
  const absorb = Promise.all(mols.map(({ m, L }, i) => (async () => {
    await wait(S(0.12 * i));
    const tip = wpos(L[2]).lerp(wpos(L[3]), 0.5);
    await moveTo(m, tip.clone().add(new THREE.Vector3(0, 0.02, 0.02)), S(1.3));           // to the villus surface
    await scaleTo(m, m.scale.x * 0.55, S(0.5));                                               // across the lining, into the capillary
    await movePath(m, [wpos(m), wpos(L[3]), wpos(L[4]), wpos(L[5])], S(2.0));                // down the capillary loop
    await moveTo(m, wpos(J.patch).add(new THREE.Vector3(0.38, -0.1, 0.03)), S(1.6));          // along the venule towards the portal vein
    m.visible = false;
  })()));
  await wait(S(2.5));
  await n3; await absorb;
  focus('j5');
  await dive(VS, P, diveAt, 2.8, true);
  showKey([['#f2ecff', null, 'Omeprazole in the blood']]);
  // 5. portal vein -> liver (first pass)
  const dotM = new THREE.MeshBasicMaterial({ color: 0xf2ecff, depthTest: false });
  const dots = [];
  for (let i = 0; i < 15; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 12, 8), dotM); d.renderOrder = 30; P.add(d); spawned.push(d); d.visible = false; dots.push(d); }
  pin(Vv.portal.mid, 'Portal vein', { parent: P, dy: 0.0, dx: -0.12, w: 0.18, group: 'j5' });
  go(seeThrough(J.si, 1, 1.5)); go(seeThrough(J.liver, 0.45, 2)); showCirculation(true); showAcid(false);
  go(frameTo(P, tw(1.86, 0.0, 1.12), 2.6, 3.0, TA));
  const mesList = [Vv.mes1, Vv.mes2, Vv.mes3];
  const toLiver = Promise.all(dots.map((d, i) => (async () => { await wait(S(0.2 * i)); d.visible = true; const m = mesList[i % 3].c; await movePath(d, [...along(m), ...along(Vv.portal.c).slice(1)], S(4.2)); })()));
  await toLiver;
  const n4 = go(say('L09-N04', 0.5, {
    1.6: () => { pin(find(T, 'A12_Anchor_Liver'), 'Liver', { parent: P, dy: 0.1, dx: -0.12, w: 0.12, group: 'j5' }); glowPulse([J.liver], 2); },
    3.8: () => { for (let i = 0; i < 5; i++) { const d = dots[i * 3]; go(tween(S(1.2), (k) => { d.scale.setScalar(1 - k * 0.999); })); } },
    6.3: () => { const t = new THREE.Object3D(); P.add(t); spawned.push(t); setWorldPos(t, tw(1.83, 0.0, 1.22)); pin(t, 'Some broken down (CYP2C19)', { parent: P, dy: -0.1, dx: -0.1, w: 0.32, group: 'j5' }); },
  }));
  await wait(S(6.0));
  // 6. on through the hepatic vein and inferior vena cava to the heart, then out through the aorta
  const rest = dots.filter((d, i) => i % 3 !== 0);
  focus('j6');
  go(frameTo(P, tw(1.905, 0.0, 1.32), 2.6, 3.2, TA)); go(seeThrough(J.liver, 1, 2)); go(seeThrough(J.heart, 0.5, 2));
  await Promise.all(rest.map((d, i) => (async () => { await wait(S(0.15 * i)); await movePath(d, [...along(Vv.hepatic.c), ...along(Vv.ivc.c, 0.55, 1, 12).slice(1)], S(3.2)); })()));
  await n4;
  pin(J.heartC, 'Heart pumps it around the body', { parent: P, dy: 0.08, dx: 0.14, w: 0.36, group: 'j6' }); glowPulse([J.heart], 2);
  await wait(S(1.6));
  go(frameTo(P, tw(1.935, 0.04, 1.24), 2.8, 3.6, TA));
  const toWall = Promise.all(rest.map((d, i) => (async () => { await wait(S(0.15 * i)); await movePath(d, [...along(Vv.aorta.c, 0, 0.72), ...along(Vv.gastric.c).slice(1)], S(5.2)); })()));
  // 7. the artery to the stomach wall; then we zoom into the wall, towards the parietal cells
  await wait(S(2.4)); focus('j7');
  pin(Vv.gastric.mid, 'Artery to the stomach', { parent: P, dy: 0.05, dx: 0.16, w: 0.26, group: 'j7' });
  const n5 = go(say('L09-N05', 0.3, { 2.0: () => { const t = new THREE.Object3D(); P.add(t); spawned.push(t); setWorldPos(t, T.localToWorld(J.wall.clone())); pin(t, 'Stomach wall', { parent: P, dy: 0.06, dx: 0.12, w: 0.2, group: 'j7' }); } }));
  await toWall;
  go(seeThrough(J.heart, 1, 1));
  await frameTo(P, T.localToWorld(J.wall.clone()), 9, 3.0, TA);
  await n5;
  await ask('Why does each omeprazole granule have an enteric coating?', ['So stomach acid cannot destroy the drug before it is absorbed', 'So it acts faster inside the stomach', 'So it cannot enter the blood'], 0, 'Omeprazole is broken down by acid. The coating survives the stomach and dissolves in the less acidic small intestine, where the drug is absorbed.');
  await recap('S08journey', 'WATCH IT WORK  \u203a');
}

// ---- why once a day works (L11) — in the active cell
function drawDoseGraph(g, W, H, k) {
  roundRect(g, 0, 0, W, H, 36, 'rgba(12,17,23,0.94)');
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = COL.ink; g.font = `800 46px ${UI_FONT}`; g.fillText('After one dose', 44, 60);
  const x0 = 90, x1 = W - 50, y0 = H - 110, y1 = 140;
  g.strokeStyle = '#5a6670'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y1 - 10); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  g.fillStyle = COL.muted; g.font = `500 28px ${UI_FONT}`; g.textAlign = 'center'; g.fillText('time after the dose (hours)  →', (x0 + x1) / 2, y0 + 45);
  const X = (u) => x0 + (x1 - x0) * u, Y = (v) => y0 - (y0 - y1) * v;
  // drug in the blood: rises, then gone within hours (short half-life)
  g.strokeStyle = '#b9a5e6'; g.lineWidth = 9; g.beginPath();
  for (let u = 0; u <= k; u += 0.005) { const t = u * 24, v = t < 1.5 ? Math.sin((t / 1.5) * Math.PI / 2) : Math.exp(-(t - 1.5) * 0.9); u === 0 ? g.moveTo(X(u), Y(v * 0.9)) : g.lineTo(X(u), Y(v * 0.9)); }
  g.stroke();
  // pumps blocked: stays high, eases only as new pumps are made
  g.strokeStyle = '#2bb8a8'; g.beginPath();
  for (let u = 0; u <= k; u += 0.005) { const t = u * 24, v = t < 2 ? t / 2 : 1 - 0.012 * (t - 2); u === 0 ? g.moveTo(X(u), Y(v * 0.82)) : g.lineTo(X(u), Y(v * 0.82)); }
  g.stroke();
  g.textAlign = 'left'; g.font = `700 30px ${UI_FONT}`;
  g.fillStyle = '#b9a5e6'; g.fillText('Drug in the blood', X(0.12), Y(0.95));
  g.fillStyle = '#2bb8a8'; g.fillText('Pumps blocked', X(0.55), Y(0.9));
  g.fillStyle = COL.muted; g.font = `500 24px ${UI_FONT}`; g.fillText('illustrative shape, not measured data', 44, H - 30);
}
async function S08daily() {
  showStage('cell'); setActive(); gauge.visible = true; setAcid(0.15, true); tag.visible = true; setCaption(CELL_CAP, 0.9);
  const bg = cellBackground(); tint(bg, 0.5);
  const ps = pumps.filter(Boolean); tint(ps, 0.4);
  await fadeIn(); labelPlaces(); focus('places', 'd1');
  let k = 0; const graph = panel(0.8, 0.52, (g, W, H) => drawDoseGraph(g, W, H, k), 1100);
  graph.position.set(-1.05, 1.42, -1.5); graph.lookAt(0, 1.45, 0); stages.cell.add(graph); spawned.push(graph);
  pin(ps[0], 'Blocked pump (drug bonded)', { dy: 0.16, w: 0.32, group: 'd1' });
  go(tween(S(10), (u) => { k = u; graph.userData.redraw(); }));
  await say('L11-N01', 0.3);
  const fresh = [ps[Math.floor(ps.length / 3)], ps[Math.floor((2 * ps.length) / 3)]].filter(Boolean);
  tint(fresh, 1); glowPulse(fresh, 2); setAcid(0.3);
  pin(fresh[0], 'New pump, not yet blocked', { dy: 0.16, w: 0.32, group: 'd1' });
  await wait(S(1.2));
  focus('places', 'd2');
  go((async () => {
    await wait(S(4.8));
    const meal = labelPanel('Meal → pumps switch on', 0.4, 'rgba(242,89,46,0.92)'); meal.position.set(0, 1.85, -2.2); stages.cell.add(meal); spawned.push(meal);
    await wait(S(1.2)); glowPulse(fresh, 3); setAcid(0.45);
    await wait(S(1.2));
    for (const p of fresh) { const m = sized('A09_Sulfenamide_Active', 0.16 * cellScale() / 0.45, stages.cell); setWorldPos(m, wpos(vessel)); go((async () => { await movePath(m, [wpos(m), wpos(p).add(new THREE.Vector3(0, 0.15, 0.2)), wpos(p)], S(2.5)); m.visible = false; await tintTo([p], 1, 0.4, S(0.8)); })()); }
    pin(fresh[1], 'Omeprazole blocks it once it is working', { dy: 0.18, w: 0.42, group: 'd2' });
    await wait(S(3.2)); setAcid(0.15);
  })());
  await say('L11-N02', 0.6);
  await wait(S(3));
  await ask('Why is omeprazole taken 30 to 60 minutes before breakfast?', ['It only blocks pumps that are working, and a meal switches pumps on', 'Food destroys the drug', 'It needs food to be absorbed'], 0, 'Taken before the meal, the drug is in the blood just as the meal switches the pumps on, so it can block them.');
  await recap('S08daily', 'SEE THE PATIENT  \u203a');
}
// ---- back to the patient (L12)
async function S08better() {
  showStage('clinic'); setCaption(clinicCap, 0.9); PT.mood = 'better'; pose('sit_relaxed', 0.01);
  const later = labelPanel('A few days later', 0.36); later.position.set(0, 1.62, -1.2); stages.clinic.add(later); spawned.push(later);
  await fadeIn();
  await wait(S(2.5));
  later.visible = false;
  await say('L12-N01', 0.5);
  await say('L12-P03', 0.6);
  await step(0.3, 'YOUR TURN  \u203a');
}

// ------------------------------------------------------------------ scenes (timed to Sodeeq's recorded narration)
async function S00() {
  showStage('start'); await fadeIn();
  go((async () => { while (!audioUnlocked) await wait(0.2); await play('S00'); })());      // the welcome waits for the first touch so it is heard
  await waitPress(0);
  currentAudio?.pause(); hideSub();
  subsOn = mode !== 'full'; syncSubsUI();
}
async function S01() {
  showStage('clinic'); setCaption(clinicCap, 0.9); PT.mood = 'pain'; pose('sit_nervous', 0.01); await fadeIn();
  await wait(S(1.2));                                                  // let the learner take in the room first
  pose('sit_chest', 1.0);                                              // hand to the chest as he describes the burning
  await play('S01_P01'); await wait(S(0.6));
  if (mode === 'full') { await play('S01_P02'); await wait(S(0.8)); pose('sit_nervous', 1.2); await play('S01_N01'); await step(); }
  pose('sit_nervous', 1.2);
  await play('S01_N02'); await step(0.8);
}
const CELL_CAP = CAP_SPOT.clone(), CLOSE_CAP = new THREE.Vector3(0, 1.95, -1.6);
const kitPt = (x, y, z) => kit.localToWorld(new THREE.Vector3(x, y, z));   // a point in cell-kit coordinates
function labelPlaces() {
  pin(vessel, 'Capillary (blood)', { dy: 0.2, dx: -0.55, w: 0.24, group: 'places' });
  const canal = find(kit, 'A01_Lumen_Canaliculus');
  if (canal) { const t = new THREE.Object3D(); stages.cell.add(t); spawned.push(t); setWorldPos(t, new THREE.Box3().setFromObject(canal).getCenter(new THREE.Vector3())); pin(t, 'Canaliculus (acid channel)', { dy: 0.3, dx: 0.38, w: 0.28, group: 'places' }); }
  pin(find(kit, 'A01_Nucleus'), 'Nucleus', { dy: 0.25, w: 0.16, group: 'places' });
}
// fewer labels: the receptor and its messenger only; the glowing line shows the steps in between
function labelH2Route() {
  pin(rec.H2, 'H2 receptor', { dy: 0.24, dx: 0.12, w: 0.2, group: 'H2' });
  pin(routes.H2[4], 'cAMP', { dy: 0.12, w: 0.12, group: 'H2' });
}
function labelCaRoute() {
  pin(rec.M3, 'M3 receptor', { dy: 0.24, dx: -0.08, w: 0.2, group: 'Ca' });
  pin(rec.CCK2, 'CCK2 receptor', { dy: 0.24, dx: 0.06, w: 0.22, group: 'Ca' });
  pin(routes.Ca[8], 'Ca\u00b2\u207a', { dy: 0.1, w: 0.1, group: 'Ca' });
}
// the glowing lines for each route (receptor -> ... -> messenger), drawn from the objects lightRoutes() placed
function routeLines(which = ['H2', 'ACh', 'Gas'], toPump = false) {
  const P = stages.cell, out = [];
  const deepM = new THREE.Object3D(); P.add(deepM); spawned.push(deepM); setWorldPos(deepM, wpos(anchor('Convergence')));
  const caM = new THREE.Object3D(); P.add(caM); spawned.push(caM); setWorldPos(caM, wpos(anchor('CaStore')));
  if (which.includes('H2')) out.push(...chain([routes.H2[0], rec.H2, rec.Gs, rec.AC, routes.H2[4], toPump && deepM], ROUTE_COL.H2, P, 0.25));
  if (which.includes('ACh')) out.push(...chain([routes.Ca[0], rec.M3, rec.GqM3, rec.PLCM3, routes.Ca[17], caM, toPump && deepM], ROUTE_COL.ACh, P, 0.25));
  if (which.includes('Gas')) out.push(...chain([routes.Ca[1], rec.CCK2, rec.GqCCK2, rec.PLCCCK2, toPump && deepM], ROUTE_COL.Gas, P, 0.25));
  return out;
}
function glowPulse(objs, times = 2) {
  return go((async () => { for (let i = 0; i < times; i++) { await tintTo(objs, 1, 1.5, S(0.45), 0.12); await tintTo(objs, 1.5, 1, S(0.45)); } })());
}
async function S06() {
  showStage('cell'); setResting(); gauge.visible = true; setAcid(0.12, true); tag.visible = true;
  lightRoutes();
  const bg = cellBackground(); tint(bg, 0.45);
  setCaption(CELL_CAP, 0.9);
  await fadeIn();
  labelPlaces();
  const cs = cellScale(), P = stages.cell, AT = new THREE.Vector3(0, 1.28, -1.12);
  const look = (o, z) => go(frameTo(P, o.isVector3 ? o.clone() : wpos(o), z, 2.4, AT));
  const deep = () => wpos(anchor('Convergence'));
  let pka, pkc;
  const full = mode === 'full';
  await play('S06a', {
    4.1: () => { look(rec.H2, 0.72); glowPulse(routes.H2); labelH2Route(); focus('places', 'H2'); routeLines(['H2'], true); },   // histamine -> cAMP route
    7.0: () => { look(rec.M3, 0.72); glowPulse(routes.Ca); labelCaRoute(); focus('places', 'Ca'); routeLines(['ACh', 'Gas'], true); },   // ACh + gastrin -> calcium route
    11.4: () => {                                                      // PKA and PKC converge on the pump machinery
      // the kinases start where the signals made them (near the membrane) and travel forward, towards the canaliculus
      look(wpos(rec.AC).lerp(deep(), 0.6), 0.7);
      const conv = deep();
      pka = spawn('A07_PKA', wpos(rec.AC).lerp(conv, 0.45), RMS * cs, stages.cell, { random: false });
      pkc = spawn('A07_PKC', wpos(rec.PLCM3).lerp(conv, 0.3), RMS * cs, stages.cell, { random: false });
      for (const o of [pka, pkc]) o.lookAt(wpos(camera));
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), conv.clone().sub(wpos(camera))).normalize().multiplyScalar(0.06 * cs / 0.45);
      go(moveTo(pka, conv.clone().add(side), S(5))); go(moveTo(pkc, conv.clone().sub(side), S(5)));
      keepFlowing(() => [wpos(rec.H2), wpos(rec.AC), wpos(pka), deep()], 0x4aa3ff, P, 1.6);
      keepFlowing(() => [wpos(rec.M3), wpos(rec.PLCM3), wpos(pkc), deep()], 0xf0b13b, P, 1.6);
      pin(pka, 'PKA', { dy: 0.1, w: 0.12, follow: true, group: 'kinase' }); pin(pkc, 'PKC', { dy: 0.1, w: 0.12, follow: true, group: 'kinase' }); focus('places', 'kinase');
    },
    23.7: () => { look(sacs[0], 0.95); glowPulse(sacs, 2); pin(sacs[0], 'Tubulovesicles (stored pumps)', { dy: 0.2, w: 0.32, group: 'sacs' }); focus('places', 'sacs'); },
  }, full ? 11.3 : 0, full ? 23.6 : 0);                                // full lesson: "Different signals, different routes ... one goal."
  await step(0.2);
  hideSub(); await wait(S(2.5));                                       // silent hold (deliberate, Build Guide)
  activateBtn.visible = true; await waitPress(15); activateBtn.visible = false;
  go(tintTo(bg, 0.45, 0.85, S(1.2)));
  // close up: watch one sac travel to the canaliculus membrane and fuse; its pump ends up in the membrane, facing the acid side
  await frameTo(P, wpos(sacs[0]).lerp(wpos(pumpSockets[0]), 0.5), 1.35, 2.6, AT);
  focus('places', 'fuse');
  await play('S06b', {
    0.3: () => { pin(sacs[0], 'Tubulovesicle carrying pumps', { dy: 0.12, w: 0.32, group: 'fuse' }); pin(pumpSockets[0], 'Canaliculus membrane', { dy: -0.1, w: 0.28, group: 'fuse' }); },
    2.1: () => {
      go(morphTo(microvilli, 'Active', 1, S(5)));
      go((async () => { await fuseSac(sacs[0], pumpSockets[0], pumps[0], 0, 3.0); pin(pumps[0], 'Fused: the pump is now in the membrane, facing the acid side', { dy: 0.16, w: 0.56, group: 'fuse' }); })());
      const n = Math.min(sacs.length, pumpSockets.length);
      for (let i = 1; i < n; i++) go(fuseSac(sacs[i], pumpSockets[i], pumps[i], 1.2 + i * 0.35));
    },
    7.1: () => { setTag('PARIETAL CELL · ACTIVE'); setAcid(0.55); },
  });
  await wait(S(3.5));
  go(cellOverview(2.6)); await wait(S(2.6));
  pin(pumps[2], 'Proton pumps (H\u207a/K\u207a-ATPase) in place', { dy: 0.2, w: 0.4, group: 'pumps' }); focus('places', 'pumps');
  await wait(S(1.8));
  await step(0.2, 'MAKING ACID  \u203a');
}
async function fuseSac(sac, sock, pump, delay, travel = 2.2) {
  await wait(S(delay));
  const cs = cellScale(), start = wpos(sac), end = wpos(sock).sub(up(sock).multiplyScalar(0.06 * cs / 0.45));
  const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.05 * cs / 0.45, 0));
  await movePath(sac, [start, mid, end], S(travel));
  // fusion: the sac flattens into the membrane (its membrane becomes part of the canaliculus) while its pump takes its place
  const s0 = sac.scale.clone();
  go(tween(S(1.0), (k) => { const e = smooth(k); sac.scale.set(s0.x * (1 + 0.6 * e), s0.y * (1 - 0.95 * e), s0.z * (1 + 0.6 * e)); }).then(() => { sac.visible = false; sac.scale.copy(s0); }));
  if (pump) { await wait(S(0.4)); await scaleTo(pump, MS, S(0.9)); glowPulse([pump], 2); }
}
function closeUpView(labels) {
  showStage('closeUp'); tag.visible = false;
  closeUp.getObjectByName('Labels').visible = labels;
}
async function S07() {
  closeUpView(true); gauge.visible = true; setAcid(0.55, true); setCaption(CLOSE_CAP, 0.95);
  await fadeIn();
  go(pumpLoop());
  await wait(S(1.0));
  await play('S07_watchH'); await wait(S(0.6));
  // Build Guide S07-N03..N05: subtitles until the recordings arrive (assets/narration/S07-N03.mp3 etc. are used automatically)
  await say('S07-N03', 0.3);
  await say('S07-N04', 0.8);
  setAcid(0.85);
  await say('S07-N05', 0.4);
  if (mode === 'full') await step(); else await wait(S(5));            // learner points at H+, K+, ATP
}
async function S08() {
  // 1 — in the cell: omeprazole arrives through the blood, crosses the cell and is trapped in the acidic canaliculus
  showStage('cell'); setActive(); lightRoutes(); gauge.visible = true; setAcid(0.85, true); tag.visible = true;
  setCaption(CELL_CAP, 0.9);
  await fadeIn();
  labelPlaces();
  const cs = cellScale(), P = stages.cell, AT = new THREE.Vector3(0, 1.28, -1.12);
  const POOL = () => wpos(anchor('Lumen_Pool')), CONV = () => wpos(anchor('Convergence'));      // read live: the cell may glide/zoom
  const look = (p, z) => go(frameTo(P, p, z, 2.6, AT));
  const drugs = [], drugLabels = [], acidIons = [];
  // each molecule: carried along the capillary -> leaves the blood -> crosses the basolateral membrane -> crosses the cell -> the acidic canaliculus
  const journey = async (i) => {
    const x = -0.35 + i * 0.32, j = new THREE.Vector3((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * 0.06);
    const d = spawn('A09_Omeprazole_Inactive', kitPt(-1.4 + i * 0.1, 0.3, 3.15), cs * 1.35, stages.cell);
    drugs.push(d);
    if (i === 0) drugLabels.push(pin(d, 'Omeprazole (inactive prodrug)', { dy: 0.12, w: 0.3, follow: true }));
    await movePath(d, [wpos(d), kitPt(-0.9 + i * 0.2, 0.32, 3.12), kitPt(x - 0.2, 0.32, 3.1)], S(2.8));          // flowing in the blood
    await movePath(d, [wpos(d), kitPt(x, 0.36, 2.75), kitPt(x, 0.36, 2.5)], S(3.0));                                  // leaves the capillary
    await movePath(d, [wpos(d), kitPt(x, 0.36, 2.3), kitPt(x, 0.36, 2.05)], S(1.6));                                  // crosses the cell membrane
    await wait(S(0.8));
    await movePath(d, [wpos(d), CONV().add(j), POOL().add(j.clone().multiplyScalar(4))], S(4.2));         // to the acidic canaliculus
  };
  await play('S08a', {
    0.3: () => { look(kitPt(-0.5, 0.3, 3.0), 0.72); for (let i = 0; i < 3; i++) go((async () => { await wait(S(i * 0.45)); await journey(i); })()); },
    6.0: () => look(kitPt(0, 0.36, 2.3), 0.72),
    9.0: () => {                                                       // the canaliculus is full of acid (H+), shown as orange ions
      look(POOL(), 1.3);
      for (let i = 0; i < 14; i++) { const h = spawn('A08_Hplus', POOL().add(new THREE.Vector3((Math.random() - 0.5) * 0.22, (Math.random() - 0.2) * 0.1, (Math.random() - 0.5) * 0.3).multiplyScalar(cs / 0.45)), 0.0001, stages.cell, { random: false, floaty: 0.006 }); acidIons.push(h); go(scaleTo(h, 0.8 * cs / wscale(stages.cell), S(0.5 + i * 0.08))); }
      pin(acidIons[0], 'Very acidic (lots of H\u207a)', { dy: 0.12, dx: 0.22, w: 0.28, group: 'always' });
    },
    16.6: () => {                                                      // protonated: an H+ from the acid joins each drug molecule, which is now trapped
      drugs.forEach((d, i) => {
        const h = acidIons[i] || spawn('A08_Hplus', wpos(d).add(new THREE.Vector3(0.05, 0.12, -0.05)), 0.55 * cs, stages.cell, { random: false });
        if (h.userData.floaty) updaters.delete(h.userData.floaty);
        go((async () => { await moveTo(h, wpos(d).add(new THREE.Vector3(0.015, 0.025, 0).multiplyScalar(cs / 0.45)), S(1.6)); d.attach(h); await tintTo([d], 1, 1.25, S(0.8), 0.18); })());
        if (i === 0) drugLabels.push(pin(d, 'Gains H\u207a: now trapped here', { dy: 0.11, w: 0.3, follow: true }));
      });
    },
    21.5: () => {                                                      // it accumulates: concentrated in the canaliculus
      for (let i = 0; i < 5; i++) {
        const d = spawn('A09_Omeprazole_Inactive', POOL().add(new THREE.Vector3((Math.random() - 0.5) * 0.2, (Math.random() - 0.3) * 0.08, (Math.random() - 0.5) * 0.25)), 0.0001, stages.cell);
        go(scaleTo(d, cs / wscale(stages.cell), S(0.8 + i * 0.2)));
      }
    },
  });
  await step(0.3);

  // 2 — close-up at the pump: acid activation -> sulfenamide -> covalent (S–S) bond to cysteine -> pump inhibited
  await fadeTo(1, 0.4);
  closeUpView(false); setCaption(CLOSE_CAP, 0.95);
  go(pumpLoop());
  const dock = find(closeUpPump, 'A03_DrugDock_Lumen') || closeUpPump, cys = find(closeUpPump, 'A03_Cys813_Site');
  const U = up(closeUpPump), R = new THREE.Vector3(1, 0, 0).applyQuaternion(wquat(closeUpPump));
  frameTo(closeUp, wpos(dock).add(U.clone().multiplyScalar(0.1)), 1.0, 0, new THREE.Vector3(0.12, 1.42, -1.7));   // the drug's side of the pump, centred
  const waitPos = wpos(dock).add(U.clone().multiplyScalar(0.3)).add(R.multiplyScalar(-0.3));
  const inactive = spawn('A09_Omeprazole_Inactive', waitPos, 0.5, closeUp, { random: false });
  inactive.lookAt(wpos(camera));
  let active = null;
  pin(inactive, 'Omeprazole (prodrug)', { dy: 0.17, w: 0.26, parent: closeUp });
  await fadeTo(0, 0.5);
  const hIons = [];
  await play('S08b', {
    0.3: () => {                                                       // acid around it: H+ ions gather on the drug
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2, h = spawn('A08_Hplus', waitPos.clone().add(new THREE.Vector3(Math.cos(a) * 0.25, 0.12 + Math.sin(a) * 0.12, 0.05)), 0.5, closeUp, { random: false }); hIons.push(h); go((async () => { await wait(S(0.3 * i)); await moveTo(h, waitPos.clone().add(new THREE.Vector3(Math.cos(a) * 0.06, Math.sin(a) * 0.05, 0.04)), S(1.6)); })()); }
      pin(hIons[0], 'H\u207a from the acid', { dy: 0.1, w: 0.2, parent: closeUp });
    },
    2.4: () => go(tintTo(inactive, 1, 1.6, S(1.6), 0.15)),            // the acid activates it: it brightens
    6.3: () => {                                                       // the structure changes: prodrug -> active sulfenamide
      active = spawn('A09_Sulfenamide_Active', waitPos, 0.0001, closeUp, { random: false });
      active.quaternion.copy(inactive.quaternion);
      for (const h of hIons) go(scaleTo(h, 0, S(1.2)));
      go(scaleTo(inactive, 0, S(2.4))); go(scaleTo(active, 0.5 / wscale(closeUp), S(2.4)));   // slow: the learner can see one shape become the other
      pin(active, 'Active form (sulfenamide)', { dy: 0.17, w: 0.28, parent: closeUp, follow: true });
    },
    9.9: () => {                                                       // it moves so its reactive sulfur meets Cys813
      if (!active) return;
      const hook = find(active, 'A09_Sulfenamide_Active_ReactiveSulfur_Hook');
      const off = hook ? wpos(active).sub(wpos(hook)) : new THREE.Vector3();
      const site = cys ? wpos(cys).add(U.clone().multiplyScalar(0.08)) : wpos(dock);
      go(moveTo(active, site.add(off), S(3.5)));
      if (cys) pin(cys, 'Cysteine 813 (Cys813)', { dy: -0.02, dx: 0.32, w: 0.28, parent: closeUp });
    },
    15.5: () => {                                                      // covalent disulfide (S–S) bond
      if (!cys || !active) return;
      const hook = find(active, 'A09_Sulfenamide_Active_ReactiveSulfur_Hook');
      const h = hook ? wpos(hook) : wpos(active), c = wpos(cys);
      const bond = spawn('A10_SS_Bond_1m', h, 1, closeUp, { random: false });
      bond.quaternion.copy(wquat(closeUp).invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(h).normalize())));
      const len = h.distanceTo(c) / wscale(closeUp), bx = bond.scale.x * 0.6;
      bond.scale.set(bx, 0.001, bx);
      go(tween(S(0.9), (k) => bond.scale.set(bx, Math.max(0.001, len * smooth(k)), bx)));
      pin(bond, 'Covalent disulfide (S\u2013S) bond', { dy: 0.1, dx: -0.3, w: 0.34, parent: closeUp });
    },
    17.5: () => { pumpFrozen = true; morph(closeUpPump, 'Conformation_E2', 0); setAcid(0.2, false, 'Pump blocked: acid secretion falling \u2193'); pin(closeUpPump, 'Pump blocked: no more H\u207a out', { dy: -0.72, w: 0.36, parent: closeUp }); },   // pump inhibited, acid falls
  });
  await wait(S(3.0));                                                  // time to watch the acid gauge fall
  await step(0.3);

  // 3 — pull-back: the close-up shrinks into its place in the cell; the signals are still on, acid is down
  const pullBack = async () => {
    setCaption(CELL_CAP, 0.9);
    for (const o of spawned) if (o.parent === closeUp && o.isGroup) { o.visible = false; if (o.userData.pinRec) o.userData.pinRec.enabled = false; }   // close-up labels off while we pull back
    go(scaleTo(closeUpSlab, 0, S(0.8)));
    closeUp.getObjectByName('Labels').visible = false;
    const target = pumps[0];
    stages.cell.visible = true; tag.visible = true;
    for (const d of drugs) d.visible = false;
    for (const l of drugLabels) if (l) l.visible = false;
    pumps.forEach((p) => p && (p.visible = p !== target));
    if (target) {
      const p0 = closeUp.position.clone(), q0 = closeUp.quaternion.clone(), s0 = closeUp.scale.x;
      const p1 = wpos(target), q1 = wquat(target), s1 = wscale(target) * s0 / wscale(closeUpPump);
      await tween(S(4.2), (k) => { const e = smooth(k); closeUp.position.copy(p0).lerp(p1, e); closeUp.quaternion.copy(q0).slerp(q1, e); closeUp.scale.setScalar(s0 + (s1 - s0) * e); });
    }
    stages.closeUp.visible = false;
    pumps.forEach((p) => p && (p.visible = true));
    go(cellOverview(2.6));
    for (const p of pumps) {                                           // every pump now carries a bound drug
      const pd = p && find(p, 'A03_DrugDock_Lumen'); if (!pd) continue;
      const m = spawn('A09_Sulfenamide_Active', wpos(pd), 0.9 * wscale(p), stages.cell, { random: false });
      m.quaternion.copy(wquat(p));
    }
  };
  await play('S08c', {
    0: () => go(pullBack()),
    1.0: () => { pumps.forEach((p) => p && tint([p], 0.45)); },
    2.5: () => { glowPulse([routes.H2[0], rec.H2], 2); routeLines(['H2'], true); pin(rec.H2, 'Still signalling', { dy: 0.24, w: 0.2, group: 'still' }); focus('places', 'still'); },
    4.5: () => { glowPulse([routes.Ca[0], routes.Ca[1], rec.M3, rec.CCK2], 2); routeLines(['ACh', 'Gas'], true); },
    6.8: () => glowPulse(routes.H2.slice(4), 2),                       // cAMP still present
    9.4: () => glowPulse(routes.Ca.slice(8, 17), 2),                       // calcium signalling still active
    11.9: () => { pin(pumps[1] || pumps[0], 'Pumps blocked: signals arrive, but no acid goes out', { dy: 0.2, w: 0.52, group: 'still' }); },
  });
  await wait(S(1.5));
  await ask('Where is omeprazole turned into its active form?', ['In the acidic secretory canaliculus', 'In the blood', 'In the liver'], 0, 'It collects where the acid is: in the canaliculus it is converted to the active sulfenamide, right next to the pumps it blocks.');
  await recap('S08', 'WHY ONCE A DAY?  \u203a');
}
async function S09() {
  showStage('cell'); setActive(); lightRoutes(); gauge.visible = true; setAcid(0.85, true); tag.visible = true;
  setCaption(CELL_CAP, 0.9);
  await fadeIn();
  labelH2Route(); labelCaRoute(); focus('places', 'H2');
  const h2Lines = routeLines(['H2'], true); routeLines(['ACh', 'Gas'], true);
  await play('S09_N01');
  question.visible = true; answer = -1;
  let t = 0; while (answer < 0 && t < 20) { await wait(0.1); t += 0.1 * speed; }
  if (answer < 0) answer = 1;
  if (answer !== 1) { await play('S09_N02'); answer = -1; t = 0; while (answer < 0 && t < 10) { await wait(0.1); t += 0.1 * speed; } }
  question.visible = false;
  // RUN: H2 blocked -> histamine route goes dark; the calcium route stays lit; acid falls only partly
  const hist = routes.H2;
  for (const o of hist) if (o?.userData.pulse) o.visible = false;      // histamine can no longer bind
  const pk = find(rec.H2, 'A02_Receptor_H2_LigandPocket');
  if (pk) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: 0x737a82, roughness: 0.5 })); stages.cell.add(b); spawned.push(b); setWorldPos(b, wpos(pk)); setWorldScale(b, RMS * cellScale() / 0.45); pin(b, 'H2 blocked', { dy: 0.1, dx: 0.1, w: 0.18 }); }
  await wait(S(1.2)); h2Lines.forEach((l) => l.userData.dim?.(true));
  await tintTo(hist, 1, 0.18, S(1.5));
  for (const o of hist) if (o?.userData.floaty) updaters.delete(o.userData.floaty);
  setAcid(0.5);
  await wait(S(0.8));
  focus('places', 'Ca');                                               // the calcium route is still working
  await play('S09_N03');
  await wait(S(1.5));
  await recap('S09', 'SUMMARY  \u203a');
}
async function S10() {
  // summary, shown as well as said: all three routes run into one pump; omeprazole blocks the pump while the signals stay on
  showStage('cards'); cascReset(true); strip.position.set(0, 1.24, -1.36); strip.scale.setScalar(1); face(strip);
  for (const c of stages.cards.children) c.visible = false;
  setCaption(new THREE.Vector3(0, 1.98, -1.45), 0.9);
  await fadeIn();
  const light = (r) => { casc.lit[r] = CASCADE[r].steps.length - 1; strip.userData.redraw(); };
  // said slowly, one idea at a time, with a pause after each
  await play('S10s1', { 0.3: () => light(0), 2.0: () => light(1), 3.6: () => light(2) });
  await wait(S(1.5));
  await play('S10s2'); await wait(S(1.2));
  await play('S10s3', { 0.3: () => { casc.end = true; strip.userData.redraw(); } }); await wait(S(2.2));
  await play('S10s4', { 0.1: () => { casc.blocked = true; strip.userData.redraw(); } }); await wait(S(2.2));
  await play('S10s5', { 0.1: () => { for (const c of stages.cards.children) { c.visible = true; c.scale.setScalar(0.01); go(scaleTo(c, 1, S(0.6))); } } });
  await wait(S(2.0));
  if (mode === 'full') { for (const c of stages.cards.children) c.visible = false; strip.visible = false; await recap('S10', 'FINISH  \u203a'); }
  if (mode !== 'full') { const cs = stages.cards.children.filter((c) => c.visible); cs.forEach((c) => (c.visible = false)); strip.visible = false; await recap('PREVIEW', 'CONTINUE  \u203a', 12); cs.forEach((c) => (c.visible = true)); strip.visible = true; }
  await play('S10s6'); await wait(S(1.0));
}
async function S11() {
  showStage('credits'); await fadeIn();
  lastInput = performance.now(); pressed = false;
  while (!pressed && performance.now() - lastInput < 20000 / speed) await wait(0.1);   // START AGAIN, or 20 s idle -> reset
}

const SHOWCASE = [['S00 Start', S00], ['S01 Clinic', S01], ['S06 Convergence', S06], ['S07 The pump', S07], ['S08 Omeprazole', S08], ['S09 Your turn', S09], ['S10 Summary', S10], ['S11 Credits', S11]];
const FULL = [['S00 Start', S00], ['S00 Getting started', S00b], ['S01 The patient', S01], ['S02 Reflux', S02], ['S03 Into the stomach wall', S03], ['S04 The parietal cell', S04], ['S05 Three signals', S05], ['S06 The cell switches on', S06], ['S07 Making acid', S07full], ['S08 Choosing a medicine', S08choice], ['S08 The drug\'s journey', S08journey], ['S08 Omeprazole at work', S08], ['S08 Why once a day works', S08daily], ['S08 The patient, days later', S08better], ['S09 Your turn', S09], ['S10 Summary', S10], ['S11 Credits', S11]];
const SCENES = new Proxy([], { get: (t, k) => (mode === 'full' ? FULL : SHOWCASE)[k] });
let sceneIndex = 0, lastInput = performance.now();
const status = document.getElementById('status');

async function run(from) {
  const my = ++runId;
  fadeMat.opacity = 1; fadeSphere.visible = true;
  for (let i = from; i < SCENES.length; i++) {
    if (my !== runId) return;
    sceneIndex = i;
    status.textContent = `${SCENES[i][0]} · ${VERSION}`;
    if (i > from) { try { await fadeTo(1, 0.45); } catch (e) { return; } cleanWorld(); }
    fitEyeHeight();
    { const nm = SCENES[i][0].replace(/^S\d+\s*/, ''); const n = (mode === 'full' ? FULL : SHOWCASE).length; if (i > 0 && !/Credits|Getting started/.test(nm)) showChapter(i, n, nm); }
    try { await SCENES[i][1](); } catch (e) { if (e !== CANCEL) console.error(e); return; }
  }
  if (my === runId) resetDemo();
}
let runId = 0;
function resetDemo() { cleanWorld(); run(0); }
function hostSkip() { const next = sceneIndex + 1; if (next >= SCENES.length) return resetDemo(); cleanWorld(); run(next); }
function goBack() { const prev = Math.max(1, sceneIndex - 1); cleanWorld(); run(prev); }
function replay() { cleanWorld(); run(Math.max(1, sceneIndex)); }
function toggleSubs() { subsOn = !subsOn; if (!subsOn) hideSub(); syncSubsUI(); }
// small navigation bar, low and to the left, out of the action
const navBar = new THREE.Group(); scene.add(navBar);
let subsBtn = null;
function syncSubsUI() { subsBtn?.userData.setLabel(subsOn ? 'SUBS: ON' : 'SUBS: OFF'); const b = document.getElementById('subs'); if (b) b.textContent = subsOn ? 'Subtitles: on' : 'Subtitles: off'; }
{
  const items = [['‹ BACK', () => goBack()], ['REPLAY', () => replay()], ['SUBTITLES', () => toggleSubs()], ['NEXT ›', () => hostSkip()]];
  items.forEach(([t, f], i) => { const b = button(t, 0.15, 0.06, f, 64); b.position.set(i * 0.16, 0, 0); navBar.add(b); if (t === 'SUBTITLES') subsBtn = b; });
  // small PharmaXR logo at the start of the menu
  const tex = new THREE.TextureLoader().load('./assets/logo_pharmaxr_small.png'); tex.colorSpace = THREE.SRGBColorSpace;
  const lg = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.066), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }));
  lg.renderOrder = 22; lg.position.set(-0.135, 0, 0); navBar.add(lg);
}
updaters.add((dt) => {
  navBar.visible = sceneIndex > 0;
  if (!navBar.visible) return;
  const head = wpos(camera); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(wquat(camera)); f.y = 0; if (f.lengthSq() < 1e-3) f.set(0, 0, -1); f.normalize();
  const left = new THREE.Vector3(f.z, 0, -f.x);
  const lh = renderer.xr.isPresenting && typeof controllers !== 'undefined' ? controllers.find((c) => c.userData.connected && c.userData.hand === 'left') : null;
  const other = lh && controllers.some((c) => c !== lh && c.userData.connected);
  if (lh && other) {
    // wrist menu: appears above the left controller only when you raise it into view
    const hp = wpos(lh), look = new THREE.Vector3(0, 0, -1).applyQuaternion(wquat(camera)), to = hp.clone().sub(head);
    const inView = to.length() < 0.9 && look.angleTo(to) < 0.6;
    const k = Math.min(1, dt * 8); navBar.userData.s = (navBar.userData.s ?? 0) + ((inView ? 0.55 : 0) - (navBar.userData.s ?? 0)) * k;
    navBar.scale.setScalar(Math.max(0.001, navBar.userData.s)); navBar.visible = navBar.userData.s > 0.05;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(wquat(camera));
    navBar.position.copy(hp).add(new THREE.Vector3(0, 0.1, 0)).add(right.multiplyScalar(-0.09 * navBar.userData.s / 0.55));
    navBar.lookAt(head);
    return;
  }
  navBar.scale.setScalar(1);
  const target = head.clone().add(f.clone().multiplyScalar(1.2)).add(left.multiplyScalar(0.62)).add(new THREE.Vector3(0, -0.66, 0));
  navBar.position.lerp(target, 1 - Math.exp(-2 * dt)); navBar.lookAt(head.x, navBar.position.y + 0.25, head.z);
});
window.PXR = { scene, stages, THREE, resetDemo, cont: () => { if (waitingContinue) pressed = true; else if (activateBtn.visible) pressed = true; }, ask: (...a) => ask(...a), recap: (k) => recap(k), hostSkip, setMode: (m) => { mode = m; }, press: () => press(), jump: (i) => { cleanWorld(); run(i); }, setSpeed: (s) => { speed = s; }, look: (p, y = 0) => { pitch = p; yaw = y; }, choose: (i) => { answer = i; }, audio: () => currentAudio && { t: currentAudio.currentTime, paused: currentAudio.paused, muted: currentAudio.muted, src: currentAudio.src.split('/').pop() }, PT, pose: (n) => pose(n) };

// ------------------------------------------------------------------ input: XR controllers + mouse/keyboard
const raycaster = new THREE.Raycaster();
let hovered = null;
function pickables() {
  const list = pressables.filter((b) => b.visible && isShown(b));
  return list;
}
function isShown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function infoTargets() { const a = []; for (const o of spawned) if (o.userData.info && isShown(o)) a.push(o); return a; }
function rayHit(origin, dir) {
  raycaster.set(origin, dir); raycaster.far = 10;
  let hitB = raycaster.intersectObjects(pickables(), false)[0];
  if (!hitB) {                                                     // aim assist: forgive a near miss (first-time users)
    let best = null, bestA = 0.085;
    for (const b of pickables()) { const to = wpos(b).sub(origin), d = to.length(); if (d > 6) continue; const a = to.angleTo(dir); const tol = bestA + Math.atan2(0.03, d); if (a < tol && (!best || a < best.a)) best = { a, b, d }; }
    if (best) hitB = { object: best.b, distance: best.d };
  }
  const hitI = raycaster.intersectObjects(infoTargets(), true)[0];
  return { b: hitB?.object || null, i: hitI ? (() => { let o = hitI.object; while (o && !o.userData.info) o = o.parent; return o; })() : null, d: hitB?.distance ?? hitI?.distance ?? 3 };
}
function setHover(b) { if (b === hovered) return; hovered?.userData.hover(false); hovered = b; hovered?.userData.hover(true); }
function setTip(o) {
  if (!o) { tip.visible = false; return; }
  if (tipText !== o.userData.info) { tipText = o.userData.info; tip.userData.redraw(); }
  tip.visible = true; tip.position.copy(wpos(o)).add(new THREE.Vector3(0, 0.15, 0)); tip.lookAt(wpos(camera));
}
function press() {
  lastInput = performance.now();
  if (hovered && hovered.userData.enabled) hovered.userData.onPress();
  else if (waitingContinue) pressed = true;
}
// A / B / X / Y: continue without aiming at anything (easier for first-time users). If nothing is waiting, it presses what you point at.
function pressButton() {
  lastInput = performance.now(); unlockAudio();
  if (waitingContinue) { pressed = true; return; }
  if (hovered && hovered.userData.enabled) { hovered.userData.onPress(); return; }
  if (activateBtn.visible) pressed = true;
}

const controllers = [0, 1].map((i) => {
  const c = renderer.xr.getController(i); rig.add(c);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0x66f0e2, transparent: true, opacity: 0.8 }));
  line.scale.z = 3; c.add(line); c.userData.line = line;
  const tipDot = new THREE.Mesh(new THREE.SphereGeometry(0.008), new THREE.MeshBasicMaterial({ color: 0x66f0e2 })); c.add(tipDot); c.userData.dot = tipDot;
  c.addEventListener('selectstart', () => { unlockAudio(); c.userData.active = true; controllers.forEach((o) => { if (o !== c) o.userData.active = false; }); press(); });
  c.addEventListener('connected', (e) => { c.userData.hand = e.data.handedness; c.userData.connected = e.data.targetRayMode === 'tracked-pointer'; if (i === 1 || !controllers.some((o) => o.userData.active)) c.userData.active = true; });
  c.addEventListener('disconnected', () => { c.userData.connected = false; });
  return c;
});

// desktop: drag to look, click to press
let yaw = 0, pitch = -0.3, dragging = false, moved = 0, mouse = new THREE.Vector2(), mouseIn = false;
canvas.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); mouseIn = true;
  if (dragging) { yaw -= e.movementX * 0.004; pitch = Math.max(-1.2, Math.min(1.2, pitch - e.movementY * 0.004)); moved += Math.abs(e.movementX) + Math.abs(e.movementY); }
});
canvas.addEventListener('wheel', (e) => { userTurn(0, -Math.sign(e.deltaY) * 0.08); }, { passive: true });
canvas.addEventListener('pointerup', () => { dragging = false; if (moved < 6) press(); });
addEventListener('keydown', (e) => { if (e.key === 'q') userTurn(0.2, 0); if (e.key === 'e') userTurn(-0.2, 0); if (e.key === 'w') userTurn(0, 0.15); if (e.key === 's') userTurn(0, -0.15); if (e.key === 'n' || e.key === 'ArrowRight') hostSkip(); if (e.key === 'r') resetDemo(); if (e.key === ' ' || e.key === 'Enter') press(); if (e.key === 'a') pressButton(); });
document.getElementById('skip').onclick = () => hostSkip();
document.getElementById('reset').onclick = () => resetDemo();
document.getElementById('back') && (document.getElementById('back').onclick = () => goBack());
document.getElementById('subs') && (document.getElementById('subs').onclick = () => toggleSubs());

// VR button
const vrBtn = document.getElementById('vr');
async function setupVR() {
  if (!navigator.xr) { vrBtn.textContent = 'VR not available here (open in the Quest Browser)'; return; }
  let ok = false; try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch (e) { ok = false; }
  if (!ok) { vrBtn.textContent = 'VR not available here (open in the Quest Browser)'; return; }
  vrBtn.disabled = false; vrBtn.textContent = 'Enter VR';
  vrBtn.onclick = async () => {
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
      await renderer.xr.setSession(session);
      vrBtn.textContent = 'In VR';
      setTimeout(fitEyeHeight, 1200);
      session.addEventListener('end', () => { vrBtn.textContent = 'Enter VR'; rig.position.y = 0; });
    } catch (e) { vrBtn.textContent = 'Could not start VR: ' + (e.message || e); }
  };
}

// ------------------------------------------------------------------ loop
const clock = new THREE.Clock();
const faceDown = {};
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime;
  tickTweens(dt);
  for (const u of [...updaters]) u(dt, t);
  if (mixer && stages.clinic?.visible) mixer.update(dt);
  if (!renderer.xr.isPresenting) camera.rotation.set(pitch, yaw, 0, 'YXZ');
  // thumbstick: left/right turns the model in front of you, up/down zooms it
  const sess = renderer.xr.isPresenting ? renderer.xr.getSession() : null;
  if (sess) for (const src of sess.inputSources) {
    const gp = src.gamepad; if (!gp) continue;
    const down = [4, 5].some((i) => gp.buttons[i]?.pressed), key = src.handedness || 'x';
    if (down && !faceDown[key]) pressButton();
    faceDown[key] = down;
    if (gp.axes.length < 4) continue;
    const x = gp.axes[2], y = gp.axes[3];
    if (Math.abs(x) > 0.25) userTurn(-x * 1.4 * dt, 0);
    if (Math.abs(y) > 0.25) userTurn(0, -y * 1.0 * dt);
  }
  // pointer
  let hit = { b: null, i: null };
  if (renderer.xr.isPresenting) {
    for (const c of controllers) {
      c.userData.line.visible = !!c.userData.connected; c.userData.dot.visible = false;
      if (!c.userData.connected || !c.userData.active) continue;
      const o = wpos(c), d = new THREE.Vector3(0, 0, -1).applyQuaternion(wquat(c));
      hit = rayHit(o, d); c.userData.line.scale.z = hit.d; c.userData.dot.visible = true; c.userData.dot.position.set(0, 0, -hit.d);
    }
  } else if (mouseIn) {
    raycaster.setFromCamera(mouse, camera);
    hit = rayHit(raycaster.ray.origin, raycaster.ray.direction);
  }
  setHover(hit.b); setTip(hit.i);
  renderer.render(scene, camera);
});

// ------------------------------------------------------------------ boot
(async () => {
  setupVR();
  try { await loadAll(); } catch (e) { document.querySelector('#load span').textContent = 'Could not load the 3D models: ' + e.message; return; }
  buildStages();
  takeSnapshot();
  const load = document.getElementById('load'); load.style.opacity = 0; setTimeout(() => load.remove(), 600);
  cleanWorld();
  const jumpTo = { '#s01': 1, '#s06': 2, '#s07': 3, '#s08': 4, '#s09': 5, '#s10': 6 }[location.hash] || 0;
  run(jumpTo);
})();
