// Món nhỏ dùng cả ở sạp chợ phiên lẫn trong nhà: đèn ông sao, trống, bình gốm, thuyền gỗ. Trả về danh sách part.
import { PI, sin, cos, part, cyl, sph, cone, box, limbTube, CLS } from './kit.js';

const W = CLS.wood,
  SW = CLS.straw,
  CL = CLS.cloth,
  u = undefined;

/** Đèn ông sao năm cánh; G nhận phần phát sáng. */
export function star(x, y, z, r, G) {
  const L = [],
    p = (i, k) => [x + sin((i * PI) / 5) * r * k, y + cos((i * PI) / 5) * r * k, z];
  for (let i = 0; i < 5; i++) {
    const a = p(i * 2, 1),
      b = p(i * 2 + 4, 1),
      t = (i * 2 * PI) / 5;
    L.push(part(limbTube([a, b], 0.011, 0.011, 2, 5), '#b98a48', u, u, u, SW));
    G.push(part(cone(r * 0.27, r * 0.62, 4), i % 2 ? '#ff5a4a' : '#ff7a3c', [x + sin(t) * r * 0.62, y + cos(t) * r * 0.62, z], [0, 0, -t], [1, 1, 0.45]));
  }
  G.push(part(sph(r * 0.4, 12, 10), '#ffd257', [x, y, z], u, [1, 1, 0.4]));
  for (let i = 0; i < 10; i++) L.push(part(cyl(0.004, 0.004, r * 0.7, 4), i % 2 ? '#f6bd3a' : '#e2502e', [x + (i - 4.5) * 0.02, y - r * 1.15, z], [0, 0, (i - 4.5) * 0.04]));
  return L;
}
/** Trống làng: tang đỏ, mặt da, đinh đóng quanh. */
export function drum(x, y, z, r) {
  const L = [part(cyl(r * 0.86, r * 1.02, r * 0.75, 22), '#b03425', [x, y + r * 0.37, z], u, u, W), part(cyl(r * 1.02, r * 0.86, r * 0.75, 22), '#b03425', [x, y - r * 0.37, z], u, u, W)];
  for (const s of [-1, 1]) L.push(part(cyl(r * 0.87, r * 0.87, 0.03, 22), '#f3e3c3', [x, y + s * r * 0.75, z]));
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) L.push(part(sph(r * 0.045, 6, 5), '#f6bd3a', [x + cos(i * 0.3927) * r * 0.89, y + s * r * 0.66, z + sin(i * 0.3927) * r * 0.89]));
  return L;
}
/** Bình gốm nung bằng rơm. */
export function pot(x, y, z, s) {
  const L = [],
    P = [[0.09, 0], [0.16, 0.07], [0.19, 0.16], [0.16, 0.26], [0.08, 0.33], [0.075, 0.38], [0.1, 0.42]];
  for (let i = 0; i < P.length - 1; i++) L.push(part(cyl(P[i + 1][0] * s, P[i][0] * s, (P[i + 1][1] - P[i][1]) * s, 20), ['#8a4a2c', '#b8633c', '#c8764a', '#b8633c', '#9a5433', '#7a3f26'][i], [x, y + ((P[i][1] + P[i + 1][1]) / 2) * s, z], u, u, CLS.stone));
  for (let i = 0; i < 12; i++) L.push(part(sph(0.014 * s, 6, 5), '#f3e3c3', [x + cos(i * 0.5236) * 0.182 * s, y + 0.2 * s, z + sin(i * 0.5236) * 0.182 * s]));
  return L;
}
/** Chiếc thuyền gỗ nhỏ có buồm nâu. */
export const boatToy = (x, y, z, s) => [
  part(box(0.62 * s, 0.05 * s, 0.16 * s, 0.01), '#8a5530', [x, y + 0.06 * s, z], u, u, W),
  part(limbTube([[-0.42 * s, 0.2 * s, 0], [-0.26 * s, 0.07 * s, 0], [0.26 * s, 0.07 * s, 0], [0.42 * s, 0.2 * s, 0]], 0.05 * s, 0.05 * s, 12, 7), '#a5683a', [x, y, z], u, [1, 1, 1.7], W),
  part(cyl(0.011 * s, 0.013 * s, 0.62 * s, 6), '#5e3820', [x, y + 0.4 * s, z], u, u, W),
  part(box(0.36 * s, 0.4 * s, 0.012, 0.004), '#b0532f', [x + 0.1 * s, y + 0.46 * s, z], [0, 0.35, 0.12], u, CL),
  ...[-0.12, 0, 0.12].map((h) => part(cyl(0.006 * s, 0.006 * s, 0.38 * s, 5), '#6b4226', [x + 0.1 * s, y + (0.46 + h) * s, z + 0.008], [0, 0.35, PI / 2 + 0.12])),
];
