/*
 * Bố cục các làng (dữ liệu thuần, không có three.js): mỗi làng một kiểu riêng theo địa hình chỗ đó.
 * terrain.js gọi vInit() rồi vTerrain() để san nền nhà, đắp gò, đào ao, khơi suối, đắp nền cầu tàu;
 * vDraw() vẽ đường làng, sân đất lên bản đồ đường mòn; village.js dựng mô hình theo các mục ở đây.
 *
 * Toạ độ trong bảng là toạ độ tương đối với tâm làng (x, z), được đổi sang toạ độ thế giới khi nạp.
 * Góc a là rotation.y: mặt trước (+z) của vật nhìn về (sin a, cos a).
 * Các loại mục: h (nhà), dinh, gate, da (cây đa), well, neu (cây nêu), yard (sân), pond (ao), stream (suối),
 * bridge, stones (đá kê), paddy (ruộng nước), field (ruộng cạn), flow (luống hoa), pen (chuồng), road, mound (gò),
 * tree (fruit, maple, palm, tre, cactus), lamp, hay, hive, boat, pier, rack (giàn phơi cá), cacti.
 */
import { BUILD } from './data.js';

const { PI, sin, cos, hypot, atan2, abs, max, min, floor, round } = Math;
const T = 1.3;
const sm = (a, b, v) => {
  v = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return v * v * (3 - 2 * v);
};
const lerp = (a, b, t) => a + (b - a) * t;
/** Góc quay để vật ở (x, z) nhìn về (tx, tz). */
const face = (x, z, tx, tz) => atan2(tx - x, tz - z);
const deg = (d) => (d * PI) / 180;

/** Điểm cách đầu đường gấp khúc P một đoạn s, lệch sang ngang off (dương: bên phải khi đi xuôi). */
function along(P, s, off = 0) {
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      l = hypot(bx - ax, bz - az);
    if (s <= l || i == P.length - 2) {
      const dx = (bx - ax) / l,
        dz = (bz - az) / l,
        x = ax + dx * s - dz * off,
        z = az + dz * s + dx * off;
      return { x, z, dir: atan2(dx, dz), sx: ax + dx * s, sz: az + dz * s };
    }
    s -= l;
  }
}
const plen = (P) => P.slice(1).reduce((s, p, i) => s + hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
/** Nhà hai bên đường P: s (mét dọc đường), off (lệch ngang, âm là bên trái), mặt nhà nhìn ra đường. */
const street = (P, b, s, off) => {
  const q = along(P, s, off);
  return { t: 'h', b, x: q.x, z: q.z, a: face(q.x, q.z, q.sx, q.sz) };
};
/** Các khóm tre theo vòng elip, bỏ qua các khoảng góc gaps [[từ, tới] độ]. */
function hedge(cx, cz, rx, rz, step, gaps) {
  const L = [];
  for (let d = 0; d < 360; d += step) {
    if (gaps.some(([a, b]) => d >= a && d <= b)) continue;
    const j = sin(d * 12.9) * 0.6;
    L.push({ t: 'tree', k: 'tre', x: cx + cos(deg(d)) * (rx + j), z: cz + sin(deg(d)) * (rz + j), s: 0.9 + 0.2 * abs(sin(d * 7.1)) });
  }
  return L;
}

/* ================= Làng Lúa: làng Bắc Bộ có lũy tre, cổng, đình, cây đa, giếng, ao, ruộng bậc thang ================= */
const LUA = {
  k: 'lua',
  n: 'Làng Lúa',
  x: 0,
  z: 123,
  area: [
    [0, -3, 31],
    [0, 34, 27],
  ],
  flat: { x: 0, z: -4, r: 24, k: 0.85 },
  folk: [
    [3, -7],
    [-5, -5],
  ],
  ducks: [[-11, -10.5, 1.6]],
  items: [
    { t: 'yard', x: 0, z: -1, w: 12, d: 7.5, brick: 1 },
    { t: 'dinh', x: 0, z: 6.4, a: PI },
    { t: 'gate', st: 'gach', x: -2, z: -25, a: 0 },
    { t: 'pond', x: -11, z: -10.5, r: 4, lotus: 1 }, // ao sen cạnh sân đình, cách xa đường vào cổng
    { t: 'da', x: 8.5, z: -12 },
    { t: 'well', x: 9.5, z: -2 },
    { t: 'road', w: 2.6, pts: [[-2, -36], [-2, -25], [-1.5, -10], [0, -5]] },
    { t: 'road', w: 1.8, pts: [[-1.8, -21.5], [10, -21]] },
    { t: 'road', w: 1.8, pts: [[-1.6, -16.5], [16, -15]] },
    { t: 'road', w: 1.8, pts: [[-1.9, -20], [-16, -17.5]] },
    { t: 'road', w: 1.8, pts: [[-6, -3], [-17, -3]] },
    { t: 'road', w: 1.8, pts: [[6, -0.5], [17, 0]] },
    { t: 'road', w: 1.8, pts: [[-6.5, 2], [-7, 12], [-16, 11]] },
    { t: 'road', w: 1.8, pts: [[6.5, 2], [7, 13], [16, 13]] },
    { t: 'road', w: 1.8, pts: [[-7, 12], [-2.5, 17], [0, 52]] },
    { t: 'h', b: 'nhangoi', x: -19, z: -17, a: PI / 2 },
    { t: 'h', b: 'nhaL', x: -20, z: -3, a: PI / 2 },
    { t: 'h', b: 'nha', x: -18, z: 11, a: PI / 2 },
    { t: 'h', b: 'nha2tang', x: 19.5, z: -15, a: -PI / 2 },
    { t: 'h', b: 'nhatre', x: 19, z: 0, a: -PI / 2 },
    { t: 'h', b: 'nhachua', x: 18, z: 13, a: -PI / 2 },
    { t: 'h', b: 'nha', x: 12, z: -21.5, a: -PI / 2 },
    { t: 'pen', shape: 'rect', x: -25, z: 15.5, w: 4.4, d: 4, a: PI / 2, wall: 'da', shelter: 1, ani: { lon: 3 } },
    // ruộng bậc thang: hai cột ruộng, bốn bậc lên sườn đồi phía nam, đường mòn đi giữa
    ...[22.25, 30.75, 39.25, 47.75].flatMap((z) => [
      { t: 'paddy', x: -14.5, z, w: 17.5, d: 6.5 },
      { t: 'paddy', x: 14.5, z, w: 17.5, d: 6.5 },
    ]),
    { t: 'hay', x: -10, z: 15.5, s: 1 },
    { t: 'hay', x: 10, z: 17, s: 0.85 },
    { t: 'lamp', x: -5.2, z: -4.2 },
    { t: 'lamp', x: 5.2, z: -4.2 },
    { t: 'tree', k: 'fruit', x: -6, z: -22 },
    { t: 'tree', k: 'fruit', x: 13, z: 6 },
    { t: 'tree', k: 'fruit', x: -13, z: 5 },
    { t: 'tree', k: 'fruit', x: 13, z: -7 },
    { t: 'tree', k: 'fruit', x: -16, z: -12 },
    // lũy tre bao quanh làng, chừa cổng phía bắc và phía ruộng
    ...hedge(0, -4, 28, 25, 11, [
      [22, 172],
      [257, 275],
    ]),
  ],
  ani: [
    { k: 'trau', x: -14.5, z: 30.75, rad: 7 },
    { k: 'trau', x: 14.5, z: 30.75, rad: 7 },
    { k: 'trau', x: -14.5, z: 43.5, rad: 6 },
    ...[0, 1, 2].map(() => ({ k: 'hen', x: -12, z: -4, rad: 5 })),
    ...[0, 1, 2].map(() => ({ k: 'hen', x: 12, z: -9, rad: 4 })),
  ],
};

/* ================= Làng Hoa: bên sông, suối uốn qua làng, cối xay gió trên gò, luống hoa sọc màu ================= */
const HOA = {
  k: 'hoa',
  n: 'Làng Hoa',
  x: 94,
  z: -112,
  area: [[0, 0, 34]],
  flat: { x: 0, z: 0, r: 28, k: 0.55 },
  folk: [
    [-7, 22],
    [-3, -5],
  ],
  ducks: [[34, 2, 3]],
  items: [
    { t: 'mound', x: -12, z: -12, r: 8, h: 2.2 },
    { t: 'h', b: 'nhacoi', x: -12, z: -12, a: 1.44 },
    { t: 'stream', w: 1.0, pts: [[-40, -4], [-26, 1], [-13, 4], [0, 2], [10, 5], [20, 3], [30, 5], [42, 5]] },
    { t: 'bridge', st: 'go', x: -2.6, z: 2.4, a: 2.69, len: 6 },
    { t: 'bridge', st: 'go', x: 17, z: 3.6, a: 0, len: 6 },
    { t: 'road', w: 1.8, pts: [[3.7, -10], [17, -12]] },
    { t: 'road', w: 1.8, pts: [[17, -12], [17, 14]] },
    { t: 'road', w: 1.8, pts: [[-19, 11], [-7.5, 11.5]] },
    { t: 'h', b: 'nhatron', x: 8, z: -7.5, a: -PI / 2 },
    { t: 'h', b: 'nha', x: 21, z: -11, a: -PI / 2 },
    { t: 'h', b: 'nhatron', x: -21, z: 11, a: PI / 2 },
    { t: 'h', b: 'nhatron', x: -3, z: 18, a: -PI / 2 },
    { t: 'h', b: 'nhanam', x: 11, z: 14, a: PI },
    { t: 'flow', x: 3, z: 26, w: 12, d: 6, cols: ['#f07aa8', '#ffffff', '#f6bd3a', '#8f6fc4'] },
    { t: 'flow', x: 19, z: 22, w: 9, d: 9, cols: ['#e2502e', '#f6bd3a', '#f07aa8'] },
    { t: 'flow', x: -27, z: -16, w: 8, d: 9, cols: ['#8f6fc4', '#ffffff', '#4fa3b8'] },
    { t: 'pen', shape: 'rect', x: -4, z: -26, w: 11, d: 7, a: PI / 2, wall: 'go', ani: { bo: 2, cuu: 3 } },
    { t: 'hive', x: -26, z: 18, a: PI / 2 },
    { t: 'hive', x: -26, z: 20.5, a: PI / 2 },
    { t: 'hive', x: -26, z: 23, a: PI / 2 },
    { t: 'gate', st: 'hoa', x: -20, z: 24, a: 2.356 },
    { t: 'tree', k: 'fruit', x: -20, z: -28 },
    { t: 'tree', k: 'fruit', x: 25, z: -18 },
    { t: 'tree', k: 'fruit', x: -32, z: 8 },
    { t: 'tree', k: 'fruit', x: 26, z: 13 },
    { t: 'lamp', x: 5, z: -4 },
    { t: 'lamp', x: -16, z: 8.5 },
    { t: 'lamp', x: 7.5, z: 17 },
    { t: 'lamp', x: 18.5, z: -6 },
  ],
  ani: [
    ...[0, 1, 2].map(() => ({ k: 'hen', x: 4, z: -2, rad: 4 })),
    ...[0, 1].map(() => ({ k: 'hen', x: -15, z: 15, rad: 4 })),
  ],
};

/* ================= Làng Tre: làng Tây Nguyên trên đồi, nhà rông giữa sân tròn, cây nêu, suối xuống ao cá ================= */
const ring = (b, d, r = 17.5) => {
  const x = cos(deg(d)) * r,
    z = sin(deg(d)) * r;
  return { t: 'h', b, x, z, a: face(x, z, 0, 0) };
};
const TRE = {
  k: 'tre',
  n: 'Làng Tre',
  x: 201,
  z: -147,
  area: [[0, 0, 31]],
  flat: { x: 0, z: -3, r: 17, k: 0.9 },
  folk: [
    [-3, -7.5],
    [5, 3],
  ],
  ducks: [[24, 21, 2]],
  items: [
    { t: 'yard', x: 0, z: 0, r: 9.5 },
    { t: 'neu', x: 0, z: 1 },
    { t: 'h', b: 'nharong', x: 0, z: -14.75, a: 0 },
    ring('nhatre', 20),
    ring('nhatre', 60),
    ring('nhatron', 100),
    ring('nhatre', 140),
    ring('nhatre', 210),
    ring('nhatre', 330),
    { t: 'stream', w: 0.9, pts: [[32, -33], [28, -16], [30, -2], [27, 10], [24, 18]] },
    { t: 'pond', x: 24, z: 21, r: 4.5 },
    { t: 'stones', pts: [[25, -6], [34, -6]] },
    { t: 'gate', st: 'tre', x: -22, z: 2.1, a: 2.008 },
    { t: 'field', crop: 'bao', x: -21, z: 16, w: 9, d: 7, fence: 'tre' },
    { t: 'field', crop: 'bi', x: -22, z: -17, w: 8, d: 6, fence: 'tre' },
    { t: 'lamp', x: 7, z: 6.5 },
    { t: 'lamp', x: -7, z: 6.5 },
    ...[
      [-27, -9],
      [-12, -25],
      [4, -27],
      [19, -23],
      [-29, 23],
      [-10, 27],
      [10, 26],
      [-5, 28],
    ].map(([x, z]) => ({ t: 'tree', k: 'tre', x, z, s: 1 })),
  ],
  ani: [
    { k: 'londen', x: 9, z: 8, rad: 4 },
    { k: 'londen', x: -8, z: 10, rad: 4 },
    { k: 'londen', x: -10, z: -6, rad: 4 },
    { k: 'londen', x: 10, z: -6, rad: 4 },
    ...[0, 1, 2, 3, 4].map(() => ({ k: 'hen', x: 0, z: 5, rad: 6 })),
    { k: 'trau', x: 14, z: 25, rad: 4 },
  ],
};

/* ================= Làng Phong: làng một phố dọc đường mòn, hai cổng, nhà thờ họ, hồ sen, cầu đá ================= */
const PS = [
  [37, -6.2],
  [-2, 3],
  [-37, -4.2],
];
const PL = plen(PS);
const phong = (() => {
  const nhaba = street(PS, 'nhaba', 50, 11.5),
    yd = along(PS, 50, 5.6),
    br = along(PS, 33, 0);
  const trees = [12.5, 27, 41, 56, 69].flatMap((s) =>
    [-4.3, 4.3].map((o) => {
      const q = along(PS, s, o);
      return { t: 'tree', k: 'maple', x: q.x, z: q.z };
    }),
  );
  const lamps = [17, 37, 53, 66].map((s, i) => {
    const q = along(PS, s, i % 2 ? 2.6 : -2.6);
    return { t: 'lamp', x: q.x, z: q.z };
  });
  const g0 = along(PS, 1.5),
    g1 = along(PS, PL - 1.5);
  return [
    street(PS, 'nhangoi', 6, -8.6),
    street(PS, 'nhaL', 20, -8.6),
    street(PS, 'nha', 46, -7.6),
    street(PS, 'nhada', 60, -7.6),
    street(PS, 'nhachua', 8, 7.6),
    street(PS, 'nha', 22, 7.6),
    { ...yd, t: 'yard', w: 8.5, d: 5, a: nhaba.a, brick: 1, dir: undefined },
    nhaba,
    street(PS, 'nhatron', 64, 7.6),
    { t: 'gate', st: 'gach', x: g0.x, z: g0.z, a: g0.dir },
    { t: 'gate', st: 'gach', x: g1.x, z: g1.z, a: g1.dir },
    { t: 'stream', w: 0.9, pts: [[2, -32], [4, -14], [br.x, br.z], [6, 13], [8, 17]] },
    { t: 'pond', x: 8, z: 22, r: 6.5, lotus: 1 },
    { t: 'bridge', st: 'da', x: br.x, z: br.z, a: br.dir, len: 6.5 },
    { t: 'pen', shape: 'rect', x: -10, z: -21, w: 10, d: 7, a: 0, wall: 'go', ani: { bo: 3 } },
    { t: 'pen', shape: 'rect', x: 22, z: -21, w: 5, d: 4, a: 0, wall: 'da', shelter: 1, ani: { lon: 2 } },
    { t: 'field', crop: 'bi', x: 24, z: 17, w: 10, d: 7 },
    { t: 'field', crop: 'den', x: -30, z: 17, w: 8, d: 6 },
    { t: 'hay', x: 32, z: 11, s: 0.9 },
    ...trees,
    ...lamps,
  ];
})();
const PHONG = {
  k: 'phong',
  n: 'Làng Phong',
  x: -155,
  z: 8,
  area: [...Array(10)].map((_, i) => {
    const q = along(PS, (i / 9) * PL);
    return [q.x, q.z, 22];
  }),
  folk: [
    [along(PS, 50, 4).x, along(PS, 50, 4).z],
    [along(PS, 24, -3.5).x, along(PS, 24, -3.5).z],
  ],
  ducks: [[8, 22, 3]],
  items: phong,
  ani: [
    { k: 'hen', x: -2, z: -9, rad: 4 },
    { k: 'hen', x: -2, z: -9, rad: 4 },
    { k: 'hen', x: 21, z: 10, rad: 3.5 },
    { k: 'hen', x: 21, z: 10, rad: 3.5 },
  ],
};

/* ================= Làng Cát: ốc đảo giữa đồi cát, nhà đá quây quanh hồ, hàng cọ, vườn xương rồng ================= */
const oasis = (b, d, r = 17) => {
  const x = -4 + cos(deg(d)) * r,
    z = -12 + sin(deg(d)) * r;
  return { t: 'h', b, x, z, a: face(x, z, -4, -12) };
};
const CAT = {
  k: 'cat',
  n: 'Làng Cát',
  x: -192,
  z: 201,
  area: [[0, -4, 33]],
  flat: { x: -4, z: -12, r: 25, k: 0.75 },
  folk: [
    [4, -2],
    [-12, 0],
  ],
  items: [
    { t: 'pond', x: -4, z: -12, r: 7 },
    ...[0, 40, 80, 120, 160, 200, 240, 280, 320].map((d) => ({ t: 'tree', k: 'palm', x: -4 + cos(deg(d + 15)) * 10, z: -12 + sin(deg(d + 15)) * 10, s: 0.9 + (d % 80) / 200 })),
    oasis('nhada', 160),
    oasis('nhathap', 205),
    oasis('nhada', 250),
    oasis('nhanam', 295),
    oasis('nhatron', 340),
    oasis('nhada', 20),
    { t: 'pen', shape: 'round', x: 20, z: 14, r: 5, gate: -PI / 2, wall: 'da', ani: { cuu: 5, bo: 1 } },
    { t: 'cacti', x: 0, z: 22, w: 10, d: 6 },
    { t: 'field', crop: 'den', x: -24, z: 24, w: 8, d: 6 },
    { t: 'well', x: 9, z: 5 },
    { t: 'gate', st: 'cat', x: 30, z: -10, a: -1.107 },
    ...[45, 135, 225, 315].map((d) => ({ t: 'lamp', x: -4 + cos(deg(d)) * 12.5, z: -12 + sin(deg(d)) * 12.5 })),
  ],
  ani: [0, 1, 2].map(() => ({ k: 'hen', x: -6, z: 4, rad: 5 })),
};

/* ================= Làng Chài: bờ Hồ Gương, cầu tàu, nhà sàn trên mặt nước, thuyền, giàn phơi cá ================= */
const CHAI = {
  k: 'chai',
  n: 'Làng Chài',
  x: 109,
  z: 12,
  area: [
    [-2, 0, 28],
    [30, 2, 14],
  ],
  folk: [
    [6, -1],
    [-2, -4],
  ],
  items: [
    { t: 'h', b: 'nha', x: -5, z: 8, a: PI / 2 },
    { t: 'h', b: 'nhanam', x: -12, z: -4, a: PI / 2 },
    { t: 'h', b: 'nhatre', x: 2, z: -12, a: 0 },
    { t: 'pier', w: 2.4, pts: [[7, 2], [38.4, 2]] },
    { t: 'pier', w: 1.6, pts: [[24, -2.4], [24, 1]] },
    { t: 'pier', w: 1.6, pts: [[30, 6.4], [30, 3]] },
    { t: 'h', b: 'nhatre', x: 24, z: -4.5, a: 0, water: 1 },
    { t: 'h', b: 'nhatre', x: 30, z: 8.6, a: PI, water: 1 },
    { t: 'h', b: 'nhatre', x: 40.6, z: 2, a: -PI / 2, water: 1 },
    { t: 'boat', x: 18, z: -7, a: 0.3 },
    { t: 'boat', x: 19, z: 9, a: -0.2 },
    { t: 'boat', x: 34, z: -4, a: 1.4 },
    { t: 'boat', x: 36, z: 9.5, a: 0.9 },
    { t: 'rack', x: 3, z: -4, a: 0.5 },
    { t: 'rack', x: 4, z: 12, a: 0.2 },
    { t: 'rack', x: -3, z: 16, a: 0 },
    { t: 'tree', k: 'palm', x: 8, z: -10 },
    { t: 'tree', k: 'palm', x: 9, z: 16 },
    { t: 'tree', k: 'palm', x: -11, z: 14 },
    { t: 'tree', k: 'palm', x: -17, z: 5 },
    { t: 'gate', st: 'go', x: -16, z: -15.2, a: 1.207 },
    { t: 'lamp', x: 14, z: 3.6 },
    { t: 'lamp', x: 26, z: 3.6 },
    { t: 'lamp', x: 36, z: 0.4 },
    { t: 'hay', x: -9, z: -13, s: 0.7 },
  ],
  ani: [
    ...[0, 1, 2, 3].map(() => ({ k: 'hen', x: -4, z: 0, rad: 5 })),
    { k: 'lon', x: -10, z: 11, rad: 3 },
  ],
};

export const VILLAGES = [LUA, HOA, TRE, PHONG, CAT, CHAI];

/* ---------- đổi sang toạ độ thế giới, tính va chạm và nền ---------- */
const P2 = (V, p) => [p[0] + V.x, p[1] + V.z];
for (const V of VILLAGES) {
  for (const o of V.items) {
    if (o.x != null) ((o.x += V.x), (o.z += V.z));
    if (o.pts) o.pts = o.pts.map((p) => P2(V, p));
  }
  for (const a of V.ani) ((a.x += V.x), (a.z += V.z));
  V.folk = V.folk.map((p) => P2(V, p));
  V.ducks = (V.ducks || []).map(([x, z, r]) => [x + V.x, z + V.z, r]);
  V.area = V.area.map(([x, z, r]) => [x + V.x, z + V.z, r]);
  if (V.flat) ((V.flat.x += V.x), (V.flat.z += V.z));
  V.cx = V.x;
  V.cz = V.z;
  const xs = V.area.flatMap(([x, , r]) => [x - r, x + r]),
    zs = V.area.flatMap(([, z, r]) => [z - r, z + r]);
  V.box = [min(...xs) - 14, max(...xs) + 14, min(...zs) - 14, max(...zs) + 14];

  // va chạm: c vòng tròn [x, z, r], r hình chữ nhật {x, z, a, hw, hd}, s đoạn thẳng [x1, z1, x2, z2]
  const col = (V.col = { c: [], r: [], s: [] }),
    pads = (V.pads = []);
  const rect = (o, hw, hd) => ({ x: o.x, z: o.z, a: o.a || 0, hw, hd });
  const loc = (o, lx, lz) => [o.x + lx * cos(o.a || 0) + lz * sin(o.a || 0), o.z - lx * sin(o.a || 0) + lz * cos(o.a || 0)];
  for (const o of V.items) {
    switch (o.t) {
      case 'h': {
        const B = BUILD[o.b];
        o.hw = (B.w * T) / 2;
        o.hd = (B.d * T) / 2;
        col.r.push(rect(o, o.hw - 0.05, o.hd - 0.05));
        if (!o.water) pads.push({ ...rect(o, o.hw + 0.7, o.hd + 1.1), bl: 2.5 });
        break;
      }
      case 'dinh':
        col.r.push(rect(o, 5.2, 3.6));
        pads.push({ ...rect(o, 5.8, 5.0), bl: 3 });
        break;
      case 'gate': {
        const wide = o.st == 'gach' || o.st == 'cat';
        for (const s of [-1, 1]) {
          col.c.push([...loc(o, s * 2.0, 0), wide ? 0.62 : 0.28]);
          if (wide) col.s.push([...loc(o, s * 2.55, 0), ...loc(o, s * 4.6, 0)]);
        }
        pads.push({ ...rect(o, 5, 2), bl: 2.5 });
        break;
      }
      case 'da':
        col.c.push([o.x, o.z, 1.5]);
        pads.push({ x: o.x, z: o.z, r: 3, bl: 3 });
        break;
      case 'well':
        col.c.push([o.x, o.z, 0.9]);
        break;
      case 'neu':
        col.c.push([o.x, o.z, 0.35]);
        break;
      case 'tree':
        col.c.push([o.x, o.z, { tre: 0.8, palm: 0.3, cactus: 0.4 }[o.k] || 0.35]);
        break;
      case 'hive':
        col.c.push([o.x, o.z, 0.45]);
        break;
      case 'hay':
        col.c.push([o.x, o.z, 0.95 * (o.s || 1)]);
        break;
      case 'yard':
        pads.push(o.r ? { x: o.x, z: o.z, r: o.r + 0.5, bl: 3 } : { ...rect(o, o.w / 2 + 0.4, o.d / 2 + 0.4), bl: 2.5 });
        break;
      case 'paddy':
        pads.push({ ...rect(o, o.w / 2 + 0.3, o.d / 2 + 0.3), bl: 1.4, paddy: 1 });
        break;
      case 'field':
      case 'flow':
        pads.push({ ...rect(o, o.w / 2 + 0.4, o.d / 2 + 0.4), bl: 2.5 });
        if (o.fence) o.segs = rectSegs(o, o.w / 2 + 0.5, o.d / 2 + 0.5, 'front');
        if (o.segs) col.s.push(...o.segs);
        break;
      case 'pen': {
        o.segs = o.shape == 'round' ? roundSegs(o) : rectSegs(o, o.w / 2, o.d / 2, 'front');
        col.s.push(...o.segs);
        pads.push(o.shape == 'round' ? { x: o.x, z: o.z, r: o.r + 0.8, bl: 2.5 } : { ...rect(o, o.w / 2 + 0.8, o.d / 2 + 0.8), bl: 2.5 });
        // thú trong chuồng: nhà ở giữa chuồng, đi lại trong vòng rào
        const rad = (o.shape == 'round' ? o.r : min(o.w, o.d) / 2) - 1.1;
        for (const [k, n] of Object.entries(o.ani || {})) for (let i = 0; i < n; i++) V.ani.push({ k, x: o.x, z: o.z, rad: max(1, rad), pen: 1 });
        break;
      }
      case 'pier':
        o.pier = 1;
        break;
      case 'pond':
        // ao nằm trên nền phẳng riêng, có mặt nước riêng (o.ws), không ai lội vào được
        pads.push({ x: o.x, z: o.z, r: o.r + 2.2, bl: 3 });
        col.c.push([o.x, o.z, o.r - 0.3]);
        break;
    }
  }
}
/* ---------- chỗ dân làng đến theo giờ ----------
 * V.spots.nha: trước cửa từng nhà trên bờ; lam: chỗ làm (ruộng, vườn, luống hoa, chuồng, cầu tàu, giàn phơi, tổ ong);
 * san: chỗ nghỉ (sân đình, gốc đa, giếng, cây nêu, gò). Mỗi chỗ: x, z, hướng ry, việc act, dáng pose, loại k.
 */
for (const V of VILLAGES) {
  const S = (V.spots = { nha: [], lam: [], san: [] }),
    loc = (o, lx, lz) => [o.x + lx * cos(o.a || 0) + lz * sin(o.a || 0), o.z - lx * sin(o.a || 0) + lz * cos(o.a || 0)],
    add = (g, [x, z], ry, act, pose, k, at) => S[g].push({ x, z, ry, act, pose, k, at });
  let np = 0;
  for (const o of V.items) {
    const a = o.a || 0;
    switch (o.t) {
      case 'h':
        if (!o.water) add('nha', loc(o, 0, o.hd + 1.3), a, 'nghỉ trước hiên nhà', 'idle', 'h');
        break;
      case 'paddy':
        add('lam', loc(o, (np++ % 2 ? 1 : -1) * o.w * 0.2, 0), a + PI / 2, 'cấy lúa', 'bend', 'paddy');
        break;
      case 'field':
        add('lam', loc(o, o.w * 0.18, o.fence ? o.d / 2 - 1.1 : 0), a + PI, 'làm vườn', 'hoe', 'field');
        break;
      case 'flow':
        add('lam', loc(o, -o.w * 0.2, o.d / 2 - 0.8), a + PI, 'chăm hoa', 'crouch', 'flow');
        break;
      case 'pen':
        if (o.shape == 'round') add('lam', [o.x + cos(o.gate) * (o.r + 1.1), o.z + sin(o.gate) * (o.r + 1.1)], face(o.x + cos(o.gate) * o.r, o.z + sin(o.gate) * o.r, o.x, o.z), 'cho thú ăn', 'feed', 'pen');
        else add('lam', loc(o, 0, o.d / 2 + 1.1), a + PI, 'cho thú ăn', 'feed', 'pen');
        break;
      case 'pier': {
        // ngồi mép cầu tàu thả câu: đứng trên phần sàn chắc chắn, dáng ngồi nhích ra mép
        if (o.w < 2) break;
        const [p, q] = o.pts.slice(-2),
          l = hypot(q[0] - p[0], q[1] - p[1]),
          dx = (q[0] - p[0]) / l,
          dz = (q[1] - p[1]) / l;
        for (const [t, sd] of [
          [0.62, 1],
          [0.4, -1],
        ])
          add('lam', [p[0] + dx * l * t + dz * sd * (o.w / 2 - 0.4), p[1] + dz * l * t - dx * sd * (o.w / 2 - 0.4)], atan2(dz * sd, -dx * sd), 'câu cá', 'fish', 'pier');
        break;
      }
      case 'rack':
        add('lam', loc(o, 0, 0.95), a + PI, 'phơi cá', 'reach', 'rack');
        break;
      case 'hive':
        add('lam', loc(o, 0, 1.1), a + PI, 'lấy mật ong', 'reach', 'hive');
        break;
      case 'yard': {
        const nearDinh = V.items.some((d) => d.t == 'dinh' && hypot(d.x - o.x, d.z - o.z) < 14);
        add('san', o.r ? [o.x + o.r * 0.45, o.z] : loc(o, o.w * 0.22, 0), a, 'tán chuyện', 'chat', 'yard', nearDinh ? 'sân đình' : 'sân làng');
        break;
      }
      case 'da':
        add('san', [o.x - 2.4, o.z + 0.6], face(o.x, o.z, o.x - 2.4, o.z + 0.6), 'hóng mát', 'sit', 'da', 'gốc đa');
        break;
      case 'well':
        add('san', [o.x + 1.7, o.z], -PI / 2, 'gánh nước', 'chat', 'well', 'giếng làng');
        break;
      case 'neu':
        add('san', [o.x, o.z + 2.2], PI, 'ngắm cây nêu', 'chat', 'neu', 'cây nêu');
        break;
      case 'mound':
        add('san', [o.x + o.r * 0.25, o.z + o.r * 0.25], -PI * 0.75, 'ngắm cối xay gió', 'chat', 'mound', 'gò cối xay');
        break;
    }
  }
  if (!S.san.length) add('san', [V.x, V.z], 0, 'dạo quanh làng', 'chat', 'yard', 'giữa làng');
  if (!S.nha.length) add('nha', V.folk[0], 0, 'nghỉ trước hiên nhà', 'idle', 'h');
  if (!S.lam.length) S.lam.push(...S.san);
}

/** Hàng rào tròn: các đoạn thẳng nối cột, chừa cổng rộng 2 m ở góc o.gate (góc theo atan2(dz, dx)). */
function roundSegs(o) {
  const g = 1.0 / o.r,
    a0 = o.gate + g,
    span = PI * 2 - 2 * g,
    n = max(10, round((span * o.r) / 1.5)),
    L = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (span * i) / n,
      b = a0 + (span * (i + 1)) / n;
    L.push([o.x + cos(a) * o.r, o.z + sin(a) * o.r, o.x + cos(b) * o.r, o.z + sin(b) * o.r]);
  }
  return L;
}
/** Hàng rào chữ nhật quanh o (đã quay góc o.a), chừa cổng rộng 2 m giữa cạnh trước (+z cục bộ). */
function rectSegs(o, hw, hd) {
  const c = cos(o.a || 0),
    s = sin(o.a || 0),
    W = (lx, lz) => [o.x + lx * c + lz * s, o.z - lx * s + lz * c],
    L = [];
  const side = (x1, z1, x2, z2) => L.push([...W(x1, z1), ...W(x2, z2)]);
  side(-hw, -hd, hw, -hd);
  side(-hw, -hd, -hw, hd);
  side(hw, -hd, hw, hd);
  side(-hw, hd, -1, hd);
  side(1, hd, hw, hd);
  return L;
}

/* ---------- địa hình ---------- */
let WLv = 0;
const segD = (x, z, P) => {
  let d = 1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      vx = bx - ax,
      vz = bz - az,
      t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    d = min(d, hypot(x - ax - vx * t, z - az - vz * t));
  }
  return d;
};
/** Khoảng cách từ (x, z) ra ngoài một nền (0 khi ở trong). */
function padOut(p, x, z) {
  if (p.r) return max(0, hypot(x - p.x, z - p.z) - p.r);
  const c = cos(p.a),
    s = sin(p.a),
    dx = x - p.x,
    dz = z - p.z,
    lx = abs(dx * c - dz * s) - p.hw,
    lz = abs(dx * s + dz * c) - p.hd;
  return hypot(max(lx, 0), max(lz, 0));
}
/** Bước 1 (trước khi tính độ cao nền): san bớt mặt làng, đắp gò. */
function vPre(V, x, z, h) {
  if (V.flat) {
    const f = V.flat;
    h = lerp(h, V.h, f.k * (1 - sm(f.r * 0.55, f.r, hypot(x - f.x, z - f.z))));
  }
  for (const o of V.items) if (o.t == 'mound') h += o.h * (1 - sm(0, o.r, hypot(x - o.x, z - o.z)));
  return h;
}
const inBox = (V, x, z) => x > V.box[0] && x < V.box[1] && z > V.box[2] && z < V.box[3];
/** Gọi một lần khi dựng địa hình: base(x, z) là độ cao chưa có làng. */
export function vInit(base, WL) {
  WLv = WL;
  for (const V of VILLAGES) {
    const f = V.flat || V;
    V.h = max(base(f.x, f.z), WL + 1.2);
    for (const p of V.pads) p.h = max(vPre(V, p.x, p.z, base(p.x, p.z)), WL + 0.75);
    // gò: nhà trên đỉnh gò lấy độ cao đỉnh gò
    for (const o of V.items) if (o.t == 'h' || o.t == 'dinh' || o.t == 'paddy' || o.t == 'field' || o.t == 'flow' || o.t == 'yard' || o.t == 'pen' || o.t == 'gate' || o.t == 'da' || o.t == 'pond') o.h = (V.pads.find((p) => p.x == o.x && p.z == o.z) || {}).h;
    // mặt nước ao thấp hơn nền làng 0,3 m; làng sát hồ thì dùng luôn mặt nước chung WL
    for (const o of V.items) if (o.t == 'pond') o.ws = max(o.h - 0.3, WL);
    V.ducks = V.ducks.map(([x, z, r]) => [x, z, r, (V.items.find((o) => o.t == 'pond' && hypot(x - o.x, z - o.z) < o.r) || { ws: WL }).ws]);
    // suối: lấy mẫu mỗi mét dọc lòng suối, mặt nước thấp hơn nền 0,3 m, chỉ đi xuống theo dòng chảy,
    // đổ vào ao thì bằng mặt ao, và dốc không quá 0,25 m mỗi mét (đi ngược từ cuối suối lên)
    for (const o of V.items) {
      if (o.t != 'stream') continue;
      const S = [];
      for (let i = 0; i < o.pts.length - 1; i++) {
        const [ax, az] = o.pts[i],
          [bx, bz] = o.pts[i + 1],
          n = max(1, round(hypot(bx - ax, bz - az)));
        for (let k = 0; k < n; k++) S.push([lerp(ax, bx, k / n), lerp(az, bz, k / n)]);
      }
      S.push(o.pts[o.pts.length - 1]);
      // nước chảy từ đầu cao xuống đầu thấp (suối có thể bắt nguồn từ ao)
      const g = (q) => vGround(V, q[0], q[1], base(q[0], q[1])),
        F = g(S[0]) >= g(S[S.length - 1]) ? S : [...S].reverse();
      let w = 1e9;
      for (const q of F) {
        w = min(w, g(q) - 0.3);
        for (const p of V.items) if (p.t == 'pond' && hypot(q[0] - p.x, q[1] - p.z) < p.r + 0.5) w = min(w, p.ws);
        q[2] = max(w, WL);
      }
      for (let i = F.length - 2; i >= 0; i--) F[i][2] = max(WL, min(F[i][2], F[i + 1][2] + 0.25));
      o.sp = S;
    }
  }
}
/** Nền làng trước khi khơi nước: san mặt làng, đắp gò, nền phẳng các công trình. */
function vGround(V, x, z, h) {
  h = vPre(V, x, z, h);
  for (const p of V.pads) {
    const e = padOut(p, x, z);
    if (e < p.bl) h = lerp(h, p.h, 1 - sm(0, p.bl, e));
  }
  return h;
}
/** Mặt nước suối tại điểm mẫu gần nhất, và khoảng cách tới điểm đó. */
function streamWS(o, x, z) {
  let bd = 1e9,
    ws = WLv;
  for (const q of o.sp) {
    const d = (x - q[0]) ** 2 + (z - q[1]) ** 2;
    if (d < bd) ((bd = d), (ws = q[2]));
  }
  return ws;
}
/** Độ cao sau khi có làng: san nền nhà, đào ao, khơi suối, đắp nền cầu tàu. */
export function vTerrain(x, z, h) {
  for (const V of VILLAGES) {
    if (!inBox(V, x, z)) continue;
    h = vGround(V, x, z, h);
    for (const o of V.items) {
      if (o.t == 'pond') {
        // ao nông: mép nước sâu 0,2 m, giữa ao 0,9 m, bờ thoải 1,2 m lên tới nền
        const d = hypot(x - o.x, z - o.z) * (1 + 0.1 * sin(atan2(z - o.z, x - o.x) * 3 + o.x));
        if (d < o.r + 1.2) h = lerp(h, min(h, o.ws - 0.2 - 0.7 * (1 - sm(0, o.r, d))), 1 - sm(o.r - 0.2, o.r + 1.2, d));
      } else if (o.t == 'stream') {
        // suối nông: lòng suối sâu 0,35 m dưới mặt nước riêng, bờ thoải 1,2 m
        const d = segD(x, z, o.pts);
        if (d < o.w + 1.2) {
          let k = 1 - sm(o.w, o.w + 1.2, d);
          // dưới cầu không khơi suối: nền cầu đi được
          for (const b of V.items) if (b.t == 'bridge') k *= sm(0, 0.8, padOut({ x: b.x, z: b.z, a: b.a, hw: 1.3, hd: b.len / 2 }, x, z));
          if (k > 0) h = lerp(h, min(h, streamWS(o, x, z) - 0.35), k);
        }
      }
    }
    for (const o of V.items)
      if (o.pier) {
        // H nội suy lưới 1 m: nền phải phủ tới sát mép sàn thì đi trên cầu mới không hụt chân
        const d = segD(x, z, o.pts);
        if (d < o.w / 2 + 0.3) h = lerp(h, max(h, WLv + 0.46), 1 - sm(o.w / 2 - 0.1, o.w / 2 + 0.3, d));
      }
  }
  return h;
}
/** Vẽ đường làng, sân và nền đất lên bản đồ đường mòn (canvas 2D, X đổi mét sang điểm ảnh, S điểm ảnh mỗi mét). */
export function vDraw(g, X, S) {
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  const rect = (o, w, d) => {
    g.save();
    g.translate(X(o.x), X(o.z));
    g.rotate(-(o.a || 0));
    g.fillRect(-w * S, -d * S, 2 * w * S, 2 * d * S);
    g.restore();
  };
  for (const V of VILLAGES)
    for (const o of V.items) {
      if (o.t == 'road') {
        g.lineWidth = o.w * S;
        g.beginPath();
        o.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))));
        g.stroke();
      } else if (o.t == 'h' && !o.water) rect(o, o.hw + 0.6, o.hd + 0.9);
      else if (o.t == 'yard') {
        if (o.r) {
          g.beginPath();
          g.arc(X(o.x), X(o.z), o.r * S, 0, 7);
          g.fill();
        } else rect(o, o.w / 2, o.d / 2);
      } else if (o.t == 'dinh') rect(o, 5.6, 4.6);
      else if (o.t == 'paddy' || o.t == 'field' || o.t == 'flow') rect(o, o.w / 2 + 0.3, o.d / 2 + 0.3);
      else if (o.t == 'pen') {
        if (o.shape == 'round') {
          g.beginPath();
          g.arc(X(o.x), X(o.z), (o.r + 0.3) * S, 0, 7);
          g.fill();
        } else rect(o, o.w / 2 + 0.3, o.d / 2 + 0.3);
      } else if (o.t == 'gate') rect(o, 1.6, 2.5);
      else if (o.t == 'pond') {
        g.beginPath();
        g.arc(X(o.x), X(o.z), (o.r + 0.5) * S, 0, 7);
        g.fill();
      } else if (o.t == 'stream') {
        g.lineWidth = (o.w + 0.5) * 2 * S;
        g.beginPath();
        o.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))));
        g.stroke();
      }
    }
}
/** Mặt nước riêng của ao, suối làng tại (x, z), hoặc null nếu không có. */
export function pondAt(x, z) {
  for (const V of VILLAGES) {
    if (!inBox(V, x, z)) continue;
    for (const o of V.items) {
      if (o.t == 'pond' && hypot(x - o.x, z - o.z) < o.r * 1.1 + 0.6) return o.ws;
      if (o.t == 'stream' && segD(x, z, o.pts) < o.w + 0.6) return streamWS(o, x, z);
    }
  }
  return null;
}
/** Mức "trong làng" tại (x, z) để cây rừng không mọc vào: 1 trong làng, 0 ngoài. */
export function villageAt(x, z) {
  let m = 0,
    v = null;
  for (const V of VILLAGES) {
    if (!inBox(V, x, z)) continue;
    for (const [ax, az, r] of V.area) {
      const q = 1 - sm(r - 2, r + 5, hypot(x - ax, z - az));
      if (q > m) ((m = q), (v = V));
    }
  }
  return [m, v];
}
/** Làng đang đứng trong (hoặc null). */
export const villageNear = (x, z, m = 0) => VILLAGES.find((V) => inBox(V, x, z) && V.area.some(([ax, az, r]) => hypot(x - ax, z - az) < r + m)) || null;

/** Va chạm với nhà, cổng, cây, rào trong làng. Trả về [x, z] đã đẩy ra. */
export function villageCol(x, z, r) {
  for (const V of VILLAGES) {
    if (!inBox(V, x, z)) continue;
    const C = V.col;
    for (const h of C.r) {
      const dx = x - h.x,
        dz = z - h.z;
      if (abs(dx) > h.hw + h.hd + r || abs(dz) > h.hw + h.hd + r) continue;
      const c = cos(h.a),
        s = sin(h.a),
        lx = dx * c - dz * s,
        lz = dx * s + dz * c,
        px = h.hw + r - abs(lx),
        pz = h.hd + r - abs(lz);
      if (px > 0 && pz > 0) {
        let nx = lx,
          nz = lz;
        if (px < pz) nx = Math.sign(lx || 1) * (h.hw + r);
        else nz = Math.sign(lz || 1) * (h.hd + r);
        x = h.x + nx * c + nz * s;
        z = h.z - nx * s + nz * c;
      }
    }
    for (const [cx, cz, cr] of C.c) {
      const d = hypot(x - cx, z - cz),
        q = cr + r;
      if (d < q && d > 0.001) ((x = cx + ((x - cx) / d) * q), (z = cz + ((z - cz) / d) * q));
    }
    for (const [ax, az, bx, bz] of C.s) {
      const vx = bx - ax,
        vz = bz - az,
        t = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))),
        px = ax + vx * t,
        pz = az + vz * t,
        d = hypot(x - px, z - pz),
        q = r + 0.12;
      if (d < q && d > 0.001) ((x = px + ((x - px) / d) * q), (z = pz + ((z - pz) / d) * q));
    }
  }
  return [x, z];
}
