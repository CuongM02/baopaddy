// Địa hình lớn của Baopaddy: 10 vùng đất, sông, hồ, núi tuyết, đường mòn.
// Toạ độ: +x là đông, -z là bắc. Bản đồ từ -HALF đến HALF (mét). Vườn nhà ở giữa.
import { T3, PI, sin, cos, hypot, min, max, floor, abs, clamp, lerp, sm, rng, C } from './kit.js';
import { U, std } from './materials.js';
import { VILLAGES, vInit, vTerrain, vDraw, pondAt } from './vplan.js';
export { VILLAGES, villageAt, villageNear, villageCol, pondAt } from './vplan.js';

/** Tỉ lệ giãn bố cục so với bản đồ 480 m đầu tiên: tâm vùng, hồ, sông, đường mòn nhân SC; vườn nhà giữ nguyên. */
export const SC = 1.5;
export const HALF = 360,
  N = 2 * HALF + 1, // lưới độ cao 1 m
  WL = -0.6, // mực nước chung của hồ, sông, đầm
  EDGE = 333; // đi xa hơn là vách núi
export const T = 1.3; // cạnh một ô đất (mét)
export const tk = (x, z) => floor(x / T + 0.5) + ',' + floor(z / T + 0.5);
export const POND = [14.5, 7],
  PR = 5,
  FIRE = [-12, 8],
  HOUSE = [-8, -12],
  SHOP = [1.5, -11],
  BARN = [11, -11];

// ---------- nhiễu 2D nhanh (bảng hoán vị cố định) ----------
const PERM = new Uint8Array(512);
{
  const r = rng(2024),
    p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
const g2 = (i, j) => PERM[(PERM[i & 255] + j) & 255] / 255;
export function vn(x, z) {
  const i = floor(x),
    j = floor(z),
    fx = x - i,
    fz = z - j,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz),
    a = g2(i, j),
    b = g2(i + 1, j),
    c = g2(i, j + 1),
    d = g2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, z, o = 4) => {
  let s = 0,
    a = 0.5,
    t = 0;
  for (let i = 0; i < o; i++) {
    s += a * vn(x, z);
    t += a;
    x = x * 2.03 + 17.1;
    z = z * 2.03 + 5.3;
    a *= 0.5;
  }
  return s / t;
};
const ridge = (x, z, o = 5) => {
  let s = 0,
    a = 0.5,
    t = 0;
  for (let i = 0; i < o; i++) {
    const n = 1 - abs(2 * vn(x, z) - 1);
    s += a * n * n;
    t += a;
    x = x * 2.1 + 3.7;
    z = z * 2.1 + 9.2;
    a *= 0.5;
  }
  return s / t;
};

// ---------- các vùng ----------
// map: màu trên bản đồ; g: màu nền đất; gr: phần cỏ đổi màu theo mùa; sn: tuyết mùa đông phủ được
export const BIOMES = [
  { k: 'home', n: 'Vườn nhà', map: '#93c25c', g: '#6f8f3a', gr: 1, sn: 1 },
  { k: 'meadow', n: 'Đồng Hoa', map: '#b4d86e', g: '#7ea548', gr: 1, sn: 1 },
  { k: 'maple', n: 'Rừng Phong Đỏ', map: '#de6a2c', g: '#b4521e', gr: 0.12, sn: 1 },
  { k: 'pine', n: 'Rừng Thông', map: '#3f6e3c', g: '#56613a', gr: 0.45, sn: 1 },
  { k: 'snow', n: 'Núi Tuyết', map: '#eef3f8', g: '#e9eef4', gr: 0, sn: 1 },
  { k: 'bamboo', n: 'Rừng Tre', map: '#86ba4c', g: '#76a03c', gr: 0.7, sn: 1 },
  { k: 'lake', n: 'Hồ Gương', map: '#e8d79c', g: '#7c9f45', gr: 0.85, sn: 1 },
  { k: 'swamp', n: 'Đầm Lầy', map: '#66763f', g: '#5a572f', gr: 0.25, sn: 0.6 },
  { k: 'rice', n: 'Ruộng Bậc Thang', map: '#d2cc52', g: '#6f9a3a', gr: 0.9, sn: 1 },
  { k: 'desert', n: 'Đồi Cát', map: '#e6b672', g: '#e0b878', gr: 0, sn: 0.15 },
];
export const B = Object.fromEntries(BIOMES.map((b, i) => [b.k, i]));
const NB = BIOMES.length;
// Tâm các vùng [vùng, x, z]. Một vùng có thể có nhiều tâm.
const SEEDS = [
  [1, -65, -55],
  [1, 60, -45],
  [1, -150, -130],
  [1, 55, 75],
  [2, -130, 0],
  [2, -95, 45],
  [2, -175, -55],
  [3, 0, -120],
  [3, -60, -150],
  [3, 60, -140],
  [4, 0, -212],
  [4, -115, -210],
  [4, 110, -210],
  [4, -210, -200],
  [4, 205, -200],
  [5, 140, -110],
  [5, 195, -65],
  [6, 140, 20],
  [6, 195, 45],
  [7, 130, 140],
  [7, 185, 185],
  [7, 80, 175],
  [8, 0, 135],
  [8, -45, 195],
  [8, 45, 200],
  [9, -130, 140],
  [9, -195, 110],
  [9, -170, 200],
].map(([b, x, z]) => [b, x * SC, z * SC]);
// Nơi đặt tên vùng trên bản đồ
export const LABELS = [
  [1, -65, -55],
  [2, -130, 10],
  [3, 0, -125],
  [4, 0, -205],
  [5, 150, -110],
  [6, 150, 25],
  [7, 140, 150],
  [8, 0, 150],
  [9, -140, 145],
].map(([b, x, z]) => [b, x * SC, z * SC]);
/** Hồ [x, z, bán kính]: hồ lớn nở to vừa phải (1,3 lần) để bờ không quá xa nhau. */
export const LAKES = [
  [140, 20, 46],
  [192, 50, 32],
  [102, 8, 22],
].map(([x, z, r]) => [x * SC, z * SC, r * 1.3]);
export const RIVER = [
  [38, -178],
  [52, -150],
  [72, -118],
  [85, -78],
  [104, -40],
  [122, -12],
  [135, 8],
].map(([x, z]) => [x * SC, z * SC]);
export const FORD = RIVER[3]; // chỗ lội qua sông bằng đá kê

const W = new Float32Array(NB);
function weights(x, z) {
  // ranh giới vùng uốn lượn theo nhiễu; nhiễu giãn theo SC để hình các vùng giữ như bản đồ cũ
  const ux = x / SC,
    uz = z / SC,
    wx = x + (fbm(ux * 0.008, uz * 0.008, 3) - 0.5) * 70 * SC,
    wz = z + (fbm(ux * 0.008 + 31, uz * 0.008 + 7, 3) - 0.5) * 70 * SC;
  W.fill(1e9);
  for (const [b, sx, sz] of SEEDS) {
    const d = hypot(wx - sx, wz - sz);
    if (d < W[b]) W[b] = d;
  }
  let m = 1e9,
    t = 0;
  for (let i = 1; i < NB; i++) m = min(m, W[i]);
  for (let i = 1; i < NB; i++) {
    const w = Math.exp(-(W[i] - m) / 12);
    W[i] = w;
    t += w;
  }
  const hm = 1 - sm(30, 52, hypot(x, z));
  W[0] = hm;
  for (let i = 1; i < NB; i++) W[i] = (W[i] / t) * (1 - hm);
  return W;
}
const lakeIn = (x, z) => {
  let L = -1e9;
  for (const [a, b, r] of LAKES) L = max(L, r - hypot(x - a, z - b));
  return L + (fbm(x * 0.04, z * 0.04, 3) - 0.5) * 14;
};
function segD(x, z, P) {
  let d = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      vx = bx - ax,
      vz = bz - az,
      t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    d = min(d, hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
}
const riverD = (x, z) => segD(x, z, RIVER) + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 6;
const stepT = (q, s = 1.35) => {
  const t = q / s;
  return (floor(t) + sm(0.62, 1, t - floor(t))) * s;
};
/** Độ cao riêng của từng vùng, chưa trộn. */
function bh(b, x, z) {
  switch (b) {
    case 0:
      return 0;
    case 1:
      return 0.6 + 3.2 * fbm(x * 0.018, z * 0.018) + 1.2 * fbm(x * 0.06 + 9, z * 0.06);
    case 2:
      return 1 + 6 * fbm(x * 0.022 + 3, z * 0.022);
    case 3:
      return 3 + 9 * fbm(x * 0.02 + 7, z * 0.02) + max(0, -z / SC - 90) * 0.06;
    case 4:
      return 12 + 46 * Math.pow(ridge(x * 0.013, z * 0.013), 1.15);
    case 5:
      return 2 + 7 * fbm(x * 0.03 + 5, z * 0.03);
    case 6:
      return 0.4 + 1.6 * fbm(x * 0.03, z * 0.03);
    case 7:
      return WL + 0.22 + (fbm(x * 0.045, z * 0.045) - 0.5) * 2.4 + (fbm(x * 0.15, z * 0.15) - 0.5) * 0.5;
    case 8:
      return stepT(1.2 + (6 + 12 * fbm(x * 0.016 + 2, z * 0.016)) * sm(60, 150, z / SC + (fbm(x * 0.02, z * 0.02) - 0.5) * 40));
    case 9: {
      const d = 3 * (1 - abs(2 * fbm(x * 0.028 + 4, z * 0.011) - 1)),
        m = fbm(x * 0.017 + 11, z * 0.017 + 3, 3);
      return 1 + d + 11 * sm(0.6, 0.635, m);
    }
  }
  return 0;
}
function rawH(x, z, w, noV) {
  let h = 0;
  for (let i = 0; i < NB; i++) if (w[i] > 0.002) h += w[i] * bh(i, x, z);
  // hồ: khoét lòng hồ, viền cát thoai thoải
  const L = lakeIn(x, z);
  if (L > -16) {
    const bed = L > 0 ? WL - min(4.2, 0.35 + L * 0.2) : WL + 0.18 - L * 0.12,
      k = sm(-16, 0, L);
    h = lerp(h, min(h, bed), k);
  }
  // sông: nông, lội được (nước tới gối)
  const d = riverD(x, z);
  if (d < 13) {
    const bed = WL - 0.5 + max(0, d - 2.4) * 0.22,
      k = (1 - sm(4, 13, d)) * sm(-186, -170, z / SC);
    h = lerp(h, min(h, bed), k);
  }
  const dp = hypot(x - POND[0], z - POND[1]);
  if (dp < PR + 1.2) h -= 1.5 * (1 - sm(PR - 1.6, PR + 0.9, dp));
  // các làng: nền nhà, gò, ao, suối, cầu tàu (vplan.js)
  if (!noV) h = vTerrain(x, z, h);
  // vách núi bao quanh thung lũng
  const e = max(abs(x), abs(z));
  h += sm(196, 238, e / SC) * (24 + 24 * fbm(x * 0.02, z * 0.02));
  return h;
}

// độ cao nền nhà, sân, ruộng trong các làng: lấy theo địa hình gốc ở chỗ đó
vInit((x, z) => rawH(x, z, weights(x, z), true), WL);
// ---------- lưới độ cao + vùng ----------
const HG = new Float32Array(N * N),
  BG = new Uint8Array(N * N),
  SW = new Float32Array(N * N),
  SAND = new Float32Array(N * N);
for (let j = 0; j < N; j++)
  for (let i = 0; i < N; i++) {
    const x = i - HALF,
      z = j - HALF,
      w = weights(x, z),
      k = j * N + i,
      h = rawH(x, z, w);
    HG[k] = h;
    let b = 0,
      bw = w[0] > 0.5 ? 9 : -1;
    for (let q = 1; q < NB; q++) if (w[q] > bw) ((bw = w[q]), (b = q));
    BG[k] = b;
    SW[k] = w[7];
    const near = max(sm(-18, -4, lakeIn(x, z)), 1 - sm(5, 10, riverD(x, z)));
    SAND[k] = near * sm(WL + 2.1, WL + 0.9, h);
  }
const cl = (v) => clamp(v, 0, N - 1.001);
/** Độ cao mặt đất tại (x, z), nội suy từ lưới 1 m. */
export function H(x, z) {
  const fx = cl(x + HALF),
    fz = cl(z + HALF),
    i = floor(fx),
    j = floor(fz),
    u = fx - i,
    v = fz - j,
    k = j * N + i;
  return (HG[k] * (1 - u) + HG[k + 1] * u) * (1 - v) + (HG[k + N] * (1 - u) + HG[k + N + 1] * u) * v;
}
const at = (x, z) => floor(cl(z + HALF + 0.5)) * N + floor(cl(x + HALF + 0.5));
export const biomeAt = (x, z) => BG[at(x, z)];
export const sandAt = (x, z) => SAND[at(x, z)];
export const swampAt = (x, z) => SW[at(x, z)];
export const slopeAt = (x, z) => hypot(H(x + 0.7, z) - H(x - 0.7, z), H(x, z + 0.7) - H(x, z - 0.7)) / 1.4;
export const depthAt = (x, z) => WL - H(x, z);

// ---------- mặt nạ đất trống: lối đi trong vườn (70 m) và đường mòn khắp thung lũng ----------
const mask = document.createElement('canvas');
mask.width = mask.height = 1024;
{
  const g = mask.getContext('2d', { willReadFrequently: true }),
    S = 1024 / 70,
    X = (v) => (v + 35) * S;
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 1024);
  g.filter = 'blur(7px)';
  g.strokeStyle = g.fillStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  const pa = (w, ...p) => {
    g.lineWidth = w * S;
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(X(q[0]), X(q[1])) : g.moveTo(X(q[0]), X(q[1]))));
    g.stroke();
  };
  pa(2.2, [-8, -8], [-5, -6], [1, -7.4], [7, -7], [11, -7]);
  pa(1.8, [-5, -6], [-5.5, 0], [-7.5, 5], [-12, 8]);
  pa(1.8, [-7, 4.5], [0, 6.5], [6, 6], [9.5, 7]);
  pa(1.9, [1, 6.5], [2, 14], [-1, 24], [1, 34]);
  pa(1.9, [-2.4, -7.2], [-2, -20], [-2, 34 - 70]);
  pa(1.9, [11, -7], [22, -10], [34, -14]);
  pa(1.8, [-12, 8], [-24, 7], [-35, 6.5]);
  for (const [x, z, r] of [
    [...FIRE, 2.6],
    [HOUSE[0], HOUSE[1] + 3, 3],
    [SHOP[0], SHOP[1] + 2, 2.2],
    [BARN[0], BARN[1] + 3, 3],
  ]) {
    g.beginPath();
    g.arc(X(x), X(z), r * S, 0, 7);
    g.fill();
  }
}
const mtx = mask.getContext('2d').getImageData(0, 0, 1024, 1024).data;
/** Mức đất trống của lối đi trong vườn (0..1). */
export const dirt = (x, z) => {
  const i = floor(((x + 35) / 70) * 1024),
    j = floor(((z + 35) / 70) * 1024);
  return i < 0 || j < 0 || i > 1023 || j > 1023 ? 0 : mtx[(j * 1024 + i) * 4] / 255;
};
/** Đường mòn: điểm ngoài vườn nhà (xa hơn 40 m) giãn theo SC. */
export const TRAILS = [
  [[-2, -30], [3, -60], [-4, -95], [0, -125], [6, -158], [0, -186]],
  [[-4, -95], [-40, -110], [-90, -124], [-145, -128]],
  [[-35, 6.5], [-70, 0], [-105, 8], [-135, 2], [-172, -40]],
  [[1, 34], [-3, 75], [2, 105], [0, 135], [-6, 172]],
  [[-3, 75], [-40, 95], [-90, 120], [-130, 140], [-180, 160]],
  [[2, 105], [45, 115], [90, 130], [128, 142]],
  [[34, -14], [60, -40], [76, -73], [85, -78], [94, -84], [110, -95], [142, -110]],
  [[34, -14], [55, -6], [76, 4]],
].map((P) => P.map(([x, z]) => (hypot(x, z) < 40 ? [x, z] : [x * SC, z * SC])));
const trailC = document.createElement('canvas');
const TR = 1536; // điểm ảnh mỗi cạnh bản đồ đường mòn
trailC.width = trailC.height = TR;
{
  const g = trailC.getContext('2d', { willReadFrequently: true }),
    S = TR / (2 * HALF),
    X = (v) => (v + HALF) * S,
    r = rng(31);
  g.fillStyle = '#000';
  g.fillRect(0, 0, TR, TR);
  g.filter = 'blur(2px)';
  g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 2.3 * S;
  for (const P of TRAILS) {
    g.beginPath();
    g.moveTo(X(P[0][0]), X(P[0][1]));
    for (let i = 1; i < P.length; i++) {
      const [ax, az] = P[i - 1],
        [bx, bz] = P[i],
        l = hypot(bx - ax, bz - az),
        n = max(1, floor(l / 6)),
        px = -(bz - az) / l,
        pz = (bx - ax) / l;
      for (let k = 1; k <= n; k++) {
        const t = k / n,
          o = k < n ? (r() - 0.5) * 3.2 : 0;
        g.lineTo(X(ax + (bx - ax) * t + px * o), X(az + (bz - az) * t + pz * o));
      }
    }
    g.stroke();
  }
  // đường làng, sân, nền nhà, ruộng
  g.filter = 'blur(1px)';
  vDraw(g, X, S);
}
const ttx = trailC.getContext('2d').getImageData(0, 0, TR, TR).data;
const trail = (x, z) => {
  const i = floor(((x + HALF) / (2 * HALF)) * TR),
    j = floor(((z + HALF) / (2 * HALF)) * TR);
  return i < 0 || j < 0 || i >= TR || j >= TR ? 0 : ttx[(j * TR + i) * 4] / 255;
};
/** Mức "là đường đi" ở (x, z): lối trong vườn hoặc đường mòn. */
export const pathAt = (x, z) => max(dirt(x, z), trail(x, z));

// ---------- mặt đất ----------
export const terrainMeshes = [];
{
  const SEG = 480,
    g = new T3.PlaneGeometry(2 * HALF, 2 * HALF, SEG, SEG).rotateX(-PI / 2),
    p = g.attributes.position,
    K = new Float32Array(p.count * 3),
    X4 = new Float32Array(p.count * 4),
    col = C(0),
    tmp = C(0),
    rockC = C('#8d877c'),
    snowRock = C('#7f858c'),
    red1 = C('#b8613b'),
    red2 = C('#d08a55'),
    white = C('#eef3f8'),
    sand = C('#e2cf98'),
    tundra = C('#7d8a6a'),
    BC = BIOMES.map((b) => C(b.g));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      h = H(x, z),
      w = weights(x, z);
    p.setY(i, h + 0.03 * (vn(x * 0.9, z * 0.9) - 0.5));
    col.setRGB(0, 0, 0);
    let gr = 0,
      sn = 0;
    for (let b = 0; b < NB; b++) {
      if (w[b] < 0.002) continue;
      let c = BC[b],
        bg = BIOMES[b].gr;
      if (b == 4 && h < 17) {
        c = tmp.copy(tundra).lerp(BC[4], sm(12, 17, h));
        bg = 0.25 * (1 - sm(12, 17, h));
      }
      col.r += c.r * w[b];
      col.g += c.g * w[b];
      col.b += c.b * w[b];
      gr += bg * w[b];
      sn += BIOMES[b].sn * w[b];
    }
    // vách dốc lộ đá, sa mạc có vân đá đỏ
    const s = slopeAt(x, z),
      rk = sm(0.75, 1.25, s);
    if (rk > 0) {
      const rc = w[9] > 0.4 ? ((h * 1.3) & 1 ? red1 : red2) : w[4] > 0.4 ? snowRock : rockC;
      col.lerp(rc, rk);
      gr *= 1 - rk;
    }
    // đỉnh núi phủ tuyết quanh năm
    const cap = sm(20, 27, h + (vn(x * 0.08, z * 0.08) - 0.5) * 8) * (w[4] + sm(200, 236, max(abs(x), abs(z))));
    if (cap > 0) {
      col.lerp(white, min(1, cap) * (1 - rk * 0.55));
      gr *= 1 - min(1, cap);
    }
    const sd = sandAt(x, z) * (1 - w[7]);
    if (sd > 0) {
      col.lerp(sand, sd);
      gr *= 1 - sd;
    }
    K.set([col.r, col.g, col.b], i * 3);
    X4.set([gr, w[8] * (1 - rk), sn * (1 - sd * 0.7), 0], i * 4);
  }
  g.setAttribute('color', new T3.BufferAttribute(K, 3));
  g.setAttribute('aX', new T3.BufferAttribute(X4, 4));
  g.computeVertexNormals();
  const mt = new T3.CanvasTexture(mask),
    tt = new T3.CanvasTexture(trailC);
  for (const t of [mt, tt]) {
    t.flipY = false;
    t.anisotropy = 8;
    t.colorSpace = T3.NoColorSpace;
  }
  const o = new T3.Mesh(
    g,
    std(
      { roughness: 0.95, envMapIntensity: 0.3, vertexColors: true },
      {
        mask: mt,
        u: { uTr: { value: tt } },
        vh: 'attribute vec4 aX;varying vec3 vW;varying float vNy;varying vec4 vX;',
        fh: 'uniform sampler2D uTr;varying vec3 vW;varying float vNy;varying vec4 vX;float gd;vec4 ds;',
        v: 'vW=position;vNy=normal.y;vX=aX;',
        color: `float n=ns(vW.xz*.35)*.6+ns(vW.xz*1.7)*.4;ds=texture(uDet,vec3(vW.xz*.62,6.));vec4 d2=texture(uDet,vec3(vW.xz*.13+.3,6.));
    vec3 gr=mix(uGA,uGB,.08+n*.38)*(.55+ds.g*.7);vec3 bs=diffuseColor.rgb*(.62+ds.g*.6)*(.8+d2.g*.4);vec3 c=mix(bs,gr,vX.x);
    float fl=smoothstep(.8,.97,vNy);float st=.72+.28*sin(vW.x*9.+vW.z*5.+ns(vW.xz*2.)*2.);
    c=mix(c,uRice*st*(.62+.5*ns(vW.xz*.12))*(.7+ds.g*.5),vX.y*fl*.95);
    gd=length(vW.xz)<34.?texture2D(uM,(vW.xz+35.)/70.).r:0.;gd=max(gd,texture2D(uTr,(vW.xz+${HALF}.)/${2 * HALF}.).r);
    gd=smoothstep(.34,.58,gd+(ds.r-.5)*.5+(ns(vW.xz*2.6)-.5)*.25);
    vec3 so=mix(vec3(.24,.125,.058),vec3(.4,.235,.125),ns(vW.xz*1.2))*(.35+ds.g*.95)*(.75+d2.g*.5);c=mix(c,so,gd);
    float sn=uSnow*vX.z*smoothstep(.5,.8,vNy+(ds.r-.5)*.3);c=mix(c,vec3(.8,.86,.92)*(.85+ds.g*.3),sn);
    float wl=length(vW.xz-vec2(${POND[0]},${POND[1]}))<7.?-.02:${(WL + 0.05).toFixed(2)};float pd=smoothstep(wl,wl-1.4,vW.y);
    diffuseColor.rgb=mix(c,c*vec3(.32,.42,.4),pd);`,
        rough: 'roughnessFactor=mix(.96,ds.b*.95,gd);',
        normal:
          '{vec2 p=vW.xz*.62,a=dFdx(p),b=dFdy(p);normal=bumpN(normal,(vec2(texture(uDet,vec3(p+a,6.)).r,texture(uDet,vec3(p+b,6.)).r)-ds.r)*.085,faceDirection);}',
      },
    ),
  );
  o.receiveShadow = true;
  terrainMeshes.push(o);
}

// ---------- mặt nước lớn: hồ, sông, đầm (không phản chiếu thật, rẻ hơn ao trong vườn) ----------
const hfTex = (() => {
  const d = new Uint16Array(N * N * 4),
    toH = T3.DataUtils.toHalfFloat;
  for (let k = 0; k < N * N; k++) {
    d[k * 4] = toH(HG[k]);
    d[k * 4 + 1] = toH(SW[k]);
    d[k * 4 + 2] = toH(0);
    d[k * 4 + 3] = toH(1);
  }
  const t = new T3.DataTexture(d, N, N, T3.RGBAFormat, T3.HalfFloatType);
  t.magFilter = t.minFilter = T3.LinearFilter;
  t.needsUpdate = true;
  return t;
})();
export const lakeWater = new T3.Mesh(
  new T3.PlaneGeometry(2 * HALF, 2 * HALF, 1, 1).rotateX(-PI / 2),
  new T3.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: T3.UniformsUtils.merge([
      T3.UniformsLib.fog,
      {
        uT: { value: 0 },
        uHF: { value: null },
        uSD: { value: new T3.Vector3(0, 1, 0) },
        uSC: { value: C(0) },
        uSky: { value: C(0) },
        uTop: { value: C(0) },
        uAmb: { value: 1 },
        uSnow: { value: 0 },
      },
    ]),
    vertexShader: `varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D uHF;uniform float uT,uAmb,uSnow;uniform vec3 uSD,uSC,uSky,uTop;varying vec3 vW;
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float hh(vec2 p){return ns(p*.9+uT*.22)*.5+ns(p*2.3-uT*vec2(.3,.2))*.3+ns(p*6.+uT*vec2(-.3,.45))*.15;}
void main(){vec2 p=vW.xz;vec4 hf=texture2D(uHF,(p+${HALF}.+.5)/${N}.);float dep=${WL.toFixed(2)}-hf.r;if(dep<-.02)discard;
float e=.04,h=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e;vec3 N=normalize(vec3(-g.x*.12,1.,-g.y*.12)),v=normalize(cameraPosition-vW);
float fr=.03+.97*pow(1.-max(dot(v,N),0.),5.);vec3 r=reflect(-v,N);vec3 sky=mix(uSky,uTop,smoothstep(0.,.5,r.y));
vec3 body=mix(vec3(.06,.26,.25),vec3(.012,.05,.085),smoothstep(.2,3.5,dep));body=mix(body,vec3(.07,.085,.03),hf.g*.85);
vec3 c=mix(body*uAmb,sky,clamp(fr*1.1,0.,1.));c+=uSC*pow(max(dot(r,uSD),0.),220.)*2.5;
float fo=smoothstep(.32,.0,dep)*(.55+.45*sin(uT*1.6+dep*30.+ns(p*1.5)*6.));c=mix(c,vec3(.75,.8,.78)*uAmb,fo*.35*(1.-hf.g));
c=mix(c,vec3(.62,.74,.82)*uAmb*(.75+h*.4),uSnow*.7);
float a=mix(.5,.94,smoothstep(0.,1.6,dep));a=max(a,uSnow*.9);
gl_FragColor=vec4(c,a*smoothstep(-.02,.06,dep));
#include <fog_fragment>
}`,
  }),
);
lakeWater.material.uniforms.uHF.value = hfTex;
lakeWater.position.y = WL;
lakeWater.renderOrder = 2;

// ---------- ảnh bản đồ (1 điểm ảnh = 1 m) cho bản đồ nhỏ và bản đồ lớn ----------
export const mapCanvas = document.createElement('canvas');
mapCanvas.width = mapCanvas.height = 2 * HALF;
{
  const g = mapCanvas.getContext('2d'),
    im = g.createImageData(2 * HALF, 2 * HALF),
    d = im.data,
    BCm = BIOMES.map((b) => new T3.Color(b.map)),
    sand = new T3.Color('#ecd9a0'),
    water = new T3.Color('#4f9fc4'),
    deep = new T3.Color('#2d6e9e'),
    snow = new T3.Color('#ffffff'),
    path = new T3.Color('#b3874f'),
    c = new T3.Color();
  for (let j = 0; j < 2 * HALF; j++)
    for (let i = 0; i < 2 * HALF; i++) {
      const x = i - HALF + 0.5,
        z = j - HALF + 0.5,
        h = H(x, z);
      c.copy(BCm[biomeAt(x, z)]);
      c.lerp(sand, sandAt(x, z));
      if (h > 21) c.lerp(snow, sm(21, 28, h));
      const pw = pondAt(x, z) ?? -99; // ao làng có mặt nước riêng
      if (h < WL) c.copy(water).lerp(deep, sm(0, 3.5, WL - h));
      else if (h < pw) c.copy(water);
      else {
        c.lerp(path, sm(0.3, 0.6, pathAt(x, z)) * 0.85);
        const sh = clamp(1 + (H(x - 1, z - 1) - H(x + 1, z + 1)) * 0.22, 0.6, 1.35);
        c.multiplyScalar(sh);
      }
      c.convertLinearToSRGB();
      const k = (j * 2 * HALF + i) * 4;
      d[k] = clamp(c.r * 255, 0, 255);
      d[k + 1] = clamp(c.g * 255, 0, 255);
      d[k + 2] = clamp(c.b * 255, 0, 255);
      d[k + 3] = 255;
    }
  g.putImageData(im, 0, 0);
}
