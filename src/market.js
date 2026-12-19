// Chợ phiên: cứ EVERY ngày họp một lần ở sân đình Làng Lúa, từ sáng tới chiều.
// Sáu sạp, mỗi làng một người mang hàng tới; vài người khác đi dạo quanh các sạp (giờ giấc, đường đi ở plan() trong main.js).
// Mỗi sạp bán mấy món thường, một món quý chỉ chợ phiên mới có, và thu mua giá gấp đôi một món đổi theo từng phiên.
// G.mk = { d: ngày, b: { 'dân/món': đã mua }, s: { dân: đã bán } }
import { T3, PI, sin, cos, hypot, $, part, cyl, sph, cone, box, torus, limbTube, warp, CLS, rng, grp } from './kit.js';
import { mk, glow } from './materials.js';
import { VILLAGES, H } from './terrain.js';
import { lantern } from './crops.js';
import { IC, VIL } from './data.js';
import { plaque } from './village.js';
import { star, drum, pot, boatToy } from './wares.js';
import { split, itemIc } from './favor.js';

export const EVERY = 3,
  OPEN = 7,
  SHUT = 17;
export const marketDay = (d) => d % EVERY == 0;
const V = VILLAGES.find((q) => q.k == 'lua');
export const MARKET = { V, x: V.x, z: V.z - 1.5, gate: [V.x - 2, V.z - 31] }; // gate: ngoài cổng làng, chỗ người làng khác tới

/** sell: [món, giá, số lượng mỗi phiên]; món cuối là món quý. want: các món hay thu mua giá cao. */
export const STALLS = [
  { v: 'v_na', x: -4.7, z: -2.6, a: PI / 2, c: '#e2502e', hi: 'Trứng gà nhà Na tươi lắm nha! Đèn ông sao Na tự dán đó!', sell: [['trung', 10, 8], ['lua', 15, 8], ['phan', 9, 6], ['f_sao', 140, 1]], want: ['bi', 'sen', 'mutdau', 'flan'] },
  { v: 'v_mai', x: -4.7, z: 0.6, a: PI / 2, c: '#f07aa8', hi: 'Hoa tươi, hạt giống tốt đây em ơi! Nón quai thao chỉ còn một chiếc thôi.', sell: [['hoa', 7, 10], ['s:den', 34, 4], ['dau', 18, 6], ['quai', 260, 1]], want: ['dau', 'trung', 'banhdau', 'den'] },
  { v: 'v_truc', x: 4.7, z: -2.6, a: -PI / 2, c: '#6fae5a', hi: 'Đồ tre, măng tươi Làng Tre đây! Tấm thổ cẩm này già làng dệt cả mùa trăng đó.', sell: [['m:tre', 6, 12], ['mang', 20, 6], ['sap:bamboo', 25, 3], ['f_tho', 170, 1]], want: ['mang', 'nam', 'xoinam', 'lua'] },
  { v: 'v_dao', x: 4.7, z: 0.6, a: -PI / 2, c: '#f6bd3a', hi: 'Sữa bò Làng Phong đây em! Cái trống này cụ Bách bịt da, đánh vang lắm.', sell: [['sua', 30, 6], ['nhua', 14, 6], ['sap:maple', 25, 3], ['f_trong', 190, 1]], want: ['bi', 'rau', 'canhbi', 'banhbi'] },
  { v: 'v_sa', x: -3.9, z: -7.3, a: 0, c: '#4fa3b8', hi: 'Quặng với cát mịn từ Đồi Cát nè bạn! Gốm này nung bằng rơm, mỗi cái một vân lửa.', sell: [['quang', 20, 6], ['cat', 6, 10], ['xr', 34, 4], ['f_gom', 180, 1]], want: ['xr', 'm:pha', 'tuyet', 'canuong'] },
  { v: 'v_van', x: 3.5, z: -7.3, a: 0, c: '#8f6cc9', hi: 'Cá tươi mới kéo lưới sáng nay đây! Mua chiếc thuyền gỗ về chưng không cháu?', sell: [['moi', 9, 10], ['so', 24, 5], ['tom', 32, 4], ['f_thuyen', 210, 1]], want: ['ro', 'chep', 'tom', 'hoi'] },
];
for (const s of STALLS) {
  s.x += V.x;
  s.z += V.z;
  s.n = VIL.find((v) => v.id == s.v);
}
/** Những người đi chợ chơi, mỗi giờ ghé một sạp. */
export const GUESTS = ['bong', 'may', 'ven', 'v_thong'];
const at = (s, side, out) => [s.x + sin(s.a) * out + cos(s.a) * side, s.z + cos(s.a) * out - sin(s.a) * side];
/** Chỗ đứng trong chợ của dân id lúc h giờ: { x, z, ry, pose, act, k }; null nếu không đi chợ. */
export function marketSpot(id, h) {
  const s = STALLS.find((q) => q.v == id);
  if (s) return (s.spot ||= { x: at(s, 0, -1)[0], z: at(s, 0, -1)[1], ry: s.a, pose: 'idle', act: 'bán hàng', k: 'cho', at: 'chợ phiên', one: 1, up: 0.3 }); // đứng trên bục gỗ cho cao hơn mặt sạp
  const g = GUESTS.indexOf(id);
  if (g < 0) return null;
  const q = STALLS[(Math.floor(h) + g * 2) % STALLS.length],
    side = g % 2 ? 0.55 : -0.55;
  return ((q.see ||= {})[g] ||= { x: at(q, side, 1.35)[0], z: at(q, side, 1.35)[1], ry: q.a + PI, pose: 'idle', act: 'xem hàng', k: 'cho', at: 'chợ phiên', one: 1 });
}

/* ---------- mô hình ---------- */
const W = CLS.wood,
  SW = CLS.straw,
  CL = CLS.cloth,
  u = undefined;
const basket = (x, y, z, s = 1) => [
  part(cyl(0.26 * s, 0.19 * s, 0.2 * s, 18), '#c9984f', [x, y + 0.1 * s, z], u, u, SW),
  part(torus(0.26 * s, 0.022 * s, 6, 24), '#a97539', [x, y + 0.2 * s, z], [PI / 2, 0, 0], u, SW),
  part(cyl(0.24 * s, 0.24 * s, 0.02 * s, 16), '#8a6a35', [x, y + 0.17 * s, z], u, u, SW),
];
/** Một ụ đồ tròn trong rổ: quả, trứng, cá... */
function heap(x, y, z, c, r, n, sq = [1, 0.85, 1], cls) {
  const L = basket(x, y, z);
  for (let i = 0; i < n; i++) {
    const d = i < 1 ? 0 : i < 6 ? r * 1.35 : r * 2.1,
      a = i * 1.256 + (i > 5 ? 0.4 : 0);
    L.push(part(sph(r, 10, 8), Array.isArray(c) ? c[i % c.length] : c, [x + cos(a) * d, y + 0.24 - d * 0.3 + (i < 1 ? r * 0.5 : 0), z + sin(a) * d], [0, a, 0], sq, cls));
  }
  return L;
}
const GOODS = {
  v_na: (G) => [...heap(-0.72, 0.86, 0.1, '#f6ead4', 0.06, 9, [1, 1.25, 1]), ...heap(0.1, 0.86, 0.12, '#f3b732', 0.075, 9), ...star(0.82, 1.28, 0.05, 0.26, G)],
  v_mai: () => [
    ...[-0.8, -0.3, 0.2].flatMap((x, i) => [
      part(cyl(0.11, 0.085, 0.26, 12), ['#b8735a', '#4f9fd0', '#c8693a'][i], [x, 0.99, 0.1], u, u, CLS.stone),
      ...[0, 1, 2, 3, 4, 5].flatMap((j) => [
        part(cyl(0.008, 0.008, 0.3, 4), '#5c8a3a', [x + sin(j) * 0.05, 1.24, 0.1 + cos(j) * 0.05], [cos(j) * 0.3, 0, -sin(j) * 0.3]),
        part(sph(0.05, 8, 6), [['#f07aa8', '#ffffff'], ['#f6bd3a', '#f7962e'], ['#8f6fc4', '#e8c8f2']][i][j % 2], [x + sin(j) * 0.11, 1.38 + (j % 3) * 0.04, 0.1 + cos(j) * 0.11]),
      ]),
    ]),
    // nón quai thao úp trên bàn
    part(cyl(0.3, 0.3, 0.025, 30), '#efd08c', [0.78, 1.02, 0.1], [0.5, 0, 0], u, SW),
    part(torus(0.3, 0.02, 6, 30), '#b98a48', [0.78, 1.02, 0.1], [PI / 2 + 0.5, 0, 0], u, SW),
  ],
  v_truc: () => [
    ...[0, 1, 2, 3, 4].map((i) => part(cyl(0.045, 0.05, 1.5, 8), i % 2 ? '#8fb04a' : '#7a9a3a', [-1.15 - (i % 3) * 0.06, 0.75, 0.35 + i * 0.07], [0.08, 0, 0.06])),
    ...basket(-0.6, 0.86, 0.1, 1.1),
    ...basket(-0.6, 1.02, 0.1, 0.85),
    ...[0, 1, 2, 3].map((i) => part(cone(0.07, 0.3, 8), '#b99a5a', [0.02 + (i % 2) * 0.15, 0.98, 0.02 + (i >> 1) * 0.16], [0.3, 0, 0.5 - i * 0.3])),
    // cuộn thổ cẩm
    ...['#c4452c', '#2f3445', '#f6bd3a'].flatMap((c, i) => [part(cyl(0.085, 0.085, 0.6, 14), c, [0.78, 0.95 + (i == 2 ? 0.14 : 0), -0.03 + (i % 2) * 0.19 + (i == 2 ? 0.1 : 0)], [0, 0, PI / 2], u, CL), ...[-0.2, 0, 0.2].map((x) => part(cyl(0.088, 0.088, 0.05, 14), '#f6f1e4', [0.78 + x, 0.95 + (i == 2 ? 0.14 : 0), -0.03 + (i % 2) * 0.19 + (i == 2 ? 0.1 : 0)], [0, 0, PI / 2], u, CL))]),
  ],
  v_dao: () => [
    ...[-0.85, -0.62, -0.39].flatMap((x) => [part(cyl(0.075, 0.085, 0.24, 12), '#f4f6fb', [x, 0.98, 0.08]), part(cyl(0.045, 0.07, 0.07, 12), '#f4f6fb', [x, 1.13, 0.08]), part(cyl(0.05, 0.05, 0.03, 12), '#5fb0d6', [x, 1.17, 0.08])]),
    ...heap(0.05, 0.86, 0.12, ['#e0741a', '#f7962e'], 0.1, 6, [1, 0.8, 1]),
    ...drum(0.78, 1.04, 0.05, 0.26),
  ],
  v_sa: () => [
    ...heap(-0.75, 0.86, 0.1, ['#7d7974', '#c8693a', '#8d8880'], 0.075, 9, [1, 0.8, 1.1], CLS.stone),
    ...heap(-0.1, 0.86, 0.1, '#d8475f', 0.065, 8, [0.8, 1.2, 0.8]),
    ...pot(0.5, 0.86, 0.1, 0.8),
    ...pot(0.95, 0.86, 0.02, 1.15),
  ],
  v_van: () => [
    part(box(1.3, 0.06, 0.6, 0.02), '#7fae3f', [-0.5, 0.89, 0.1], u, u, CLS.leaf),
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => fish(-1.0 + (i % 3) * 0.46, 0.96, -0.05 + (i > 2 ? 0.28 : 0), i % 2 ? '#e8945a' : '#aebecb')),
    ...boatToy(0.75, 0.88, 0.1, 1),
  ],
};
const fish = (x, y, z, c) => [part(sph(0.085, 12, 8), c, [x, y, z], [0, 0.2, 0], [2, 0.7, 1], CLS.gloss), part(cone(0.07, 0.12, 4), c, [x + 0.2, y, z - 0.04], [0, 0, PI / 2], [1, 1, 0.4], CLS.gloss), part(sph(0.012, 6, 5), '#22334d', [x - 0.12, y + 0.02, z + 0.06])];
function stall(s) {
  const L = [],
    G = [];
  for (const x of [-1.15, 1.15]) L.push(part(cyl(0.045, 0.05, 2.35, 8), '#b99a5a', [x, 1.17, 0.5], u, u, SW), part(cyl(0.045, 0.05, 2.75, 8), '#b99a5a', [x, 1.37, -0.5], u, u, SW));
  // mái vải sọc võng nhẹ, viền lượn
  const aw = warp(new T3.BoxGeometry(0.36, 0.02, 1.75, 2, 1, 10), (v) => ((v.y -= 0.1 * (1 - (v.z / 0.875) ** 2)), v)),
    fl = warp(new T3.BoxGeometry(0.36, 0.24, 0.015, 10, 5, 1), (v) => ((v.y < 0 && (v.y -= 0.05 * cos((v.x / 0.18) * PI * 0.5))), v));
  for (let i = 0; i < 7; i++) {
    const c = i % 2 ? '#fff6e6' : s.c,
      x = -1.08 + i * 0.36;
    L.push(part(aw, c, [x, 2.55, 0.06], [0.24, 0, 0], u, CL), part(fl, c, [x, 2.22, 0.92], u, u, CL));
  }
  L.push(part(box(2.3, 0.08, 0.95, 0.02), '#b5763f', [0, 0.82, 0.05], u, u, W), part(box(2.24, 0.72, 0.05, 0.01), s.c, [0, 0.44, 0.5], u, u, CL));
  for (let i = 0; i < 6; i++) L.push(part(box(0.2, 0.2, 0.012, 0.005), '#fff6e6', [-0.92 + i * 0.368, 0.42, 0.53], [0, 0, PI / 4], u, CL));
  for (const x of [-1, 1]) for (const z of [-0.35, 0.4]) L.push(part(box(0.07, 0.8, 0.07, 0.01), '#8a5530', [x, 0.4, z], u, u, W));
  L.push(part(box(1.1, 0.3, 0.7, 0.02), '#a5683a', [0, 0.14, -1.02], u, u, W));
  L.push(...GOODS[s.v](G));
  G.push(...lantern(-1.15, 2.02, 0.66, 0.8), ...lantern(1.15, 2.02, 0.66, 0.8));
  const g = grp(mk(L), mk(G, glow, false));
  g.position.set(s.x, H(s.x, s.z), s.z);
  g.rotation.y = s.a;
  return g;
}
/** Dây cờ tam giác nhiều màu từ a tới b, võng ở giữa. */
function bunting(L, a, b) {
  const n = Math.round(hypot(b[0] - a[0], b[2] - a[2]) / 0.42),
    q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.55 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t],
    ang = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    tri = new T3.CylinderGeometry(0.13, 0.13, 0.012, 3, 1).rotateX(-PI / 2); // lá cờ chúc mũi xuống
  L.push(part(limbTube([0, 0.2, 0.4, 0.6, 0.8, 1].map(q), 0.012, 0.012, 24, 4), '#f3e3c3'));
  for (let i = 1; i < n; i++) {
    const p = q(i / n);
    L.push(part(tri, ['#e2502e', '#f6bd3a', '#6fae5a', '#4fa3b8', '#f07aa8'][i % 5], [p[0], p[1] - 0.12, p[2]], [0, ang, 0], [1, 1.25, 1], CL));
  }
}
function dress() {
  const L = [],
    G = [],
    y0 = H(V.x, V.z),
    P = (x, z, y) => [x, H(V.x + x, V.z + z) - y0 + y, z];
  const posts = [[-5.9, -9], [5.5, -9], [-6, 2.1], [6, 2.1]];
  for (const [x, z] of posts) L.push(part(cyl(0.05, 0.065, 4.2, 8), '#b99a5a', P(x, z, 2.1), u, u, SW), part(sph(0.09, 10, 8), '#e2502e', P(x, z, 4.25)));
  const top = posts.map(([x, z]) => P(x, z, 4.05));
  bunting(L, top[0], top[3]);
  bunting(L, top[1], top[2]);
  bunting(L, top[0], top[2]);
  bunting(L, top[1], top[3]);
  L.push(part(limbTube([top[0], P(-0.2, -9, 3.72), top[1]], 0.014, 0.014, 20, 4), '#f3e3c3'));
  G.push(...lantern(0, 3.3, -3.4, 1.1));
  const g = grp(mk(L), mk(G, glow, false));
  // băng vải "Chợ phiên" căng ngang lối vào
  const b = plaque('CHỢ PHIÊN', 3.6, 0.72, '#b8321f', '#ffe08a');
  b.position.set(...P(-0.25, -9, 3.3));
  b.rotation.y = PI;
  const b2 = b.clone();
  b2.rotation.y = 0;
  b2.position.z += 0.02;
  g.add(b, b2);
  g.position.set(V.x, y0, V.z);
  return g;
}
const rects = STALLS.map((s) => ({ x: s.x, z: s.z, a: s.a, hw: 1.2, hd: 0.55 }));
/** Chỗ đặt sạp: khi họp chợ thì chắn đường người chơi; lưới tìm đường của dân làng thì lúc nào cũng tránh ra. */
export const blockStalls = (on) => {
  V.col.r = V.col.r.filter((r) => !rects.includes(r));
  if (on) V.col.r.push(...rects);
};

/** o: { scene, G(), have, take, give, label, price, say, toast, ui, enough } */
export function makeMarket(o) {
  let g = null, // dựng lần đầu họp chợ
    on = null,
    seen = 0;
  const book = () => {
    const G = o.G();
    if (!G.mk || G.mk.d != G.day) G.mk = { d: G.day, b: {}, s: {} };
    return G.mk;
  };
  /** Chợ đang họp không (bày sạp sớm và dọn muộn nửa tiếng). */
  const live = () => marketDay(o.G().day) && o.G().h >= OPEN - 0.5 && o.G().h < SHUT + 0.5;
  const isOpen = () => marketDay(o.G().day) && o.G().h >= OPEN - 0.2 && o.G().h < SHUT;
  function step(x, z) {
    const l = live();
    if (l != on) {
      on = l;
      blockStalls(l);
      if (l && !g) {
        g = grp(dress(), ...STALLS.map(stall));
        o.scene.add(g);
      }
    }
    if (g) g.visible = l && hypot(x - V.x, z - V.z) < 120;
    if (l && hypot(x - MARKET.x, z - MARKET.z) < 13) {
      if (seen != o.G().day) {
        seen = o.G().day;
        o.toast('Làng Lúa, sân đình', 'Chợ phiên đang họp', IC.cho_p);
        o.visited();
      }
    }
  }
  /** Món người này đang thu mua giá cao ở phiên này. */
  const want = (s) => {
    const r = rng(o.G().day * 31 + STALLS.indexOf(s) * 7);
    r();
    return s.want[Math.floor(r() * s.want.length)];
  };
  let cur = null;
  function open(id) {
    cur = STALLS.find((s) => s.v == id);
    draw();
    $('#cho').hidden = false;
  }
  function draw() {
    const s = cur,
      m = book(),
      G = o.G(),
      w = want(s),
      price = Math.round(o.price(w) * 2),
      n = Math.min(o.have(w), 10 - (m.s[s.v] || 0));
    $('#choH').textContent = 'Sạp của ' + s.n.n;
    $('#choL').innerHTML =
      `<p class="lead">${s.hi} Bạn có ${G.coin} xu.</p><h3>Thu mua giá gấp đôi</h3><div class="row">${itemIc(w)}<div>${o.label(w)}<small>${price} xu một cái, bạn có ${o.have(w)}, sạp mua thêm ${10 - (m.s[s.v] || 0)}</small></div><button data-cho="want" ${n > 0 ? '' : 'disabled'}>${n > 1 ? `Bán ${n}` : 'Bán'}</button></div><h3>Hàng hôm nay</h3>` +
      s.sell
        .map(([k, p, q], i) => {
          const left = q - (m.b[s.v + '/' + k] || 0),
            own = split(k)[0] == 'w' && G.wear.includes(k);
          return `<div class="row ${i == 3 ? 'rare' : ''}">${itemIc(k)}<div>${o.label(k)}<small>${own ? 'Bạn có rồi' : left > 0 ? `Còn ${left}${i == 3 ? ', chỉ chợ phiên mới có' : ''}` : 'Hết hàng, đợi phiên sau'}</small></div><button data-cho="${i}" ${own || left <= 0 || G.coin < p ? 'disabled' : ''}>${p} xu</button></div>`;
        })
        .join('');
  }
  $('#choL').onclick = (e) => {
    const b = e.target.closest('[data-cho]');
    if (!b || b.disabled || !cur) return;
    const G = o.G(),
      m = book(),
      s = cur;
    if (b.dataset.cho == 'want') {
      const w = want(s),
        n = Math.min(o.have(w), 10 - (m.s[s.v] || 0));
      if (n < 1) return;
      o.take(w, n);
      G.coin += n * Math.round(o.price(w) * 2);
      m.s[s.v] = (m.s[s.v] || 0) + n;
      o.sold();
    } else {
      const [k, p, q] = s.sell[+b.dataset.cho],
        key = s.v + '/' + k;
      if (G.coin < p || (m.b[key] || 0) >= q) return;
      G.coin -= p;
      m.b[key] = (m.b[key] || 0) + 1;
      o.give(k, 1);
    }
    o.ui();
    draw();
  };
  return { step, live, isOpen, open, want, marketDay, STALLS, stallOf: (id) => STALLS.find((s) => s.v == id) };
}
