// Cây cỏ, đá, quặng của vùng đất mới (ngoài thung lũng): rừng đại ngàn và cổ thụ khổng lồ, xương rồng sa mạc,
// gai băng, cây cháy quanh núi lửa, đồi chè. Dựng bằng buildWilds() ở CUỐI main.js vì bake dùng chung bộ số ngẫu nhiên.
import { T3, PI, sin, cos, hypot, min, max, floor, abs, sqrt, atan2, clamp, lerp, sm, rng, V, C, M4, Q, E, CLS, part, bake, box, sph, cyl, cone, rock, limbTube, leafBlade, warp, fbm3 } from './kit.js';
import { std, vm, glow, leafMat, treeM, MASKS } from './materials.js';
import { H, B, WL, EDGE, biomeAt, sandAt, slopeAt, pathAt, pondAt, seaDist, fbm, vn } from './terrain.js';
import { PADS, FALLS, VOL, lavaD, iceIn, isleAt } from './lands.js';
import { hash2 } from './noise.js';
import { flora, layer, moreOf, solid, SIZE, SOLID, KIND, canopy, lodTree, lodSeason, everLeaf, everLod, land, boulderGeo, fernG, deadBush, reedG, lilyG, RS, RN, RF, LQ } from './flora.js';
import { ORES } from './data.js';

const EDGE0 = 333; // trong khung này các vùng cũ đã có cây của flora.js
export const OID = 5e8; // id cây, đá vùng mới: OID + hạt giống × 1 triệu + số thứ tự ô (nhỏ hơn PID của cây tự trồng)
export const GIANTS = []; // cổ thụ: { x, z, sc, id }

/** Rải một loài theo lưới ô cell mét; dens(vùng, x, z, h, s) trả về xác suất. Vùng cũ chỉ rải ngoài khung EDGE0. */
function gen2(kind, cell, seed, dens) {
  const r = rng(7000 + seed * 31),
    L = [];
  let ci = 0;
  for (let gx = -EDGE; gx < EDGE; gx += cell)
    for (let gz = -EDGE; gz < EDGE; gz += cell) {
      ci++;
      const x = gx + r() * cell,
        z = gz + r() * cell,
        p = r(),
        ry = r() * 6.283,
        s = r(),
        b = biomeAt(x, z);
      if (b < 10 && max(abs(x), abs(z)) < EDGE0) continue;
      const d = dens[b] || 0;
      if (p >= d) continue;
      const h = H(x, z);
      if (dens.ok && !dens.ok(x, z, h, b, p / d, s)) continue;
      if (PADS.some((q) => hypot(x - q[0], z - q[1]) < q[2] + 2)) continue;
      L.push({ x, z, y: h, ry, s, id: OID + seed * 1e6 + ci, k: kind, sc: lerp(...(SIZE[kind] || [0.8, 1.2]), s) });
    }
  return L;
}
const dry = (x, z, h) => h > (pondAt(x, z) ?? -99) + 0.25;
/** Đất trồng cây được: khô, không dốc, không phải lối đi, không sát dung nham hay mặt băng. */
const soilOK = (x, z, h, b) => land(x, z, h) && dry(x, z, h) && slopeAt(x, z) < 0.95 && (b != 11 || lavaD(x, z) > 7) && (b != 10 || iceIn(x, z) < -2);
// mật độ theo số vùng: 10 băng, 11 núi lửa, 12 đại ngàn, 13 sa mạc đỏ, 14 đồi chè, 15 đá vôi, 16 bãi biển
const D = (o, ok) => Object.assign([], o, { ok });

/* ---------------- hình ---------------- */
const SAO = [
  [0, 13, 0, 2.6],
  [2.3, 11.7, 0.6, 2],
  [-2.1, 12.2, -0.9, 2.1],
  [0.3, 11.4, 2.3, 1.9],
  [-0.4, 11.2, -2.4, 1.7],
  [0.2, 15, 0, 1.8],
];
/** Cây gỗ lớn của đại ngàn: thân thẳng cao 13 m, rễ bạnh. */
function saoTrunk() {
  const L = [part(limbTube([[0, -0.3, 0], [0.08, 3, 0.05], [-0.1, 7, 0], [0.05, 10.5, 0], [0, 13, 0]], 0.52, 0.14, 18, 12), '#6e5540', undefined, undefined, undefined, CLS.bark)];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.2;
    L.push(part(limbTube([[cos(a) * 0.25, 0.5, sin(a) * 0.25], [cos(a) * 0.7, 0.22, sin(a) * 0.7], [cos(a) * 1.5, -0.15, sin(a) * 1.5]], 0.24, 0.05, 6, 7), '#5f4836', undefined, undefined, undefined, CLS.bark));
  }
  SAO.slice(1, 5).forEach((b, i) => L.push(part(limbTube([[0, 8.6 + i * 0.5, 0], [b[0] * 0.5, 10 + i * 0.3, b[2] * 0.5], [b[0] * 0.95, b[1], b[2] * 0.95]], 0.19, 0.04, 8, 7), '#6e5540', undefined, undefined, undefined, CLS.bark)));
  return bake(L);
}
/** Cổ thụ nghìn năm: thân khổng lồ có khía, rễ bò trên đất, cành to như thân cây khác, dây leo, nấm phát sáng. */
function giantGeo() {
  const r = rng(91),
    tr = warp(new T3.CylinderGeometry(1, 1, 21, 40, 34, true), (v) => {
      const t = clamp(v.y / 21 + 0.5, 0, 1),
        a = atan2(v.z, v.x),
        flare = 1.75 * Math.pow(1 - t, 5) + 0.22 * Math.pow(t, 3),
        fl = 1 + (0.16 * (1 - t) + 0.05) * cos(a * 7 + t * 2.2) + 0.16 * (fbm3(cos(a) * 1.8, v.y * 0.16, sin(a) * 1.8, 3) - 0.45),
        R = (lerp(1.95, 0.95, t) + flare) * fl;
      v.x = cos(a) * R + sin(t * 3) * 0.5;
      v.z = sin(a) * R + sin(t * 2.2 + 1) * 0.4 - 0.34;
      v.y = t * 21 - 0.6;
    }),
    L = [part(tr, '#6a5340', undefined, undefined, undefined, CLS.bark)],
    BL = [],
    bark = '#5f4a38';
  for (let i = 0; i < 11; i++) {
    const a = i * 0.571 + r() * 0.3,
      d = 3.6 + r() * 3.6,
      w = (r() - 0.5) * 1.6,
      c = cos(a),
      s = sin(a);
    L.push(part(limbTube([[c * 1.6, 1.8, s * 1.6], [c * 2.8, 0.75, s * 2.8], [c * d * 0.75 - s * w, 0.3, s * d * 0.75 + c * w], [c * (d + 1.5), -0.5, s * (d + 1.5)]], 0.62, 0.12, 12, 9), i % 2 ? bark : '#6a5340', undefined, undefined, undefined, CLS.bark));
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 * 2 + r() * 0.5,
      y = 11.5 + i * 1.05,
      d = 8.2 - i * 0.42 + r() * 1.6,
      up = 3 + r() * 3,
      c = cos(a),
      s = sin(a);
    L.push(part(limbTube([[c * 0.4, y, s * 0.4], [c * d * 0.35, y + up * 0.5, s * d * 0.35], [c * d * 0.7, y + up * 0.8, s * d * 0.7], [c * d, y + up, s * d]], 0.62, 0.12, 12, 9), bark, undefined, undefined, undefined, CLS.bark));
    BL.push([c * d, y + up + 0.6, s * d, 2.7 + r() * 0.7], [c * d * 0.62, y + up * 0.9 + 1, s * d * 0.62, 2.2 + r() * 0.5]);
    // dây leo rủ
    for (let k = 0; k < 3; k++) {
      const q = 0.45 + r() * 0.5,
        l = 4 + r() * 6,
        x = c * d * q,
        z = s * d * q,
        y0 = y + up * q + 0.2;
      L.push(part(limbTube([[x, y0, z], [x + (r() - 0.5) * 0.6, y0 - l * 0.5, z + (r() - 0.5) * 0.6], [x + (r() - 0.5) * 0.4, y0 - l, z]], 0.045, 0.02, 8, 5), '#4d6a34', undefined, undefined, undefined, CLS.leaf));
      for (let m = 0; m < 5; m++) L.push(part(leafBlade(0.4, 0.24, 0.2, 3), m % 2 ? '#5c8a3a' : '#4a7a34', [x, y0 - l * (0.2 + m * 0.17), z], [-0.6, r() * 6.28, 0, 'YXZ'], undefined, CLS.leaf));
    }
  }
  BL.push([0, 23.5, 0, 3.4], [1.6, 25.6, 0.8, 2.6], [-1.8, 24.8, -1.2, 2.6]);
  const G = [];
  for (let i = 0; i < 16; i++) {
    // nấm bậc thang phát sáng quanh thân
    const a = r() * 6.28,
      y = 0.9 + r() * 5,
      R = lerp(1.95, 1.6, y / 21) + 1.75 * Math.pow(1 - y / 21, 5),
      s = 0.22 + r() * 0.26;
    G.push(part(sph(s, 14, 8), i % 3 ? '#7fe8d0' : '#b9f2a0', [cos(a) * R * 0.98, y, sin(a) * R * 0.98 - 0.2], undefined, [1, 0.28, 1]));
  }
  return { trunk: bake(L), glow: bake(G), blobs: BL };
}
/** Cây chuối rừng. */
const bananaGeo = () => {
  const L = [part(limbTube([[0, -0.1, 0], [0.05, 1, 0], [0, 1.9, 0.05]], 0.17, 0.1, 8, 9), '#8a9a4a', undefined, undefined, undefined, CLS.leaf)],
    lf = leafBlade(2.3, 0.72, 0.62, 7);
  for (let i = 0; i < 8; i++) L.push(part(lf, i % 3 ? '#5f9e3d' : '#78b548', [0, 1.75 + (i % 3) * 0.08, 0], [-0.75 + (i % 3) * 0.28, i * 0.785 * 1.02, 0, 'YXZ'], [1, 1, 0.8 + (i % 4) * 0.1], CLS.leaf));
  L.push(part(limbTube([[0, 1.9, 0.05], [0.25, 2, 0.25], [0.4, 1.6, 0.4]], 0.05, 0.04, 6, 6), '#6f8a3a'), part(sph(0.13, 10, 8), '#7a2e52', [0.42, 1.45, 0.42], undefined, [1, 1.6, 1]));
  for (let i = 0; i < 9; i++) L.push(part(limbTube([[0, 0, 0], [0.12, 0.02, 0], [0.18, 0.12, 0]], 0.035, 0.02, 4, 6), '#e8c23a', [0.36, 1.66 + (i % 3) * 0.09, 0.36], [0, i * 0.7, 0]));
  return bake(L);
};
/** Cây cháy đen quanh núi lửa. */
const burntGeo = () => {
  const L = [part(limbTube([[0, -0.2, 0], [0.1, 1.4, 0], [-0.05, 3, 0.1], [0.2, 4.4, 0]], 0.22, 0.05, 12, 8), '#2c2623', undefined, undefined, undefined, CLS.bark)],
    r = rng(6);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      y = 1.6 + i * 0.38,
      l = 1.2 - i * 0.1;
    L.push(part(limbTube([[0, y, 0], [cos(a) * l * 0.5, y + 0.35, sin(a) * l * 0.5], [cos(a) * l, y + 0.5 + r() * 0.5, sin(a) * l]], 0.08, 0.015, 6, 6), i % 2 ? '#2c2623' : '#3a302b', undefined, undefined, undefined, CLS.bark));
  }
  return bake(L);
};
/** Chùm gai băng. */
const iceGeo = () => {
  const L = [],
    r = rng(14);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28,
      d = i ? 0.25 + r() * 0.75 : 0,
      h = i ? 0.9 + r() * 1.5 : 3.1;
    L.push(part(cone(i ? 0.2 + r() * 0.16 : 0.48, h, 6), i % 3 ? '#bfe2f4' : '#e6f6fd', [cos(a) * d, h * 0.42, sin(a) * d], [sin(a) * d * 0.45, r() * 6, -cos(a) * d * 0.45], undefined, CLS.gloss));
  }
  return bake(L);
};
/** Cụm cột đá bazan sáu cạnh. */
const basaltGeo = () => {
  const L = [],
    r = rng(23);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      d = 0.34 * sqrt(i) * 1.15,
      h = max(0.4, 2.5 - d * 1.2 + (r() - 0.5) * 0.9);
    L.push(part(cyl(0.34, 0.36, h + 0.4, 6), i % 2 ? '#3d3a3e' : '#4a464a', [cos(a) * d, h / 2 - 0.2, sin(a) * d], [0, 0.5, 0], undefined, CLS.stone));
  }
  return bake(L);
};
/** Nấm khổng lồ ở đại ngàn, đêm phát sáng. */
const shroomGeo = () => {
  const st = [part(limbTube([[0, -0.1, 0], [0.12, 0.9, 0], [0, 1.9, 0.05]], 0.2, 0.13, 10, 10), '#efe6d2'), part(limbTube([[0.6, -0.1, 0.3], [0.7, 0.5, 0.35], [0.66, 1, 0.3]], 0.11, 0.08, 8, 8), '#efe6d2')],
    cp = [
      part(warp(new T3.SphereGeometry(1.05, 28, 12, 0, 7, 0, 1.75), (v) => (v.y *= 0.62)), '#5f8fd8', [0, 1.75, 0.05]),
      part(warp(new T3.SphereGeometry(0.55, 22, 10, 0, 7, 0, 1.75), (v) => (v.y *= 0.62)), '#7fb4e8', [0.66, 0.95, 0.3]),
    ];
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      t = 0.25 + (i % 4) * 0.24;
    cp.push(part(sph(0.09 + (i % 3) * 0.03, 8, 6), '#d6f4ff', [cos(a) * sin(t) * 1.02, 1.77 + cos(t) * 0.64, 0.05 + sin(a) * sin(t) * 1.02], undefined, [1, 0.5, 1]));
  }
  return [bake(st), bake(cp)];
};
/** Luống chè: bụi dẹt sẫm màu, phủ búp non sáng ở mặt trên. far: bản ít tam giác. */
const teaGeo = (far) =>
  bake([
    part(
      warp(new T3.IcosahedronGeometry(0.5, 1), (v) => {
        v.x *= 1.05;
        v.z *= 1.75;
        v.y = max(-0.1, v.y * 1.2);
        if (v.y > 0.36) v.y = 0.36 + (v.y - 0.36) * 0.25;
      }),
      far ? '#4c7f33' : '#2f5526',
      [0, 0.14, 0],
      undefined,
      undefined,
      CLS.leaf,
    ),
  ]);
const TEA = [
  [0, 0.34, -0.45, 0.4],
  [0, 0.36, 0, 0.42],
  [0, 0.34, 0.45, 0.4],
];

/** Hàm tìm điểm trên mặt hòn đá g theo hướng d (từ tâm). */
function onFace(g) {
  const p = g.attributes.position,
    v = V();
  return (d) => {
    let best = 0,
      k = -1e9;
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j);
      const s = v.dot(d) / v.length();
      if (s > k) ((k = s), (best = j));
    }
    return v.fromBufferAttribute(p, best).clone();
  };
}
const HOST = { than: '#5a5a60', dong: '#8f8b86', quang: '#8a7f78', bac: '#8d9299', kvang: '#a08a72', lam: '#8a8f96', hong: '#544b4c', luc: '#9a9c90', hac: '#3a3638', kim: '#4a4d58' };
/** Tảng quặng: kim loại lộ thành mấy mạch chạy ngang mặt đá (giữa to, hai đầu nhỏ dần), đá quý mọc thành cụm tinh thể. */
export function oreGeo(k) {
  const O = ORES[k],
    gem = O.gem,
    g = rock(1.02, k.length * 5 + k.charCodeAt(0), 3),
    L = [part(g, HOST[k], [0, 0.42, 0], undefined, undefined, CLS.stone), part(rock(0.42, 5, 2), HOST[k], [0.95, 0.1, 0.5], undefined, undefined, CLS.stone)],
    up = V(0, 1, 0),
    at = onFace(g),
    r = rng(k.charCodeAt(0) * 7 + k.charCodeAt(1)),
    put = (geo, d, sink, c, sc, cls, tilt = 0) => {
      const p = at(d);
      E.setFromQuaternion(Q.setFromUnitVectors(up, d.clone().add(V((r() - 0.5) * tilt, (r() - 0.5) * tilt, (r() - 0.5) * tilt)).normalize()));
      L.push(part(geo, c, [p.x * sink, 0.42 + p.y * sink, p.z * sink], [E.x, E.y, E.z], sc, cls));
    };
  const n = gem ? 5 : 4;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 6.283 + r() * 0.7,
      e = 0.25 + r() * 0.75,
      d0 = V(cos(a0) * cos(e), sin(e), sin(a0) * cos(e)),
      t = V(-sin(a0), (r() - 0.5) * 1.3, cos(a0)).normalize();
    if (gem) {
      for (let j = 0; j < 5; j++) {
        const s = (j ? 0.085 : 0.15) * (0.8 + r() * 0.5),
          d = d0.clone().addScaledVector(t, j ? cos(j * 1.6) * 0.2 : 0).add(V(0, j ? sin(j * 1.6) * 0.18 : 0, 0)).normalize();
        put(new T3.CylinderGeometry(s * 0.12, s * 0.72, s * 3, 6), d, 0.97, O.c[j % 2], undefined, CLS.gloss, 0.7);
      }
    } else
      for (let j = -4; j <= 4; j++) {
        const s = 0.2 * (1 - abs(j) / 5.4) * (0.65 + r() * 0.6),
          d = d0.clone().addScaledVector(t, j * 0.15).add(V(0, (r() - 0.5) * 0.12, 0)).normalize();
        put(new T3.DodecahedronGeometry(s, 0).rotateY(r() * 6), d, 0.965, O.c[(i + j + 9) % 3 ? 0 : 1], [1.1 + r() * 0.7, 0.55, 0.8 + r() * 0.5], k == 'than' ? CLS.stone : CLS.gloss, 0.3);
      }
  }
  return bake(L);
}
const ORESP = {}; // loài 'o_than'... → khóa quặng
for (const k in ORES) {
  ORESP['o_' + k] = k;
  SIZE['o_' + k] = [0.7, 1.12];
  SOLID['o_' + k] = 1.1;
  KIND['o_' + k] = 'rock';
}
/** Khóa quặng của loài đá sp, hoặc undefined nếu là đá thường. */
export const oreOf = (sp) => ORESP[sp];

/* ---------------- rải vật nhỏ quanh người chơi (chè, san hô, rong...): không lưu, không va chạm ---------------- */
const SCAT = [];
/**
 * parts: [[hình, vật liệu, bóng?]]; cell: cỡ ô; r0, R: chỉ vẽ trong khoảng cách này; test(x, z, r) trả về [cỡ, độ cao, góc] hoặc 0;
 * grid: [góc, dài ô, rộng ô] để xếp thành hàng; has(b): vùng nào có.
 */
export function scatter(o) {
  const cap = o.cap || 4000,
    ms = o.parts.map(([g, m, cs]) => {
      const im = new T3.InstancedMesh(g, m, cap);
      im.count = 0;
      im.visible = false;
      im.castShadow = !!cs;
      im.receiveShadow = true;
      im.frustumCulled = false;
      if (o.tint) im.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
      if (!cs) im.layers.set(1);
      flora.add(im);
      return im;
    });
  SCAT.push({ ...o, cap, ms, x: 1e9, z: 1e9, r0: o.r0 || 0 });
}
const SC3 = C(0);
function rescatter(o, px, pz) {
  o.x = px;
  o.z = pz;
  let n = 0;
  const any = [0, 1, 2, 3, 4, 5, 6, 7, 8].some((i) => o.has(biomeAt(px + (i ? cos(i * 0.785) * o.R * 0.7 : 0), pz + (i ? sin(i * 0.785) * o.R * 0.7 : 0))));
  if (any) {
    const [ga, gx, gz] = o.grid || [0, o.cell, o.cell],
      c = cos(ga),
      s = sin(ga),
      u0 = px * c + pz * s,
      v0 = -px * s + pz * c,
      R2 = o.R * o.R,
      r2 = o.r0 * o.r0,
      j = o.jit ?? 1;
    for (let a = floor((u0 - o.R) / gx); a <= (u0 + o.R) / gx && n < o.cap; a++)
      for (let b = floor((v0 - o.R) / gz); b <= (v0 + o.R) / gz; b++) {
        const u = (a + (j ? hash2(a, b, o.seed) * j : 0)) * gx,
          v = (b + (j ? hash2(a, b, o.seed + 1) * j : 0)) * gz,
          x = u * c - v * s,
          z = u * s + v * c,
          d2 = (x - px) ** 2 + (z - pz) ** 2;
        if (d2 > R2 || d2 < r2) continue;
        const q = o.test(x, z, hash2(a, b, o.seed + 2), hash2(a, b, o.seed + 3), biomeAt(x, z));
        if (!q) continue;
        Q.setFromEuler(E.set(q[3] || 0, q[2] ?? hash2(a, b, o.seed + 4) * 6.28, q[4] || 0));
        M4.compose(V(x, q[1], z), Q, V(q[0], q[0] * (q[5] || 1), q[0]));
        for (const m of o.ms) M4.toArray(m.instanceMatrix.array, n * 16);
        if (o.tint) {
          SC3.set(o.tint[floor(hash2(floor(a / 3), floor(b / 3), o.seed + 5) * o.tint.length)]);
          for (const m of o.ms) SC3.toArray(m.instanceColor.array, n * 3);
        }
        if (++n >= o.cap) break;
      }
  }
  for (const m of o.ms) {
    m.count = n;
    m.visible = n > 0;
    if (!n) continue;
    m.instanceMatrix.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0, n * 16);
    m.instanceMatrix.needsUpdate = true;
    if (o.tint) m.instanceColor.needsUpdate = true;
  }
}
/** Gọi mỗi khung hình: mỗi lần rải lại nhiều nhất một loại để không giật. */
export function updateWilds(px, pz, all) {
  for (const o of SCAT) {
    const d = hypot(px - o.x, pz - o.z);
    if (d < min(7, o.R * 0.14)) continue;
    rescatter(o, px, pz);
    if (!all && d < o.R) return;
  }
}

/** Chỗ có trồng chè: từng khoảnh trên đồi, chừa lối đi. */
export const teaAt = (x, z, b) => b == 14 && fbm(x * 0.017 + 5, z * 0.017, 2) > 0.44 && pathAt(x, z) < 0.12 && slopeAt(x, z) < 0.95;

export function buildWilds() {
  /* ---- cây có sẵn hình ở thung lũng ---- */
  const tree = soilOK,
    beach = (x, z, h) => h > WL + 0.5 && pathAt(x, z) < 0.1 && slopeAt(x, z) < 0.7;
  const sets = {
    broad: [4, D({ 1: 0.035, 2: 0.03, 12: 0.11, 14: 0.018, 15: 0.07, 6: 0.04, 8: 0.012 }, tree)],
    pine: [4, D({ 3: 0.4, 10: 0.02 }, tree)],
    spine: [4, D({ 4: 0.2, 10: 0.07 }, (x, z, h, b) => tree(x, z, h, b) && h < 32 && (b != 10 || fbm(x * 0.02, z * 0.02 + 9, 2) > 0.5))],
    maple: [4, D({ 2: 0.4 }, tree)],
    birch: [4, D({ 1: 0.06, 14: 0.01 }, tree)],
    willow: [5, D({ 7: 0.14 }, (x, z, h) => land(x, z, h))],
    bamboo: [4, D({ 5: 0.4, 12: 0.035, 15: 0.03 }, tree)],
    palm: [4, D({ 16: 0.11, 12: 0.16, 13: 0.5 }, (x, z, h, b) => (b == 12 && !isleAt(x, z) && vn(x * 1.7, z * 1.7) < 0.78 ? false : b == 13 ? h < 2.2 && h > WL + 0.4 && hypot(x + 490, z - 532) < 62 : beach(x, z, h)))],
    cactus: [5, D({ 9: 0.09, 13: 0.065 }, (x, z, h, b) => tree(x, z, h, b) && slopeAt(x, z) < 0.6)],
    dead: [5, D({ 9: 0.06, 13: 0.05, 4: 0.02, 10: 0.012, 11: 0.03 }, tree)],
    bush: [4, D({ 12: 0.14, 15: 0.12, 14: 0.02, 16: 0.02, 1: 0.08, 3: 0.05 }, tree)],
    fern: [3, D({ 12: 0.3, 15: 0.1, 5: 0.16, 3: 0.2 }, tree)],
    reed: [2, D({ 12: 0.22, 13: 0.2, 14: 0.2, 15: 0.1 }, (x, z, h) => {
      const w = pondAt(x, z) ?? WL;
      return h > w - 0.5 && h < w + 0.5 && seaDist(x, z) < -12;
    })],
    lily: [3, D({ 12: 0.12, 14: 0.12 }, (x, z, h) => {
      const w = pondAt(x, z) ?? WL;
      return h < w - 0.3 && h > w - 1.8;
    })],
  };
  let seed = 1;
  for (const k in sets) {
    const L = gen2(k, sets[k][0], seed++, sets[k][1]);
    if (k == 'lily') for (const p of L) p.y = (pondAt(p.x, p.z) ?? WL) + 0.01;
    if (k == 'broad' || k == 'bush') {
      // trong đại ngàn cây xanh quanh năm
      const inJ = (p) => biomeAt(p.x, p.z) == 12;
      moreOf(k, L.filter(inJ), new Map([[leafMat, everLeaf], [lodSeason, everLod]]));
      moreOf(k, L.filter((p) => !inJ(p)));
    } else moreOf(k, L);
    if (SOLID[k]) for (const p of L) solid(p, k);
  }
  seed = 20;
  /* ---- đá tảng: màu theo vùng ---- */
  {
    const L = gen2('rock', 6, seed++, D({ 1: 0.03, 2: 0.04, 3: 0.08, 4: 0.2, 5: 0.05, 9: 0.1, 10: 0.05, 11: 0.13, 12: 0.035, 13: 0.08, 14: 0.012, 15: 0.06, 16: 0.03 }, (x, z, h, b) => land(x, z, h) && dry(x, z, h) && (b != 11 || lavaD(x, z) > 5) && (b != 10 || iceIn(x, z) < -3))),
      kind = (b) => (b == 13 || b == 9 ? 0 : b == 11 ? 1 : b == 10 || b == 4 ? 2 : b == 15 || b == 16 ? 3 : 4),
      G = [boulderGeo('#b9683f'), boulderGeo('#3f3a3b'), boulderGeo('#8a8f96', '#eef3f8'), boulderGeo('#a9aca0'), boulderGeo('#8f8b86')];
    for (const p of L) solid(p, 'rock');
    G.forEach((g, q) => layer(L.filter((p) => kind(biomeAt(p.x, p.z)) == q), [{ r: RS, parts: [[g, vm, 1]] }, { r: RF - 50, parts: [[g, vm]] }], { cuttable: 1, more: 1 }));
  }
  /* ---- tảng quặng: vùng nào có quặng nấy, quặng quý ở xa hơn ---- */
  {
    const oreOK = (x, z, h, b) => land(x, z, h) && dry(x, z, h) && hypot(x, z) > 70 && slopeAt(x, z) < 1.4 && (b != 11 || lavaD(x, z) > 5) && (b != 10 || iceIn(x, z) < -3),
      T = {
        than: D({ 1: 0.012, 2: 0.014, 3: 0.016, 12: 0.014, 14: 0.016, 11: 0.03 }, oreOK),
        dong: D({ 1: 0.013, 2: 0.016, 3: 0.014, 5: 0.012, 12: 0.014, 15: 0.012 }, oreOK),
        quang: D({ 4: 0.02, 9: 0.02, 12: 0.012, 13: 0.012, 15: 0.016 }, oreOK),
        bac: D({ 4: 0.008, 10: 0.028, 15: 0.008 }, oreOK),
        kvang: D({ 13: 0.02, 9: 0.004 }, oreOK),
        lam: D({ 10: 0.009, 16: 0.006 }, oreOK),
        hong: D({ 11: 0.012, 13: 0.004 }, oreOK),
        luc: D({ 12: 0.006, 15: 0.006 }, oreOK),
        hac: D({ 11: 0.035 }, oreOK),
        kim: D({ 11: 0.004 }, oreOK),
      };
    for (const k in T) {
      const sp = 'o_' + k,
        L = [];
      // quặng ở cả vùng cũ, nên rải bằng vòng riêng không bỏ khung EDGE0
      const r = rng(9100 + seed * 17);
      let ci = 0;
      for (let gx = -EDGE; gx < EDGE; gx += 8)
        for (let gz = -EDGE; gz < EDGE; gz += 8) {
          ci++;
          const x = gx + r() * 8,
            z = gz + r() * 8,
            p = r(),
            ry = r() * 6.28,
            s = r(),
            b = biomeAt(x, z),
            d = T[k][b] || 0;
          if (p >= d) continue;
          const h = H(x, z);
          if (!oreOK(x, z, h, b) || PADS.some((q) => hypot(x - q[0], z - q[1]) < q[2] + 2)) continue;
          L.push({ x, z, y: h - 0.05, ry, s, id: OID + seed * 1e6 + ci, k: sp, sc: lerp(...SIZE[sp], s), rad: SOLID[sp] * lerp(...SIZE[sp], s) });
        }
      seed++;
      const g = oreGeo(k);
      for (const p of L) solid(p, sp);
      layer(L, [{ r: RS, parts: [[g, vm, 1]] }, { r: RF - 70, parts: [[g, vm]] }], { cuttable: 1 });
    }
  }
  seed = 40;
  /* ---- đại ngàn: cây gỗ lớn, chuối rừng, nấm khổng lồ ---- */
  SIZE.sao = [0.8, 1.25];
  SOLID.sao = 0.62;
  KIND.sao = 'tree';
  {
    const L = gen2('sao', 6, seed++, D({ 12: 0.3 }, (x, z, h, b) => tree(x, z, h, b) && fbm(x * 0.022 + 3, z * 0.022, 2) > 0.42)),
      cg = canopy(SAO, 1250 * LQ, 0.6),
      tg = saoTrunk();
    for (const p of L) solid(p, 'sao');
    layer(
      L,
      [
        { r: RS, parts: [[cg, everLeaf, 1], [tg, treeM, 1]] },
        { r: RN + 6, parts: [[cg, everLeaf], [tg, vm]] },
        { r: RF, parts: [[lodTree(SAO, '#6e5540'), everLod]] },
      ],
      { cuttable: 1, stump: 1, more: 1 },
    );
  }
  layer(gen2('chuoi', 5, seed++, D({ 12: 0.12 }, tree)), [{ r: RS, parts: [[bananaGeo(), vm, 1]] }, { r: 80, parts: [[bananaGeo(), vm]] }]);
  {
    const [a, b] = shroomGeo(),
      L = gen2('namto', 9, seed++, D({ 12: 0.05 }, tree));
    for (const p of L) solid({ ...p, rad: 0.3 * p.sc }, 'cactus');
    layer(L, [{ r: 90, parts: [[a, vm, 1], [b, glow, 1]] }]);
  }
  /* ---- núi lửa và đồng băng ---- */
  {
    const L = gen2('chay', 6, seed++, D({ 11: 0.06 }, (x, z, h, b) => tree(x, z, h, b) && hypot(x - VOL.x, z - VOL.z) > 130));
    for (const p of L) solid({ ...p, rad: 0.28 }, 'cactus');
    layer(L, [{ r: RF - 90, parts: [[burntGeo(), vm, 1]] }]);
    const K = gen2('bazan', 9, seed++, D({ 11: 0.07 }, (x, z, h) => land(x, z, h) && lavaD(x, z) > 6));
    for (const p of K) solid({ ...p, rad: 1.35 * p.sc }, 'cactus');
    layer(K, [{ r: RF - 60, parts: [[basaltGeo(), vm, 1]] }]);
    const I = gen2('gaibang', 8, seed++, D({ 10: 0.05 }, (x, z, h, b) => land(x, z, h) && iceIn(x, z) < -2));
    for (const p of I) solid({ ...p, rad: 0.8 * p.sc }, 'cactus');
    layer(I, [{ r: RF - 60, parts: [[iceGeo(), vm, 1]] }]);
  }
  /* ---- cổ thụ khổng lồ: đứng thưa, quanh gốc trống ---- */
  {
    const r = rng(515),
      L = [],
      m = PADS.find((p) => p.mother);
    if (m) L.push({ x: m[0], z: m[1], y: H(m[0], m[1]) - 0.2, ry: 0.7, s: 1, id: OID + 60e6, k: 'giant', sc: 1.62, mother: 1 });
    for (let t = 0; t < 4000 && L.length < 26; t++) {
      const x = -EDGE + r() * 420,
        z = -230 + r() * 520;
      if (biomeAt(x, z) != 12) continue;
      const h = H(x, z);
      if (!tree(x, z, h, 12) || slopeAt(x, z) > 0.45 || L.some((p) => hypot(p.x - x, p.z - z) < 40 + (p.mother ? 14 : 0)) || hypot(x - FALLS.x, z - FALLS.z) < 40) continue;
      let wet = 0;
      for (let a = 0; a < 6.28; a += 0.8) if (H(x + cos(a) * 7, z + sin(a) * 7) < WL + 0.4 || pathAt(x + cos(a) * 4, z + sin(a) * 4) > 0.15) wet = 1;
      if (wet) continue;
      const s = r();
      L.push({ x, z, y: h - 0.25, ry: r() * 6.28, s, id: OID + 60e6 + L.length, k: 'giant', sc: lerp(0.85, 1.2, s) });
    }
    KIND.giant = 'giant';
    SOLID.giant = 2.5;
    for (const p of L) {
      solid({ ...p, rad: 2.55 * p.sc }, 'giant');
      GIANTS.push(p);
    }
    const G = giantGeo(),
      cg = canopy(G.blobs, 5200 * LQ, 0.95),
      barkM = std({ vertexColors: true }, { ...MASKS.detail, color: MASKS.detail.color + MASKS.CLEAR });
    layer(L, [
      { r: 62, parts: [[cg, everLeaf, 1], [G.trunk, barkM, 1], [G.glow, glow]] },
      { r: 130, parts: [[cg, everLeaf], [G.trunk, barkM]] },
      { r: RF + 20, parts: [[lodTree(G.blobs.filter((_, i) => i % 2 == 0 || i > 17), '#6a5340'), everLod], [G.trunk, vm]] },
    ]);
  }
  /* ---- đồi chè: hàng chè thẳng lối vắt qua đồi ---- */
  {
    const test = (x, z, a, b, q) => teaAt(x, z, q) && [0.92 + a * 0.2, H(x, z) - 0.05, -0.5 + (b - 0.5) * 0.12],
      has = (b) => b == 14,
      grid = [0.5, 1.62, 1.12];
    scatter({ parts: [[teaGeo(0), vm, 1], [canopy(TEA, 110, 0.115), everLeaf]], grid, jit: 0.08, seed: 41, R: 26, cap: 1600, test, has });
    scatter({ parts: [[teaGeo(1), vm]], grid, jit: 0.08, seed: 41, r0: 26, R: touch() ? 60 : 105, cap: 14000, test, has });
  }
  /* ---- lặt vặt: sỏi đá quanh núi lửa, sa mạc ---- */
  scatter({
    parts: [[bake([part(rock(0.22, 4, 1), '#ffffff', [0, 0.04, 0], undefined, [1.2, 0.7, 1], CLS.stone)]), vm]],
    cell: 2.2,
    seed: 51,
    R: 34,
    cap: 900,
    has: (b) => b == 11 || b == 13 || b == 10,
    tint: ['#5a5250', '#6e6460'],
    test: (x, z, a, b, q) => (q == 11 ? a < 0.6 : q == 13 ? a < 0.2 : 0) && pathAt(x, z) < 0.2 && [0.4 + b * 1.1, H(x, z)],
  });
}
const touch = () => matchMedia('(pointer:coarse)').matches;
