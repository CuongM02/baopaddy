// Đáy biển: san hô, rong, tảo bẹ rải theo độ sâu (scatter), các chỗ lấy được đồ (trai ngọc, san hô gãy, rong) NODES theo lưới,
// hình tàu đắm và thành cổ chìm (places.js dựng khi tới gần), cột nắng và hạt lơ lửng quanh người lặn.
// Chỗ nằm của mỗi thứ tính từ toạ độ nên không cần lưu; đã lấy gì ngày nào ghi ở G.bien trong main.js.
import { T3, PI, sin, cos, hypot, min, max, floor, abs, sm, rng, C, CLS, part, bake, box, sph, cyl, cone, torus, rock, limbTube, leafBlade, warp, fbm3 } from './kit.js';
import { mk, vm, std, MASKS, U } from './materials.js';
import { H, WL, seaDist } from './terrain.js';
import { hash2, fbm, segDT } from './noise.js';
import { TRENCH } from './lands.js';
import { scatter } from './wilds.js';

const ST = CLS.stone,
  WD = CLS.wood,
  u = undefined,
  { detail } = MASKS;

/* ---------- vật liệu đung đưa theo nước ---------- */
const sway = (k, f) => `float sw1=uT*${f.toFixed(2)}+instanceMatrix[3].x*.6+instanceMatrix[3].z*.4;transformed.x+=sin(sw1+position.y*1.1)*position.y*${k.toFixed(3)};transformed.z+=cos(sw1*.8+position.y*.9)*position.y*${(k * 0.7).toFixed(3)};`;
const softM = std({ vertexColors: true, roughness: 0.75, side: T3.DoubleSide }, { ...detail, v: detail.v + sway(0.07, 1.1) }),
  kelpM = std({ vertexColors: true, roughness: 0.7, side: T3.DoubleSide }, { ...detail, v: detail.v + sway(0.11, 0.9) });

/** Vật liệu tự sáng dưới biển sâu (nấm biển, mồi cá đèn, đốm trên Thuồng Luồng). */
export const lureM = std({ vertexColors: true, roughness: 0.4 }, { ...detail, emis: 'totalEmissiveRadiance+=vColor.rgb*(.75+.35*sin(uT*1.7+vViewPosition.x*.7));' });

/* ---------- hình san hô ---------- */
/** San hô cành: chia nhánh dần. */
function branchy(c1, c2, seed) {
  const r = rng(seed),
    L = [];
  const grow = (p, d, len, w, n) => {
    const q = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
    L.push(part(limbTube([p, [(p[0] + q[0]) / 2 + (r() - 0.5) * 0.05, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + (r() - 0.5) * 0.05], q], w, w * 0.72, 3, 5), n > 1 ? c1 : c2, u, u, u, CLS.plain));
    if (!n) return L.push(part(sph(w * 0.95, 6, 5), '#fff0e0', q));
    const a0 = r() * 6.28;
    for (let i = 0; i < 2 + (r() < 0.45 ? 1 : 0); i++) {
      const a = a0 + i * 2.3,
        e = [d[0] * 0.65 + cos(a) * 0.55, abs(d[1]) * 0.75 + 0.25, d[2] * 0.65 + sin(a) * 0.55],
        l = hypot(...e);
      grow(q, [e[0] / l, e[1] / l, e[2] / l], len * 0.8, w * 0.74, n - 1);
    }
  };
  for (let i = 0; i < 3; i++) grow([cos(i * 2.1) * 0.06, 0, sin(i * 2.1) * 0.06], [cos(i * 2.1) * 0.4, 0.9, sin(i * 2.1) * 0.4], 0.26, 0.055, 2);
  return bake(L);
}
/** San hô bàn: mấy tầng đĩa mép lượn. */
function table(c, seed) {
  const L = [part(cyl(0.1, 0.17, 0.5, 8), '#b09a86', [0, 0.22, 0], u, u, ST)];
  for (const [r, y, x] of [[0.75, 0.48, 0], [0.48, 0.7, 0.2], [0.34, 0.3, -0.42]]) {
    const g = warp(new T3.CylinderGeometry(r, r * 0.72, 0.07, 26, 2), (v) => {
      const a = Math.atan2(v.z, v.x),
        d = hypot(v.x, v.z),
        k = 1 + 0.1 * sin(a * 5 + seed) + 0.06 * sin(a * 11);
      v.x *= k;
      v.z *= k;
      v.y += d * d * 0.16 + fbm3(v.x * 6, seed, v.z * 6, 2) * 0.03;
    });
    L.push(part(g, c, [x, y, x * 0.4], u, u, ST));
  }
  return bake(L);
}
/** San hô não: khối tròn có rãnh ngoằn ngoèo. */
function brain(c, seed) {
  return bake([
    part(
      warp(new T3.SphereGeometry(0.5, 40, 26), (v) => {
        const n = abs(sin(fbm3(v.x * 2.6 + seed, v.y * 2.6, v.z * 2.6, 2) * 24));
        v.multiplyScalar(0.94 + 0.065 * Math.sqrt(n));
        v.y = max(-0.12, v.y * 0.8);
      }),
      c,
      [0, 0.08, 0],
      u,
      u,
      CLS.plain,
    ),
  ]);
}
/** San hô ống, hải quỳ, quạt biển. */
function tubes(c, c2, seed) {
  const r = rng(seed),
    L = [];
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.28,
      d = 0.05 + r() * 0.24,
      h = 0.4 + r() * 0.75,
      w = 0.06 + r() * 0.05,
      x = cos(a) * d,
      z = sin(a) * d;
    L.push(part(new T3.CylinderGeometry(w * 1.15, w * 0.8, h, 10, 1, true), c, [x, h / 2, z], [sin(a) * 0.22, 0, -cos(a) * 0.22]), part(torus(w * 1.12, w * 0.28, 5, 10), c2, [x + cos(a) * 0.11 * h, h * 0.985, z + sin(a) * 0.11 * h], [PI / 2 + sin(a) * 0.22, 0, 0]), part(cyl(w * 0.9, w * 0.9, 0.02, 8), '#3a1f2c', [x + cos(a) * 0.1 * h, h * 0.94, z + sin(a) * 0.1 * h]));
  }
  return bake(L);
}
function anemone(c, c2) {
  const L = [part(cyl(0.2, 0.26, 0.2, 14), c2, [0, 0.1, 0])];
  for (let i = 0; i < 34; i++) {
    const q = (i + 0.5) / 34,
      d = Math.sqrt(q) * 0.24,
      a = i * 2.4,
      h = 0.34 + 0.12 * sin(i * 5);
    L.push(part(limbTube([[cos(a) * d * 0.8, 0.18, sin(a) * d * 0.8], [cos(a) * d * 1.25, 0.18 + h * 0.6, sin(a) * d * 1.25], [cos(a) * d * 1.8, 0.18 + h, sin(a) * d * 1.8]], 0.026, 0.02, 3, 5), c), part(sph(0.03, 6, 5), '#fff2d8', [cos(a) * d * 1.8, 0.18 + h, sin(a) * d * 1.8]));
  }
  return bake(L);
}
function fan(c, seed) {
  const r = rng(seed),
    L = [];
  const grow = (x, y, a, l, w, n) => {
    const X = x + sin(a) * l,
      Y = y + cos(a) * l;
    L.push(part(limbTube([[x, y, sin(x * 5) * 0.03], [(x + X) / 2, (y + Y) / 2, 0], [X, Y, sin(X * 5) * 0.05]], w, w * 0.7, 2, 4), c));
    if (n) for (const s of [-1, 1]) grow(X, Y, a + s * (0.28 + r() * 0.25), l * 0.82, w * 0.75, n - 1);
  };
  grow(0, 0, 0, 0.26, 0.045, 5);
  return bake(L);
}
/** Cỏ biển: búi lá dài; tảo bẹ: thân cao nhiều mét, lá xếp dọc thân. */
function seagrass(c) {
  const L = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      d = 0.03 + (i % 4) * 0.06,
      g = leafBlade(0.45 + (i % 3) * 0.2, 0.07, 0.18, 4);
    g.rotateX(-1.35);
    g.rotateY(a);
    L.push(part(g, c[i % c.length], [sin(a) * d, 0, cos(a) * d], u, u, CLS.plain));
  }
  return bake(L);
}
function kelp(h, c) {
  const L = [part(new T3.CylinderGeometry(0.02, 0.035, h, 5, floor(h * 2.5)).translate(0, h / 2, 0), c[0])];
  for (let i = 0; i < h * 3.4; i++) {
    const y = 0.25 + i / 3.4,
      g = leafBlade(0.62 + 0.14 * sin(i * 3), 0.17, 0.35, 5);
    g.rotateX(-0.55);
    g.rotateY(i * 2.4);
    L.push(part(g, c[1 + (i % (c.length - 1))], [0, y, 0], u, u, CLS.plain));
    if (i % 2) L.push(part(sph(0.045, 7, 5), '#c9b04a', [cos(i * 2.4) * 0.05, y, sin(i * 2.4) * 0.05]));
  }
  return bake(L);
}

/* ---------- rải quanh người lặn ---------- */
const tr = (x, z) => (x > 560 ? segDT(x, z, TRENCH)[0] : 999);
/** Độ sâu ở (x, z) nếu là đáy biển (không tính hồ, sông), hoặc 0. */
export const seaDepth = (x, z) => (seaDist(x, z) > 6 ? max(0, WL - H(x, z)) : 0);
const reef = (x, z) => sm(0.42, 0.58, fbm(x * 0.04 + 3, z * 0.04, 2)); // từng mảng rạn, chừa bãi cát trống
const onIsle = (b) => b >= 16 || b == 15 || b == 10; // vùng có biển bên cạnh

export function buildSeafloor() {
  const R = 62,
    coral = (lo, hi, dens, s0, s1) => (x, z, r, r2) => {
      const d = seaDepth(x, z);
      if (d < lo || d > hi) return 0;
      const k = reef(x, z) * dens * (d > 16 ? 0.45 : 1);
      if (r > k || tr(x, z) < 34) return 0;
      return [s0 + r2 * (s1 - s0), H(x, z) - 0.05];
    };
  let seed = 900;
  const put = (g, m, cell, test, o = {}) => scatter({ parts: [[g, m, o.sh]], cell, R: o.R || R, cap: o.cap || 520, seed: (seed += 7), has: onIsle, test, tint: o.tint, jit: 1 });
  const PINK = ['#ffffff', '#ffd0d8', '#fff0c8', '#e8d8ff'];
  put(branchy('#e8586a', '#ff9a8a', 3), vm, 3.4, coral(1.6, 26, 0.5, 0.8, 1.9), { tint: PINK });
  put(branchy('#e8983a', '#ffd27a', 8), vm, 4.1, coral(1.8, 30, 0.42, 0.7, 1.6), { tint: ['#ffffff', '#d8ffe8', '#ffe0d0'] });
  put(table('#c8a05a', 2), vm, 5.2, coral(2.2, 14, 0.5, 0.9, 2.1), { tint: ['#ffffff', '#c8f0e0', '#f0d0ff'] });
  put(brain('#b8a24a', 4), vm, 4.6, coral(1.8, 24, 0.42, 0.7, 2.2), { tint: ['#ffffff', '#c8ffc0', '#ffc8d8'] });
  put(tubes('#8a5ac8', '#d0a0ff', 5), vm, 5, coral(3, 34, 0.42, 0.8, 1.8), { tint: ['#ffffff', '#ffd0a0', '#a0e0ff'] });
  put(anemone('#f08aa8', '#b84a78'), softM, 5.6, coral(1.6, 22, 0.4, 0.7, 1.4), { tint: ['#ffffff', '#c8ffd8', '#ffe8a0'] });
  put(fan('#c83a6a', 6), softM, 5.4, (x, z, r, r2) => {
    const q = coral(3, 32, 0.4, 1, 2.3)(x, z, r, r2);
    return q && [q[0], q[1], 0.4 + r2 * 0.7];
  }, { tint: ['#ffffff', '#ffe08a', '#c8a0ff'] });
  // cỏ biển trên bãi cát nông, tảo bẹ thành rừng ở chỗ sâu vừa
  put(seagrass(['#4f8a3a', '#6fae4a', '#3f7a42']), softM, 1.7, (x, z, r, r2) => {
    const d = seaDepth(x, z);
    return d > 1 && d < 9 && r < sm(0.5, 0.62, fbm(x * 0.05 + 20, z * 0.05, 2)) * 0.75 ? [0.8 + r2 * 0.9, H(x, z) - 0.03] : 0;
  }, { cap: 1500, R: 46 });
  for (const [h, i] of [[4, 0], [6.5, 1]])
    put(kelp(h, i ? ['#5a5a24', '#7a7a2c', '#8f8a34', '#64702c'] : ['#4a6428', '#6a8a34', '#7f9a3a', '#567a30']), kelpM, 2.6, (x, z, r, r2) => {
      const d = seaDepth(x, z);
      return d > h + 1 && d < 22 && r < kelpAt(x, z) * 0.62 ? [min(1.3, ((d - 0.8) / h) * (0.75 + r2 * 0.25)), H(x, z) - 0.1] : 0;
    }, { cap: 420 });
  // đá, vỏ ốc, sao biển
  put(bake([part(rock(0.5, 3, 2), '#8a8674', [0, 0.1, 0], u, [1.2, 0.8, 1], ST), part(rock(0.28, 5, 2), '#7a786a', [0.5, 0, 0.2], u, u, ST), part(sph(0.2, 8, 6), '#5f8a4a', [-0.1, 0.42, 0], u, [1.5, 0.4, 1.3], CLS.leaf)]), vm, 4.4, (x, z, r, r2) => (seaDepth(x, z) > 0.8 && r < 0.45 ? [0.5 + r2 * r2 * 3.4, H(x, z)] : 0));
  {
    const L = [];
    for (let i = 0; i < 5; i++) L.push(part(cone(0.085, 0.3, 7), '#e8744a', [sin(i * 1.257) * 0.14, 0.04, cos(i * 1.257) * 0.14], [PI / 2, 0, 0], [1, 1, 0.5]));
    const g = bake([part(sph(0.1, 10, 8), '#e8744a', [0, 0.04, 0], u, [1, 0.5, 1]), ...L.map((q, i) => ((q.g = q.g.clone().rotateX(PI / 2).rotateY(i * 1.257)), (q.r = [0, 0, 0]), (q.s = [1, 0.5, 1]), q))]);
    put(g, vm, 4.2, (x, z, r, r2) => (seaDepth(x, z) > 0.5 && seaDepth(x, z) < 30 && r < 0.2 ? [0.7 + r2, H(x, z) + 0.01] : 0), { R: 40, cap: 200, tint: ['#ffffff', '#ffe08a', '#d0a0ff', '#ff9aa8'] });
  }
  // đáy vực: ống khói nhiệt đen, giun ống đỏ, cụm nấm biển phát sáng
  put(bake([part(cyl(0.18, 0.5, 2.4, 9), '#3a3434', [0, 1.1, 0], [0, 0, 0.06], u, ST), part(cyl(0.12, 0.34, 1.6, 8), '#463d3a', [0.6, 0.7, 0.2], [0, 0, -0.1], u, ST), ...[0, 1, 2, 3, 4, 5, 6].map((i) => part(cyl(0.035, 0.045, 0.6 + (i % 3) * 0.25, 6), '#e8e0d0', [cos(i) * 0.7, 0.3, sin(i) * 0.7])), ...[0, 1, 2, 3, 4, 5, 6].map((i) => part(sph(0.07, 7, 6), '#d8303a', [cos(i) * 0.7, 0.65 + (i % 3) * 0.125, sin(i) * 0.7], u, [1, 1.7, 1]))]), vm, 7, (x, z, r, r2) => (seaDepth(x, z) > 26 && r < 0.4 ? [0.8 + r2 * 1.5, H(x, z) - 0.1] : 0), { cap: 160 });
  put(bake([...Array(9)].map((_, i) => part(sph(0.1 + (i % 3) * 0.05, 9, 7), i % 2 ? '#4ff0d8' : '#8a7aff', [cos(i * 2.4) * 0.12 * Math.sqrt(i), 0.12 + (i % 4) * 0.1, sin(i * 2.4) * 0.12 * Math.sqrt(i)]))), lureM, 4.6, (x, z, r, r2) => (seaDepth(x, z) > 18 && r < 0.4 ? [0.8 + r2 * 1.6, H(x, z)] : 0), { cap: 260 });
}
/** Rừng tảo bẹ ở đâu: 0..1. */
export const kelpAt = (x, z) => sm(0.55, 0.66, fbm(x * 0.022 + 40, z * 0.022, 2));

/* ---------- thứ lấy được dưới đáy: trai ngọc, cành san hô gãy, đám rong ---------- */
const CELL = 19;
const nodeC = new Map();
/** Thứ lấy được ở ô lưới (a, b), hoặc null. id cố định theo ô. */
function nodeAt(a, b) {
  const id = a * 1000 + b;
  if (nodeC.has(id)) return nodeC.get(id);
  let q = null;
  const x = (a + 0.15 + hash2(a, b, 31) * 0.7) * CELL,
    z = (b + 0.15 + hash2(a, b, 32) * 0.7) * CELL,
    d = seaDepth(x, z),
    r = hash2(a, b, 33);
  if (d > 1.7 && d < 52) {
    const k = d > 4.5 && r < 0.3 ? 'trai' : r < 0.62 ? 'sanho' : r < 0.95 && d < 20 ? 'rong' : d > 24 ? 'trai' : null;
    if (k) q = { id, k, x, z, y: H(x, z), a: hash2(a, b, 34) * 6.28, s: 0.85 + hash2(a, b, 35) * 0.4 };
  }
  nodeC.set(id, q);
  return q;
}
/** Danh sách thứ lấy được quanh (x, z) trong bán kính r. */
export function nodesNear(x, z, r) {
  const L = [];
  for (let a = floor((x - r) / CELL); a <= (x + r) / CELL; a++)
    for (let b = floor((z - r) / CELL); b <= (z + r) / CELL; b++) {
      const q = nodeAt(a, b);
      if (q && hypot(q.x - x, q.z - z) < r) L.push(q);
    }
  return L;
}
/** Con trai khổng lồ: nửa dưới nằm yên, nắp trên trong userData.lid, viên ngọc userData.pearl. */
function clam() {
  const shell = (c, up) => {
    const g = warp(new T3.SphereGeometry(0.62, 34, 12, 0, PI * 2, 0, PI / 2), (v) => {
      const a = Math.atan2(v.x, v.z + 0.35),
        d = hypot(v.x, v.z) / 0.62;
      v.y = v.y * 0.5 * (1 + 0.16 * cos(a * 11) * d);
      const k = 1 + 0.06 * cos(a * 11) * d;
      v.x *= 1.15 * k;
      v.z *= 0.86 * k;
    });
    g.translate(0, 0, 0.53);
    if (!up) g.rotateZ(PI);
    return g;
  };
  const g = new T3.Group(),
    lid = mk([part(shell('', 1), '#b8a0b0', u, u, u, ST), part(shell('', 1).scale(0.95, 0.9, 0.95).translate(0, -0.015, 0.02).rotateX(0), '#f4e4ea')]);
  const base = mk([
    part(shell('', 0), '#a08a9a', u, u, u, ST),
    part(warp(torus(0.5, 0.11, 8, 44), (v) => { const a = Math.atan2(v.y, v.x); v.multiplyScalar(1 + 0.05 * cos(a * 11)); v.z += 0.035 * cos(a * 11); }).rotateX(PI / 2), '#3fa8b8', [0, 0.03, 0.53], u, [1.12, 1, 0.84]),
    part(sph(0.42, 18, 10), '#f0c8d0', [0, -0.02, 0.5], u, [1.15, 0.24, 0.85]),
  ]);
  const pearl = mk([part(sph(0.13, 18, 14), '#fff6f0', [0, 0.13, 0.55], u, u, CLS.gloss)], pearlM, false);
  lid.position.y = 0.02;
  g.add(base, lid, pearl);
  g.userData = { lid, pearl };
  return g;
}
const pearlM = new T3.MeshStandardMaterial({ color: '#fff4f2', roughness: 0.18, metalness: 0.15, envMapIntensity: 1, emissive: '#ffd8e8', emissiveIntensity: 0.35 });
const pools = {};
/** Vẽ những thứ lấy được quanh người chơi; taken(id) là đã lấy và chưa mọc lại. */
export function stepNodes(g, dt, t, px, py, pz, taken) {
  if (!pools.trai) {
    const mesh = {
      trai: clam,
      sanho: () => grp2(branchy('#f0606e', '#ffb0a0', 21), vm, 1.15),
      rong: () => grp2(kelp(1.5, ['#3f7a3a', '#58a048', '#74bc58']), vm, 1),
    };
    for (const k in mesh) {
      pools[k] = [];
      for (let i = 0; i < 9; i++) {
        const m = mesh[k]();
        m.visible = false;
        g.add(m);
        pools[k].push(m);
      }
    }
  }
  const use = { trai: 0, sanho: 0, rong: 0 };
  for (const q of nodesNear(px, pz, 44)) {
    if (taken(q.id)) continue;
    const m = pools[q.k][use[q.k]];
    if (!m) continue;
    use[q.k]++;
    m.visible = true;
    m.position.set(q.x, q.y + (q.k == 'trai' ? 0.26 : 0), q.z);
    m.rotation.set(0, q.a, q.k == 'sanho' ? 0.25 : 0);
    m.scale.setScalar(q.s * (q.k == 'trai' ? 1.25 : 1));
    if (q.k == 'trai') {
      // há miệng rồi khép lại; lại gần thì hé ra cho thấy ngọc
      const near = hypot(px - q.x, pz - q.z) < 7 && abs(py - q.y) < 6,
        o = near ? 0.95 : 0.28 + 0.24 * sin(t * 0.5 + q.id);
      m.userData.o = (m.userData.o ?? o) + (o - (m.userData.o ?? o)) * min(1, dt * 3);
      m.userData.lid.rotation.x = -m.userData.o;
    } else if (q.k == 'rong') {
      m.rotation.x = sin(t * 0.9 + q.x) * 0.1;
      m.rotation.z = cos(t * 0.8 + q.z) * 0.1;
    }
  }
  for (const k in pools) for (let i = use[k]; i < pools[k].length; i++) pools[k][i].visible = false;
}
const grp2 = (geo, m, s) => {
  const g = new T3.Group(),
    o = new T3.Mesh(geo, m);
  o.castShadow = o.receiveShadow = true;
  o.scale.setScalar(s);
  g.add(o);
  return g;
};

/* ---------- tàu đắm ---------- */
/** Con tàu buôn gỗ nằm nghiêng, vỏ thủng một bên; toạ độ cục bộ, mũi tàu hướng +z. */
export function wreck(g) {
  const L = [],
    W = ['#6b4f38', '#5a4230', '#7a5c42', '#4c3a2c'],
    r = rng(71),
    n = 26,
    half = (t) => 2.7 * Math.pow(max(0, sin(PI * (0.1 + 0.84 * t))), 0.6), // bề ngang theo chiều dài
    keel = (t) => 0.5 + 1.5 * Math.pow(abs(t - 0.45) * 1.9, 2.4);
  // ván vỏ tàu: từng dải cong, vài chỗ gãy
  for (const s of [-1, 1])
    for (let k = 0; k < 9; k++) {
      const P = [];
      const a = 0.12 + (k / 8) * 1.35,
        brk = s > 0 && k > 1 && k < 7 ? 0.36 + r() * 0.06 : 0;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          w = half(t);
        P.push([s * sin(a) * w, keel(t) + (1 - cos(a)) * 3.1, (t - 0.5) * 17]);
      }
      const seg = brk ? [P.slice(0, floor(n * brk)), P.slice(floor(n * (brk + 0.2 + r() * 0.08)))] : [P];
      for (const Q of seg) if (Q.length > 2) L.push(part(limbTube(Q, 0.26, 0.26, Q.length, 4), W[(k + (s > 0 ? 1 : 0)) % 4], u, u, u, WD));
    }
  // sườn tàu
  for (let i = 1; i < 12; i++) {
    const t = i / 12,
      w = half(t) * 0.94,
      P = [];
    for (let k = -8; k <= 8; k++) {
      const a = (k / 8) * 1.52;
      P.push([sin(a) * w, keel(t) + 0.12 + (1 - cos(a)) * 3.1, (t - 0.5) * 17]);
    }
    L.push(part(limbTube(P, 0.13, 0.13, 14, 5), '#4a382a', u, u, u, WD));
  }
  // sàn tàu còn một nửa, boong lái, cột buồm gãy
  for (let i = 0; i < 24; i++) {
    const z = -7.2 + i * 0.58;
    if (i > 7 && i < 14 && i != 9) continue;
    const w = half((z + 8.5) / 17) * 1.85;
    L.push(part(box(w, 0.1, 0.5, 0.02), W[i % 4], [0, 2.85 + sin(i * 4) * 0.03, z], [0, 0, sin(i * 7) * 0.03], u, WD));
  }
  L.push(
    part(box(3.6, 1.5, 2.6, 0.08), '#5f4733', [0, 3.6, -6], u, u, WD),
    part(box(4, 0.16, 3, 0.04), '#7a5c42', [0, 4.42, -6], [0.04, 0, 0.05], u, WD),
    part(box(0.8, 1.1, 0.1, 0.02), '#241a14', [0.5, 3.45, -4.69]),
    part(cyl(0.22, 0.27, 5.4, 10), '#6b4f38', [0, 5.2, 0.6], [0.08, 0, 0.14], u, WD),
    part(cyl(0.18, 0.21, 6.4, 10), '#6b4f38', [2.7, 2.3, 3.4], [1.25, 0.5, 0.5], u, WD),
    part(cyl(0.1, 0.12, 4.2, 8), '#5a4230', [-0.3, 6.4, 0.6], [0, 0.2, 1.5], u, WD),
    part(cyl(0.12, 0.16, 4, 8), '#6b4f38', [0, 4.5, 9.2], [1.15, 0, 0], u, WD),
    part(torus(0.62, 0.07, 6, 18), '#5a4230', [0, 5.1, -5.3], u, u, WD),
  );
  for (let i = 0; i < 4; i++) L.push(part(cyl(0.04, 0.04, 1.5, 5), '#5a4230', [0, 5.1, -5.3], [0, 0, i * 0.785], u, WD));
  // buồm rách, mỏ neo, thùng, vò gốm
  for (let i = 0; i < 4; i++) {
    const s = leafBlade(2.1 + (i % 2) * 0.6, 0.8, 0.3, 6);
    s.rotateX(PI / 2 - 0.2);
    L.push(part(s, '#8a8068', [-1.6 + i * 0.85, 6.35 + i * 0.03, 0.75], u, u, CLS.cloth));
  }
  L.push(part(cyl(0.09, 0.09, 2.2, 8), '#5f6a66', [3.6, 0.5, 6.6], [0.2, 0, 0.9]), part(torus(0.8, 0.1, 7, 20, PI), '#5f6a66', [4.35, 0.15, 6.6], [0, 0.1, 2.45]), part(torus(0.2, 0.05, 6, 14), '#5f6a66', [2.65, 1.2, 6.55]));
  for (let i = 0; i < 9; i++) {
    const x = 3 + r() * 3.4,
      z = -5 + r() * 8;
    L.push(i % 2 ? part(cyl(0.34, 0.34, 0.8, 12), '#7a5c42', [x, 0.3, z], [PI / 2, r() * 3, r()], u, WD) : part(sph(0.36, 14, 10), '#a5714a', [x, 0.28, z], [r(), 0, r()], [1, 1.25, 1], ST));
  }
  for (let i = 0; i < 24; i++) {
    const t = r(),
      a = -1 + r() * 2,
      w = half(t);
    L.push(part(sph(0.22 + r() * 0.3, 8, 6), ['#4f7a4a', '#6f9a52', '#c86a7a', '#d0a050'][i % 4], [sin(a) * w * 1.04, keel(t) + (1 - cos(a)) * 3.1, (t - 0.5) * 17], u, [1.3, 0.7, 1.2]));
  }
  const m = mk(L);
  m.rotation.z = -0.3;
  m.rotation.x = 0.05;
  m.position.y = -0.7;
  g.add(m);
}
export const WRECKC = [[0, 0, 2.2], [0, 3.6, 2], [0, 7, 1.3], [0, -3.6, 2.3], [0, -6.6, 2.1]];

/* ---------- thành cổ chìm ---------- */
export function sunken(g, gy) {
  const L = [],
    r = rng(91),
    S = ['#a9a894', '#98988a', '#b8b49c', '#7f8a7a'],
    up = (q, x, z, y = 0) => q.map((p) => ((p.p = [p.p[0] + x, p.p[1] + y + gy(x, z), p.p[2] + z]), p));
  // nền bậc và đền chính
  for (let i = 0; i < 4; i++) L.push(part(box(15 - i * 2.2, 0.55, 12 - i * 2, 0.06), S[i % 4], [0, 0.1 + i * 0.5, -4], u, u, ST));
  for (const x of [-3.8, -1.3, 1.3, 3.8]) for (const z of [-7, -1]) {
    const h = x == 3.8 && z == -1 ? 1.6 : x == -1.3 && z == -1 ? 2.6 : 4.2;
    L.push(...column(x, 1.85, z, h, S, r, h > 4));
  }
  L.push(part(box(10, 0.6, 1.1, 0.06), S[0], [0, 6.35, -7], [0, 0, 0.01], u, ST), part(box(4.4, 0.55, 1, 0.06), S[2], [-5.2, 2.2, 1.6], [0.2, 0.5, 0.34], u, ST));
  // mái đao cong còn một góc
  for (const s of [-1, 1]) L.push(part(limbTube([[0, 7.7, -7], [s * 3, 7, -7], [s * 5.6, 6.9, -7], [s * 6.8, 7.8, -7]], 0.5, 0.16, 12, 6), '#6f7f74', u, u, u, ST));
  // cổng thành, hai trụ rồng đá
  for (const s of [-1, 1]) {
    L.push(...up(column(0, 0, 0, 5.4, S, r, 1), s * 3.4, 11));
    L.push(part(limbTube([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => [s * 3.4 + cos(i * 0.95) * 0.72, gy(s * 3.4, 11) + 0.3 + i * 0.5, 11 + sin(i * 0.95) * 0.72]), 0.2, 0.13, 40, 7), '#6f9a88', u, u, u, ST));
    L.push(part(sph(0.34, 12, 9), '#6f9a88', [s * 3.4 + 0.1, gy(s * 3.4, 11) + 5.5, 11.6], u, [0.9, 0.8, 1.4], ST));
  }
  L.push(part(box(8.6, 0.8, 1.3, 0.1), S[1], [0, gy(0, 11) + 5.9, 11], u, u, ST));
  // cột đổ, gạch vỡ, tường thấp
  for (let i = 0; i < 9; i++) {
    const a = 0.4 + i * 0.7,
      q = 9.5 + r() * 6,
      x = cos(a) * q,
      z = sin(a) * q + 1;
    if (abs(x) < 4 && z > 3) continue;
    if (i % 3 == 0) L.push(part(cyl(0.5, 0.55, 3.6, 12), S[i % 4], [x, gy(x, z) + 0.35, z], [PI / 2, r() * 3, 0], u, ST));
    else if (i % 3 == 1) L.push(...up(column(0, 0, 0, 1.5 + r() * 2.6, S, r, 0), x, z));
    else for (let k = 0; k < 4; k++) L.push(part(box(1.5, 0.7, 0.8, 0.07), S[(i + k) % 4], [x + k * 1.1 - 1.6, gy(x, z) + 0.3 + (k % 2) * 0.68, z + sin(k) * 0.2], [0, 0.1 * k, 0], u, ST));
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28,
      q = 3 + r() * 14,
      x = cos(a) * q,
      z = sin(a) * q;
    L.push(part(rock(0.25 + r() * 0.4, i % 6, 1), S[i % 4], [x, gy(x, z) + 0.05, z], [r() * 3, r() * 3, 0], u, ST), part(sph(0.3 + r() * 0.3, 8, 6), ['#5f8a4a', '#c86a7a', '#d0a050'][i % 3], [x * 0.9, gy(x * 0.9, z * 0.9) + 0.05, z * 0.9], u, [1.4, 0.4, 1.2]));
  }
  for (let z = 2.6; z < 11; z += 1.25) L.push(part(box(3, 0.14, 1.1, 0.04), S[floor(z * 2) % 4], [sin(z * 4) * 0.12, gy(0, z) + 0.04, z], [0, sin(z * 7) * 0.06, 0], u, ST));
  g.add(mk(L));
  // ngọc sáng trên bệ giữa đền và hai hàng đèn đá
  const G = [part(sph(0.42, 24, 18), '#7ff0e0', [0, 3.75, -5])];
  for (const s of [-1, 1]) for (const z of [3.6, 6.6, 9.4]) {
    L.length = 0;
    const y = gy(s * 2.4, z);
    g.add(mk([part(cyl(0.16, 0.22, 1.1, 8), S[1], [s * 2.4, y + 0.5, z], u, u, ST), part(box(0.5, 0.12, 0.5, 0.03), S[2], [s * 2.4, y + 1.08, z], u, u, ST), part(cone(0.42, 0.34, 4), S[1], [s * 2.4, y + 1.75, z], [0, 0.785, 0], u, ST)]));
    G.push(part(sph(0.19, 12, 10), '#7ff0e0', [s * 2.4, y + 1.32, z]));
  }
  g.add(mk([part(cyl(0.5, 0.7, 1.2, 12), S[2], [0, 2.6, -5], u, u, ST), part(torus(0.5, 0.08, 7, 20), S[0], [0, 3.2, -5], [PI / 2, 0, 0], u, ST)]), mk(G, lureM, false));
}
function column(x, y, z, h, S, r, cap) {
  const L = [part(box(1.2, 0.3, 1.2, 0.05), S[1], [x, y + 0.15, z], u, u, ST)];
  for (let i = 0; i * 0.9 < h; i++) L.push(part(cyl(0.44, 0.47, min(0.86, h - i * 0.9), 14), S[(i + 1) % 3], [x + (r() - 0.5) * 0.06, y + 0.3 + i * 0.9 + min(0.86, h - i * 0.9) / 2, z + (r() - 0.5) * 0.06], [0, r() * 3, 0], u, ST));
  if (cap) L.push(part(box(1.25, 0.28, 1.25, 0.05), S[0], [x, y + h + 0.4, z], u, u, ST));
  return L;
}
export const CITYC = [[0, -4.6, 1], ...[-3.8, -1.3, 1.3, 3.8].flatMap((x) => [[x, -7, 0.75], [x, -1, 0.75]]), [-3.4, 11, 1.1], [3.4, 11, 1.1]];

/* ---------- không khí dưới nước: cột nắng và hạt lơ lửng quanh máy quay ---------- */
export function underFx() {
  const g = new T3.Group(),
    n = 16,
    q = new T3.PlaneGeometry(1, 1),
    ig = new T3.InstancedBufferGeometry(),
    r = rng(5),
    A = new Float32Array(n * 4);
  for (let i = 0; i < A.length; i++) A[i] = r();
  ig.index = q.index;
  ig.setAttribute('position', q.attributes.position);
  ig.setAttribute('uv', q.attributes.uv);
  ig.setAttribute('aS', new T3.InstancedBufferAttribute(A, 4));
  ig.instanceCount = n;
  const rays = new T3.Mesh(
    ig,
    new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T3.AdditiveBlending,
      side: T3.DoubleSide,
      uniforms: { uT: U.t, uA: { value: 1 }, uC: { value: C('#9fe8e0') }, uTop: { value: WL }, uO: { value: new T3.Vector3() } },
      vertexShader: `attribute vec4 aS;uniform float uT,uTop;uniform vec3 uO;varying vec2 vU;varying float vF;
void main(){vec2 c=(fract(aS.xy+uO.xz/44.*-1.)-.5)*44.;vec3 w=vec3(uO.x+c.x,uTop,uO.z+c.y);vec2 d=normalize(cameraPosition.xz-w.xz+.001);vec3 side=vec3(-d.y,0.,d.x);float h=(1.-uv.y);
w+=side*position.x*(1.1+aS.z*2.4)*(1.+h*.7);w.y-=h*(11.+aS.w*9.);w.x+=h*4.5;w.z+=h*2.4;vU=uv;vF=(.45+.55*sin(uT*(.35+aS.z*.4)+aS.w*20.))*smoothstep(22.,13.,length(c))*smoothstep(1.5,5.,length(cameraPosition.xz-w.xz));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform float uA;uniform vec3 uC;varying vec2 vU;varying float vF;void main(){float x=abs(vU.x*2.-1.);float a=smoothstep(1.,.1,x)*smoothstep(0.,.55,vU.y)*smoothstep(1.,.93,vU.y)*vF*uA*.16;if(a<.002)discard;gl_FragColor=vec4(uC*a,a);}`,
    }),
  );
  rays.frustumCulled = false;
  rays.renderOrder = 5;
  // hạt lơ lửng
  const m = 260,
    P = new Float32Array(m * 3);
  for (let i = 0; i < m * 3; i++) P[i] = r();
  const pg = new T3.BufferGeometry();
  pg.setAttribute('position', new T3.BufferAttribute(P, 3));
  const dust = new T3.Points(
    pg,
    new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: U.t, uO: rays.material.uniforms.uO, uA: { value: 1 }, uTop: rays.material.uniforms.uTop },
      vertexShader: `uniform float uT,uTop;uniform vec3 uO;varying float vA;void main(){vec3 p=position*vec3(26.,18.,26.)+vec3(sin(uT*.2+position.y*30.),-uT*.12,cos(uT*.17+position.x*30.))*.8;p=uO+mod(p-uO,vec3(26.,18.,26.))-vec3(13.,9.,13.);vec4 mv=viewMatrix*vec4(p,1.);vA=smoothstep(13.,5.,-mv.z)*smoothstep(.6,1.6,-mv.z)*step(p.y,uTop);gl_PointSize=clamp(26./-mv.z,1.,5.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float uA;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d)*vA*uA*.5;if(a<.01)discard;gl_FragColor=vec4(vec3(.75,.92,.88)*a,a);}`,
      blending: T3.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  dust.renderOrder = 5;
  g.add(rays, dust);
  g.visible = false;
  return { g, set: (p, top, a) => (rays.material.uniforms.uO.value.copy(p), (rays.material.uniforms.uTop.value = top), (rays.material.uniforms.uA.value = a), (dust.material.uniforms.uA.value = 0.35 + a * 0.65)) };
}
