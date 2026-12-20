// Năm hầm mỏ ở vùng đất mới, cùng cách làm với Hang Pha Lê (cave.js): cửa mỏ ngoài trời (mineMouth), lòng hang nằm ở độ cao CY,
// là một khối blob lật mặt vào trong, vách đi lại tính bằng field của chính các khoang đó. Mỗi kiểu hang là một mục trong KINDS.
// Toạ độ trong hang: cửa ra ở z = DZ, y = 0 là nền.
import { T3, PI, sin, cos, hypot, abs, min, max, sqrt, C, lerp, sm, part, blob, cyl, sph, cone, box, torus, limbTube, CLS, rng, fbm3, rock, warp } from './kit.js';
import { mk, std, vm, glow, MASKS } from './materials.js';
import { CY, DZ, triUV, rough, cluster, mushroom, bat, nodeMesh, crystalM, wallM, waterM } from './cave.js';
import { plaque } from './village.js';
import { oreGeo } from './wilds.js';
import { ORES } from './data.js';
import { lavaM, puffs } from './fx.js';

const ST = CLS.stone,
  WD = CLS.wood,
  u = undefined;
const iceM = std({ vertexColors: true, roughness: 0.16, envMapIntensity: 0.35 }, { ...MASKS.detail, color: MASKS.detail.color + MASKS.CLEAR.replace('if(z<2.2&&h2(floor(gl_FragCoord.xy))>z/2.2)discard;', 'if(z<1.5)discard;') + 'totalEmissiveRadiance+=vColor.rgb*vec3(.10,.16,.2);' }),
  clearIce = new T3.MeshStandardMaterial({ color: '#bfe6f7', roughness: 0.06, transparent: true, opacity: 0.4, envMapIntensity: 0.6, emissive: '#3a8fb8', emissiveIntensity: 0.25 });

/* ---------- các kiểu hang ---------- */
// p: các khoang [tâm, bán kính]; c: màu vách [chính, tối, sáng]; f: màu nền [chính, tối, lối mòn]; ore: thứ lấy được theo thứ tự rải;
// lamp: đèn [x, y, z, màu]; fog, sky, gnd: màu không khí; amb: độ sáng chung; way: đường đi chính (để vẽ lối mòn, đặt ray, chừa chỗ)
const E0 = [[0, 1.1, 15], [2.1, 2.7, 4.6]];
const KINDS = {
  dongcu: {
    p: [E0, [[0, 1.1, 8], [2.4, 2.8, 5]], [[0, 1.5, 0], [5.8, 4.6, 5.6]], [[-8, 1, -2], [5.5, 2.8, 2.5]], [[-14.5, 1.2, -4], [4.8, 4, 4.8]], [[1, 1.1, -9], [2.5, 2.9, 6]], [[3, 1.4, -17.5], [6.6, 4.8, 5.6]], [[8, 1, -4], [5, 2.7, 2.4]], [[14, 1.2, -7], [4.6, 3.8, 5]]],
    c: ['#6e5a48', '#4a3a2e', '#93785c'],
    f: ['#5d4a3a', '#443428', '#8a6f52'],
    ore: ['dong', 'than', 'dong', 'quang', 'than', 'dong', 'than', 'quang', 'dong', 'than', 'dong', 'quang', 'than', 'dong', 'quang', 'than'],
    way: [[[0, 16], [0, 6], [0, 0], [1, -9], [3, -17]], [[0, 0], [-8, -2], [-14, -4]], [[0, 0], [8, -4], [13.6, -7]]],
    frame: [[0, 12.5, 0], [0, 8.4, 0], [0.4, -6.4, 0.1], [1.2, -11.4, 0.15], [-7, -1.9, 1.5], [7.6, -3.8, 1.2]],
    rail: 1,
    lamp: [[0.9, 2.4, 10.4, 0xffa650], [0, 3, 0, 0xffa650], [-7.4, 2, -1.8, 0xff9448], [-14.5, 2.6, -4, 0xffa650], [2, 2.6, -8.6, 0xff9448], [3, 3.4, -17.5, 0xffa650], [13.8, 2.6, -7, 0xffa650], [0, 1.9, DZ - 0.8, 0xe6dfc8]],
    fog: 0x120c08,
    sky: 0xc8a888,
    gnd: 0x4a3626,
    coin: 120,
    gift: { tdong: 3 },
    acc: '#f0a03c',
  },
  bang: {
    p: [E0, [[0, 1.2, 8.5], [2.8, 3.1, 4.6]], [[0, 2.2, -4], [10, 7.6, 9]], [[-11, 1.3, -11], [5.6, 4.6, 5.2]], [[11.5, 1.3, -11], [5.8, 5, 5.6]], [[1, 2, -18], [6.8, 6.6, 5.8]]],
    c: ['#7fb4d2', '#4b86ad', '#d8f0fa'],
    f: ['#a9cfe2', '#7fb0cc', '#e6f5fb'],
    ice: 1,
    ore: ['bac', 'lam', 'bac', 'pha', 'bac', 'quang', 'lam', 'bac', 'pha', 'bac', 'lam', 'bac', 'quang', 'lam', 'pha', 'bac'],
    way: [[[0, 16], [0, 6], [-2, -4], [1, -15]], [[-2, -5], [-10, -11]], [[0, -5], [11, -11]]],
    lake: { x: 3.6, z: -4.4, r: 3.5, k: 'nuoc' },
    lamp: [[0, 4, -4, 0x8fdcff], [-11, 2.6, -11, 0x7fc4ff], [11.5, 2.8, -11, 0x7fc4ff], [1, 3.6, -18, 0xbfeaff], [0, 2, 8, 0x9fdcff], [0, 1.9, DZ - 0.8, 0xe6f4ff], [-5, 2, 0, 0x8fdcff]],
    fog: 0x0c2233,
    sky: 0xa8d8f0,
    gnd: 0x3a6a88,
    amb: 0.95,
    coin: 150,
    gift: { tbac: 3 },
    acc: '#8fdcff',
  },
  vang: {
    p: [E0, [[-1, 1.2, 8], [2.6, 2.9, 5]], [[-3, 1.7, 0], [6.4, 5.2, 6]], [[3, 1.2, -7], [3.2, 3, 5.6]], [[8, 1.9, -14], [7.2, 6.2, 6.2]], [[-9.5, 1.1, -6], [4.6, 3.6, 5]], [[-1, 1.3, -18.5], [5.4, 4, 4.4]]],
    c: ['#b06a42', '#7c4128', '#d99a62'],
    f: ['#a5673f', '#7c472c', '#d0a070'],
    ore: ['kvang', 'quang', 'kvang', 'hong', 'kvang', 'dong', 'kvang', 'quang', 'kvang', 'kvang', 'quang', 'hong', 'kvang', 'dong', 'kvang', 'quang'],
    way: [[[0, 16], [-1, 8], [-2, 0], [3, -7], [8, -13]], [[-3, 0], [-9, -6]], [[6, -14], [-1, -18]]],
    frame: [[-0.4, 12, 0], [-1.2, 7, 0.1], [2.2, -5, -0.5], [4.2, -9.4, -0.6], [-6.6, -3.6, 0.9]],
    rail: 1,
    vein: ['#e09a12', '#f7bf30'],
    lamp: [[-0.4, 2.4, 10, 0xffb060], [-3, 3.4, 0, 0xffb860], [3, 2.4, -7, 0xffa650], [8, 4, -14, 0xffc870], [-9.5, 2.4, -6, 0xffb060], [-1, 2.8, -18.5, 0xffb860], [0, 1.9, DZ - 0.8, 0xfff0d8]],
    fog: 0x170b06,
    sky: 0xe0b088,
    gnd: 0x6a3a20,
    coin: 200,
    gift: { tvang: 2 },
    acc: '#f7bf30',
  },
  dungnham: {
    p: [E0, [[0, 1.4, 7.5], [3.4, 3.6, 5.4]], [[0, 2, -4], [9.6, 6.6, 8.6]], [[-10.5, 1.3, -10], [5.6, 4.4, 5.2]], [[9.5, 1.5, -14], [6.2, 5.2, 5.6]], [[-1, 1.4, -17], [5.8, 4.8, 5]]],
    c: ['#3d3436', '#231c1e', '#5a4a48'],
    f: ['#352c2d', '#1f191a', '#544443'],
    ore: ['hac', 'hong', 'kim', 'hac', 'than', 'hong', 'hac', 'kim', 'hac', 'than', 'hong', 'hac', 'kim', 'hong', 'hac', 'kim'],
    way: [[[0, 16], [0, 7], [-2.6, -2], [-2, -10], [-1, -17]], [[-3, -8], [-10, -10]], [[-1, -13], [9, -14]]],
    lake: { x: 4.2, z: -4.6, r: 3.9, k: 'lava' },
    lamp: [[4.2, 1.3, -4.6, 0xff6a20], [0, 2.2, 6, 0xff8a40], [-10.5, 1.8, -10, 0xff5a1a], [9.5, 1.8, -14, 0xff6a20], [-1, 2, -17, 0xff7a30], [0, 1.9, DZ - 0.8, 0xe8d8d0]],
    fog: 0x1a0804,
    sky: 0xd89878,
    gnd: 0x8a3818,
    amb: 1.05,
    coin: 250,
    gift: { kim: 1, hong: 2 },
    acc: '#ff6a20',
  },
  thachnhu: {
    p: [E0, [[0, 1.4, 8.5], [3, 3.4, 5]], [[0, 2.5, -3], [11, 8.2, 10]], [[12.5, 1.5, -10], [6, 5, 5.6]], [[2, 1.7, -17], [7.2, 5.8, 6]], [[-12, 1.3, -13], [5.4, 4.2, 5.2]]],
    c: ['#b39a78', '#7f6a52', '#e2d2b2'],
    f: ['#9a8468', '#735f4a', '#c9b48e'],
    ore: ['luc', 'bac', 'nam', 'dong', 'luc', 'nam', 'bac', 'luc', 'nam', 'dong', 'luc', 'pha', 'bac', 'nam', 'luc', 'nam', 'dong'],
    way: [[[0, 16], [0, 6], [2, -3], [2, -16]], [[2, -5], [12, -10]], [[0, -12], [-11, -13]]],
    lake: { x: -5.6, z: -3.6, r: 4.1, k: 'nuoc' },
    drip: 1,
    lamp: [[0, 5, -3, 0x7fe0b0], [-5.6, 1.6, -3.6, 0x4fc8d8], [12.5, 2.4, -10, 0xffb870], [2, 3, -17, 0xc08ff0], [-12, 2, -13, 0x7fe0b0], [0, 2.4, 7.5, 0xffc890], [0, 1.9, DZ - 0.8, 0xe6f0dc]],
    fog: 0x0a120e,
    sky: 0xb8c8a8,
    gnd: 0x4a4a34,
    coin: 180,
    gift: { luc: 2, tbac: 1 },
    acc: '#74e4a6',
  },
};

/* ---------- đồ trong mỏ ---------- */
/** Khung gỗ chống hầm: hai cột, xà ngang, thanh chéo. */
function frame(L, x, z, a, w = 1.75, h = 2.7, c = ['#7c5230', '#6a4426', '#8a5d39']) {
  const X = (t) => x + cos(a) * t,
    Z = (t) => z - sin(a) * t;
  for (const s of [-1, 1])
    L.push(
      part(cyl(0.13, 0.16, h, 9), c[0], [X(s * w), h / 2 - 0.05, Z(s * w)], [0, a, s * 0.05], u, WD),
      part(cyl(0.07, 0.08, 1.1, 7), c[1], [X(s * (w - 0.36)), h - 0.4, Z(s * (w - 0.36))], [0, a, s * 0.8], u, WD),
      part(rock(0.26, 3, 1), '#6a625a', [X(s * (w + 0.12)), 0.05, Z(s * (w + 0.12))], u, [1.2, 0.7, 1], ST),
    );
  L.push(part(cyl(0.15, 0.15, w * 2 + 0.7, 9), c[2], [x, h, z], [0, a, PI / 2], u, WD));
}
function lantern(L, G, x, y, z, s = 1) {
  L.push(part(cyl(0.012, 0.012, 0.35 * s, 5), '#2c2a2a', [x, y + 0.36 * s, z]), part(cyl(0.11 * s, 0.13 * s, 0.05 * s, 10), '#3a3634', [x, y - 0.17 * s, z]), part(cone(0.14 * s, 0.1 * s, 10), '#3a3634', [x, y + 0.19 * s, z]));
  for (let i = 0; i < 4; i++) L.push(part(cyl(0.01, 0.01, 0.32 * s, 4), '#3a3634', [x + cos(i * 1.57) * 0.11 * s, y, z + sin(i * 1.57) * 0.11 * s]));
  G.push(part(sph(0.085 * s, 12, 10), '#ffb54a', [x, y, z], u, [1, 1.25, 1]));
}
/** Đường ray theo các điểm P, khoảng hai ray 0,62 m. */
function rails(L, P, y) {
  const cv = new T3.CatmullRomCurve3(P.map((q) => new T3.Vector3(q[0], 0, q[1]))),
    n = Math.floor(cv.getLength() / 0.55),
    A = [[], []];
  for (let i = 0; i <= n; i++) {
    const c = cv.getPointAt(i / n),
      d = cv.getTangentAt(i / n),
      h = y(c.x, c.z);
    L.push(part(box(1.1, 0.07, 0.18, 0.02), i % 3 ? '#6a4c30' : '#5a3f28', [c.x, h + 0.035, c.z], [0, Math.atan2(d.x, d.z) + sin(i * 5) * 0.06, 0], u, WD));
    for (const s of [0, 1]) A[s].push([c.x + d.z * (s ? 0.31 : -0.31), y(c.x, c.z) + 0.11, c.z - d.x * (s ? 0.31 : -0.31)]);
  }
  for (const a of A) L.push(part(limbTube(a, 0.028, 0.028, n * 2, 5), '#8a8f94', u, u, u, CLS.gloss));
}
/** Xe goòng chở quặng k. */
function cart(L, x, z, a, k, y = 0) {
  const r = rng(x * 10 + 50),
    R = (X, Z) => [x + X * cos(a) + Z * sin(a), z - X * sin(a) + Z * cos(a)],
    add = (g, c, X, Y, Z, rot = [0, 0, 0], cls) => {
      const [wx, wz] = R(X, Z);
      L.push(part(g, c, [wx, y + Y, wz], [rot[0], rot[1] + a, rot[2]], u, cls));
    };
  add(box(0.86, 0.52, 1.25, 0.05), '#5c6066', 0, 0.56, 0, u, CLS.gloss);
  for (const s of [-1, 1]) {
    add(box(0.06, 0.1, 1.34, 0.02), '#3d4146', s * 0.42, 0.82, 0);
    add(box(0.9, 0.1, 0.06, 0.02), '#3d4146', 0, 0.82, s * 0.64);
    for (const t of [-0.4, 0.4]) add(cyl(0.17, 0.17, 0.07, 18).rotateZ(PI / 2), '#33363a', s * 0.34, 0.24, t);
  }
  const O = ORES[k].c;
  for (let i = 0; i < 16; i++) add(rock(0.13 + r() * 0.08, i % 5, 1), i % 3 ? O[0] : O[1], (r() - 0.5) * 0.6, 0.84 + r() * 0.14, (r() - 0.5) * 0.95, [i, i, 0], CLS.gloss);
}
/** Voi ma mút ngủ trong khối băng. */
function mammoth(L, x, z) {
  const c = '#5a3d2a',
    c2 = '#4a3020',
    at = [x, 0.05, z];
  L.push(
    part(blob([[[0, 1.75, 0], [0.95, 1.0, 1.4], c], [[0, 2.35, 0.95], [0.72, 0.78, 0.72], c], [[0, 2.0, 1.45], [0.5, 0.6, 0.4], c], [[0, 2.95, 0.95], [0.42, 0.42, 0.4], c2], [[0, 2.3, -0.3], [0.8, 0.6, 1], c2]], { k: 0.45, res: 40 }), null, at, [0, 0.5, 0]),
  );
  const R = (X, Z) => [x + X * cos(0.5) + Z * sin(0.5), z - X * sin(0.5) + Z * cos(0.5)],
    P = (X, Y, Z) => {
      const [a, b] = R(X, Z);
      return [a, Y, b];
    };
  for (const [X, Z] of [[-0.55, 0.85], [0.55, 0.85], [-0.55, -0.85], [0.55, -0.85]]) L.push(part(limbTube([P(X, 1.6, Z), P(X * 1.05, 0.8, Z), P(X * 1.05, 0.05, Z)], 0.36, 0.29, 8, 12), c));
  L.push(part(limbTube([P(0, 1.9, 1.7), P(0, 1.2, 2.05), P(0.05, 0.55, 2.0), P(0.1, 0.4, 2.35)], 0.22, 0.09, 14, 10), c));
  for (const s of [-1, 1]) {
    L.push(part(limbTube([P(s * 0.28, 1.65, 1.6), P(s * 0.6, 1.1, 2.2), P(s * 0.7, 1.15, 2.95), P(s * 0.32, 1.75, 3.15)], 0.1, 0.03, 18, 9), '#f4ecd8', u, u, u, CLS.gloss));
    L.push(part(sph(0.34, 14, 10), c2, P(s * 0.72, 2.35, 0.95), [0, 0.5, 0], [0.35, 1, 0.9]), part(sph(0.05, 10, 8), '#1c1410', P(s * 0.42, 2.45, 1.52)));
  }
}

/* ---------- lòng hang ---------- */
const K = 2.2;
/** Tạo một hầm mỏ từ mục M trong MINES. Các khóa trả về giống HANG trong cave.js, main.js dùng chung. */
export function makeMine(M) {
  const D = KINDS[M.k],
    CA = M.a + PI,
    CC = { x: M.x - sin(CA) * DZ, z: M.z - cos(CA) * DZ },
    solids = [],
    LAKE = D.lake ? { x: D.lake.x, z: D.lake.z, r: D.lake.r, lava: D.lake.k == 'lava' } : { x: 999, z: 999, r: 0 },
    r = rng(M.k.length * 131 + M.k.charCodeAt(1));
  if (D.lake) solids.push([LAKE.x, LAKE.z, LAKE.r + 0.1]);
  const field = (x, y, z) => {
    let d = 1e3;
    for (const [c, q] of D.p) {
      const X = x - c[0],
        Y = y - c[1],
        Z = z - c[2],
        a = sqrt((X / q[0]) ** 2 + (Y / q[1]) ** 2 + (Z / q[2]) ** 2),
        b = sqrt((X / q[0] ** 2) ** 2 + (Y / q[1] ** 2) ** 2 + (Z / q[2] ** 2) ** 2) || 1e-6,
        e = (a * (a - 1)) / b,
        h = max(K - abs(d - e), 0) / K;
      d = min(d, e) - h * h * K * 0.25;
    }
    return d;
  };
  const wayD = (x, z) => {
    let b = 99;
    for (const P of D.way)
      for (let i = 0; i + 1 < P.length; i++) {
        const [x0, z0] = P[i],
          [x1, z1] = P[i + 1],
          t = max(0, min(1, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2)));
        b = min(b, hypot(x - lerp(x0, x1, t), z - lerp(z0, z1, t)));
      }
    return b;
  };
  // mỏ quặng rải sát vách, không chắn lối đi
  const NODES = [],
    far = (x, z, q) => NODES.every((n) => hypot(n.x - x, n.z - z) > q);
  const spot = (q, lo = -1.55, hi = -0.85) => {
    for (let t = 0; t < 3000; t++) {
      const x = -20 + r() * 40,
        z = -25 + r() * 35,
        f = field(x, 0.6, z);
      if (f > hi || f < lo || z > 9 || wayD(x, z) < 1.35 || hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1 || !far(x, z, q)) continue;
      return [x, z];
    }
    return null;
  };
  [...D.ore, 'ruong'].forEach((k) => {
    const s = spot(k == 'ruong' ? 2.4 : 2.1) || spot(1.4, -2.6, -0.7);
    if (s) NODES.push({ id: NODES.length, k, x: s[0], z: s[1], on: true, solid: k == 'nam' ? 0 : k == 'ruong' ? 0.5 : 0.62, o: null, hit: 0, w: 0 });
  });
  function bump(x, z, rr) {
    const off = (a, b, q) => {
      const d = hypot(x - a, z - b);
      if (d >= q + rr || d < 0.001) return;
      x = a + ((x - a) / d) * (q + rr);
      z = b + ((z - b) / d) * (q + rr);
    };
    for (const q of solids) off(...q);
    for (const n of NODES) if (n.solid && n.on) off(n.x, n.z, n.solid);
    if (z > DZ - 1.5) return [max(-1.3, min(1.3, x)), z];
    for (let i = 0; i < 4; i++) {
      const d = field(x, 0.6, z) + 0.45 + rr;
      if (d <= 0) break;
      const e = 0.15,
        gx = field(x + e, 0.6, z) - field(x - e, 0.6, z),
        gz = field(x, 0.6, z + e) - field(x, 0.6, z - e),
        l = hypot(gx, gz) || 1;
      x -= (gx / l) * d;
      z -= (gz / l) * d;
    }
    return [x, z];
  }
  function build() {
    const g = new T3.Group(),
      L = [],
      S = [],
      G = [],
      GL = [], // đèn lồng: vật liệu glow
      [c1, c2, c3] = D.c.map(C),
      WM = D.ice ? iceM : wallM;
    const shell = blob(
      D.p.map(([c, q]) => [c, q, D.c[0]]),
      {
        k: K,
        res: 70,
        post: (c, x, y, z) => {
          const n = fbm3(x * 0.35, y * 0.5, z * 0.35, 3) * 0.5 + 0.5;
          c.copy(c1)
            .lerp(c2, sm(0.35, 0.75, n))
            .lerp(c3, sm(0.58, 0.8, fbm3(x * (D.ice ? 0.5 : 0.9), y * (D.drip ? 5 : 2.6), z * (D.ice ? 0.5 : 0.9), 2) * 0.5 + 0.5) * 0.65);
        },
      },
    );
    rough(shell, (x, y, z) => (fbm3(x * 0.55 + 5, y * 0.55, z * 0.55, 3) * 0.75 + abs(fbm3(x * 1.4, y * 1.4, z * 1.4 + 9, 2)) * 0.35) * sm(DZ + 1, DZ - 5, z) * (D.ice ? 0.7 : 1));
    const p = shell.attributes.position,
      I = shell.index.array,
      J = [];
    for (let i = 0; i < I.length; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]];
      if (max(...t.map((q) => p.getY(q))) < -0.7 || min(...t.map((q) => p.getZ(q))) > DZ + 0.9) continue;
      J.push(t[0], t[2], t[1]);
    }
    shell.setIndex(J);
    shell.computeVertexNormals();
    S.push(part(triUV(shell.toNonIndexed()), null, u, u, u, ST));
    // nền
    const N = 0.625,
      fp = [],
      fc = [],
      col = C(0),
      [f1, f2, f3] = D.f.map(C),
      black = C('#000000'),
      ground = (x, z) => fbm3(x * 0.6, 3, z * 0.6, 2) * 0.05 - 0.02 - sm(LAKE.r + 0.5, LAKE.r - 1.2, hypot(x - LAKE.x, z - LAKE.z)) * 0.9;
    for (let x = -21; x < 21; x += N)
      for (let z = -27; z < DZ + 4; z += N) {
        if (field(x + N / 2, 0.4, z + N / 2) > 1.3 && !(z > DZ - 3 && abs(x) < 3)) continue;
        for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
          const X = x + a * N,
            Z = z + b * N;
          col
            .copy(f1)
            .lerp(f2, fbm3(X * 0.8, 1, Z * 0.8, 3) * 0.5 + 0.5)
            .lerp(f3, sm(1.7, 0.5, wayD(X, Z)) * 0.6)
            .lerp(black, Z > DZ - 2 ? sm(1.6, 2.6, abs(X)) : sm(0.1, 0.95, field(X, 0.4, Z)));
          fp.push(X, ground(X, Z), Z);
          fc.push(col.r, col.g, col.b);
        }
      }
    const fl = new T3.BufferGeometry();
    fl.setAttribute('position', new T3.Float32BufferAttribute(fp, 3));
    fl.setAttribute('color', new T3.Float32BufferAttribute(fc, 3));
    fl.computeVertexNormals();
    L.push(part(triUV(fl), null, u, u, u, ST));
    // nhũ đá, gai băng trên trần; măng đá dưới nền
    const many = D.drip ? 190 : D.ice ? 150 : 60;
    for (let i = 0; i < many; i++) {
      const x = -17 + r() * 34,
        z = -23 + r() * 35,
        f = field(x, 1, z),
        a = r(),
        b = r();
      if (f > -1) continue;
      const h = (0.5 + a * 1.6 * min(1, -f / 3)) * (D.drip ? 1.5 : 1);
      let y = 1;
      while (y < 11 && field(x, y, z) < -0.1) y += 0.2;
      S.push(part(cone((0.1 + h * 0.12) * (D.ice ? 0.75 : 1), h, 7, 3), D.c[i % 3], [x, y - h / 2 + 0.35, z], [PI, b * 6, 0], u, D.ice ? CLS.gloss : ST));
    }
    for (let i = 0, t = 0; i < (D.drip ? 16 : 8) && t < 400; t++) {
      const x = -17 + r() * 34,
        z = -22 + r() * 30,
        f = field(x, 0.6, z),
        h = 0.7 + r() * (D.drip ? 2.2 : 1.2);
      if (f > -0.7 || f < -3 || wayD(x, z) < 1.5 || hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.7 || !far(x, z, 1.5)) continue;
      i++;
      S.push(part(cone(0.22 + h * 0.15, h, 9, 4), D.c[(i + 1) % 3], [x, h / 2 - 0.08, z], [0, h * 3, 0], u, D.ice ? CLS.gloss : ST), part(cone(0.15 + h * 0.08, h * 0.45, 8), D.c[i % 3], [x + 0.36, h * 0.2 - 0.06, z + 0.2], u, u, ST));
      solids.push([x, z, 0.24 + h * 0.12]);
    }
    // cột đá nối trần với nền ở động thạch nhũ
    if (D.drip)
      for (const [x, z, w] of [[5.2, 1.4, 0.62], [-1.4, -10.4, 0.5], [8, -6.6, 0.45], [-8.6, -8.4, 0.55], [5.8, -13.4, 0.42]]) {
        let y = 1;
        while (y < 11 && field(x, y, z) < 0) y += 0.2;
        S.push(
          part(
            warp(new T3.CylinderGeometry(1, 1, y + 0.6, 20, 18, true), (v) => {
              const t = v.y / (y + 0.6) + 0.5,
                a = Math.atan2(v.z, v.x),
                q = w * (0.75 + 1.1 * Math.pow(abs(t * 2 - 1), 3) + 0.14 * cos(a * 6 + t * 3) + 0.12 * sin(t * 26));
              v.x = cos(a) * q;
              v.z = sin(a) * q;
            }),
            D.c[2],
            [x, y / 2, z],
            u,
            u,
            ST,
          ),
        );
        solids.push([x, z, w + 0.35]);
      }
    for (let i = 0; i < 46; i++) {
      const x = -18 + r() * 36,
        z = -23 + r() * 36,
        f = field(x, 0.5, z),
        s = 0.12 + r() * 0.24;
      if (f > -0.4 || f < -1.8) continue;
      L.push(part(rock(s, i % 5, 1), D.c[i % 3], [x, 0, z], [i, i * 2, 0], [1.2, 0.7, 1], ST));
    }
    // mạch vàng chạy trên vách
    if (D.vein)
      for (let i = 0; i < 260; i++) {
        const a = r() * 6.28,
          c = D.p[1 + (i % (D.p.length - 1))],
          y = 0.4 + r() * 2.8;
        let q = 0;
        while (q < 12 && field(c[0][0] + cos(a) * q, y, c[0][2] + sin(a) * q) < -0.05) q += 0.15;
        if (q > 11 || c[0][2] + sin(a) * q > 11) continue;
        G.push(part(new T3.OctahedronGeometry(0.025 + r() * 0.04), D.vein[i % 2], [c[0][0] + cos(a) * q, y, c[0][2] + sin(a) * q], [i, i, 0], [1, 1.6, 1]));
      }
    for (const [x, z, a] of D.frame || []) {
      frame(S, x, z, a); // S có khoét lỗ khi che nhân vật
      lantern(L, GL, x + cos(a) * 0.9, 2.2, z - sin(a) * 0.9);
      for (const s of [-1.75, 1.75]) solids.push([x + cos(a) * s, z - sin(a) * s, 0.16]);
    }
    if (D.rail) {
      rails(L, D.way[0], () => 0);
      const W = D.way[0],
        [x, z] = W[W.length - 2];
      cart(L, x * 0.9, z - 0.2, Math.atan2(W[W.length - 1][0] - x, W[W.length - 1][1] - z), D.ore[0]);
      solids.push([x * 0.9, z - 0.2, 0.75]);
      // thùng, cuốc bỏ quên, đống gỗ chống
      const s = spot(1.6);
      if (s) {
        L.push(part(cyl(0.36, 0.32, 0.85, 14), '#8a5d39', [s[0], 0.42, s[1]], u, u, WD), part(torus(0.37, 0.02, 6, 18), '#4a4e52', [s[0], 0.62, s[1]], [PI / 2, 0, 0]), part(torus(0.36, 0.02, 6, 18), '#4a4e52', [s[0], 0.2, s[1]], [PI / 2, 0, 0]));
        L.push(part(cyl(0.03, 0.035, 1.2, 8), '#8a6a44', [s[0] + 0.5, 0.5, s[1]], [0, 0, 0.4], u, WD), part(limbTube([[s[0] + 0.02, 0.92, s[1]], [s[0] + 0.28, 1.06, s[1]], [s[0] + 0.56, 0.98, s[1]]], 0.035, 0.035, 8, 6), '#7d848c', u, u, u, CLS.gloss));
        solids.push([s[0], s[1], 0.45]);
      }
    }
    if (D.ice) {
      mammoth(L, 1.4, -20);
      const b = new T3.Mesh(warp(new T3.IcosahedronGeometry(2.75, 2), (v) => { const n = 1 + (fbm3(v.x, v.y, v.z, 2) - 0.5) * 0.25; v.x *= 0.92 * n; v.y = max(-1.75, v.y * 0.9 * n); v.z *= 1.1 * n; }), clearIce);
      b.geometry.computeVertexNormals();
      b.position.set(1.6, 1.7, -19.6);
      b.renderOrder = 3;
      g.add(b);
      solids.push([1.5, -19.8, 2.7]);
      for (const [x, z, n, h] of [[-7.4, -2, 7, 1.9], [7.6, 0.6, 7, 1.7], [-13.6, -13, 8, 2.1], [14.6, -12.6, 8, 2.2]]) {
        const q = cluster(n, h, ['#8fd4f2', '#b8e8fa', '#f0fbff'], r);
        for (const e of q) G.push({ ...e, p: [e.p[0] + x, e.p[1], e.p[2] + z] });
        solids.push([x, z, 0.7]);
      }
    }
    if (M.k == 'dungnham')
      for (let i = 0; i < 170; i++) {
        // khe nứt đỏ rực trên vách
        const a = r() * 6.28,
          c = D.p[1 + (i % (D.p.length - 1))],
          y = 0.2 + r() * 3.2;
        let q = 0;
        while (q < 12 && field(c[0][0] + cos(a) * q, y, c[0][2] + sin(a) * q) < -0.02) q += 0.15;
        if (q > 11 || c[0][2] + sin(a) * q > 11) continue;
        G.push(part(new T3.OctahedronGeometry(0.035 + r() * 0.05), i % 3 ? '#ff5a14' : '#ffa030', [c[0][0] + cos(a) * q, y, c[0][2] + sin(a) * q], [i, i, i], [0.5, 3.2, 0.5]));
      }
    if (D.drip)
      for (let i = 0; i < 150; i++) {
        const x = -17 + r() * 34,
          z = -22 + r() * 34,
          f = field(x, 0.4, z);
        if (f > -0.35 || f < -1.5 || hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.3) continue;
        mushroom(L, G, x, 0, z, 0.35 + r() * 0.45, r, ['#2fc7a4', '#f0a03c', '#b07ae8'][i % 3]);
      }
    g.add(mk(L, vm, false), mk(S, WM, false));
    if (G.length) g.add(mk(G, crystalM, false));
    if (GL.length) g.add(mk(GL, glow, false));
    // hồ nước ngầm hoặc hồ dung nham, viền đá
    let water = null;
    if (D.lake) {
      const q = new T3.CircleGeometry(LAKE.r + 0.5, 40).rotateX(-PI / 2),
        n = q.attributes.position.count;
      if (LAKE.lava) {
        q.setAttribute('aE', new T3.Float32BufferAttribute(new Float32Array(n), 1));
        const uv = q.attributes.uv;
        for (let i = 0; i < n; i++) uv.setXY(i, q.attributes.position.getX(i), q.attributes.position.getZ(i));
        const e = puffs({ n: 26, r: LAKE.r * 0.8, v: [0.1, 1.1, 0], life: 4, s0: 0.1, s1: 0.04, c0: '#ff9a3a', c1: '#ff5a10', a: 1, add: 1, sw: 0.8, seed: 7 });
        e.position.set(LAKE.x, 0, LAKE.z);
        g.add(e);
      }
      water = new T3.Mesh(q, LAKE.lava ? lavaM : waterM);
      water.position.set(LAKE.x, -0.1, LAKE.z);
      g.add(water);
      const E = [];
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * PI * 2,
          d = LAKE.r + 0.15 + r() * 0.3;
        E.push(part(rock(0.2 + r() * 0.22, i % 5, 1), D.c[i % 3], [LAKE.x + cos(a) * d, 0, LAKE.z + sin(a) * d], [i, i * 2, 0], [1.2, 0.7, 1], ST));
      }
      g.add(mk(E, vm, false));
    }
    const day = new T3.Mesh(new T3.PlaneGeometry(6, 6), new T3.MeshBasicMaterial({ color: '#dcebf5', fog: false })),
      dark = new T3.Mesh(new T3.SphereGeometry(62, 24, 16), new T3.MeshBasicMaterial({ color: D.fog, side: T3.BackSide, fog: false }));
    dark.material.color.multiplyScalar(0.5);
    day.position.set(0, 1.6, DZ + 2.6);
    day.rotation.y = PI;
    dark.position.z = -5;
    g.add(day, dark);
    for (const n of NODES) {
      if (ORES[n.k]) {
        n.o = new T3.Group();
        const q = mk(oreGeo(n.k), vm, false);
        q.scale.setScalar(0.6 + (n.id % 4) * 0.05);
        n.o.add(q);
      } else n.o = nodeMesh(n, r);
      n.o.position.set(n.x, 0, n.z);
      n.o.rotation.y = n.k == 'ruong' ? Math.atan2(-n.x, -n.z) : r() * 6;
      g.add(n.o);
    }
    const bats = [...Array(D.ice ? 0 : 4)].map((_, i) => {
      const b = bat();
      b.ph = i * 1.9;
      g.add(b.g);
      return b;
    });
    g.position.set(CC.x, CY, CC.z);
    g.rotation.y = CA;
    const hall = D.p[2][0];
    return {
      g,
      step(dt, t) {
        if (LAKE.lava) lavaM.uniforms.uT.value = t;
        else if (water) {
          waterM.emissiveIntensity = 0.32 + sin(t * 0.9) * 0.06;
          water.position.y = -0.1 + sin(t * 1.1) * 0.012;
        }
        for (const n of NODES) {
          n.w = max(0, n.w - dt * 4);
          n.o.visible = n.on;
          n.o.position.x = n.x + sin(t * 70) * 0.04 * n.w;
        }
        bats.forEach((b, i) => {
          const a = t * (0.5 + i * 0.05) + b.ph,
            q = 2 + (i % 3) * 0.8,
            k = sin(t * 15 + i) * 0.85;
          b.g.position.set(hall[0] + sin(a) * q, 3.2 + sin(t * 1.4 + i * 2) * 0.4, hall[2] + cos(a) * q);
          b.g.rotation.y = a + PI / 2;
          b.l.rotation.z = k;
          b.r.rotation.z = -k;
        });
      },
    };
  }
  return { key: M.k, name: M.n, mouth: M, CA, CC, LAKE, NODES, field, bump, build, lamp: D.lamp, fog: D.fog, sky: D.sky, gnd: D.gnd, amb: D.amb, coin: D.coin, gift: D.gift, acc: D.acc };
}

/* ---------- cửa mỏ ngoài trời ---------- */
/** Dựng trong nhóm g (gốc ở cửa, mặt hướng +z); gy(x, z): độ cao mặt đất so với gốc. */
export function mineMouth(g, M, gy) {
  const D = KINDS[M.k],
    r = rng(M.k.charCodeAt(0) * 7 + M.k.length),
    L = [],
    G = [],
    GL = [],
    [c1, c2, c3] = D.c.map(C),
    grass = C({ dongcu: '#6f8f42', thachnhu: '#6f9a4a', vang: '#d99a62', bang: '#f2f8fc', dungnham: '#2a2224' }[M.k]),
    ro = blob(
      [
        [[-2.4, 1.2, 0], [1.35, 2.4, 1.8], D.c[0]],
        [[2.4, 1.2, -0.1], [1.4, 2.3, 1.8], D.c[0]],
        [[0, 3.55, -0.6], [3.2, 1.2, 1.9], D.c[0]],
        [[-0.4, 1.6, -3.6], [4.6, 4, 2.8], D.c[0]],
        [[-4, 0.5, -1.7], [1.8, 1.7, 2], D.c[0]],
        [[4.1, 0.4, -1.8], [1.7, 1.6, 1.9], D.c[0]],
      ],
      {
        k: 0.6,
        res: 50,
        post: (c, x, y, z, n) => {
          c.copy(c1)
            .lerp(c2, fbm3(x * 0.8, y * 0.9, z * 0.8, 3) * 0.5 + 0.5)
            .lerp(c3, sm(0.6, 0.85, fbm3(x * 0.7, y * 2.4, z * 0.7, 2) * 0.5 + 0.5) * 0.6)
            .lerp(grass, sm(0.5, 0.85, n.y + fbm3(x * 1.3, 2, z * 1.3, 2) * 0.25));
        },
      },
    );
  rough(ro, (x, y, z) => fbm3(x * 0.9, y * 0.9, z * 0.9 + 4, 3) * 0.36);
  ro.computeVertexNormals();
  g.add(mk([part(triUV(ro.toNonIndexed()), null, u, u, u, ST)], D.ice ? iceM : wallM));
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    gr = x.createRadialGradient(64, 96, 4, 64, 70, 72);
  gr.addColorStop(0, D.acc);
  gr.addColorStop(0.5, '#' + C(D.fog).lerp(C(D.acc), 0.14).getHexString());
  gr.addColorStop(1, '#' + C(D.fog).getHexString());
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  const tx = new T3.CanvasTexture(c);
  tx.colorSpace = T3.SRGBColorSpace;
  const dark = new T3.Mesh(new T3.PlaneGeometry(3.6, 3.6), new T3.MeshBasicMaterial({ map: tx }));
  dark.position.set(0, 1.5, -0.6);
  g.add(dark);
  if (D.ice) {
    for (let i = 0; i < 13; i++) {
      const t = (i / 12) * 2 - 1,
        h = 0.4 + r() * 0.8;
      G.push(part(cone(0.1, h, 6), '#cdeefc', [t * 1.5, 2.95 - abs(t) * 0.25 - h / 2, 1], [PI, 0, 0]));
    }
    for (const [X, Z, n, h] of [[-2.1, 1.9, 6, 1.3], [2.4, 1.8, 7, 1.6]]) for (const e of cluster(n, h, ['#8fd4f2', '#b8e8fa', '#f0fbff'], r)) G.push({ ...e, p: [e.p[0] + X, e.p[1] + gy(X, Z), e.p[2] + Z] });
  } else if (M.k == 'thachnhu') {
    for (let i = 0; i < 15; i++) {
      const t = (i / 14) * 2 - 1,
        h = 0.35 + r() * 0.9;
      L.push(part(cone(0.13, h, 7), D.c[i % 3], [t * 1.6, 3 - abs(t) * 0.3 - h / 2, 1], [PI, 0, 0], u, ST));
    }
    for (let i = 0; i < 16; i++) L.push(part(limbTube([[(i / 15) * 4.6 - 2.3, 3.9, 1.2], [(i / 15) * 4.6 - 2.3 + sin(i) * 0.2, 3.1, 1.75], [(i / 15) * 4.6 - 2.3, 2.6 - r() * 1.1, 1.7]], 0.03, 0.015, 8, 5), i % 2 ? '#5c8a3a' : '#6f9a4a', u, u, u, CLS.leaf));
  } else {
    frame(L, 0, 1.25, 0, 1.7, 2.75);
    frame(L, 0, 0.1, 0, 1.7, 2.75);
    for (let i = 0; i < 6; i++) L.push(part(box(0.55, 0.07, 1.5, 0.02), ['#7c5230', '#6a4426', '#8a5d39'][i % 3], [-1.5 + i * 0.6, 2.93, 0.75], [0, sin(i) * 0.05, 0], u, WD));
  }
  if (M.k == 'dungnham') for (let i = 0; i < 26; i++) G.push(part(new T3.OctahedronGeometry(0.1), i % 3 ? '#ff5a14' : '#ffa030', [(r() - 0.5) * 7, gy(0, 1.6) + 0.05 + r() * 2.2, 1.4 - r() * 0.9 - max(0, r() - 0.5) * 2], [i, i, i], [0.5, 3, 0.5]));
  if (D.rail) {
    rails(L, [[0, -0.4], [0.1, 3], [0.9, 6.5]], (X, Z) => gy(X, Z) + 0.03);
    cart(L, 0.8, 5.6, 0.25, D.ore[0], gy(0.8, 5.6));
  }
  lantern(L, GL, -1.35, 2.25, 1.45, 1.2);
  lantern(L, GL, 1.35, 2.25, 1.45, 1.2);
  // đống quặng và biển gỗ
  const O = ORES[D.ore[0]].c;
  for (let i = 0; i < 14; i++) L.push(part(rock(0.16 + r() * 0.14, i % 5, 1), i % 4 ? D.c[i % 3] : O[0], [3.5 + (r() - 0.5) * 1.3, gy(3.5, 2.6) + 0.1 + r() * 0.2, 2.7 + (r() - 0.5) * 1.1], [i, i, 0], u, ST));
  const sx = -3.6,
    sz = 3,
    y = gy(sx, sz),
    a = -0.3,
    w = 1.2 + M.n.length * 0.075;
  for (const s of [-1, 1]) L.push(part(cyl(0.06, 0.07, 1.9, 8), '#7c4a28', [sx + s * w * 0.38 * cos(a), y + 0.6, sz - s * w * 0.38 * sin(a)], u, u, WD));
  L.push(part(box(w, 0.55, 0.06, 0.02), '#8a5530', [sx + sin(a) * 0.06, y + 1.25, sz + cos(a) * 0.06], [0, a, 0], u, WD));
  const pl = plaque(M.n.toUpperCase(), w - 0.06, 0.5, '#6b4226', '#f6e2b0');
  pl.position.set(sx + sin(a) * 0.1, y + 1.25, sz + cos(a) * 0.1);
  pl.rotation.y = a;
  g.add(pl, mk(L), mk(GL, glow, false));
  if (G.length) g.add(mk(G, crystalM, false));
}
