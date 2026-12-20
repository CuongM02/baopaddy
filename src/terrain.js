// Địa hình lớn của Baopaddy: thung lũng ở giữa (10 vùng) và vùng đất mới bao quanh (lands.js): băng, núi lửa, đại ngàn,
// sa mạc đỏ, đồi chè, núi đá vôi, bờ biển, đảo, biển. Toạ độ: +x là đông, -z là bắc, từ -HALF đến HALF (mét), vườn nhà ở giữa.
import { T3, PI, sin, cos, hypot, min, max, floor, abs, sqrt, clamp, lerp, sm, rng, C, CLS } from './kit.js';
import { vn, fbm, ridge } from './noise.js';
import { U, std } from './materials.js';
import { VILLAGES, vInit, vTerrain, vDraw, pondAt as vPond } from './vplan.js';
import { IN, KEEP, HALF, EDGE, WL, SEEDS2, LABELS2, LAKES2, RIVERS, LAVA, TRAILS2, PADS, POOLS, VOL, seaAt, shape, landH, initLands, iceIn, lavaD, poolAt, isleAt } from './lands.js';
export { VILLAGES, villageAt, villageNear, villageCol } from './vplan.js';
export { IN, HALF, EDGE, WL };
export { vn, fbm };

/** Tỉ lệ giãn bố cục thung lũng so với bản đồ 480 m đầu tiên: tâm vùng, hồ, sông, đường mòn nhân SC; vườn nhà giữ nguyên. */
export const SC = 1.5;
const N = 2 * IN + 1; // lưới độ cao 1 m của thung lũng, bên ngoài dùng lưới 2 m (ON)
/** Mặt nước riêng ở (x, z): ao, suối làng, hồ trên núi, suối nước nóng; không có thì null. */
export const pondAt = (x, z) => vPond(x, z) ?? poolAt(x, z)?.ws ?? null;
export const T = 1.3; // cạnh một ô đất (mét)
export const tk = (x, z) => floor(x / T + 0.5) + ',' + floor(z / T + 0.5);
export const POND = [14.5, 7],
  PR = 5,
  FIRE = [-12, 8],
  HOUSE = [-8, -12],
  SHOP = [1.5, -11],
  BARN = [11, -11];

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
  // vùng đất mới ngoài thung lũng (lands.js); thêm vùng thì thêm vào cuối, G.seen ghi theo số
  { k: 'bang', n: 'Đồng Băng Giá', map: '#dbe9f4', g: '#dfeaf3', gr: 0, sn: 1 },
  { k: 'lua', n: 'Núi Lửa', map: '#6b5049', g: '#4b423f', gr: 0, sn: 0.1 },
  { k: 'ngan', n: 'Đại Ngàn', map: '#2f6f3a', g: '#4f6a2c', gr: 0.12, sn: 0.12 },
  { k: 'do', n: 'Sa Mạc Đỏ', map: '#cf7742', g: '#cd7d4a', gr: 0, sn: 0.05 },
  { k: 'che', n: 'Đồi Chè', map: '#7fb84a', g: '#7c9440', gr: 0.9, sn: 0.6 },
  { k: 'voi', n: 'Núi Đá Vôi', map: '#8fae86', g: '#6f8f4c', gr: 0.85, sn: 0.4 },
  { k: 'bien', n: 'Bãi Biển', map: '#f0dfae', g: '#e8d5a4', gr: 0, sn: 0.1 },
  { k: 'san', n: 'Biển Nông', map: '#57c0c8', g: '#dccfa2', gr: 0, sn: 0 },
  { k: 'khoi', n: 'Biển Khơi', map: '#2d6e9e', g: '#a39a7c', gr: 0, sn: 0 },
];
export const B = Object.fromEntries(BIOMES.map((b, i) => [b.k, i]));
const NB = BIOMES.length,
  NL = 16; // số vùng trên cạn có tâm trong SEEDS; 16 là bờ biển, 17 và 18 là dưới biển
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
]
  .map(([b, x, z]) => [b, x * SC, z * SC])
  .concat(LABELS2);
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
/** Phần của từng vùng tại (x, z). s: cách bờ biển (seaAt), chỉ cần ngoài thung lũng. */
function weights(x, z, s = -1e9) {
  // ranh giới vùng uốn lượn theo nhiễu; nhiễu giãn theo SC để hình các vùng giữ như bản đồ cũ
  const ux = x / SC,
    uz = z / SC,
    wx = x + (fbm(ux * 0.008, uz * 0.008, 3) - 0.5) * 70 * SC,
    wz = z + (fbm(ux * 0.008 + 31, uz * 0.008 + 7, 3) - 0.5) * 70 * SC,
    e = max(abs(x), abs(z));
  W.fill(1e9);
  for (let i = 0; i < SEEDS.length; i++) {
    const q = SEEDS[i],
      dx = wx - q[1],
      dz = wz - q[2],
      d = dx * dx + dz * dz;
    if (d < W[q[0]]) W[q[0]] = d;
  }
  for (let i = 1; i < NL; i++) W[i] = sqrt(W[i]);
  if (e > KEEP) {
    // vùng ngoài chỉ bắt đầu có phần từ KEEP trở ra, thung lũng giữ nguyên
    const far = 400 * (1 - sm(KEEP, KEEP + 45, e));
    for (let i = 0; i < SEEDS2.length; i++) {
      const q = SEEDS2[i],
        dx = wx - q[1],
        dz = wz - q[2],
        d = sqrt(dx * dx + dz * dz) + far;
      if (d < W[q[0]]) W[q[0]] = d;
    }
  }
  let m = 1e9,
    t = 0;
  for (let i = 1; i < NL; i++) m = min(m, W[i]);
  for (let i = 1; i < NL; i++) {
    const d = W[i] - m,
      w = d > 200 ? 0 : Math.exp(-d / 12);
    W[i] = w;
    t += w;
  }
  const hm = 1 - sm(30, 52, hypot(x, z)),
    sh = s > -44 ? sm(-44, -12, s) : 0; // sát biển thì là bãi biển
  W[0] = hm;
  for (let i = 1; i < NL; i++) W[i] = (W[i] / t) * (1 - hm) * (1 - sh);
  const I = isleAt(x, z);
  if (I) {
    W.fill(0);
    W[I.b] = 1 - sh;
  }
  W[16] = sh;
  W[17] = W[18] = 0;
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
  return landH(b, x, z);
}
/** s, q: kết quả của seaAt ở chỗ này; noP: bỏ các nền phẳng PADS. */
function rawH(x, z, w, noV, s = -1e9, q = -1, noP = false) {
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
  // ra khỏi thung lũng: vách núi, biển, núi lửa, sông hồ... (lands.js)
  const e = max(abs(x), abs(z));
  if (e > KEEP) h = lerp(h, shape(x, z, h, s, q, noP), sm(KEEP, KEEP + 12, e));
  return h;
}

// độ cao nền nhà, sân, ruộng trong các làng: lấy theo địa hình gốc ở chỗ đó
vInit((x, z) => rawH(x, z, weights(x, z), true), WL);
initLands((x, z) => {
  const [s, q] = seaAt(x, z);
  return rawH(x, z, weights(x, z, s), true, s, q, true);
});
// ---------- lưới độ cao + vùng: HG... là thung lũng (1 m), OG... là cả bản đồ (2 m) ----------
const ON = HALF + 1,
  SEA0 = -1e9;
const grid = (n) => ({ h: new Float32Array(n * n), b: new Uint8Array(n * n), w: new Float32Array(n * n), s: new Float32Array(n * n), sea: new Float32Array(n * n) });
const G1 = grid(N),
  G2 = grid(ON),
  HG = G1.h,
  OG = G2.h;
function probe(G, k, x, z) {
  const out = max(abs(x), abs(z)) > KEEP;
  let s = SEA0,
    isle = -1;
  if (out && x > 30) [s, isle] = seaAt(x, z);
  const w = weights(x, z, s),
    h = rawH(x, z, w, false, s, isle);
  G.h[k] = h;
  let b = 0,
    bw = w[0] > 0.5 ? 9 : -1;
  for (let q = 1; q <= NL; q++) if (w[q] > bw) ((bw = w[q]), (b = q));
  if (s > 0) b = s < 128 ? 17 : 18;
  G.b[k] = b;
  G.w[k] = w[7];
  G.sea[k] = s;
  let near = max(sm(-18, -4, lakeIn(x, z)), 1 - sm(5, 10, riverD(x, z)));
  if (out) {
    for (const [a, c, r, dk] of LAKES2) if (dk < 1) near = max(near, sm(-9, -2, r - hypot(x - a, z - c)));
    for (const R of RIVERS) if (x > R.box[0] && x < R.box[1] && z > R.box[2] && z < R.box[3]) near = max(near, 0.8 * (1 - sm(R.w, R.w + 5, segD(x, z, R.p))));
    near = max(near * (1 - w[10]) * (1 - w[11]), sm(-26, -13, s));
  }
  G.s[k] = near * sm(WL + 2.1, WL + 0.9, h);
}
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) probe(G1, j * N + i, i - IN, j - IN);
{
  // lưới ngoài: chỗ trùng với lưới trong thì chép lại
  const o = (HALF - IN) / 2;
  for (let j = 0; j < ON; j++)
    for (let i = 0; i < ON; i++) {
      const k = j * ON + i,
        a = i - o,
        b = j - o;
      if (a < 0 || b < 0 || a > IN || b > IN) probe(G2, k, i * 2 - HALF, j * 2 - HALF);
      else {
        const q = b * 2 * N + a * 2;
        for (const n of ['h', 'b', 'w', 's', 'sea']) G2[n][k] = G1[n][q];
      }
    }
  // mép lưới trong phải khớp đường thẳng nối hai điểm của lưới ngoài
  for (let i = 1; i < N; i += 2) {
    HG[i] = (HG[i - 1] + HG[i + 1]) / 2;
    for (const [k, d] of [
      [(N - 1) * N + i, 1],
      [i * N, N],
      [i * N + N - 1, N],
    ])
      HG[k] = (HG[k - d] + HG[k + d]) / 2;
  }
}
const cl = (v, n) => (v < 0 ? 0 : v > n - 1.001 ? n - 1.001 : v);
function bil(A, n, fx, fz) {
  const i = floor(fx),
    j = floor(fz),
    u = fx - i,
    v = fz - j,
    k = j * n + i;
  return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + n] * (1 - u) + A[k + n + 1] * u) * v;
}
const inner = (x, z) => x > -IN && x < IN && z > -IN && z < IN;
/** Độ cao mặt đất tại (x, z), nội suy từ lưới 1 m (thung lũng) hoặc 2 m (bên ngoài). */
export const H = (x, z) => (inner(x, z) ? bil(HG, N, cl(x + IN, N), cl(z + IN, N)) : bil(OG, ON, cl((x + HALF) / 2, ON), cl((z + HALF) / 2, ON)));
const pickG = (f) => (x, z) => (inner(x, z) ? G1[f][floor(cl(z + IN + 0.5, N)) * N + floor(cl(x + IN + 0.5, N))] : G2[f][floor(cl((z + HALF) / 2 + 0.5, ON)) * ON + floor(cl((x + HALF) / 2 + 0.5, ON))]);
export const biomeAt = pickG('b');
export const sandAt = pickG('s');
export const swampAt = pickG('w');
/** Cách bờ biển bao nhiêu mét: dương là ngoài biển, âm là trên bờ, rất âm là không gần biển. */
export const seaDist = (x, z) => (inner(x, z) ? bil(G1.sea, N, cl(x + IN, N), cl(z + IN, N)) : bil(G2.sea, ON, cl((x + HALF) / 2, ON), cl((z + HALF) / 2, ON)));
export const isSea = (x, z) => seaDist(x, z) > 0;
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
const TR = 1536, // ảnh đường mòn trong thung lũng
  TO = 2 * HALF; // ảnh đường mòn cả bản đồ, 1 điểm ảnh mỗi mét
function trailMap(size, half, lists, village) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true }),
    S = size / (2 * half),
    X = (v) => (v + half) * S,
    r = rng(31);
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.filter = S > 1.5 ? 'blur(2px)' : 'blur(1px)';
  g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 2.3 * S;
  for (const P of lists) {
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
  if (village) {
    g.filter = 'blur(1px)';
    vDraw(g, X, S);
  }
  const im = g.getImageData(0, 0, size, size).data,
    d = new Uint8Array(size * size);
  for (let i = 0; i < d.length; i++) d[i] = im[i * 4];
  return [c, d];
}
// đường trong thung lũng vẽ trước nên vẫn uốn đúng như cũ, đường mới nối tiếp
const [trailC, ttx] = trailMap(TR, IN, [...TRAILS, ...TRAILS2], true),
  [trailO, ttO] = trailMap(TO, HALF, TRAILS2, false);
const trail = (x, z) => {
  if (inner(x, z)) return ttx[floor(((z + IN) / (2 * IN)) * TR) * TR + floor(((x + IN) / (2 * IN)) * TR)] / 255;
  const i = floor(x + HALF),
    j = floor(z + HALF);
  return i < 0 || j < 0 || i >= TO || j >= TO ? 0 : ttO[j * TO + i] / 255;
};
/** Mức "là đường đi" ở (x, z): lối trong vườn hoặc đường mòn. */
export const pathAt = (x, z) => max(dirt(x, z), trail(x, z));

// ---------- mặt đất: chia ô 72 m, ô gần người chơi dựng mịn khi tới gần, xa thì một lưới thưa 8 m cho cả bản đồ ----------
export const terrainMeshes = [];
const CH = 72,
  NC = (2 * HALF) / CH, // 22 ô mỗi cạnh
  FS = 9; // lưới thưa: 9 nấc mỗi ô
const cTmp = C(0),
  cRock = C('#8d877c'),
  cSnowRock = C('#7f858c'),
  cRed1 = C('#b8613b'),
  cRed2 = C('#d08a55'),
  cWhite = C('#eef3f8'),
  cSand = C('#e2cf98'),
  cTundra = C('#7d8a6a'),
  cBasalt = C('#3a3433'),
  cKarst = C('#a3a69b'),
  cIce = C('#a9d3ea'),
  cReef = C('#8f8468'),
  cDeep = C('#7c8272'),
  cBlack = C('#3b3735'),
  BC = BIOMES.map((b) => C(b.g));
const cGround = C(0);
/** Màu đất ở một đỉnh lưới: ghi vào K (màu), X4 (cỏ, ruộng, tuyết mùa đông), Y4 (băng, biển, nóng, vân tầng đá). */
function paint(i, x, z, h, s, K, X4, Y4) {
  const e = max(abs(x), abs(z)),
    sea = e > KEEP ? seaDist(x, z) : -1e9,
    w = weights(x, z, sea > -60 ? sea : -1e9),
    col = cGround.setRGB(0, 0, 0);
  let gr = 0,
    sn = 0;
  for (let b = 0; b <= NL; b++) {
    if (w[b] < 0.002) continue;
    let c = BC[b],
      bg = BIOMES[b].gr;
    if (b == 4 && h < 17) {
      c = cTmp.copy(cTundra).lerp(BC[4], sm(12, 17, h));
      bg = 0.25 * (1 - sm(12, 17, h));
    }
    col.r += c.r * w[b];
    col.g += c.g * w[b];
    col.b += c.b * w[b];
    gr += bg * w[b];
    sn += BIOMES[b].sn * w[b];
  }
  const red = min(1, w[9] + w[13]);
  // vách dốc lộ đá, sa mạc có vân đá đỏ
  const rk = sm(0.75, 1.25, s) * (1 - sm(0.2, 0.6, w[14]) * 0.8);
  if (rk > 0) {
    const rc = red > 0.4 ? ((h * 1.3) & 1 ? cRed1 : cRed2) : w[11] > 0.4 ? cBasalt : w[4] + w[10] > 0.4 ? cSnowRock : w[15] + w[16] > 0.4 ? cKarst : cRock;
    col.lerp(rc, rk);
    gr *= 1 - rk;
  }
  // đỉnh núi phủ tuyết quanh năm (trừ sa mạc, núi lửa)
  const ring = e < KEEP ? 0 : max(sm(300, 354, e) * (1 - sm(420, 470, e)), sm(722, 770, e)) * (1 - red) * (1 - w[11]) * (1 - w[15]),
    cap = sm(20, 27, h + (vn(x * 0.08, z * 0.08) - 0.5) * 8) * (w[4] + w[10] * 0.5 + ring);
  if (cap > 0) {
    col.lerp(cWhite, min(1, cap) * (1 - rk * 0.55));
    gr *= 1 - min(1, cap);
  }
  let sd = sandAt(x, z) * (1 - w[7]);
  if (sd > 0) {
    col.lerp(w[11] > 0.3 ? cBlack : cSand, sd);
    gr *= 1 - sd;
  }
  let ice = 0,
    hot = 0,
    under = 0;
  if (e > KEEP) {
    if (w[10] > 0.2) {
      ice = sm(-1, 3, iceIn(x, z)) * sm(0.3, 0.1, s);
      col.lerp(cIce, ice);
    }
    if (hypot(x - VOL.x, z - VOL.z) < VOL.r + 20) {
      hot = max(1 - sm(3, 15, lavaD(x, z)), 1 - sm(VOL.rim - 4, VOL.rim + 8, hypot(x - VOL.x, z - VOL.z)));
      col.lerp(cBasalt, hot * 0.8);
      gr *= 1 - hot;
    }
    if (sea > 0 && h > WL + 0.9) {
      // cột đá vôi, gò đá nhô khỏi mặt biển: vách xám, đỉnh phủ cỏ
      const top = 1 - sm(0.7, 1.2, s);
      col.copy(cKarst).lerp(BC[15], top);
      gr = top * 0.85;
      sd = 0;
    } else if (sea > 0) {
      under = sm(0, 8, sea);
      const dep = WL - h;
      col.copy(BC[17]).lerp(cDeep, sm(7, 24, dep));
      // rạn đá: chỗ dốc hoặc gò nhô lên khỏi nền cát
      col.lerp(cReef, max(sm(0.35, 0.8, s), sm(0.55, 0.7, fbm(x * 0.055 + 3, z * 0.055, 2)) * sm(30, 50, sea) * (1 - sm(120, 140, sea))));
      gr = 0;
      sd = 1;
    }
  }
  K[i * 3] = col.r;
  K[i * 3 + 1] = col.g;
  K[i * 3 + 2] = col.b;
  X4[i * 4] = gr;
  X4[i * 4 + 1] = w[8] * (1 - rk);
  X4[i * 4 + 2] = sn * (1 - sd * 0.7) * (1 - ice);
  Y4[i * 4] = ice;
  Y4[i * 4 + 1] = under;
  Y4[i * 4 + 2] = hot;
  Y4[i * 4 + 3] = red * rk;
}
/** Dựng một mảnh mặt đất góc (x0, z0), cạnh size, seg nấc; skirt: viền rủ xuống che khe giữa các ô. */
function surf(x0, z0, size, seg, skirt, drop = 0) {
  const n = seg + 1,
    q = size / seg,
    M = n + 2,
    Y = new Float32Array(M * M);
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const x = x0 + (i - 1) * q,
        z = z0 + (j - 1) * q;
      Y[j * M + i] = H(x, z) + 0.03 * (vn(x * 0.9, z * 0.9) - 0.5);
    }
  const nv = n * n + (skirt ? 4 * n : 0),
    P = new Float32Array(nv * 3),
    NN = new Float32Array(nv * 3),
    K = new Float32Array(nv * 3),
    X4 = new Float32Array(nv * 4),
    Y4 = new Float32Array(nv * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        c = (j + 1) * M + i + 1,
        dx = (Y[c + 1] - Y[c - 1]) / (2 * q),
        dz = (Y[c + M] - Y[c - M]) / (2 * q),
        l = 1 / sqrt(dx * dx + dz * dz + 1),
        x = x0 + i * q,
        z = z0 + j * q;
      P[k * 3] = x;
      P[k * 3 + 1] = Y[c] - drop;
      P[k * 3 + 2] = z;
      NN[k * 3] = -dx * l;
      NN[k * 3 + 1] = l;
      NN[k * 3 + 2] = -dz * l;
      paint(k, x, z, Y[c], slopeAt(x, z), K, X4, Y4);
    }
  const I = [];
  for (let j = 0; j < seg; j++)
    for (let i = 0; i < seg; i++) {
      const a = j * n + i,
        b = a + n;
      I.push(a, b, a + 1, b, b + 1, a + 1);
    }
  if (skirt) {
    let k = n * n;
    const edge = (f, flip) => {
      for (let i = 0; i < n; i++, k++) {
        const o = f(i);
        for (let c = 0; c < 3; c++) ((P[k * 3 + c] = P[o * 3 + c]), (NN[k * 3 + c] = NN[o * 3 + c]), (K[k * 3 + c] = K[o * 3 + c]));
        for (let c = 0; c < 4; c++) ((X4[k * 4 + c] = X4[o * 4 + c]), (Y4[k * 4 + c] = Y4[o * 4 + c]));
        P[k * 3 + 1] -= skirt;
        if (i) flip ? I.push(f(i - 1), f(i), k - 1, f(i), k, k - 1) : I.push(f(i), f(i - 1), k - 1, f(i), k - 1, k);
      }
    };
    edge((i) => i, true); // bắc
    edge((i) => (n - 1) * n + i, false); // nam
    edge((i) => i * n, false); // tây
    edge((i) => i * n + n - 1, true); // đông
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.BufferAttribute(P, 3));
  g.setAttribute('normal', new T3.BufferAttribute(NN, 3));
  g.setAttribute('color', new T3.BufferAttribute(K, 3));
  g.setAttribute('aX', new T3.BufferAttribute(X4, 4));
  g.setAttribute('aY', new T3.BufferAttribute(Y4, 4));
  g.setIndex(I);
  return g;
}
const groundM = (() => {
  const mt = new T3.CanvasTexture(mask),
    tt = new T3.CanvasTexture(trailC),
    to = new T3.CanvasTexture(trailO);
  for (const t of [mt, tt, to]) {
    t.flipY = false;
    t.anisotropy = 8;
    t.colorSpace = T3.NoColorSpace;
  }
  return std(
    { roughness: 0.95, envMapIntensity: 0.3, vertexColors: true },
    {
      mask: mt,
      u: { uTr: { value: tt }, uTo: { value: to } },
      vh: 'attribute vec4 aX,aY;varying vec3 vW,vNw;varying vec4 vX,vY;',
      fh: 'uniform sampler2D uTr,uTo;varying vec3 vW,vNw;varying vec4 vX,vY;float gd,cf;vec4 ds;vec2 cq;',
      v: 'vW=position;vNw=normal;vX=aX;vY=aY;',
      color: `float vNy=normalize(vNw).y;float n=ns(vW.xz*.35)*.6+ns(vW.xz*1.7)*.4;ds=texture(uDet,vec3(vW.xz*.62,6.));vec4 d2=texture(uDet,vec3(vW.xz*.13+.3,6.));
    cf=1.-smoothstep(.5,.74,vNy);cq=(abs(vNw.x)>abs(vNw.z)?vW.zy:vW.xy)*.2;vec4 dk=texture(uDet,vec3(cq,${CLS.stone}.));ds=mix(ds,dk,cf);
    vec3 gr=mix(uGA,uGB,.08+n*.38)*(.55+ds.g*.7);vec3 bs=diffuseColor.rgb*(.62+ds.g*.6)*(.8+d2.g*.4);
    float ly=vW.y*1.15+ns(vW.xz*.12)*2.2;bs=mix(bs,mix(vec3(.5,.17,.075),vec3(.72,.36,.16),smoothstep(.3,.7,ns(vec2(ly,3.))))*(.6+ds.g*.75)*(.82+.3*ns(vec2(ly*4.,vW.x*.05))),vY.w);
    bs*=1.-cf*(1.-vY.w)*(.42*smoothstep(.42,.75,ns(vec2((vW.x+vW.z)*.75,vW.y*.09))));
    vec3 c=mix(bs,gr,vX.x);
    float fl=smoothstep(.8,.97,vNy);float st=.72+.28*sin(vW.x*9.+vW.z*5.+ns(vW.xz*2.)*2.);
    c=mix(c,uRice*st*(.62+.5*ns(vW.xz*.12))*(.7+ds.g*.5),vX.y*fl*.95);
    gd=length(vW.xz)<34.?texture2D(uM,(vW.xz+35.)/70.).r:0.;gd=max(gd,max(abs(vW.x),abs(vW.z))<${IN}.?texture2D(uTr,(vW.xz+${IN}.)/${2 * IN}.).r:texture2D(uTo,(vW.xz+${HALF}.)/${2 * HALF}.).r);
    gd=smoothstep(.34,.58,gd+(ds.r-.5)*.5+(ns(vW.xz*2.6)-.5)*.25)*(1.-cf);
    vec3 so=mix(vec3(.24,.125,.058),vec3(.4,.235,.125),ns(vW.xz*1.2))*(.35+ds.g*.95)*(.75+d2.g*.5);c=mix(c,so,gd);
    float sn=uSnow*vX.z*smoothstep(.5,.8,vNy+(ds.r-.5)*.3);c=mix(c,vec3(.8,.86,.92)*(.85+ds.g*.3),sn);
    float ik=smoothstep(.055,.0,abs(ns(vW.xz*.16+ns(vW.xz*.5)*.5)-.5))+.6*smoothstep(.04,.0,abs(ns(vW.xz*.47+7.)-.5));c=mix(c,mix(vec3(.3,.55,.7),vec3(.62,.8,.9),ns(vW.xz*.09))+ik*.28,vY.x);
    float wl=length(vW.xz-vec2(${POND[0]},${POND[1]}))<7.?-.02:${(WL + 0.05).toFixed(2)};float pd=smoothstep(wl,wl-1.4,vW.y);
    c=mix(c,c*vec3(.32,.42,.4),pd*(1.-vY.y));
    // dưới biển: gợn cát, vân sáng của mặt nước lung linh trên đáy, càng sâu càng xanh tối
    if(vY.y>0.){float dp=clamp((wl-vW.y)/30.,0.,1.);c*=1.+.16*sin(vW.x*2.1+vW.z*3.2+ns(vW.xz*.4)*7.)*(1.-cf);vec2 cp=vW.xz*.5+vec2(uT*.11,uT*.07);float ca=pow(1.-abs(2.*ns(cp+ns(cp*1.7-uT*.15))-1.),7.);c*=mix(vec3(1.),mix(vec3(.75,.95,.95),vec3(.1,.22,.34),dp),vY.y*pd);c+=c*ca*1.7*vY.y*pd*(1.-smoothstep(0.,.45,dp));}
    diffuseColor.rgb=c;`,
      rough: 'roughnessFactor=mix(mix(.96,ds.b*.95,gd),.12,vY.x);',
      normal: `{vec2 p=mix(vW.xz*.62,cq,step(.5,cf)),a=dFdx(p),b=dFdy(p);float ly=step(.5,cf)>0.?${CLS.stone}.:6.;float r0=texture(uDet,vec3(p,ly)).r;normal=bumpN(normal,(vec2(texture(uDet,vec3(p+a,ly)).r,texture(uDet,vec3(p+b,ly)).r)-r0)*mix(.085,.16,cf)*(1.-vY.x),faceDirection);}`,
      emis: `if(vY.z>.01){vec2 q=vW.xz*.55;float k=ns(q+ns(q*1.6)*.9);float cr=smoothstep(.07,.0,abs(k-.5))*smoothstep(.15,.75,vY.z+(ns(vW.xz*.3)-.5)*.5);totalEmissiveRadiance+=vec3(1.,.24,.03)*cr*(1.6+.7*sin(uT*1.3+vW.x*.4+vW.z*.3));}`,
      // sương: chỗ cao không tan hẳn, nên núi xa vẫn hiện mờ trên nền trời
      fog: 'float ff=smoothstep(fogNear,fogFar,vFogDepth)*(1.-uFar*smoothstep(9.,42.,vW.y));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,ff);',
    },
  );
})();
const farMesh = new T3.Mesh(surf(-HALF, -HALF, 2 * HALF, NC * FS, 0, 0.7), groundM),
  farIdx = [], // các tam giác của lưới thưa, chia theo ô
  chunks = new Map(),
  SEG_IN = 48,
  SEG_OUT = 36;
farMesh.frustumCulled = false;
farMesh.receiveShadow = false;
terrainMeshes.push(farMesh);
{
  const full = farMesh.geometry.index.array,
    Y = farMesh.geometry.attributes.position,
    S = NC * FS;
  for (let c = 0; c < NC * NC; c++) farIdx.push([]);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const L = farIdx[floor(j / FS) * NC + floor(i / FS)],
        o = (j * S + i) * 6;
      for (let q = 0; q < 6; q++) L.push(full[o + q]);
    }
  // ô toàn đáy biển sâu: nhìn từ xa không thấy
  farIdx.forEach((L, c) => L.every((i) => Y.getY(i) < WL - 8) && (farIdx[c] = []));
  farMesh.geometry.setIndex(new T3.BufferAttribute(new Uint32Array(full.length), 1));
}
let shown = '';
function farIndex() {
  const A = farMesh.geometry.index;
  let n = 0;
  for (let c = 0; c < NC * NC; c++) {
    const q = chunks.get(c);
    if (q && q.visible) continue;
    A.array.set(farIdx[c], n);
    n += farIdx[c].length;
  }
  A.needsUpdate = true;
  farMesh.geometry.setDrawRange(0, n);
}
export const terrainG = new T3.Group();
terrainMeshes.push(terrainG);
const near = [];
/** Dựng và bật các ô đất mịn quanh (x, z), mỗi lần gọi dựng nhiều nhất `most` ô; ở xa quá thì bỏ bớt. */
export function updateTerrain(x, z, most = 1, R = 205) {
  near.length = 0;
  const ci = floor((x + HALF) / CH),
    cj = floor((z + HALF) / CH),
    r = Math.ceil(R / CH);
  for (let j = max(0, cj - r); j <= min(NC - 1, cj + r); j++)
    for (let i = max(0, ci - r); i <= min(NC - 1, ci + r); i++) {
      const x0 = i * CH - HALF,
        z0 = j * CH - HALF,
        d = hypot(max(x0 - x, 0, x - x0 - CH), max(z0 - z, 0, z - z0 - CH));
      if (d < R) near.push([d, j * NC + i, x0, z0]);
    }
  near.sort((a, b) => a[0] - b[0]);
  let made = 0;
  for (const [, c, x0, z0] of near) {
    if (chunks.has(c)) continue;
    if (made >= most) break;
    made++;
    const into = x0 >= -IN && z0 >= -IN && x0 < IN && z0 < IN,
      m = new T3.Mesh(surf(x0, z0, CH, into ? SEG_IN : SEG_OUT, 2.5), groundM);
    m.receiveShadow = true;
    m.name = 'đất';
    terrainG.add(m);
    chunks.set(c, m);
  }
  const want = new Set(near.map((q) => q[1]));
  let sig = '';
  for (const [c, m] of chunks) {
    m.visible = want.has(c);
    if (m.visible) sig += c + ',';
  }
  if (chunks.size > 130)
    for (const [c, m] of chunks)
      if (!m.visible) {
        terrainG.remove(m);
        m.geometry.dispose();
        chunks.delete(c);
        if (chunks.size <= 100) break;
      }
  if (sig != shown) {
    shown = sig;
    farIndex();
  }
  return made;
}

// ---------- mặt nước lớn: biển, hồ, sông, đầm (không phản chiếu thật, rẻ hơn ao trong vườn) ----------
function hfTex(G, n) {
  const d = new Uint16Array(n * n * 4),
    toH = T3.DataUtils.toHalfFloat,
    one = toH(1);
  for (let k = 0; k < n * n; k++) {
    d[k * 4] = toH(G.h[k]);
    if (G.w[k] > 0) d[k * 4 + 1] = toH(G.w[k]);
    if (G.sea[k] > -12) d[k * 4 + 2] = toH(sm(-12, 55, G.sea[k]));
    d[k * 4 + 3] = one;
  }
  const t = new T3.DataTexture(d, n, n, T3.RGBAFormat, T3.HalfFloatType);
  t.magFilter = t.minFilter = T3.LinearFilter;
  t.needsUpdate = true;
  return t;
}
// sóng lừng ngoài biển: [hướng x, hướng z, tần số, tốc độ, phần], dùng chung cho shader và cho thuyền, người bơi
const SWELL = [
  [0.96, 0.28, 0.21, 0.9, 0.46],
  [0.55, -0.83, 0.37, 1.25, 0.3],
  [0.8, 0.6, 0.83, 1.9, 0.14],
  [-0.2, 0.98, 1.35, 2.5, 0.1],
];
const SWA = 0.42;
/** Mặt biển dâng hạ bao nhiêu ở (x, z) lúc t: 0 ở hồ, sông và sát bờ. */
export function swell(x, z, t) {
  const s = seaDist(x, z);
  if (s < 0) return 0;
  let y = 0;
  for (const [a, b, f, v, k] of SWELL) y += k * sin((a * x + b * z) * f + t * v);
  return y * SWA * sm(-12, 55, s) * sm(0.4, 6, WL - H(x, z));
}
const waterGeo = (() => {
  // lưới theo máy quay: gần thì dày 0,9 m, càng xa càng thưa
  const A = [0];
  let q = 0.9,
    v = 0;
  for (let i = 1; i <= 62; i++) {
    if (i > 24) q *= 1.135;
    v += q;
    A.push(v);
  }
  const X = [...A.slice(1).map((a) => -a).reverse(), ...A],
    n = X.length,
    g = new T3.PlaneGeometry(1, 1, n - 1, n - 1).rotateX(-PI / 2),
    p = g.attributes.position;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) p.setXYZ(j * n + i, X[i], 0, X[j]);
  return g;
})();
const GRID = `uniform float uWL,uHot;uniform sampler2D uHF,uHO;vec4 hfAt(vec2 p){vec4 a=texture2D(uHF,(p+${IN}.+.5)/${N}.),b=texture2D(uHO,((p+${HALF}.)*.5+.5)/${ON}.);return max(abs(p.x),abs(p.y))<${IN}.?a:b;}
vec3 sw(vec2 p,float t){vec3 s=vec3(0.);float a;${SWELL.map(([a, b, f, v, k]) => `a=dot(p,vec2(${a.toFixed(2)},${b.toFixed(2)}))*${f.toFixed(2)}+t*${v.toFixed(2)};s+=${k.toFixed(2)}*vec3(sin(a),cos(a)*${(a * f).toFixed(4)},cos(a)*${(b * f).toFixed(4)});`).join('')}return s*${SWA.toFixed(2)};}`;
export const lakeWater = new T3.Mesh(
  waterGeo,
  new T3.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    side: T3.DoubleSide,
    forceSinglePass: true,
    uniforms: T3.UniformsUtils.merge([
      T3.UniformsLib.fog,
      {
        uT: { value: 0 },
        uHF: { value: null },
        uHO: { value: null },
        uSD: { value: new T3.Vector3(0, 1, 0) },
        uSC: { value: C(0) },
        uSky: { value: C(0) },
        uTop: { value: C(0) },
        uAmb: { value: 1 },
        uSnow: { value: 0 },
        uWL: { value: WL }, // mực nước; hồ trên cao dùng chung shader với mực nước riêng (poolWater)
        uHot: { value: 0 },
      },
    ]),
    vertexShader: `varying vec3 vW;uniform float uT;${GRID}
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vec4 hf=hfAt(w.xz);w.y+=sw(w.xz,uT).x*hf.b*smoothstep(.4,6.,uWL-hf.r);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uT,uAmb,uSnow;uniform vec3 uSD,uSC,uSky,uTop;varying vec3 vW;${GRID}
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float hh(vec2 p){return ns(p*.9+uT*.22)*.5+ns(p*2.3-uT*vec2(.3,.2))*.3+ns(p*6.+uT*vec2(-.3,.45))*.15;}
void main(){vec2 p=vW.xz;vec4 hf=hfAt(p);float dep=uWL-hf.r;if(dep<-.02)discard;
float sea=hf.b,am=sea*smoothstep(.4,6.,dep);vec3 s=sw(p,uT)*am;
float e=.04,h=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e;vec3 N=normalize(vec3(-g.x*.12-s.y*1.5,1.,-g.y*.12-s.z*1.5)),v=normalize(cameraPosition-vW);
if(!gl_FrontFacing){ // nhìn từ dưới nước lên: trời hiện trong vòng tròn sáng trên đầu, ngoài vòng là ánh xanh
float up=-v.y+(g.x+g.y)*.05;float w=smoothstep(.55,.8,up);vec3 c=mix(vec3(.02,.2,.26)*uAmb,mix(uSky,uTop,.4)*.9+uSC*.16,w);c+=uSC*pow(max(dot(normalize(-v+vec3(g.x,0.,g.y)*.12),uSD),0.),60.)*.9;gl_FragColor=vec4(c,.93);
#include <fog_fragment>
return;}
float fr=.03+.97*pow(1.-max(dot(v,N),0.),5.);vec3 r=reflect(-v,N);vec3 sky=mix(uSky,uTop,smoothstep(0.,.5,r.y));
vec3 body=mix(vec3(.06,.26,.25),vec3(.012,.05,.085),smoothstep(.2,3.5,dep));body=mix(body,vec3(.07,.085,.03),hf.g*.85);
body=mix(body,mix(vec3(.07,.42,.4),vec3(.008,.085,.17),smoothstep(.3,13.,dep)),sea);body+=vec3(.0,.06,.055)*max(0.,s.x)*sea;body=mix(body,mix(vec3(.28,.62,.6),vec3(.1,.45,.5),smoothstep(.1,1.,dep)),uHot);
vec3 c=mix(body*uAmb,sky,clamp(fr*1.1,0.,1.));c+=uSC*pow(max(dot(r,uSD),0.),220.)*2.5;
float fo=smoothstep(.32,.0,dep)*(.55+.45*sin(uT*1.6+dep*30.+ns(p*1.5)*6.));
float wv=sea*smoothstep(1.5,.15,dep)*smoothstep(.62,.95,sin(dep*7.+uT*1.15+ns(p*.22)*5.))*smoothstep(.25,.6,ns(p*1.7+uT*.2)+.15);
float wc=am*smoothstep(.16,.34,s.x)*smoothstep(.55,.8,ns(p*vec2(1.1,.5)+uT*.15))*.5;
c=mix(c,vec3(.75,.8,.78)*uAmb,min(.85,fo*.35*(1.-hf.g)*(1.+sea)+wv*.75+wc));
float ic=uSnow*(1.-sea);c=mix(c,vec3(.62,.74,.82)*uAmb*(.75+h*.4),ic*.7);
float a=mix(.5,.94,smoothstep(0.,1.6,dep));a=mix(a,mix(.4,.95,smoothstep(0.,7.,dep)),sea);a=max(a,max(ic*.9,max(wv,wc)*.8));
gl_FragColor=vec4(c,a*smoothstep(-.02,.06,dep));
#include <fog_fragment>
}`,
  }),
);
lakeWater.material.uniforms.uHF.value = hfTex(G1, N);
lakeWater.material.uniforms.uHO.value = hfTex(G2, ON);
lakeWater.position.y = WL;
lakeWater.renderOrder = 2;
lakeWater.frustumCulled = false;
/** Mặt nước cho hồ trên cao P = { x, z, r, ws, hot }: cùng vật liệu với biển hồ, khác mực nước. */
export function poolWater(P) {
  const src = lakeWater.material,
    m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: T3.DoubleSide, forceSinglePass: true, vertexShader: src.vertexShader, fragmentShader: src.fragmentShader });
  m.uniforms = { ...src.uniforms, uWL: { value: P.ws }, uHot: { value: P.hot ? 1 : 0 } };
  const o = new T3.Mesh(new T3.CircleGeometry(P.r + 7, 40).rotateX(-PI / 2), m);
  o.position.set(P.x, P.ws, P.z);
  o.renderOrder = 2;
  return o;
}
/** Mặt nước đi theo máy quay, nhích từng mắt lưới để sóng không rung. */
export function moveWater(x, z) {
  lakeWater.position.x = Math.round(x / 0.9) * 0.9;
  lakeWater.position.z = Math.round(z / 0.9) * 0.9;
}

// ---------- ảnh bản đồ (1 điểm ảnh = 1 m) cho bản đồ nhỏ và bản đồ lớn ----------
export const mapCanvas = document.createElement('canvas');
mapCanvas.width = mapCanvas.height = 2 * HALF;
{
  const BCm = BIOMES.map((b) => new T3.Color(b.map)),
    sand = new T3.Color('#ecd9a0'),
    water = new T3.Color('#4f9fc4'),
    deep = new T3.Color('#2d6e9e'),
    shoal = new T3.Color('#6ccbd0'),
    abyss = new T3.Color('#1d4a78'),
    snow = new T3.Color('#ffffff'),
    path = new T3.Color('#b3874f'),
    lava = new T3.Color('#ff7a2a'),
    ice = new T3.Color('#a8d6ee'),
    c = new T3.Color();
  // vẽ một hình vuông nửa cạnh half, mỗi điểm ảnh q mét
  const draw = (half, q) => {
    const n = (2 * half) / q,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const g = cv.getContext('2d'),
      im = g.createImageData(n, n),
      d = im.data;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * q - half,
          z = (j + 0.5) * q - half;
        if (q > 1 && inner(x, z)) continue;
        const h = H(x, z),
          b = biomeAt(x, z);
        c.copy(BCm[b]);
        const out = max(abs(x), abs(z)) > KEEP;
        if (b != 11) c.lerp(sand, sandAt(x, z));
        if (h > 21 && (b < 11 || out && b < 15 && b != 11 && b != 13) && b != 9) c.lerp(snow, sm(21, 28, h));
        const pw = pondAt(x, z) ?? -99; // ao làng, hồ trên núi có mặt nước riêng
        if (b > 16 && h < WL) c.copy(shoal).lerp(deep, sm(1, 9, WL - h)).lerp(abyss, sm(14, 40, WL - h));
        else if (h < WL) c.copy(water).lerp(deep, sm(0, 3.5, WL - h));
        else if (h < pw) c.copy(water);
        else {
          if (out && b == 10 && iceIn(x, z) > 0) c.copy(ice);
          c.lerp(path, sm(0.3, 0.6, pathAt(x, z)) * 0.85);
          const sh = clamp(1 + (H(x - 1, z - 1) - H(x + 1, z + 1)) * 0.22, 0.6, 1.35);
          c.multiplyScalar(sh);
          if (out && b == 11 && (lavaD(x, z) < 3 || hypot(x - VOL.x, z - VOL.z) < VOL.rim - 6)) c.copy(lava);
        }
        c.convertLinearToSRGB();
        const k = (j * n + i) * 4;
        d[k] = clamp(c.r * 255, 0, 255);
        d[k + 1] = clamp(c.g * 255, 0, 255);
        d[k + 2] = clamp(c.b * 255, 0, 255);
        d[k + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    return cv;
  };
  const g = mapCanvas.getContext('2d');
  g.drawImage(draw(HALF, 2), 0, 0, 2 * HALF, 2 * HALF);
  g.drawImage(draw(IN, 1), HALF - IN, HALF - IN);
}
