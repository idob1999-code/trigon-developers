import * as THREE from 'three';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

/* Gordon 18 · scroll-to-walk tour.
   World: x east, y north, z up (site coordinates, metres). three.js: (x, z, -y).
   Geometry comes from assets/spec.json (built from the architect's plans, registered to the approved site). */
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const EYE = 1.6, TURN = 0.45;                  // metres of scroll per radian of turning in place
const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const ease = t => t * t * (3 - 2 * t);

let spec, renderer, scene, camera, route = [], total = 0, chapters = [];
let realEl = null, realOn = false, still = 0;
let s = 0, target = 0, auto = false, yawOff = 0, pitch = -0.04, drag = null, dirty = true, last = 0, curCh = -1, idle = 0;

/* ---------------- materials (procedural textures: no external assets) ---------------- */
function canvasTex(w, h, draw, rep = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.repeat.set(...rep); return t;
}
function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const TEX = {
  oak: () => canvasTex(512, 512, (g, w, h) => {           // oak planks, 18 cm × ~1.2 m (texture = 1.8 m)
    const r = rnd(7); const pw = w / 10;
    for (let i = 0; i < 10; i++) {
      let y = -r() * h;
      while (y < h) {
        const len = h * (0.45 + r() * 0.4), tone = 150 + r() * 24;
        g.fillStyle = `rgb(${tone + 30},${tone - 2},${tone - 42})`; g.fillRect(i * pw, y, pw, len);
        for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(110,80,45,${0.05 + r() * 0.06})`; g.fillRect(i * pw + r() * pw, y, 1 + r() * 2, len); }
        g.fillStyle = 'rgba(70,50,30,.35)'; g.fillRect(i * pw, y, pw, 1.5); y += len;
      }
      g.fillStyle = 'rgba(70,50,30,.28)'; g.fillRect(i * pw, 0, 1.5, h);
    }
  }),
  tile: () => canvasTex(256, 256, (g, w, h) => {          // 60 × 60 limestone-beige tiles (texture = 1.2 m)
    const r = rnd(3);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = 214 + r() * 12; g.fillStyle = `rgb(${t},${t - 6},${t - 16})`; g.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); }
    g.strokeStyle = 'rgba(120,110,95,.45)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
  }),
  terrace: () => canvasTex(256, 256, (g, w, h) => {       // 60 × 60 grey-beige outdoor pavers
    const r = rnd(11);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = 196 + r() * 18; g.fillStyle = `rgb(${t},${t - 2},${t - 8})`; g.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); }
    g.strokeStyle = 'rgba(90,85,80,.5)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
  }),
  timber: () => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a77a4f'; g.fillRect(0, 0, w, h); const r = rnd(5); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(80,50,25,${0.15 + r() * .15})`; g.fillRect(0, i * h / 8, w, 3); } }),
};
const M = {};
function mats() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tex = (k, size) => { const t = TEX[k](); t.userData = {size}; return t; };
  M.wall = std({color: '#ece6dc', roughness: .92});
  M.ceil = std({color: '#f7f5f0', roughness: .95});
  M.oak = std({map: tex('oak', 1.8), roughness: .62});
  M.tile = std({map: tex('tile', 1.2), roughness: .5});
  M.terrace = std({map: tex('terrace', 1.2), roughness: .8});
  M.timber = std({map: tex('timber', 1.6), roughness: .7});
  M.frame = std({color: '#c7cacd', roughness: .4, metalness: .35});
  M.glass = new THREE.MeshPhysicalMaterial({color: '#dfeef2', roughness: .05, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide});
  M.olive = std({color: '#7f8a62', roughness: .95});
  M.linen = std({color: '#f1ece2', roughness: .95});
  M.cream = std({color: '#efe8da', roughness: .55});
  M.white = std({color: '#fbfbf8', roughness: .25});
  M.black = std({color: '#26272a', roughness: .3});
  M.rattan = std({color: '#c8a77a', roughness: .9});
  M.rug = std({color: '#d9d2c3', roughness: 1});
  M.stone = std({color: '#e7e1d6', roughness: .5});
  M.planter = std({color: '#c98f6a', roughness: .85});
  M.leaf = std({color: '#4f6b3c', roughness: .9});
  M.ground = std({color: '#7c8a5c', roughness: 1});
  M.mass = std({color: '#e9e3d6', roughness: .95});
  M.rail = std({color: '#d9dbdc', roughness: .4, metalness: .3});
  M.water = new THREE.MeshPhysicalMaterial({color: '#3fb6cc', roughness: .05, metalness: .1, clearcoat: 1});
  M.sea = std({color: '#3a78a0', roughness: .2});
}

/* ---------------- geometry helpers ---------------- */
const G = {};                                   // material key -> [geometries]
const add = (key, geo) => (G[key] ||= []).push(geo);
function atticTop(y) { const m = spec.meta; return m.slab + Math.max(1.2, m.peak - Math.abs(y - m.ridgeY) * m.tan); }
// box from rect [x0,x1,y0,y1] and z0..z1; z1 may be a function of y (sloped attic ceiling)
function box(key, r, z0, z1) {
  let [x0, x1, y0, y1] = r; if (x1 - x0 < .004 || y1 - y0 < .004) return;
  const ry = spec.meta.ridgeY;
  if (typeof z1 === 'function' && y0 < ry && y1 > ry) { box(key, [x0, x1, y0, ry], z0, z1); box(key, [x0, x1, ry, y1], z0, z1); return; }
  const top = y => typeof z1 === 'function' ? z1(y) : z1;
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) < 0 ? x0 : x1, y = p.getZ(i) < 0 ? y1 : y0;   // three z = -y
    const z = p.getY(i) < 0 ? z0 : top(y);
    p.setXYZ(i, x, z, -y);
  }
  g.computeVertexNormals(); uvWorld(g, key); add(key, g);
}
function uvWorld(g, key) {                       // planar world UVs so textures keep real size
  const size = M[key]?.map?.userData?.size; if (!size) return;
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const u = ay > .5 ? p.getX(i) : ax > .5 ? p.getZ(i) : p.getX(i), v = ay > .5 ? p.getZ(i) : p.getY(i);
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function plane(key, r, z, down = false, zfn = null) {     // horizontal (or attic-sloped) surface
  const [x0, x1, y0, y1] = r, ry = spec.meta.ridgeY;
  const ys = zfn && y0 < ry && y1 > ry ? [y0, ry, y1] : [y0, y1];
  const pos = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], b = ys[i + 1], za = zfn ? zfn(a) : z, zb = zfn ? zfn(b) : z;
    const q = [[x0, a, za], [x1, a, za], [x1, b, zb], [x0, b, zb]];
    const tri = down ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const k of tri) pos.push(q[k][0], q[k][2], -q[k][1]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals(); uvWorld(g, key); add(key, g);
}

/* ---------------- build the house ---------------- */
function build() {
  const m = spec.meta, topA = () => m.ceilA;
  for (const w of spec.walls) box('wall', w.r, w.z0, w.attic ? atticTop : (w.z1 ?? m.ceilA));
  // slab band between the floors on exterior walls of floor A
  for (const w of spec.walls) if (!w.attic && w.z0 < 1) box('wall', w.r, m.ceilA, m.slab);
  for (const f of spec.fills) {
    const top = f.attic ? atticTop : topA, [x0, x1, y0, y1] = f.r, thinX = x1 - x0 < y1 - y0;
    const mid = thinX ? [(x0 + x1) / 2 - .02, (x0 + x1) / 2 + .02, y0, y1] : [x0, x1, (y0 + y1) / 2 - .02, (y0 + y1) / 2 + .02];
    if (f.kind === 'door' || f.kind === 'vitrine') plane(f.kind === 'door' ? 'oak' : 'terrace', f.r, f.base);
    if (f.kind === 'door') { box('wall', f.r, f.base + 2.1, top); continue; }
    const g0 = f.kind === 'sill' ? f.base + 1.1 : f.base;
    if (f.kind === 'sill') box('wall', f.r, f.base, g0);
    box('glass', mid, g0, top);
    // light grey aluminium frame: jambs, head, sill, centre mullion
    const fr = .045, L = thinX ? y1 - y0 : x1 - x0;
    const seg = (a, b) => thinX ? [mid[0] - .01, mid[1] + .01, a, b] : [a, b, mid[2] - .01, mid[3] + .01];
    const s0 = thinX ? y0 : x0, s1 = thinX ? y1 : x1;
    box('frame', seg(s0, s0 + fr), g0, top); box('frame', seg(s1 - fr, s1), g0, top);
    box('frame', seg(s0, s1), g0, g0 + fr);
    if (typeof top !== 'function') box('frame', seg(s0, s1), m.ceilA - fr, m.ceilA);
    if (L > 1.3) box('frame', seg((s0 + s1) / 2 - fr / 2, (s0 + s1) / 2 + fr / 2), g0, top);
  }
  for (const f of spec.floors) {
    const key = M[f.mat] ? f.mat : 'oak';
    plane(key, f.r, f.z);
    if (f.z > 2.5 && f.mat !== 'terrace') plane('ceil', f.r, 0, true, atticTop);           // sloped attic ceiling
    if (f.z > 2.5) box('mass', f.r, m.ceilA, f.z - .002);                                  // slab under the attic level
  }
  for (const c of spec.ceilings) plane(c.mat || 'ceil', c.r, c.z, true);
  for (const r of spec.atticCeil || []) plane('ceil', r, 0, true, atticTop);
  // stairs: 17 risers along the plan path
  const st = spec.stairs, P = st.path, Ls = [0];
  for (let i = 1; i < P.length; i++) Ls.push(Ls.at(-1) + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = d => { let i = 1; while (i < P.length - 1 && Ls[i] < d) i++; const t = (d - Ls[i - 1]) / (Ls[i] - Ls[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, i]; };
  const n = st.treads, run = Ls.at(-1) / n, rise = st.rise / n, hw = st.width / 2;
  for (let k = 0; k < n; k++) {
    const [ax, ay, i] = at(k * run), [bx, by] = at((k + 1) * run);
    const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dy), nx = -dy / l * hw, ny = dx / l * hw;
    const xs = [ax + nx, ax - nx, bx + nx, bx - nx], ys = [ay + ny, ay - ny, by + ny, by - ny];
    const r = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    box('oak', r, (k + 1) * rise - .045, (k + 1) * rise); box('white', r, Math.max(0, (k + 1) * rise - .5), (k + 1) * rise - .045);
  }
  // railings 1.10 m: posts + top rail + glass infill
  for (const rl of spec.rails) for (let i = 1; i < rl.p.length; i++) {
    const [a, b] = [rl.p[i - 1], rl.p[i]], r = [Math.min(a[0], b[0]) - .025, Math.max(a[0], b[0]) + .025, Math.min(a[1], b[1]) - .025, Math.max(a[1], b[1]) + .025];
    box('rail', r, rl.z + 1.06, rl.z + 1.1); box('glass', r, rl.z + .05, rl.z + 1.06);
    box('rail', [a[0] - .03, a[0] + .03, a[1] - .03, a[1] + .03], rl.z, rl.z + 1.1);
  }
  // furniture
  for (const f of spec.furniture) furniture(f);
  // context (indicative): the building below, Tel Aviv rooftops, the sea to the west (street side)
  box('mass', [0, 25, 0, 18.5], -26, -0.36);
  { const r = rnd(7); for (let i = 0; i < 420; i++) { const x = -260 + r() * 560, y = -150 + r() * 420; if (x > -30 && x < 55 && y > -30 && y < 45) continue;
      const w = 10 + r() * 22, d = 10 + r() * 22, h = 9 + r() * 16 + (r() < .06 ? 40 : 0); box('mass', [x, x + w, y, y + d], -26, -26 + h); } }
  plane('ground', [-2000, 2000, -170, 3000], -26); plane('sea', [-2000, 2000, -3000, -170], -26);
  for (const g of ['wall', 'ceil', 'oak', 'tile', 'terrace', 'timber', 'frame', 'glass', 'olive', 'linen', 'cream', 'white', 'black', 'rattan', 'rug', 'stone', 'planter', 'leaf', 'ground', 'mass', 'rail', 'water', 'sea']) {
    if (!G[g]) continue;
    const mesh = new THREE.Mesh(mergeGeometries(G[g].map(x => x.index ? x.toNonIndexed() : x).map(x => { for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); return x; })), M[g]);
    if (g === 'glass') mesh.renderOrder = 2; else { mesh.castShadow = g !== 'ground'; mesh.receiveShadow = true; }
    scene.add(mesh);
  }
}
function furniture(f) {
  const [x0, x1, y0, y1] = f.r, z = f.z0, h = f.h, k = f.kind;
  if (k === 'bed') {
    box('oak', f.r, z, z + .22); box('linen', [x0 + .03, x1 - .03, y0 + .03, y1 - .03], z + .22, z + h);
    return;
  }
  if (k === 'chair' || k === 'stool') {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2], w = (x1 - x0) / 2;
    box(f.mat, [c[0] - w * .8, c[0] + w * .8, c[1] - w * .8, c[1] + w * .8], z, z + Math.min(.46, h));
    if (k === 'chair') box(f.mat, [c[0] - w * .8, c[0] + w * .8, c[1] - w * .8, c[1] - w * .55], z + .46, z + Math.max(h, .8));
    return;
  }
  if (k === 'table') { box(f.mat, f.r, z + h - .04, z + h); const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; box(f.mat, [cx - .06, cx + .06, cy - .06, cy + .06], z, z + h - .04); return; }
  if (k === 'plant') { box('planter', f.r, z, z + h); const t = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), M.leaf); t.position.copy(V((x0 + x1) / 2, (y0 + y1) / 2, z + h + .45)); scene.add(t); return; }
  if (k === 'glass') { box('glass', f.r, z, z + h); return; }
  if (k === 'water') { box('water', f.r, z, z + h); return; }
  box(M[f.mat] ? f.mat : 'cream', f.r, z, z + h);
}

/* ---------------- the walk ---------------- */
function buildRoute() {
  const R = spec.route;
  const head = i => {
    const n = R[i]; if (n.look != null) return THREE.MathUtils.degToRad(n.look);
    const a = R[i], b = R[Math.min(R.length - 1, i + 1)], c = R[Math.max(0, i - 1)];
    let dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1];
    if (Math.hypot(dx, dy) < .01) { dx = a.p[0] - c.p[0]; dy = a.p[1] - c.p[1]; }
    return Math.atan2(-dx, dy);
  };
  let acc = 0, prevYaw = head(0);
  route = R.map((n, i) => {
    let yaw = head(i);
    if (i) {
      const p = R[i - 1].p, d = Math.hypot(n.p[0] - p[0], n.p[1] - p[1], n.p[2] - p[2]);
      yaw = prevYaw + wrap(yaw - prevYaw);
      acc += d + Math.abs(yaw - prevYaw) * TURN;
    }
    prevYaw = yaw;
    return {x: n.p[0], y: n.p[1], z: n.p[2], yaw, s: acc, ch: n.ch};
  });
  total = acc;
  chapters = route.filter(n => n.ch).map(n => ({id: n.ch, s: n.s, z: n.z, title: spec.chapters[n.ch][0], dims: spec.chapters[n.ch][1]}));
}
function pose(t) {
  t = THREE.MathUtils.clamp(t, 0, total);
  let i = 1; while (i < route.length - 1 && route[i].s < t) i++;
  const a = route[i - 1], b = route[i], u = b.s > a.s ? (t - a.s) / (b.s - a.s) : 1;
  return {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, yaw: a.yaw + (b.yaw - a.yaw) * ease(u)};
}
function apply() {
  const p = pose(s);
  camera.position.copy(V(p.x, p.y, p.z + EYE));
  camera.rotation.order = 'YXZ'; camera.rotation.y = p.yaw + yawOff; camera.rotation.x = pitch;
  dirty = true; return p;
}

/* ---------------- UI ---------------- */
let floorNow = 0;
function setChapter(p) {
  let c = -1; for (let i = 0; i < chapters.length; i++) if (s >= chapters[i].s - .6) c = i;
  floorNow = p.z > 1.5 ? 1 : 0;
  $('map-floor').textContent = 'פנטהאוז · קומה 8';
  if (c === curCh) return; curCh = c;
  for (const [i, b] of [...$('chapters').children].entries()) { b.setAttribute('aria-current', i === c); if (i === c) b.scrollIntoView({inline: 'center', block: 'nearest'}); }
  const cap = $('caption');
  if (c < 0) { cap.classList.add('out'); return; }
  const ch = chapters[c];
  cap.hidden = false; cap.classList.add('out');
  setTimeout(() => { $('c-floor').textContent = 'THE WHITE · פנטהאוז'; $('c-title').textContent = ch.title; $('c-dims').textContent = ch.dims; cap.classList.remove('out'); }, 180);
}
function ui() {
  const box = $('chapters');
  chapters.forEach((ch, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'listitem');
    b.textContent = ch.title.split(' · ')[0];
    if (i && chapters[i - 1].z < 1.5 && ch.z > 1.5) { const u = document.createElement('span'); u.className = 'up'; u.textContent = '↑ גג'; b.append(u); }
    b.onclick = () => go(ch.s + .01); box.append(b);
  });
  $('bar-ticks').replaceChildren(...chapters.map(ch => { const t = document.createElement('span'); t.style.insetInlineEnd = (ch.s / total * 100) + '%'; return t; }));
  $('play').onclick = () => setAuto(!auto);
  const tog = (id, cls) => $(id).onclick = () => { const on = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', on); document.body.classList.toggle(cls, !on); };
  tog('t-dims', 'nodims'); tog('t-map', 'nomap');
  $('t-real').onclick = () => { const on = $('t-real').getAttribute('aria-pressed') !== 'true'; $('t-real').setAttribute('aria-pressed', on); document.body.dataset.real = on ? 'on' : 'off'; };
  $('t-real').hidden = !spec.reality;
  const bar = $('bar'), seek = e => { const r = bar.getBoundingClientRect(); go((1 - (e.clientX - r.left) / r.width) * total, true); };
  bar.addEventListener('pointerdown', e => { setAuto(false); bar.setPointerCapture(e.pointerId); seek(e); bar.onpointermove = seek; });
  bar.addEventListener('pointerup', () => bar.onpointermove = null);
  bar.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(target + 1.5); if (e.key === 'ArrowRight') go(target - 1.5); });
  $('map-canvas').addEventListener('click', mapClick);
}
let fast = 0;
function go(t, instant = false) { target = THREE.MathUtils.clamp(t, 0, total); fast = instant ? 0 : Math.max(2.5, Math.abs(target - s) / 3.5); if (instant) { s = target; } }
function setAuto(on) { auto = on; $('play').setAttribute('aria-pressed', on); $('play').textContent = on ? '❚❚' : '▶'; if (on && s >= total - .05) s = target = 0; }

/* input: wheel/swipe = walk, drag = look */
function input() {
  const el = renderer.domElement;
  addEventListener('wheel', e => { e.preventDefault(); setAuto(false); fast = 0; target = THREE.MathUtils.clamp(target + e.deltaY * .0035, 0, total); idle = 0; }, {passive: false});
  el.addEventListener('pointerdown', e => { setAuto(false); drag = {x: e.clientX, y: e.clientY, mode: null, id: e.pointerId, touch: e.pointerType === 'touch'}; el.setPointerCapture(e.pointerId); idle = 0; hideHint(); });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.mode && Math.hypot(dx, dy) > 6) drag.mode = drag.touch && Math.abs(dy) > Math.abs(dx) * 1.2 ? 'walk' : 'look';
    if (drag.mode === 'walk') { fast = 0; target = THREE.MathUtils.clamp(target - dy * .012, 0, total); }
    if (drag.mode === 'look') { yawOff += dx * .0055; if (!drag.touch) pitch = THREE.MathUtils.clamp(pitch + dy * .0035, -.9, .7); }
    drag.x = e.clientX; drag.y = e.clientY; dirty = true;
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => drag = null);
  addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { setAuto(false); fast = 0; target = Math.min(total, target + .6); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { setAuto(false); fast = 0; target = Math.max(0, target - .6); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') yawOff += .18;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') yawOff -= .18;
    else if (k === ' ') setAuto(!auto); else return;
    e.preventDefault(); dirty = true; hideHint();
  });
}
function hideHint() { document.querySelector('.hint')?.classList.add('out'); }

/* minimap */
let mapT = null;
function mapSetup() {
  const pts = spec.walls.map(w => w.r);
  const xs = pts.flatMap(r => [r[0], r[1]]), ys = pts.flatMap(r => [r[2], r[3]]);
  const b = {x0: Math.min(...xs) - .4, x1: Math.max(...xs) + .4, y0: Math.min(...ys) - .4, y1: Math.max(...ys) + 1.2};
  const c = $('map-canvas'), k = Math.min(c.width / (b.x1 - b.x0), c.height / (b.y1 - b.y0));
  mapT = {b, k, ox: (c.width - (b.x1 - b.x0) * k) / 2, oy: (c.height - (b.y1 - b.y0) * k) / 2};
}
const mx = x => mapT.ox + (x - mapT.b.x0) * mapT.k, my = y => mapT.oy + (mapT.b.y1 - y) * mapT.k;
function drawMap(p) {
  const c = $('map-canvas'), g = c.getContext('2d'), up = floorNow === 1;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(243,239,230,.10)';
  for (const f of spec.floors) if ((f.z > 1.5) === up && f.z > -1) g.fillRect(mx(f.r[0]), my(f.r[3]), (f.r[1] - f.r[0]) * mapT.k, (f.r[3] - f.r[2]) * mapT.k);
  g.fillStyle = '#f3efe6';
  for (const w of spec.walls) if ((w.z0 > 1.5) === up) g.fillRect(mx(w.r[0]), my(w.r[3]), Math.max(1, (w.r[1] - w.r[0]) * mapT.k), Math.max(1, (w.r[3] - w.r[2]) * mapT.k));
  g.strokeStyle = 'rgba(216,184,120,.35)'; g.lineWidth = 2; g.beginPath();
  let on = false; for (const n of route) { const ok = (n.z > 1.5) === up; if (ok) { on ? g.lineTo(mx(n.x), my(n.y)) : g.moveTo(mx(n.x), my(n.y)); on = true; } else on = false; }
  g.stroke();
  g.font = '600 15px Heebo,Arial'; g.textAlign = 'center'; g.fillStyle = 'rgba(243,239,230,.8)';
  for (const ch of chapters) if ((ch.z > 1.5) === up) { const n = pose(ch.s); g.beginPath(); g.arc(mx(n.x), my(n.y), 4, 0, 7); g.fill(); }
  // you are here + view cone
  const yaw = p.yaw + yawOff, X = mx(p.x), Y = my(p.y), d = 46, a = Math.PI / 2 - yaw;   // world heading of view
  const dir = [-Math.sin(yaw), Math.cos(yaw)];
  const ang = Math.atan2(-dir[1], dir[0]);
  g.fillStyle = 'rgba(216,184,120,.35)'; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, d, ang - .55, ang + .55); g.closePath(); g.fill();
  g.fillStyle = '#d8b878'; g.strokeStyle = '#000714'; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, 8, 0, 7); g.fill(); g.stroke();
}
function mapClick(e) {
  const c = $('map-canvas'), r = c.getBoundingClientRect();
  const px = (e.clientX - r.left) * c.width / r.width, py = (e.clientY - r.top) * c.height / r.height;
  const x = mapT.b.x0 + (px - mapT.ox) / mapT.k, y = mapT.b.y1 - (py - mapT.oy) / mapT.k, up = floorNow === 1;
  let best = null, bd = 1e9;
  for (const ch of chapters) if ((ch.z > 1.5) === up) { const n = pose(ch.s), d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = ch; } }
  if (best) { setAuto(false); go(best.s + .01); }
}

/* reality layer: at a stop, the photoreal frame rendered from the same camera fades in; any movement fades it out */
function realSetup() {
  realEl = document.createElement('figure'); realEl.className = 'real';
  realEl.innerHTML = '<img alt=""><figcaption></figcaption>'; document.body.append(realEl);
  for (const ch of chapters) if (spec.reality?.[ch.id]) { const im = new Image(); im.src = spec.reality[ch.id].src; }
}
function realUpdate(dt, moving) {
  if (!spec.reality) return;
  still = moving || drag ? 0 : still + dt;
  const ch = chapters[curCh], r = ch && spec.reality[ch.id], at = ch && Math.abs(s - ch.s) < .35 && Math.abs(yawOff) < .25;
  const want = !!(r && at && still > 1.1 && !auto && document.body.dataset.real !== 'off');
  if (want && !realOn) { realEl.querySelector('img').src = r.src; realEl.querySelector('figcaption').textContent = r.note || 'הדמיה מציאותית מאותה נקודה'; }
  if (want !== realOn) { realOn = want; realEl.classList.toggle('on', want); }
}

/* ---------------- loop ---------------- */
function frame(now) {
  const dt = Math.min(.05, last ? (now - last) / 1000 : 0); last = now;
  if (auto) { target = Math.min(total, target + dt * .75); if (target >= total) setAuto(false); }
  const before = s;
  if (fast) { const step = fast * dt; s = Math.abs(target - s) <= step ? target : s + Math.sign(target - s) * step; if (s === target) fast = 0; }
  else s += (target - s) * Math.min(1, dt * 5.5);
  const moving = Math.abs(s - before) > 1e-4;
  if (moving && !drag) { yawOff *= Math.max(0, 1 - dt * .9); pitch += (-.04 - pitch) * Math.min(1, dt * 1.2); }
  if (moving || dirty) {
    const p = apply(); setChapter(p); drawMap(p);
    $('bar-fill').style.width = (s / total * 100) + '%';
    $('bar').setAttribute('aria-valuenow', Math.round(s / total * 100));
  }
  realUpdate(dt, moving);
  if (dirty) { renderer.render(scene, camera); dirty = false; }
  window.__walk = {s, target, total, chapter: chapters[curCh]?.id ?? null};
}

/* ---------------- boot ---------------- */
async function boot() {
  const btn = $('enter'); btn.disabled = true; $('status').textContent = 'בונה את הבית…';
  try {
    spec = await (await fetch('assets/spec.json')).json();
    renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !Q.has('noshadow'); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    const sky = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fa6cc'); gr.addColorStop(.55, '#cfdbe4'); gr.addColorStop(.7, '#ecd9bd'); gr.addColorStop(1, '#a5ad8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    sky.wrapS = THREE.ClampToEdgeWrapping; sky.mapping = THREE.EquirectangularReflectionMapping; scene.background = sky;
    scene.fog = new THREE.Fog('#dfe6ea', 120, 900);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
    scene.add(new THREE.HemisphereLight('#fff1dc', '#7d6d58', .6), new THREE.AmbientLight('#ffffff', .07));
    const sun = new THREE.DirectionalLight('#ffd9a8', 3.0); sun.position.copy(V(-6, -14, 16)); sun.target.position.copy(V(12, 9, 0)); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80}); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
    const fill = new THREE.DirectionalLight('#dce6ef', .7); fill.position.copy(V(6, 20, 8)); scene.add(fill);
    mats(); build(); buildRoute(); ui(); mapSetup(); realSetup();
    camera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 74 : 62, 1, .05, 2500);
    $('stage').append(renderer.domElement);
    const size = () => { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); dirty = true; };
    addEventListener('resize', size); size();
    input(); s = target = Number(Q.get('s')) || 0; apply(); setChapter(pose(s)); drawMap(pose(s));
    renderer.setAnimationLoop(frame);
    const hint = document.createElement('div'); hint.className = 'hint'; hint.innerHTML = 'גוללים או מחליקים למעלה כדי ללכת<br>גוררים הצידה כדי להסתכל';
    document.body.append(hint); setTimeout(hideHint, 5000);
    $('intro').classList.add('gone'); setTimeout(() => $('intro').remove(), 800);
    window.__api = {pose: t => pose(t), go: t => { s = target = t; fast = 0; apply(); dirty = true; }, total: () => total, chapters: () => chapters, look: (y, p = -.04) => { yawOff = y; pitch = p; dirty = true; }};
    if (Q.has('auto')) setAuto(true);
  } catch (e) { console.error(e); btn.disabled = false; $('status').textContent = 'הטעינה נכשלה. אפשר לנסות שוב.'; }
}
$('enter').onclick = boot;
if (Q.has('go')) boot();
