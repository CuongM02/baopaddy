// Trại của bảy bộ lạc quái và bốn đàn tế gọi trùm: dựng hình (dựng khi tới gần), hàng cọc chắn đường, quân trong trại, thùng đồ, rương tù trưởng.
// Vị trí, số quân, giá lễ vật ở wardata.js; quái ở mobs.js. Toạ độ cục bộ của trại: gốc là đống lửa, cổng hướng +z.
import { T3, PI, sin, cos, min, max, abs, hypot, atan2, rng, CLS, part, box, sph, cyl, cone, torus, rock, limbTube, leafBlade, warp } from './kit.js';
import { mk } from './materials.js';
import { IC, MATS } from './data.js';
import { H } from './terrain.js';
import { addPlace, gyOf, chestMesh } from './places.js';
import { puffs } from './fx.js';
import { litM } from './foes.js';
import { ring } from './arms.js';
import { TOC, TOCK, TOCBACK, DAN, QUAI } from './wardata.js';

const u = undefined,
  WD = CLS.wood,
  ST = CLS.stone,
  CL = CLS.cloth,
  SW = CLS.straw,
  LF = CLS.leaf,
  BK = CLS.bark,
  GL = CLS.gloss,
  PL = CLS.plain;
const loc = (p, X, Z) => [p.x + X * cos(p.a) + Z * sin(p.a), p.z - X * sin(p.a) + Z * cos(p.a)];
const tube = (P, a, b, c, cls, seg = 10, rad = 8) => part(limbTube(P, a, b, seg, rad), c, u, u, u, cls);

/* ---------- bố cục chung ---------- */
/** Chỗ các lều, vật tổ, thùng, rương trong trại bán kính R: [góc, khoảng cách]. */
const lay = (T) => {
  const R = T.R,
    at = (g, d) => [sin(g) * d, cos(g) * d];
  return {
    huts: [1.35, 2.35, -2.35, -1.35].slice(0, T.lv > 1 ? 4 : 3).map((g) => [...at(g, R * 0.66), g + PI]),
    totem: at(PI, R * 0.36),
    chest: [2.3, -R * 0.66],
    ghe: [0, -R * 0.7],
    thung: [at(1.85, R * 0.74), at(-1.85, R * 0.74), at(0.62, R * 0.72), at(-2.9, R * 0.82)].slice(0, 2 + min(2, T.lv >> 1)),
    duoc: [at(0.26, R - 0.4), at(-0.26, R - 0.4)],
  };
};

/* ---------- lều theo từng bộ lạc ---------- */
const HUT = {
  // vòm rơm tròn
  chuot(L, x, y, z, a, T) {
    const f = (X, Z) => [x + X * cos(a) + Z * sin(a), z - X * sin(a) + Z * cos(a)];
    L.push(part(cyl(1.5, 1.6, 1.1, 20), '#c9a77c', [x, y + 0.5, z], u, u, WD));
    for (let i = 0; i < 4; i++) L.push(part(cone(2.1 - i * 0.48, 1, 26, 3), i % 2 ? '#d6a659' : '#b98642', [x, y + 1.4 + i * 0.48, z], u, u, SW));
    L.push(part(sph(0.16, 10, 8), T.c[3], [x, y + 3.45, z]), tube([[x, y + 3.2, z], [x + 0.06, y + 3.8, z], [x + 0.3, y + 4, z]], 0.04, 0.01, '#b98642', SW));
    const [dx, dz] = f(0, 1.5);
    L.push(part(box(0.95, 1.15, 0.34, 0.2), '#2f2018', [dx, y + 0.5, dz], [0, a, 0]), part(torus(0.5, 0.08, 7, 20, PI), '#d6a659', [dx, y + 0.72, dz], [0, a, 0], [1, 1, 1.6], SW));
    for (const s of [-1, 1]) {
      const [cx, cz] = f(s * 1.15, 1.35);
      L.push(part(cyl(0.05, 0.06, 0.42, 10), '#f0cf6a', [cx, y + 1, cz], [0.2, 0, s * 0.2]), part(leafBlade(0.4, 0.14, 0.4, 4), '#89a857', [cx, y + 1.2, cz], [2.6, s, 0], u, LF));
    }
  },
  // chòi sậy mái lá sen
  coc(L, x, y, z, a, T) {
    for (let i = 0; i < 6; i++) L.push(part(cyl(0.07, 0.09, 2.3, 8), '#8f8a4a', [x + sin(i * 1.047) * 1.35, y + 0.8, z + cos(i * 1.047) * 1.35], u, u, WD));
    L.push(part(cyl(1.6, 1.6, 0.14, 20), '#8a6a3a', [x, y + 0.45, z], u, u, WD));
    for (let i = 0; i < 18; i++) {
      const g = a + (i / 18) * 6.28;
      if (abs(((i / 18) * 6.28 + PI) % 6.28 - PI) < 0.42) continue;
      L.push(part(cyl(0.11, 0.11, 1.35, 7), i % 2 ? '#a9a45a' : '#8f9a50', [x + sin(g) * 1.3, y + 1.1, z + cos(g) * 1.3], u, u, SW));
    }
    for (let i = 0; i < 5; i++) L.push(part(warp(cyl(1.15, 1.15, 0.05, 24), (w) => (w.y -= (w.x * w.x + w.z * w.z) * 0.28)), ['#5c8a3a', '#4f8f4a', '#6b9a45'][i % 3], [x + sin(i * 1.256) * 0.8 * (i ? 1 : 0), y + 2.2 + (i ? 0 : 0.28) + (i % 2) * 0.07, z + cos(i * 1.256) * 0.8 * (i ? 1 : 0)], [cos(i * 1.256) * 0.35 * (i ? 1 : 0), 0, -sin(i * 1.256) * 0.35 * (i ? 1 : 0)], u, LF));
    L.push(part(sph(0.18, 12, 10), '#f07aa8', [x, y + 2.6, z], u, [1, 1.3, 1]), part(sph(0.12, 10, 8), T.c[3], [x + sin(a) * 1.45, y + 1.95, z + cos(a) * 1.45]));
  },
  // lều lá to, mặt nạ trên cửa
  ngan(L, x, y, z, a, T) {
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 13; i++) {
        const g = a + (i / 13) * 6.28 + k * 0.24;
        if (k < 2 && abs(((g - a + PI) % 6.28) - PI) < 0.36) continue;
        L.push(part(leafBlade(1.5, 0.75, 0.35, 5), ['#4f8f4a', '#5c8a3a', '#3d6c36', '#6bae49'][(i + k) % 4], [x + sin(g) * (0.5 - k * 0.1), y + 1.35 + k * 0.62, z + cos(g) * (0.5 - k * 0.1)], [0.75 - k * 0.1, g, 0], u, LF));
      }
    for (let i = 0; i < 5; i++) L.push(tube([[x + sin(i * 1.256) * 1.5, y - 0.1, z + cos(i * 1.256) * 1.5], [x + sin(i * 1.256) * 0.9, y + 1.8, z + cos(i * 1.256) * 0.9], [x - sin(i * 1.256) * 0.2, y + 3.5, z - cos(i * 1.256) * 0.2]], 0.08, 0.05, '#7b4a33', BK));
    const X = x + sin(a) * 1.4,
      Z = z + cos(a) * 1.4;
    L.push(part(box(0.9, 1.3, 0.3, 0.2), '#1f2a18', [X - sin(a) * 0.25, y + 0.55, Z - cos(a) * 0.25], [0, a, 0]));
    mask(L, X, y + 1.85, Z, a, 0.75, T);
  },
  // nhà đá xếp vòm
  khi(L, x, y, z, a) {
    const r = rng(7);
    for (let k = 0; k < 6; k++) {
      const n = 12 - k * 2,
        R = 1.65 * cos(k * 0.27);
      for (let i = 0; i < n; i++) {
        const g = a + ((i + (k % 2) * 0.5) / n) * 6.28;
        if (k < 3 && abs(((g - a + PI) % 6.28) - PI) < 0.34) continue;
        L.push(part(rock(0.44, (i + k) % 6, 2), ['#a29d95', '#8f8b86', '#b4aea2'][(i + k) % 3], [x + sin(g) * R, y + 0.25 + k * 0.46, z + cos(g) * R], [i, g, k], [1.1, 0.72, 0.85], ST));
      }
    }
    L.push(part(rock(0.7, 3, 2), '#8f8b86', [x, y + 2.75, z], u, [1, 0.5, 1], ST), part(cyl(1.35, 1.35, 1.6, 16), '#221d1a', [x, y + 0.7, z]));
    for (let i = 0; i < 5; i++) L.push(part(sph(0.24, 10, 6), '#6b8f4a', [x + (r() - 0.5) * 2, y + 2.3 + r() * 0.3, z + (r() - 0.5) * 2], u, [1.4, 0.4, 1.2], LF));
    L.push(part(box(1.5, 0.3, 0.6, 0.08), '#8f8b86', [x + sin(a) * 1.6, y + 1.45, z + cos(a) * 1.6], [0, a, 0], u, ST));
  },
  // lều vải sọc, gọng xương
  cat(L, x, y, z, a, T) {
    const tent = new T3.ConeGeometry(2.1, 2.7, 10, 5);
    L.push(part(warp(tent, (w) => { const k = 1 - 0.16 * sin(((w.y + 1.35) / 2.7) * PI); w.x *= k; w.z *= k; }), T.c[2], [x, y + 1.35, z], [0, a + 0.314, 0], u, CL));
    for (let i = 0; i < 10; i += 2) L.push(part(new T3.ConeGeometry(2.14, 2.74, 10, 1, true, i * 0.628, 0.628), '#f2d8a4', [x, y + 1.36, z], [0, a + 0.314, 0], [0.97, 1, 0.97], CL));
    for (let i = 0; i < 5; i++) {
      const g = a + 0.63 + i * 1.256;
      L.push(tube([[x + sin(g) * 2.2, y - 0.1, z + cos(g) * 2.2], [x + sin(g) * 1.35, y + 1.2, z + cos(g) * 1.35], [x - sin(g) * 0.25, y + 3.3, z - cos(g) * 0.25]], 0.075, 0.03, '#f0e6cc', ST));
    }
    const X = x + sin(a) * 1.55,
      Z = z + cos(a) * 1.55;
    L.push(part(warp(box(0.95, 1.4, 0.5, 0.1), (w) => (w.x *= 1 - max(0, w.y) * 0.9)), '#2a1a20', [X, y + 0.65, Z], [-0.45, a, 0, 'YXZ']), part(sph(0.2, 12, 10), '#f4ead2', [x + sin(a) * 1.15, y + 1.75, z + cos(a) * 1.15], u, [1, 0.9, 1.2], ST));
  },
  // lều da thú chóp nhọn
  bang(L, x, y, z, a, T) {
    L.push(part(new T3.ConeGeometry(1.9, 3.3, 12, 4), '#b9a58c', [x, y + 1.65, z], [0, a, 0], u, CL));
    for (let i = 0; i < 7; i++) L.push(part(box(0.7, 0.6, 0.04, 0.01), ['#a08a70', '#d8cbb8', '#8f7a62'][i % 3], [x + sin(i * 0.9 + a + 0.7) * (1.45 - (i % 3) * 0.3), y + 0.7 + (i % 3) * 0.55, z + cos(i * 0.9 + a + 0.7) * (1.45 - (i % 3) * 0.3)], [-0.5, i * 0.9 + a + 0.7, 0.2, 'YXZ'], u, CL));
    for (let i = 0; i < 6; i++) L.push(tube([[x + sin(i * 1.047) * 0.14, y + 2.9, z + cos(i * 1.047) * 0.14], [x + sin(i * 1.047 + 0.4) * 0.45, y + 4.05, z + cos(i * 1.047 + 0.4) * 0.45]], 0.05, 0.035, '#7c4a28', WD, 4, 6));
    for (let i = 0; i < 16; i++) L.push(part(sph(0.34, 10, 8), '#f4f8fc', [x + sin(i * 0.393) * 1.9, y + 0.06, z + cos(i * 0.393) * 1.9], u, [1.2, 0.6, 1], PL));
    const X = x + sin(a) * 1.45,
      Z = z + cos(a) * 1.45;
    L.push(part(warp(box(0.95, 1.5, 0.4, 0.1), (w) => (w.x *= 1 - max(0, w.y) * 0.7)), '#241c1a', [X, y + 0.7, Z], [-0.5, a, 0, 'YXZ']), part(torus(0.95, 0.06, 6, 26), T.c[3], [x, y + 1.72, z], [PI / 2, 0, 0], u, CL));
  },
  // nhà cột đá bazan, khe đỏ rực
  lua(L, x, y, z, a, T, lit) {
    for (let i = 0; i < 15; i++) {
      const g = a + (i / 15) * 6.28,
        h = 1.9 + (i % 4) * 0.45;
      if (abs(((g - a + PI) % 6.28) - PI) < 0.36) continue;
      L.push(part(new T3.CylinderGeometry(0.36, 0.4, h, 6), ['#3a2d2b', '#4a3a38', '#2f2523'][i % 3], [x + sin(g) * 1.6, y + h / 2 - 0.1, z + cos(g) * 1.6], [0, i, 0], u, ST));
      if (i % 3 == 1) lit.push(part(box(0.05, 0.9, 0.06, 0.01), '#ff7a1e', [x + sin(g + 0.2) * 1.92, y + 0.8, z + cos(g + 0.2) * 1.92], [0, g, 0.12]));
    }
    L.push(part(rock(1.7, 5, 3), '#3a2d2b', [x, y + 2.2, z], u, [1.15, 0.42, 1.15], ST), part(cyl(1.35, 1.35, 1.5, 14), '#140d0c', [x, y + 0.7, z]));
    for (const s of [-1, 1]) L.push(tube([[x + sin(a + s * 0.45) * 1.8, y + 1.7, z + cos(a + s * 0.45) * 1.8], [x + sin(a + s * 0.5) * 2.2, y + 2.4, z + cos(a + s * 0.5) * 2.2], [x + sin(a + s * 0.42) * 2.1, y + 3.1, z + cos(a + s * 0.42) * 2.1]], 0.16, 0.02, '#8a6a58', ST));
    lit.push(part(sph(0.22, 12, 10), '#ffb02e', [x, y + 0.9, z], u, [1, 1, 1]));
  },
};
/** Mặt nạ gỗ to. */
function mask(L, x, y, z, a, s, T) {
  const f = (X, Y, Z) => [x + (X * cos(a) + Z * sin(a)) * s, y + Y * s, z + (-X * sin(a) + Z * cos(a)) * s];
  L.push(part(sph(0.5, 20, 14), '#a5683a', [x, y, z], [0, a, 0], [0.95 * s, 1.35 * s, 0.42 * s], WD));
  for (const q of [-1, 1]) {
    L.push(part(sph(0.12 * s, 12, 8), '#1c1512', f(q * 0.2, 0.14, 0.2), [0, a, 0], [1.3, 0.7, 0.5]), part(box(0.28 * s, 0.07 * s, 0.1 * s, 0.02), T.c[3], f(q * 0.2, 0.3, 0.19), [0, a, q * 0.35]), part(box(0.05 * s, 0.3 * s, 0.06 * s, 0.01), '#f4ead2', f(q * 0.3, -0.16, 0.17), [0, a, q * 0.2]));
    L.push(tube([f(q * 0.25, 0.55, 0), f(q * 0.55, 0.8, 0), f(q * 0.5, 1.15, 0)], 0.06 * s, 0.015 * s, '#7b4a33', BK));
  }
  L.push(part(box(0.1 * s, 0.34 * s, 0.14 * s, 0.03), '#8a5530', f(0, 0.02, 0.22), [0, a, 0], u, WD), part(sph(0.13 * s, 12, 8), '#3a1a10', f(0, -0.36, 0.17), [0, a, 0], [1.5, 0.7, 0.5]));
  for (let i = 0; i < 7; i++) L.push(part(leafBlade(0.55 * s, 0.14 * s, 0.2, 4), [T.c[3], '#f4e6c8', '#3f8f7a'][i % 3], f((i - 3) * 0.12, 0.55, -0.02), [-1.3, a + (3 - i) * 0.28, 0, 'YXZ'], u, PL));
}

/* ---------- dựng trại ---------- */
const STAKE = {
  chuot: { n: 0.62, h: 1.5, r: 0.11, c: ['#9a6b43', '#8a5d39'], cls: WD },
  coc: { n: 0.5, h: 1.6, r: 0.1, c: ['#8f9a50', '#a9a45a'], cls: SW },
  ngan: { n: 0.6, h: 1.9, r: 0.13, c: ['#7b4a33', '#69402d'], cls: BK },
  khi: { n: 0.85, h: 1.35, r: 0.44, c: ['#a29d95', '#8f8b86'], cls: ST, rock: 1 },
  cat: { n: 0.95, h: 2.1, r: 0.12, c: ['#f0e6cc', '#e2d4b0'], cls: ST, bone: 1 },
  bang: { n: 0.6, h: 2, r: 0.14, c: ['#7c5a44', '#69482f'], cls: BK, snow: 1 },
  lua: { n: 0.72, h: 1.9, r: 0.3, c: ['#3a2d2b', '#4a3a38'], cls: ST, hex: 1 },
};
const GATE = 2.1; // nửa bề rộng cổng
function campMesh(k, g) {
  const T = TOC[k],
    p = { x: T.x, z: T.z, a: T.a },
    gy = gyOf(p, T.a),
    S = STAKE[k],
    y0 = lay(T),
    L = [],
    lit = [],
    r = rng(TOCK.indexOf(k) + 11),
    n = Math.round((2 * PI * T.R) / S.n);
  // hàng cọc
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * PI,
      X = sin(t) * T.R,
      Z = cos(t) * T.R,
      y = gy(X, Z),
      h = S.h * (0.86 + r() * 0.3);
    if (abs(X) < GATE && Z > 0) continue;
    const c = S.c[i % 2];
    if (S.rock) for (let j = 0; j < 3; j++) L.push(part(rock(S.r * (1 - j * 0.12), (i + j) % 6, 1), j % 2 ? S.c[0] : S.c[1], [X, y + 0.2 + j * 0.45, Z], [i, t, j], [1.15, 0.75, 0.9], S.cls));
    else if (S.bone) L.push(tube([[X, y - 0.2, Z], [X * 1.05, y + h * 0.55, Z * 1.05], [X * 0.93, y + h * 1.1, Z * 0.93]], S.r, 0.025, c, S.cls, 8, 7));
    else if (S.hex) L.push(part(new T3.CylinderGeometry(S.r, S.r * 1.1, h, 6), c, [X, y + h / 2 - 0.2, Z], [(r() - 0.5) * 0.14, i, (r() - 0.5) * 0.14], u, S.cls));
    else {
      L.push(part(cyl(S.r * 0.92, S.r, h, 7), c, [X, y + h / 2 - 0.25, Z], [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12], u, S.cls), part(cone(S.r * 0.95, 0.3, 7), c, [X, y + h - 0.1, Z], u, u, S.cls));
      if (S.snow) L.push(part(sph(S.r * 1.2, 8, 6), '#f4f8fc', [X, y + h - 0.04, Z], u, [1, 0.5, 1], PL));
    }
  }
  // thanh ngang buộc cọc
  if (!S.rock && !S.hex && !S.bone)
    for (const hh of [0.5, 1.05]) {
      const P = [];
      for (let i = 0; i <= 40; i++) {
        const t = 0.19 + (i / 40) * (2 * PI - 0.38);
        P.push([sin(t) * (T.R - S.r), gy(sin(t) * T.R, cos(t) * T.R) + hh, cos(t) * (T.R - S.r)]);
      }
      L.push(part(limbTube(P, 0.045, 0.045, 90, 5), S.c[1], u, u, u, S.cls));
    }
  // cổng: hai cột cao, xà ngang, đầu lâu, cờ
  const yg = gy(0, T.R);
  for (const s of [-1, 1]) {
    L.push(part(cyl(0.16, 0.2, 4, 9), '#7b4a33', [s * (GATE + 0.15), yg + 1.8, T.R], [0, 0, s * -0.03], u, BK), part(cone(0.17, 0.5, 8), '#f4ead2', [s * (GATE + 0.1), yg + 4, T.R]));
    L.push(part(box(0.78, 1.7, 0.05, 0.02), T.c[2], [s * (GATE + 0.15), yg + 2.1, T.R + 0.24], u, u, CL), part(box(0.36, 0.36, 0.07, 0.02), T.c[3], [s * (GATE + 0.15), yg + 2.3, T.R + 0.25], [0, 0, 0.785], u, CL), part(box(0.8, 0.1, 0.07, 0.02), T.c[3], [s * (GATE + 0.15), yg + 1.4, T.R + 0.25], u, u, CL));
  }
  L.push(tube([[-GATE - 0.6, yg + 3.45, T.R], [0, yg + 3.65, T.R], [GATE + 0.6, yg + 3.45, T.R]], 0.13, 0.13, '#69402d', BK));
  L.push(part(sph(0.34, 16, 12), '#f0e6cc', [0, yg + 3.75, T.R + 0.1], u, [1, 0.95, 1.05], ST), part(box(0.34, 0.2, 0.3, 0.06), '#e2d4b0', [0, yg + 3.45, T.R + 0.24], u, u, ST));
  for (const s of [-1, 1]) L.push(part(sph(0.085, 10, 8), '#1c1512', [s * 0.13, yg + 3.76, T.R + 0.4], u, [1, 1.2, 0.5]), tube([[s * 0.28, yg + 3.9, T.R + 0.08], [s * 0.75, yg + 4.05, T.R + 0.1], [s * 0.95, yg + 4.5, T.R + 0.2]], 0.1, 0.015, '#f0e6cc', ST));
  // lều
  for (const [X, Z, a] of y0.huts) HUT[k](L, X, gy(X, Z), Z, a, T, lit);
  // đống lửa giữa trại
  for (let i = 0; i < 10; i++) L.push(part(rock(0.24, i % 5, 1), i % 2 ? '#8f8b86' : '#77716a', [sin(i * 0.628) * 0.95, 0.06, cos(i * 0.628) * 0.95], [i, i, 0], u, ST));
  for (let i = 0; i < 5; i++) L.push(tube([[sin(i * 1.256) * 0.8, 0.08, cos(i * 1.256) * 0.8], [sin(i * 1.256) * 0.1, 0.62, cos(i * 1.256) * 0.1]], 0.1, 0.08, i % 2 ? '#69402d' : '#4a2f22', BK, 4, 7));
  // vật tổ: ba khối mặt chồng nhau
  {
    const [X, Z] = y0.totem,
      y = gy(X, Z);
    for (let i = 0; i < 3; i++) {
      const c = k == 'khi' ? ['#a29d95', '#8f8b86', '#b4aea2'][i] : k == 'lua' ? ['#3a2d2b', '#4a3a38', '#3a2d2b'][i] : [T.c[2], '#a5683a', T.c[3]][i],
        cl = k == 'khi' || k == 'lua' ? ST : WD;
      L.push(part(cyl(0.44 - i * 0.04, 0.46 - i * 0.04, 1.05, 18), c, [X, y + 0.55 + i * 1.05, Z], u, u, cl), part(torus(0.45 - i * 0.04, 0.05, 7, 24), '#f0cf8a', [X, y + 1.07 + i * 1.05, Z], [PI / 2, 0, 0], u, WD));
      for (const s of [-1, 1]) L.push(part(sph(0.1, 12, 8), '#fdf6e4', [X + s * 0.17, y + 0.75 + i * 1.05, Z + 0.38 - i * 0.03], u, [1.2, 0.9, 0.5]), part(sph(0.05, 8, 6), '#1c1512', [X + s * 0.17, y + 0.75 + i * 1.05, Z + 0.43 - i * 0.03]), part(box(0.24, 0.06, 0.1, 0.02), '#2f2018', [X + s * 0.18, y + 0.88 + i * 1.05, Z + 0.39 - i * 0.03], [0, 0, s * 0.35]));
      L.push(part(box(0.34, 0.14, 0.12, 0.03), '#2f1510', [X, y + 0.38 + i * 1.05, Z + 0.4 - i * 0.03]), ...[-1, 0, 1].map((s) => part(cone(0.035, 0.1, 6), '#f4ead2', [X + s * 0.1, y + 0.4 + i * 1.05, Z + 0.47 - i * 0.03], [PI, 0, 0])));
    }
    for (const s of [-1, 1]) L.push(part(leafBlade(1.5, 0.5, 0.15, 6), T.c[3], [X + s * 0.3, y + 2.7, Z - 0.05], [-0.35, s * 1.45, 0], u, PL), part(leafBlade(1.2, 0.4, 0.15, 6), '#f4e6c8', [X + s * 0.3, y + 2.45, Z - 0.04], [-0.15, s * 1.45, 0], u, PL));
    if (k == 'lua') lit.push(part(sph(0.22, 12, 10), '#ff8a2a', [X, y + 3.35, Z]));
  }
  // ghế tù trưởng phủ da thú
  {
    const [X, Z] = y0.ghe,
      y = gy(X, Z);
    L.push(part(box(1.5, 0.5, 1.1, 0.1), '#7c4a28', [X, y + 0.3, Z], u, u, WD), part(box(1.5, 1.7, 0.2, 0.08), '#7c4a28', [X, y + 1.1, Z - 0.5], [-0.12, 0, 0], u, WD), part(box(1.1, 0.1, 1.1, 0.05), T.c[2], [X, y + 0.58, Z + 0.06], u, u, CL));
    for (const s of [-1, 1]) L.push(tube([[X + s * 0.7, y + 1.6, Z - 0.55], [X + s * 1.1, y + 2.2, Z - 0.5], [X + s * 0.95, y + 2.75, Z - 0.35]], 0.12, 0.015, '#f0e6cc', ST));
  }
  // giá phơi, chum vại
  {
    const X = T.R * 0.5,
      Z = T.R * 0.42,
      y = gy(X, Z);
    for (const s of [-1, 1]) L.push(part(cyl(0.05, 0.06, 1.7, 7), '#7c4a28', [X + s * 0.9, y + 0.8, Z], u, u, WD));
    L.push(part(cyl(0.035, 0.035, 2, 6), '#7c4a28', [X, y + 1.55, Z], [0, 0, PI / 2], u, WD));
    for (let i = 0; i < 4; i++) L.push(part(box(0.3, 0.75, 0.04, 0.02), ['#a08468', '#c98b50', '#8f6a4a', '#b9a58c'][i], [X - 0.6 + i * 0.4, y + 1.15, Z + 0.04], [0.06 * i, 0, 0.04], u, CL));
    for (let i = 0; i < 3; i++) L.push(part(warp(sph(0.36, 18, 12), (w) => { if (w.y > 0.2) { const q = 1 - (w.y - 0.2) * 2.2; w.x *= q; w.z *= q; } }), i % 2 ? '#a5583a' : '#c98b50', [-X - 0.4 + i * 0.55, gy(-X, Z) + 0.3, Z + (i % 2) * 0.5], u, [1, 1.15, 1], ST));
  }
  g.add(mk(L));
  // đuốc, lửa: cháy lung linh, trại tan thì tắt
  const fire = new T3.Group(),
    fl = [];
  const flame = (x, y, z, s) => {
    for (let i = 0; i < 4; i++) {
      const m = mk([part(warp(cone(0.2 * s * (1 - i * 0.12), 0.95 * s * (1 - (i % 2) * 0.28), 8, 4), (w) => (w.x += sin(w.y * 6) * 0.04 * s)), i ? (i % 2 ? '#ffb02e' : '#ff6a14') : '#ffe27a', [0, 0.4 * s, 0])], litM, false);
      m.position.set(x + (i ? sin(i * 2.1) * 0.2 * s : 0), y, z + (i ? cos(i * 2.1) * 0.2 * s : 0));
      fire.add(m);
      fl.push(m);
    }
  };
  flame(0, 0.2, 0, 1.7);
  const pole = [];
  for (const [X, Z] of y0.duoc) {
    const y = gy(X, Z);
    pole.push(part(cyl(0.05, 0.06, 1.8, 7), '#69402d', [X, y + 0.8, Z - 0.6], u, u, WD), part(cyl(0.14, 0.08, 0.24, 10), '#3a2a22', [X, y + 1.78, Z - 0.6]));
    flame(X, y + 1.85, Z - 0.6, 0.6);
  }
  g.add(mk(pole));
  if (lit.length) g.add(mk(lit, litM, false));
  const smoke = puffs({ n: 14, r: 0.3, v: [0.3, 1.6, 0.2], life: 5, s0: 0.5, s1: 2.4, c0: '#8a8480', c1: '#c9c4c0', a: 0.3, sw: 0.8, seed: 4 });
  smoke.position.y = 1.4;
  fire.add(smoke);
  g.add(fire);
  // thùng đồ, rương
  const C = C_[k];
  C.box = y0.thung.map(([X, Z], i) => {
    const y = gy(X, Z),
      o = mk([part(box(0.85, 0.7, 0.7, 0.04), '#9a6b43', [0, 0.35, 0], u, u, WD), part(box(0.9, 0.1, 0.75, 0.03), '#6e4527', [0, 0.16, 0], u, u, WD), part(box(0.9, 0.1, 0.75, 0.03), '#6e4527', [0, 0.56, 0], u, u, WD), part(box(0.3, 0.3, 0.74, 0.02), T.c[3], [0, 0.36, 0], [0, 0, 0.785], [0.8, 0.8, 1], CL)]),
      top = mk([part(box(0.92, 0.1, 0.78, 0.03), '#7c4a28', [0, 0.05, 0], u, u, WD)]);
    o.position.set(X, y, Z);
    o.rotation.y = i * 1.3;
    top.position.y = 0.7;
    o.add(top);
    g.add(o);
    return { o, top, i };
  });
  const ch = chestMesh(T.lv > 2);
  ch.position.set(y0.chest[0], gy(...y0.chest), y0.chest[1]);
  ch.scale.setScalar(1.15);
  g.add(ch);
  C.ch = ch;
  return (dt, t) => {
    const on = active(k);
    fire.visible = on;
    if (on) for (let i = 0; i < fl.length; i++) (fl[i].scale.y = 0.8 + 0.35 * abs(sin(t * 7 + i * 1.7))), (fl[i].rotation.z = sin(t * 5 + i * 2.3) * 0.16);
    const S = st(k),
      e = 1 - Math.exp(-dt * 6);
    C.box.forEach((q, i) => {
      const z = S.c[i] == G().day || (!on && S.c[i]) ? 1 : 0;
      q.top.rotation.z += (z * 0.9 - q.top.rotation.z) * e;
      q.top.position.x += (z * 0.5 - q.top.position.x) * e;
    });
    const l = ch.userData.lid;
    l.rotation.x += ((S.o && !on ? -1.9 : 0) - l.rotation.x) * e;
  };
}

/* ---------- đàn tế ---------- */
const AC = { chantinh: ['#4f8a54', '#9dff6a'], bocapchua: ['#b5743a', '#c9a0ff'], voibang: ['#9ad4f0', '#7fe8ff'], vualua: ['#3a2d2b', '#ff8a2a'] };
function altarMesh(k, g) {
  const D = DAN[k],
    gy = gyOf(D, D.a),
    [c, e] = AC[k],
    stone = k == 'vualua' ? ['#3a2d2b', '#4a3a38', '#2f2523'] : k == 'voibang' ? ['#c9dceb', '#a9c4d8', '#dfeefa'] : k == 'bocapchua' ? ['#c98b50', '#b5743a', '#d8a468'] : ['#8f8b86', '#77716a', '#a29d95'],
    L = [],
    lit = [];
  for (let i = 0; i < 3; i++) L.push(part(cyl(3.2 - i * 0.75, 3.4 - i * 0.75, 0.34, 36), stone[i], [0, 0.1 + i * 0.3, 0], u, u, ST));
  for (let i = 0; i < 12; i++) L.push(part(box(0.5, 0.1, 0.5, 0.04), stone[(i + 1) % 3], [sin(i * 0.5236) * 2.95, 0.29, cos(i * 0.5236) * 2.95], [0, i * 0.5236, 0], u, ST));
  // tám cột, vài cột gãy
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39,
      X = sin(a) * 6,
      Z = cos(a) * 6,
      y = gy(X, Z),
      h = [4.2, 2.4, 4.2, 1.2, 4.2, 4.2, 1.8, 4.2][i];
    L.push(part(box(1.1, 0.4, 1.1, 0.08), stone[1], [X, y + 0.1, Z], [0, a, 0], u, ST));
    for (let j = 0; j < Math.ceil(h / 0.9); j++) L.push(part(cyl(0.38, 0.42, 0.88, 14), stone[j % 3], [X, y + 0.7 + j * 0.88, Z], [0, j, 0], u, ST));
    if (h > 4) L.push(part(box(1, 0.3, 1, 0.08), stone[0], [X, y + 0.4 + Math.ceil(h / 0.9) * 0.9, Z], [0, a, 0], u, ST)), lit.push(part(box(0.08, 1.4, 0.06, 0.02), e, [X - sin(a) * 0.41, y + 2.2, Z - cos(a) * 0.41], [0, a, 0]));
    else L.push(part(rock(0.42, i, 2), stone[2], [X + 0.9, y + 0.2, Z + 0.4], [i, i, 0], [1, 0.8, 1.4], ST));
  }
  // bát lễ giữa bệ
  L.push(part(cyl(0.34, 0.52, 0.9, 18), stone[1], [0, 1.2, 0], u, u, ST), part(warp(sph(0.75, 26, 14), (w) => { if (w.y > 0) w.y *= 0.1; }), stone[0], [0, 2, 0], u, [1, 0.7, 1], ST), part(torus(0.74, 0.07, 8, 30), k == 'vualua' ? '#8a5a3a' : '#e0a552', [0, 2.02, 0], [PI / 2, 0, 0], u, GL));
  lit.push(part(cyl(0.62, 0.62, 0.05, 24), e, [0, 2.06, 0]));
  // biểu tượng từng trùm
  if (k == 'chantinh') for (const s of [-1, 1]) L.push(tube([[s * 2.4, 0.4, 1.4], [s * 2.9, 1.3, 1.2], [s * 2.2, 2.1, 1.3], [s * 2.6, 2.9, 1.5]], 0.3, 0.2, c, ST, 20, 10), part(sph(0.36, 14, 10), c, [s * 2.65, 3.05, 1.62], u, [1, 0.8, 1.3], ST), part(sph(0.07, 8, 6), '#ffd84a', [s * 2.65 - 0.18, 3.15, 1.95]), part(sph(0.07, 8, 6), '#ffd84a', [s * 2.65 + 0.18, 3.15, 1.95]));
  if (k == 'bocapchua') for (const s of [-1, 1]) L.push(tube([[s * 2.3, 0.4, -1.6], [s * 3.1, 2, -2.2], [s * 2.6, 3.8, -1.4], [s * 1.7, 4.1, -0.3]], 0.34, 0.1, '#6a2f3a', GL, 22, 10), part(cone(0.16, 0.8, 8), '#f0b83a', [s * 1.6, 3.8, 0], [2.6, 0, 0], u, GL));
  if (k == 'voibang') for (const s of [-1, 1]) L.push(tube([[s * 2.2, 0.4, 1.8], [s * 3.2, 1.6, 2.6], [s * 2.8, 3.2, 2.8], [s * 1.7, 3.9, 2.2]], 0.32, 0.04, '#e8f4fc', GL, 24, 12), part(new T3.OctahedronGeometry(0.5, 0), '#9ad4f0', [s * 2.6, 0.7, -1.6], [0, 0, s * 0.3], [0.7, 2.2, 0.7], GL));
  if (k == 'vualua') for (const s of [-1, 1]) L.push(tube([[s * 2.3, 0.4, 1.4], [s * 3, 2, 1.8], [s * 2.5, 3.4, 1.4]], 0.4, 0.04, '#57403c', ST, 14, 8)), lit.push(part(sph(0.3, 12, 8), '#ffb02e', [s * 2.3, 0.9, -1.6]));
  g.add(mk(L), mk(lit, litM, false));
  const orb = puffs({ n: 22, r: 0.5, v: [0.3, 1.1, 0.2], life: 3.4, s0: 0.28, s1: 0.06, c0: e, c1: e, a: 0.95, add: 1, sw: 0.9, seed: 8 });
  orb.position.y = 2.1;
  g.add(orb);
  return () => (orb.visible = !E.mobs.has(k));
}

/* ---------- luật ---------- */
let E = null; // đồ nghề từ main.js, đặt trong makeCamps
const G = () => E.G();
const C_ = Object.fromEntries(TOCK.map((k) => [k, { box: [], ch: null, t: 0 }]));
/** Sổ của trại k: d ngày bị đánh tan, o đã mở rương, c: ngày lục từng thùng. */
const st = (k) => (G().camp[k] ||= { d: -9, o: 0, c: {} });
/** Trại còn quân: chưa bị đánh tan, hoặc đã qua TOCBACK ngày. */
const active = (k) => G().day - st(k).d >= TOCBACK;

/** Gọi trước buildPlaces. */
export function buildCamps() {
  for (const k of TOCK) {
    const T = TOC[k],
      y0 = lay(T);
    addPlace(T.x, T.z, 175, (g) => campMesh(k, g), {
      a: T.a,
      cols: [[0, 0, 1], ...y0.huts.map(([X, Z]) => [X, Z, 1.75]), [...y0.totem, 0.55], [...y0.ghe, 0.9], [...y0.chest, 0.6], ...y0.thung.map((q) => [...q, 0.5]), [T.R * 0.5, T.R * 0.42, 0.5]],
    });
  }
  for (const k in DAN) {
    const D = DAN[k];
    addPlace(D.x, D.z, 190, (g) => altarMesh(k, g), { a: D.a, cols: [[0, 0, 1.9], ...Array.from({ length: 8 }, (_, i) => [sin(i * 0.785 + 0.39) * 6, cos(i * 0.785 + 0.39) * 6, 0.62])] });
  }
}
/** Hàng cọc quanh trại chắn đường, chừa cổng. */
export function campCol(x, z, r) {
  for (const k of TOCK) {
    const T = TOC[k],
      dx = x - T.x,
      dz = z - T.z,
      R = T.R;
    if (abs(dx) > R + 2 || abs(dz) > R + 2) continue;
    const d = hypot(dx, dz),
      w = 0.28 + r;
    if (abs(d - R) > w || d < 0.1) continue;
    // toạ độ cục bộ: cổng ở phía +z
    const X = dx * cos(T.a) - dz * sin(T.a),
      Z = dx * sin(T.a) + dz * cos(T.a);
    if (Z > 0 && abs(X) < GATE - r * 0.5) continue;
    const q = d < R ? R - w : R + w;
    x = T.x + (dx / d) * q;
    z = T.z + (dz / d) * q;
  }
  return [x, z];
}
export const CAMPS = TOCK.map((k) => ({ k, n: TOC[k].n, x: TOC[k].x, z: TOC[k].z, r: TOC[k].R + 12 }));
export const ALTARS = Object.keys(DAN).map((k) => ({ k, n: DAN[k].n, x: DAN[k].x, z: DAN[k].z, r: 13 }));

/** o: { G, me, mobs, fight, SFX, burst, float, toast, say, prize, ui, bump, net, swing, goods, enough, spend } */
export function makeCamps(o) {
  E = o;
  const { me, SFX, burst, float, toast } = o;
  let tick = 0;
  function populate(k) {
    const T = TOC[k],
      [nl, nn, nt] = T.q,
      h = G().h,
      ngu = h >= 22 || h < 5,
      vui = h >= 17.5 && h < 22,
      put = (v, X, Z, e) => {
        const [x, z] = loc(T, X, Z);
        return o.mobs.spawn(k + ':' + v, x, z, { camp: k, up: 1, st0: e.st, ...e });
      },
      R = T.R;
    for (let i = 0; i < nl; i++) {
      if (i < 2) {
        // hai lính gác cổng, không ngủ
        const m = put('linh', (i ? 1 : -1) * 1.5, R - 1.3, { st: 'di' });
        m.ry = T.a;
        continue;
      }
      const a = ((i - 2) / max(1, nl - 2 + nn)) * 2 * PI + 0.7,
        m = put('linh', sin(a) * 3, cos(a) * 3, { st: ngu ? 'ngu' : vui ? 'vui' : 'di' });
      [m.fx, m.fz] = [T.x, T.z];
      if (ngu) m.q.hide = 1;
      m.ry = atan2(T.x - m.x, T.z - m.z);
    }
    for (let i = 0; i < nn; i++) {
      const a = ((nl - 2 + i) / max(1, nl - 2 + nn)) * 2 * PI + 0.7,
        m = put('nem', sin(a) * 3.4, cos(a) * 3.4, { st: ngu ? 'ngu' : vui ? 'vui' : 'di' });
      [m.fx, m.fz] = [T.x, T.z];
      if (ngu) m.q.hide = 1;
      m.ry = atan2(T.x - m.x, T.z - m.z);
    }
    for (let i = 0; i < nt; i++) put('thay', 1.8, -R * 0.36 + 1.6, { st: 'di' }).ry = T.a;
    const c = put('truong', 0, -R * 0.7 + 1.9, { st: 'di' });
    c.ry = T.a;
  }
  function step(dt) {
    if ((tick -= dt) > 0) return;
    tick = 0.5;
    const g = G();
    for (const k of TOCK) {
      const C = TOC[k],
        d = hypot(C.x - me.x, C.z - me.z),
        here = o.mobs.camp(k);
      if (d > 125) {
        if (here.length && !o.mobs.mate(C.x, C.z, 110)) for (const m of here) if (m.own) o.mobs.remove(m);
        continue;
      }
      if (g.quai == 2 || o.inside() || d > 82 || !active(k) || here.length) continue;
      populate(k);
      const S = st(k);
      S.o = 0;
      if (S.d > 0 && d < 60) toast(C.n + ' đã dựng lại trại', C.o, IC.tinvat);
    }
  }
  /** Tù trưởng trại k đã ngã. */
  function won(k) {
    const S = st(k),
      T = TOC[k];
    S.d = G().day;
    S.o = 0;
    G().mob['@' + k] = (G().mob['@' + k] || 0) + 1;
    o.bump('trai');
    toast('Đánh tan trại!', `${T.n}: rương tù trưởng mở được rồi`, IC.tinvat);
  }
  /** Hạ được trùm k. */
  function slain(k) {
    const g = G(),
      first = !g.boss[k],
      Q = QUAI[k];
    delete g.dan[k];
    g.boss[k] = (g.boss[k] || 0) + 1;
    const a = o.fight.gear(Q.bac);
    g.res.tinvat = (g.res.tinvat || 0) + 2;
    if (first) {
      o.fight.rest();
      toast('Hạ được trùm!', `${Q.n}. Máu tối đa +10, được ${a.n}`, a.ic);
    } else toast('Hạ được trùm!', `${Q.n}. Được ${a.n}`, a.ic);
    burst(me.x, me.y + 1.6, me.z, ['#f6bd3a', '#fff3d9', '#ff9a5a'], 50, 4, 2);
    o.ui();
  }
  const lv = (k) => TOC[k].lv;
  function loot(k, i) {
    const S = st(k),
      T = TOC[k],
      g = G();
    S.c[i] = g.day;
    const out = [],
      give = (q, n, pr) => {
        const B = pr ? g.prod : g.res;
        B[q] = (B[q] || 0) + n;
        out.push(`${n} ${(pr ? o.goods(q).n : MATS[q].n).toLowerCase()}`);
      };
    const keys = Object.keys(T.roi);
    for (let j = 0; j < 2; j++) {
      const q = keys[Math.floor(Math.random() * keys.length)];
      if (out.length && keys.length < 2) break;
      give(q.replace('+', ''), 1 + Math.floor(Math.random() * 2), q[0] == '+');
    }
    give(['da', 'dong', 'sat', 'bac', 'kvang'][lv(k) - 1] in g.res ? ['da', 'dong', 'sat', 'bac', 'kvang'][lv(k) - 1] : 'go', 1 + Math.floor(Math.random() * 2));
    if (Math.random() < 0.4) give(['dau', 'xr', 'nuong', 'trung'][Math.floor(Math.random() * 2)], 1, 1);
    const xu = 4 * lv(k) + Math.floor(Math.random() * 6 * lv(k));
    g.coin += xu;
    SFX.chop();
    const [x, z] = loc(T, ...lay(T).thung[i]);
    burst(x, H(x, z) + 0.8, z, ['#e0b075', '#fff3d9', '#f6bd3a'], 16, 2.4);
    float(x, H(x, z) + 1.5, z, `+${xu} xu, ${out.join(', ')}`);
    o.ui();
  }
  function open(k) {
    const S = st(k),
      T = TOC[k],
      g = G();
    S.o = 1;
    const res = { tinvat: 2 + (lv(k) >> 1) },
      a = Math.random() < 0.8 ? o.fight.gear(min(T.bac, Math.random() < 0.6 ? T.bac - 1 : T.bac)) : null;
    const M = [['soi', 'tdong'], ['nhot', 'tdong'], ['tsat', 'luc'], ['tsat', 'pha'], ['tbac', 'vocung'], ['tbac', 'timbang'], ['tvang', 'timlua']][TOCK.indexOf(k)];
    res[M[0]] = 2 + Math.floor(Math.random() * 2);
    if (Math.random() < 0.5) res[M[1]] = 1;
    const [x, z] = loc(T, ...lay(T).chest);
    burst(x, H(x, z) + 0.8, z, ['#f6bd3a', '#fff3d9'], 40, 3.2);
    o.prize('Rương ' + T.tt, { coin: 40 * lv(k) + Math.floor(Math.random() * 30 * lv(k)), res, gear: a });
    g.mob['r' + k] = 1;
  }
  const needTxt = (N) => Object.entries(N).map(([m, n]) => `${MATS[m].n.toLowerCase()} ${min(G().res[m] || 0, n)}/${n}`).join(', ');
  function summon(k) {
    const D = DAN[k],
      g = G(),
      paid = g.dan[k] == g.day;
    if (!paid) o.spend(D.need);
    g.dan[k] = g.day;
    o.ui();
    SFX.gam(1.2);
    const a = atan2(me.x - D.x, me.z - D.z) + PI,
      x = D.x + sin(a) * 10,
      z = D.z + cos(a) * 10,
      y = (X, Z) => H(X, Z);
    ring(D.x, D.z, 9, 1.1, AC[k][1], y, 1);
    ring(x, z, 4, 1.3, AC[k][1], y);
    burst(D.x, H(D.x, D.z) + 2.4, D.z, [AC[k][1], '#ffffff'], 60, 5, 2.4);
    C_.due = { k, x, z, t: 1.3 };
    toast('Mặt đất rung chuyển', QUAI[k].n + ' thức dậy!', IC['tim' + { chantinh: 'moc', bocapchua: 'sam', voibang: 'bang', vualua: 'lua' }[k]]);
  }
  /** Mỗi khung hình: trùm vừa được gọi trồi lên. */
  function rise(dt) {
    const q = C_.due;
    if (!q || (q.t -= dt) > 0) return;
    C_.due = null;
    const m = o.mobs.spawn(q.k, q.x, q.z, { st: 'duoi' });
    m.gcd = 1;
    burst(q.x, H(q.x, q.z) + 0.4, q.z, [AC[q.k][1], '#ffffff', '#cdb892'], 60, 5, 3);
    SFX.thud();
  }
  /** Việc làm được ở chỗ đang đứng (thùng, rương, đàn tế). */
  function ctx(fx, fz) {
    for (const k of TOCK) {
      const T = TOC[k];
      if (hypot(T.x - fx, T.z - fz) > T.R + 1) continue;
      const L = lay(T),
        S = st(k),
        on = active(k),
        at = (q, r) => {
          const [x, z] = loc(T, q[0], q[1]);
          return hypot(x - fx, z - fz) < r;
        };
      if (at(L.chest, 1.5)) {
        if (on) return { n: 'Rương khóa, tù trưởng giữ chìa', f: SFX.no };
        return S.o ? { n: 'Rương trống', f: SFX.no } : { n: 'Mở rương tù trưởng', f: () => o.swing(() => !S.o && open(k)) };
      }
      const i = L.thung.findIndex((q) => at(q, 1.3));
      if (i >= 0) return S.c[i] == G().day ? { n: 'Thùng trống, mai lại có', f: SFX.no } : { n: 'Lục thùng đồ', f: () => o.swing(() => S.c[i] != G().day && loot(k, i)) };
    }
    for (const k in DAN) {
      const D = DAN[k];
      if (hypot(D.x - fx, D.z - fz) > 3) continue;
      const Q = QUAI[k],
        g = G(),
        h = g.h;
      if (g.quai == 2) return { n: 'Đàn tế (đang tắt quái vật trong Cài đặt)', f: SFX.no };
      if (o.mobs.has(k) || C_.due) return { n: Q.n + ' đang ở ngay đây!', f: SFX.no };
      if (D.dem && h >= 4.8 && h < 19) return { n: `Đàn tế ${Q.n}: chờ trời tối mới gọi được`, f: SFX.no };
      if (g.dan[k] == g.day) return { n: `Gọi lại ${Q.n} (đã dâng lễ hôm nay)`, f: () => summon(k) };
      if (!o.enough(D.need)) return { n: `Đàn tế ${Q.n}, lễ vật: ${needTxt(D.need)}`, f: SFX.no };
      return { n: `Dâng lễ gọi ${Q.n} (${needTxt(D.need)})`, f: () => summon(k) };
    }
    return null;
  }
  return { step, rise, won, slain, ctx, open, loot, summon, active, st, R: (k) => TOC[k].R, loc: (k, X, Z) => loc(TOC[k], X, Z), lay: (k) => lay(TOC[k]) };
}
