// Vùng đất ngoài thung lũng cũ: băng, núi lửa, đại ngàn, sa mạc đỏ, đồi chè, núi đá vôi, bờ biển, đảo, biển.
// Tệp này chỉ có số liệu bố cục và toán độ cao (không dựng hình), terrain.js gọi vào.
// Thung lũng cũ nằm trong ô vuông |x|, |z| < IN; từ KEEP trở vào phải giữ nguyên từng mét (bản lưu, làng, nhà).
import { PI, sin, cos, hypot, min, max, floor, abs, atan2, clamp, lerp, sm } from './kit.js';
import { vn, fbm, ridge, hash2, segDT } from './noise.js';

export const IN = 360,
  KEEP = 285,
  HALF = 792, // nửa cạnh bản đồ
  EDGE = 765, // đi xa hơn là hết bản đồ
  WL = -0.6; // mực nước chung của biển, hồ, sông, đầm

/** Tâm các vùng mới [vùng, x, z]; số vùng theo thứ tự BIOMES trong terrain.js. */
export const SEEDS2 = [
  [4, 0, -430],
  [4, -260, -440],
  [4, 270, -430],
  [10, -60, -580],
  [10, 120, -600],
  [10, 260, -580],
  [10, -260, -620],
  [10, 60, -720],
  [10, -380, -730],
  [10, 330, -720],
  [11, -560, -450],
  [11, -680, -560],
  [11, -470, -340],
  [11, -690, -370],
  [11, -460, -560],
  [12, -480, -60],
  [12, -600, -150],
  [12, -620, 20],
  [12, -480, 90],
  [12, -700, -60],
  [12, -620, 150],
  [13, -480, 320],
  [13, -600, 300],
  [13, -620, 480],
  [13, -450, 470],
  [13, -600, 640],
  [13, -420, 640],
  [13, -730, 400],
  [14, -230, 520],
  [14, -60, 480],
  [14, -120, 640],
  [14, 40, 600],
  [14, -240, 700],
  [15, 200, 430],
  [15, 280, 380],
  [15, 140, 520],
];
export const LABELS2 = [
  [10, 60, -610],
  [11, -560, -380],
  [12, -560, -40],
  [13, -560, 430],
  [14, -110, 560],
  [15, 215, 470],
  [18, 520, 30],
];

// ---------- biển ----------
/** Mép nước [z, x]: đông của đường này là biển. */
const COAST = [
  [-860, 540],
  [-700, 505],
  [-560, 470],
  [-400, 408],
  [-220, 382],
  [0, 374],
  [190, 378],
  [300, 370],
  [390, 316],
  [480, 238],
  [570, 176],
  [670, 138],
  [860, 112],
];
function coastX(z) {
  let i = 0;
  while (i < COAST.length - 2 && z > COAST[i + 1][0]) i++;
  const [z0, x0] = COAST[i],
    [z1, x1] = COAST[i + 1],
    t = clamp((z - z0) / (z1 - z0), 0, 1);
  return lerp(x0, x1, t * t * (3 - 2 * t));
}
/** Đảo: x, z, bán kính, cao, tên, b: vùng phủ trên đảo (cây cỏ, màu đất), sát nước vẫn là bãi cát. */
export const ISLES = [
  { x: 566, z: -196, r: 66, h: 15, n: 'Đảo Dừa', b: 12 },
  { x: 506, z: 150, r: 36, h: 8, n: 'Đảo Rùa', b: 16 },
  { x: 704, z: 66, r: 46, h: 36, n: 'Đảo Hải Âu', b: 6 },
  { x: 655, z: 432, r: 54, h: 17, n: 'Đảo Sương Mù', b: 15 },
  { x: 478, z: -352, r: 30, h: 9, n: 'Đảo Hải Cẩu', b: 16 },
  { x: 452, z: 22, r: 10, h: 0.5, n: 'Cồn cát', b: 16 },
  { x: 596, z: -62, r: 11, h: 0.6, n: 'Cồn cát', b: 16 },
  { x: 560, z: 290, r: 12, h: 2, n: 'Cồn cát', b: 16 },
];
/** Đảo ở chỗ này (kể cả bãi cát quanh đảo), không có thì null. */
export const isleAt = (x, z) => (x > 400 ? ISLES.find((I) => hypot(x - I.x, z - I.z) < I.r + 16) || null : null);
/** Vực sâu dưới biển: đường giữa vực, nơi Thuồng Luồng ở. */
export const TRENCH = [
  [632, -420],
  [652, -300],
  [668, -150],
  [632, -20],
  [628, 130],
  [690, 230],
  [720, 340],
];
const wob = (x, z) => (fbm(x * 0.012, z * 0.012, 3) - 0.5) * 48 + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 9;
/** [s, đảo]: s > 0 là ngoài biển, cách bờ s mét; s < 0 là trên bờ. đảo: số thứ tự đảo đang đứng (hoặc -1). */
export function seaAt(x, z) {
  const w = wob(x, z);
  let s = x - coastX(z) + w,
    q = -1;
  if (s > -20)
    for (let i = 0; i < ISLES.length; i++) {
      const I = ISLES[i],
        d = hypot(x - I.x, z - I.z) - I.r + w * min(0.45, I.r * 0.012);
      if (d < s) {
        s = d;
        if (d < 0) q = i;
      }
    }
  return [s, q];
}
const DEEP = [
  [0, 0],
  [14, 1.1],
  [45, 2.7],
  [80, 5],
  [118, 8.5],
  [150, 16],
  [200, 23],
  [290, 28],
  [420, 32],
  [900, 36],
];
function depthOf(s) {
  let i = 0;
  while (i < DEEP.length - 2 && s > DEEP[i + 1][0]) i++;
  const [a, b] = DEEP[i],
    [c, d] = DEEP[i + 1];
  return lerp(b, d, clamp((s - a) / (c - a), 0, 1));
}
/** Độ cao đáy biển ở chỗ cách bờ s mét. */
function seaFloor(x, z, s) {
  const d = depthOf(s),
    amp = sm(20, 90, s) * lerp(2.6, 7, sm(120, 240, s));
  let h = WL - d + (fbm(x * 0.03 + 8, z * 0.03, 3) - 0.5) * amp;
  // rạn san hô: gò đá nhô lên ở thềm nông
  const rf = sm(34, 52, s) * (1 - sm(112, 135, s));
  if (rf > 0) h += rf * 3.4 * sm(0.56, 0.72, fbm(x * 0.055 + 3, z * 0.055, 2));
  h = min(h, WL - min(0.9, d * 0.6) - 0.02);
  // luồng tàu đào sẵn từ đầu cầu tàu ra chỗ sâu, thuyền buồm khỏi mắc cạn
  const P = SPOTS.cautau,
    dx = x - P.x;
  if (dx > P.n - 14 && dx < 110 && abs(z - P.z) < 26) h = lerp(min(h, WL - 2.7), h, max(sm(9, 25, abs(z - P.z) + max(0, P.n - 4 - dx) * 1.4), sm(80, 108, dx)));
  // vực sâu: vách dựng đứng ngay mép thềm, đáy tối om
  if (x > 560 && s > 18) {
    const [t] = segDT(x, z, TRENCH),
      e = t + (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 16;
    if (e < 40) h = lerp(h, -50 + 7 * fbm(x * 0.04, z * 0.04, 2), (1 - sm(17, 40, e)) * sm(18, 46, s));
  }
  return h;
}

// ---------- núi lửa ----------
export const VOL = { x: -560, z: -450, r: 222, h: 92, rim: 31, lava: 55 };
/** Dòng dung nham chảy từ miệng núi xuống chân: [x, z]... */
export const LAVA = [
  [
    [-546, -418],
    [-528, -392],
    [-520, -360],
    [-498, -330],
    [-502, -300],
  ],
  [
    [-594, -456],
    [-626, -470],
    [-652, -458],
    [-684, -474],
  ],
  [
    [-552, -486],
    [-536, -520],
    [-548, -556],
    [-526, -588],
  ],
];
function volcano(x, z, base) {
  const dx = x - VOL.x,
    dz = z - VOL.z,
    d0 = hypot(dx, dz);
  if (d0 > VOL.r + 30) return base;
  const an = atan2(dz, dx),
    d = d0 + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 22 * sm(20, 90, d0),
    t = clamp(1 - d / VOL.r, 0, 1),
    gul = (ridge(an * 3.2 + 5, d * 0.006, 2) - 0.5) * 9 * sm(0, 0.35, t) * (1 - sm(0.72, 0.86, t)); // rãnh xói chạy dọc sườn
  let h = base * (1 - sm(0, 0.5, t)) + VOL.h * Math.pow(t, 1.5) + gul;
  // miệng núi lửa: bờ miệng lởm chởm, bên trong là hồ dung nham
  if (d0 < VOL.rim + 14) {
    const rim = VOL.rim + (vn(an * 2.4 + 9, 1) - 0.5) * 7;
    h = lerp(VOL.lava - 5, h + (vn(an * 5, 3) - 0.5) * 4, sm(rim - 13, rim, d0));
  }
  return h;
}
export const inCrater = (x, z) => hypot(x - VOL.x, z - VOL.z) < VOL.rim - 5;
/** Khoảng cách tới dòng dung nham gần nhất. */
export function lavaD(x, z) {
  let b = 1e9;
  if (hypot(x - VOL.x, z - VOL.z) < VOL.r + 10) for (const P of LAVA) b = min(b, segDT(x, z, P)[0]);
  return b;
}

// ---------- sông, hồ, suối ----------
/** Sông ngoài thung lũng: w là nửa bề rộng lòng sông, đều ở mực nước chung. */
export const RIVERS = [
  { w: 5, p: [[-640, -206], [-630, -178], [-600, -130], [-614, -72], [-578, -22], [-562, 20]] },
  { w: 4, p: [[-556, 70], [-546, 124], [-576, 182], [-562, 252], [-522, 302], [-558, 362], [-602, 420], [-566, 484], [-508, 524]] },
  { w: 3.4, p: [[-18, 664], [38, 644], [88, 602], [146, 616], [214, 590]] },
  { w: 3.4, p: [[206, -560], [296, -522], [380, -506], [482, -486]] },
];
/** Hồ ở mực nước chung [x, z, bán kính, độ dốc bờ]. */
export const LAKES2 = [
  [-560, 44, 48, 0.12],
  [-490, 532, 30, 0.1],
  [216, 418, 13, 1.2], // giếng trời giữa núi đá vôi
];
/** Hồ, suối có mặt nước riêng (ở trên cao): ws là mực nước, tính khi nạp. hot: suối nước nóng. */
export const POOLS = [
  { x: -92, z: 590, r: 40, n: 'Biển Hồ' },
  { x: -424, z: -318, r: 7, hot: 1, n: 'Suối nước nóng' },
  { x: -408, z: -332, r: 5, hot: 1, n: 'Suối nước nóng' },
  { x: -440, z: -334, r: 4.2, hot: 1, n: 'Suối nước nóng' },
];
/** Hồ băng: mặt phẳng trơn. */
export const ICE = { x: 70, z: -580, r: 62, y: 11.4 };
export const iceIn = (x, z) => ICE.r - hypot(x - ICE.x, z - ICE.z) + (fbm(x * 0.04, z * 0.04, 2) - 0.5) * 14;
/** Thác nước đầu sông Đại Ngàn: vách cao, nước đổ từ vách xuống. */
export const FALLS = { x: -641, z: -214, w: 9, top: 24 };

// ---------- đường mòn, đèo qua vách núi quanh thung lũng ----------
export const PASSES = [
  [[-236, -62], [-300, -50], [-372, -34], [-450, -22]],
  [[-246, 236], [-310, 254], [-380, 276], [-452, 300]],
  [[88, -262], [104, -330], [118, -400], [122, -470]],
  [[-230, -196], [-306, -244], [-370, -288], [-432, -322]],
];
export const TRAILS2 = [
  [...PASSES[0], [-500, -40], [-524, -90], [-560, -150], [-606, -190]],
  [[-500, -40], [-496, 30], [-486, 110], [-506, 200], [-486, 262], [-452, 300]],
  [...PASSES[1], [-500, 344], [-520, 420], [-470, 500], [-424, 556]],
  [...PASSES[2], [96, -496], [30, -508], [-60, -540], [-150, -556]],
  [...PASSES[3], [-452, -372], [-478, -392]],
  [[-9, 258], [-20, 330], [-56, 420], [-70, 500], [-60, 546]],
  [[-56, 420], [40, 440], [130, 440], [196, 450], [232, 432]],
  [[-70, 500], [-170, 540], [-236, 600]],
  [[288, 118], [330, 92], [368, 60]],
  [[213, -165], [280, -150], [340, -120], [372, -92]],
  [[-486, 110], [-560, 118], [-622, 104], [-650, 84]],
  [[-404, -29], [-408, -19]],
  [[112, -484], [132, -500], [144, -505]],
  [[-506, 364], [-492, 372], [-484, 372]],
  [[-520, 420], [-532, 432]],
  [[-470, 500], [-530, 552], [-586, 566]],
  [[330, 92], [344, 95]],
  [[30, -508], [14, -515]],
];

/** Hầm mỏ: cửa ở (x, z), quay mặt về hướng a; k là khóa kiểu hang trong mines.js. cols: vật cản quanh cửa [x, z, r] cục bộ. */
const MC = [[-2.2, -0.2, 1.1], [2.2, -0.2, 1.1], [0, -2.6, 2.2], [-3.1, -2.6, 2], [3.1, -2.6, 2], [0, -1.5, 0.9]];
export const MINES = [
  { k: 'dongcu', n: 'Mỏ Đồng Cũ', x: -410, z: -12, a: PI, cols: MC },
  { k: 'bang', n: 'Hang Băng', x: 150, z: -505, a: -PI / 2, cols: MC },
  { k: 'vang', n: 'Mỏ Vàng Hẻm Đỏ', x: -478, z: 378, a: -2.5, cols: MC },
  { k: 'dungnham', n: 'Động Dung Nham', x: -486, z: -400, a: 0.94, cols: MC },
  { k: 'thachnhu', n: 'Động Thạch Nhũ', x: 250, z: 412, a: -0.73, cols: MC },
];
/** Các chỗ đặc biệt ngoài trời và dưới biển (places.js, sealife.js dựng hình). */
export const SPOTS = {
  cautau: { x: 361, z: 60, n: 38 },
  haidang: { x: 349, z: 98, a: -1.86 },
  thap: { x: -604, z: 566, a: PI / 2 },
  trong: { x: 704, z: 66 },
  tuong: { x: 655, z: 432 },
  xuong: { x: -542, z: 442 },
  cavoi: { x: 478, z: -352 },
  trai: { x: 6, z: -522, a: -0.6 },
  tau: { x: 474, z: -70, a: 0.7 }, // tàu đắm
  thanh: { x: 566, z: 64 }, // thành cổ dưới đáy Hố Xanh
  ruongthap: { x: -605, z: 560.5, a: PI / 2, gold: 1 },
  ruongtrong: { x: 699, z: 68.2, a: 1.9, gold: 1 },
  ruongtuong: { x: 656.5, z: 435.4, a: 0.2, gold: 1 },
  ruongxuong: { x: -538.6, z: 449, a: -1.2 },
  ruongbang: { x: 8.6, z: -519.4, a: -0.4 },
  ruongdua: { x: 571, z: -201, a: 2.4, gold: 1 },
};
/** Nền phẳng cho cửa mỏ, tháp cổ, hải đăng...: [x, z, bán kính, cao thêm]. */
export const PADS = [
  Object.assign([-664, 72, 12, 0.6], { mother: 1 }), // Cây Mẹ, cổ thụ lớn nhất
  ...MINES.map((m) => [m.x + sin(m.a) * 2.5, m.z + cos(m.a) * 2.5, 5.5, 0]),
  [SPOTS.haidang.x, SPOTS.haidang.z, 4, 1.4],
  [SPOTS.thap.x + 3, SPOTS.thap.z, 15, 0.3],
  [SPOTS.trong.x, SPOTS.trong.z, 9, -1],
  [SPOTS.tuong.x, SPOTS.tuong.z + 4, 12, 0],
  [SPOTS.xuong.x, SPOTS.xuong.z, 9, 0],
  [SPOTS.trai.x, SPOTS.trai.z, 5, 0],
  [SPOTS.tau.x, SPOTS.tau.z, 10, -1.6],
  [SPOTS.thanh.x, SPOTS.thanh.z, 19, -10],
  // trại bộ lạc quái và đàn tế (toạ độ phải khớp TOC, DAN trong wardata.js)
  [-510, 150, 15, 0.2],
  [150, 450, 15, 0.2],
  [-430, 570, 16, 0.2],
  [-80, -590, 16, 0.2],
  [-480, -230, 16, 0.2],
  [-530, -70, 8, 0.4],
  [-510, 640, 8, 0.4],
  [90, -550, 8, 0.4],
  [-560, -680, 8, 0.4],
];
const padH = new Map();

// ---------- vách núi quanh thung lũng và ở mép bản đồ ----------
/** Phần cộng thêm vào độ cao: dãy núi vòng quanh thung lũng (hở phía đông và nam, có đèo), vách ở mép bản đồ. */
export function wallH(x, z, e0, s) {
  let h = 0;
  const n = fbm(x * 0.017 + 3, z * 0.017, 3) - 0.5, // cho chân núi uốn lượn, không thẳng tắp theo ô vuông
    e = e0 + min(0, n * 70),
    up = sm(294, 357, e) * (1 - sm(362, 436, e0 + n * 80));
  if (up > 0) {
    const th = (atan2(z, x) * 180) / PI;
    let k = 1 - sm(-56, -44, th) * (1 - sm(118, 134, th));
    if (k > 0) {
      for (const P of PASSES) k *= sm(10, 40, segDT(x, z, P)[0]);
      h += up * k * (24 + 24 * fbm(x * 0.02, z * 0.02));
    }
  }
  const o = max(-x, abs(z)) + min(0, n * 90);
  if (o > 715 && s < -20) h += sm(722, 788, o) * sm(-20, -80, s) * (34 + 40 * fbm(x * 0.018, z * 0.018));
  return h;
}

// ---------- núi đá vôi ----------
const KA = [
  [215, 440, 150],
  [430, 520, 200],
  [330, 620, 150],
];
const CELL = 42;
/** Cột núi đá vôi: h là độ cao nền, trả về độ cao đã có núi. */
function karst(x, z, h, keep) {
  let m = 0;
  for (const [a, b, r] of KA) m = max(m, 1 - sm(r * 0.7, r, hypot(x - a, z - b)));
  if (m < 0.02) return h;
  const ci = floor(x / CELL),
    cj = floor(z / CELL);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++) {
      const i = ci + a,
        j = cj + b,
        q = hash2(i, j, 5);
      if (q > 0.62 * m + 0.02) continue;
      const cx = (i + 0.2 + hash2(i, j, 1) * 0.6) * CELL,
        cz = (j + 0.2 + hash2(i, j, 2) * 0.6) * CELL,
        r = 7.5 + hash2(i, j, 3) * 8.5,
        d = hypot(x - cx, (z - cz) * (0.8 + hash2(i, j, 6) * 0.5)) + (fbm(x * 0.14, z * 0.14, 2) - 0.5) * 5;
      if (d > r * 1.25) continue;
      if (keep(cx, cz, r)) continue;
      const top = 15 + hash2(i, j, 4) * 24 + (fbm(x * 0.12 + 4, z * 0.12, 2) - 0.5) * 6;
      h = max(h, lerp(h, top - 5 * (d / r) * (d / r), 1 - sm(r * 0.74, r * 1.16, d)));
    }
  return h;
}
// chừa chỗ cho đường mòn, cửa động, giếng trời
const clearK = (x, z, r) =>
  PADS.some((p) => hypot(p[0] - x, p[1] - z) < p[2] + r + 3) ||
  hypot(x - 216, z - 418) < 18 + r ||
  segDT(x, z, TRAILS2[6])[0] < r + 3 ||
  segDT(x, z, RIVERS[2].p)[0] < r + 4;

const stepT = (q, s) => {
  const t = q / s;
  return (floor(t) + sm(0.55, 1, t - floor(t))) * s;
};
/** Độ cao riêng của từng vùng mới, chưa trộn. */
export function landH(b, x, z) {
  switch (b) {
    case 10: {
      // đồng băng: phẳng thoai thoải, thỉnh thoảng có gai băng nhọn
      const m = sm(0.6, 0.72, fbm(x * 0.013 + 6, z * 0.013, 2));
      return 11.5 + 6 * fbm(x * 0.011, z * 0.011, 3) + m * 20 * Math.pow(ridge(x * 0.035, z * 0.035, 3), 2);
    }
    case 11:
      return 5 + 8 * fbm(x * 0.016 + 4, z * 0.016) + 2.4 * ridge(x * 0.05, z * 0.05, 2);
    case 12:
      return 3 + 11 * fbm(x * 0.013 + 1, z * 0.013) + 1.6 * fbm(x * 0.06, z * 0.06, 2);
    case 13: {
      // sa mạc đỏ: đụn cát, núi mặt bàn xếp tầng
      const d = 4 * (1 - abs(2 * fbm(x * 0.02 + 4, z * 0.009, 3) - 1)),
        m = fbm(x * 0.0125 + 21, z * 0.0125 + 3, 3) + (fbm(x * 0.06, z * 0.06, 2) - 0.5) * 0.04;
      return 2 + d + 13 * sm(0.545, 0.575, m) + 11 * sm(0.625, 0.65, m) + 9 * sm(0.7, 0.72, m);
    }
    case 14:
      // đồi chè: đồi tròn đều, chia bậc nhỏ theo luống
      return stepT(3.5 + 21 * fbm(x * 0.0125 + 8, z * 0.0125, 2), 0.85);
    case 15:
      return 2 + 4.5 * fbm(x * 0.025, z * 0.025, 3);
    case 16:
      return 1.6 + 2.2 * fbm(x * 0.03 + 2, z * 0.03, 2);
  }
  return 0;
}
/** Phần chung sau khi đã trộn các vùng: núi lửa, sông hồ, biển, đảo, núi đá vôi, vách, nền phẳng. h là độ cao nền đã trộn. */
export function shape(x, z, h, s, isle, noPad) {
  const e = max(abs(x), abs(z));
  h = volcano(x, z, h);
  // thềm vách thác nước
  {
    const u = x - FALLS.x,
      v = z - FALLS.z;
    if (abs(u) < 70 && v < 8 && v > -70) {
      const k = (1 - sm(26, 62, abs(u + (vn(z * 0.1, 2) - 0.5) * 10))) * sm(8, 2, v + (1 - sm(0, 9, abs(u))) * 4) * sm(-70, -30, v);
      h = max(h, lerp(h, FALLS.top + 3 * vn(x * 0.07, z * 0.07) - 2.4 * (1 - sm(3, 8, abs(u))), k));
    }
  }
  for (const [a, b, r, k] of LAKES2) {
    const d0 = hypot(x - a, z - b);
    if (d0 > r + 34) continue;
    const L = r - d0 + (fbm(x * 0.05, z * 0.05, 3) - 0.5) * min(14, r * 0.5),
      w = k > 1 ? 3 : 16;
    if (L > -w) h = lerp(h, min(h, L > 0 ? WL - min(k > 1 ? 9 : 4.5, 0.35 + L * (k > 1 ? 2 : 0.2)) : WL + 0.18 - L * k), sm(-w, 0, L));
  }
  for (const R of RIVERS) {
    const q = R.box;
    if (x < q[0] || x > q[1] || z < q[2] || z > q[3]) continue;
    const d = segDT(x, z, R.p)[0] + (fbm(x * 0.05, z * 0.05, 2) - 0.5) * 7,
      W = 24;
    if (d < W) {
      const bed = WL - 0.7 - 0.6 * (1 - sm(0, R.w, d)) + max(0, d - R.w) * 0.24;
      h = lerp(h, min(h, bed), 1 - sm(R.w + 3, W, d));
    }
  }
  const ld = lavaD(x, z);
  if (ld < 6) h -= 1.3 * (1 - sm(1.6, 4.4, ld)) - 0.7 * sm(3, 4.2, ld) * (1 - sm(4.2, 6, ld));
  const ic = e > 400 && z < -440 ? iceIn(x, z) : -99;
  if (ic > -14) h = lerp(h, ic > 0 ? ICE.y : ICE.y + 0.3 - ic * 0.12, sm(-14, 0, ic));
  for (const p of POOLS) {
    const d = hypot(x - p.x, z - p.z) + (fbm(x * 0.07, z * 0.07, 2) - 0.5) * min(8, p.r * 0.35);
    if (d > p.r + 18 || p.ws == null) continue;
    const bowl = d < p.r ? p.ws - min(p.hot ? 1 : 6, (p.r - d) * 0.28 + 0.1) : p.ws + 0.35 + (d - p.r) * 0.04;
    h = lerp(h, bowl, 1 - sm(p.r + 2, p.r + 18, d));
  }
  // biển và bờ biển
  if (s > 0) h = seaFloor(x, z, s);
  else if (s > -80) {
    const t = -s;
    if (isle >= 0) {
      const I = ISLES[isle],
        k = sm(I.r * 0.16, I.r * 0.72, t);
      h = WL + min(t, 40) * 0.075 + I.h * k * (0.72 + 0.56 * fbm(x * 0.04, z * 0.04, 3));
    } else h = lerp(WL + t * 0.055, h, sm(12, 66, t));
  }
  h = karst(x, z, h, clearK);
  h += wallH(x, z, e, s);
  if (!noPad)
    for (const p of PADS) {
      const d = hypot(x - p[0], z - p[1]);
      if (d < p[2] + 9) {
        let y = padH.get(p);
        if (y == null) padH.set(p, (y = padBase(p[0], p[1]) + p[3]));
        h = lerp(y, h, sm(p[2], p[2] + 9, d));
      }
    }
  return h;
}
let padBase = () => 0;
/** terrain.js đưa hàm độ cao (chưa có nền phẳng) để tính mực nước các hồ trên cao và nền phẳng. */
export function initLands(raw) {
  for (const R of RIVERS) {
    const X = R.p.map((q) => q[0]),
      Z = R.p.map((q) => q[1]);
    R.box = [min(...X) - 34, max(...X) + 34, min(...Z) - 34, max(...Z) + 34];
  }
  for (const p of POOLS) {
    // mực nước thấp hơn chỗ thấp nhất quanh bờ một chút
    let y = 1e9;
    for (let a = 0; a < 6.28; a += 0.5) y = min(y, raw(p.x + cos(a) * (p.r + 3), p.z + sin(a) * (p.r + 3)));
    p.ws = y - 0.1;
  }
  padBase = raw;
}
/** Hồ trên cao ở (x, z): trả về hồ hoặc null. */
export function poolAt(x, z) {
  for (const p of POOLS) if (hypot(x - p.x, z - p.z) < p.r + 1.5) return p;
  return null;
}
