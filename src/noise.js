// Nhiễu 2D nhanh dùng cho địa hình (bảng hoán vị cố định, lần nào mở game cũng ra cùng một thế giới).
import { floor, abs, rng } from './kit.js';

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
export const ridge = (x, z, o = 5) => {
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
/** Số ngẫu nhiên 0..1 cố định theo hai số nguyên và một hạt giống. */
export const hash2 = (i, j, s = 0) => {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Khoảng cách từ (x, z) tới đường gấp khúc P; trả về [khoảng cách, đoạn thứ mấy + phần lẻ]. */
export function segDT(x, z, P) {
  let d = 1e9,
    q = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      vx = bx - ax,
      vz = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))),
      e = Math.hypot(x - ax - vx * t, z - az - vz * t);
    if (e < d) {
      d = e;
      q = i + t;
    }
  }
  return [d, q];
}
