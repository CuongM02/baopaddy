// Mọi texture đều vẽ bằng code lúc mở game, không dùng ảnh ngoài nên không vướng bản quyền.
import { T3, sin, cos, abs, floor, max, min, PI, clamp, rng } from './kit.js';

const S = 256;
const h2 = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Nhiễu lặp liền mạch: px, py là số ô trên một chu kỳ. */
function tn(u, v, px, py, s) {
  const x = u * px,
    y = v * py,
    i = floor(x),
    j = floor(y),
    f = (t) => t * t * (3 - 2 * t),
    a = f(x - i),
    b = f(y - j),
    w = (q, p) => ((q % p) + p) % p;
  const i0 = w(i, px),
    i1 = w(i + 1, px),
    j0 = w(j, py),
    j1 = w(j + 1, py);
  return (h2(i0, j0, s) * (1 - a) + h2(i1, j0, s) * a) * (1 - b) + (h2(i0, j1, s) * (1 - a) + h2(i1, j1, s) * a) * b;
}
const fb = (u, v, px, py, s, o = 4) => {
  let r = 0,
    a = 0.5,
    t = 0;
  for (let i = 0; i < o; i++) {
    r += a * tn(u, v, px, py, s + i);
    t += a;
    px *= 2;
    py *= 2;
    a *= 0.5;
  }
  return r / t;
};
const ridge = (x) => 1 - abs(x * 2 - 1);
// Mỗi lớp trả về [độ cao, độ sáng (0.5 = giữ nguyên), độ nhám]
const LAYERS = [
  (u, v) => {
    const n = fb(u, v, 24, 24, 1, 3);
    return [n * 0.25, 0.47 + n * 0.06, 0.78];
  }, // plain
  (u, v) => {
    const w = fb(u, v, 2, 9, 11, 3),
      g = fb(u, v, 5, 90, 12, 3),
      r = 0.5 + 0.5 * sin((v * 7 + w * 2.2) * PI * 2),
      c = Math.pow(ridge(tn(u, v, 3, 26, 15)), 14);
    return [g * 0.7 + r * 0.2 - c * 0.7, 0.3 + g * 0.26 + r * 0.14 - c * 0.22, 0.62 + g * 0.25];
  }, // wood
  (u, v) => {
    const n = fb(u, v, 6, 6, 21, 5),
      c = Math.pow(ridge(fb(u, v, 5, 5, 25, 3)), 16),
      s = fb(u, v, 50, 50, 28, 2);
    return [n * 0.9 + s * 0.2 - c * 0.5, 0.28 + n * 0.36 + s * 0.12 - c * 0.16, 0.85];
  }, // stone
  (u, v) => {
    const a = sin(u * PI * 2 * 56),
      b = sin(v * PI * 2 * 56),
      n = fb(u, v, 8, 8, 31, 3),
      w = (floor(u * 56) + floor(v * 56)) & 1 ? abs(a) : abs(b);
    return [w * 0.6 + n * 0.25, 0.36 + w * 0.13 + n * 0.14, 0.95];
  }, // cloth
  (u, v) => {
    const a = fb(u, v, 4, 70, 41, 2),
      b = tn(u, v, 7, 120, 44),
      n = fb(u, v, 5, 5, 46, 2);
    return [a * 0.8 + b * 0.4, 0.18 + a * 0.36 + b * 0.16 + n * 0.12, 0.88];
  }, // straw
  (u, v) => {
    const w = fb(u, v, 5, 5, 51, 2) * 0.12,
      r = ridge(fb(u, (v + w) % 1, 4, 18, 52, 3)),
      f = fb(u, v, 30, 50, 56, 2);
    return [Math.pow(1 - r, 0.6) + f * 0.15, 0.2 + (1 - r) * 0.5 + f * 0.14, 0.95];
  }, // bark
  (u, v) => {
    const n = fb(u, v, 12, 12, 61, 5),
      p = Math.pow(tn(u, v, 34, 34, 66), 5);
    return [n + p * 0.5, 0.24 + n * 0.42 + p * 0.25, 0.97];
  }, // soil
  (u, v) => {
    const n = fb(u, v, 9, 9, 71, 3),
      g = abs(sin((u + abs(v - 0.5) * 0.6) * PI * 22));
    return [g * 0.3 + n * 0.2, 0.38 + n * 0.18 + g * 0.06, 0.5 + n * 0.15];
  }, // leaf
  () => [0, 0.5, 0.09], // gloss
];
export function detailTexture() {
  const D = new Uint8Array(S * S * 4 * LAYERS.length);
  LAYERS.forEach((f, l) => {
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const r = f(x / S, y / S),
          i = (l * S * S + y * S + x) * 4;
        for (let k = 0; k < 3; k++) D[i + k] = clamp(r[k], 0, 1) * 255;
        D[i + 3] = 255;
      }
  });
  const t = new T3.DataArrayTexture(D, S, S, LAYERS.length);
  t.wrapS = t.wrapT = T3.RepeatWrapping;
  t.minFilter = T3.LinearMipmapLinearFilter;
  t.magFilter = T3.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** Một chiếc lá: kênh đỏ là độ sáng, alpha là hình lá. */
function drawLeaf(g, x, y, a, s, l, r) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s, s);
  const gr = g.createLinearGradient(-10, 0, 10, 0),
    q = (v) => `rgb(${v},${v},${v})`;
  gr.addColorStop(0, q(l - 26));
  gr.addColorStop(0.49, q(l - 4));
  gr.addColorStop(0.51, q(l + 22));
  gr.addColorStop(1, q(l));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-15, -8, -13, -28, 0, -44);
  g.bezierCurveTo(13, -28, 15, -8, 0, 0);
  g.fill();
  g.strokeStyle = q(min(255, l + 40));
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -38);
  for (let i = 1; i < 5; i++) {
    g.moveTo(0, -i * 7);
    g.lineTo(-7, -i * 7 - 7);
    g.moveTo(0, -i * 7);
    g.lineTo(7, -i * 7 - 7);
  }
  g.stroke();
  g.restore();
}
const tex = (c, mip = true) => {
  const t = new T3.CanvasTexture(c);
  t.colorSpace = T3.NoColorSpace;
  t.generateMipmaps = mip;
  t.anisotropy = 4;
  return t;
};
export function twigTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'),
    r = rng(9);
  g.fillStyle = 'rgba(120,120,120,0.004)';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#4a4a4a';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(128, 250);
  g.quadraticCurveTo(120, 150, 130, 60);
  g.moveTo(126, 180);
  g.lineTo(70, 120);
  g.moveTo(126, 160);
  g.lineTo(188, 105);
  g.stroke();
  const L = [];
  for (let i = 0; i < 9; i++) L.push([127, 215 - i * 19, (i % 2 ? 1 : -1) * (0.95 - i * 0.05)]);
  for (const [x, y, s] of [
    [70, 120, -1],
    [188, 105, 1],
  ])
    for (let i = 0; i < 5; i++) L.push([x - s * i * 9, y + i * 10, s * (0.35 + i * 0.42) * (i % 2 ? 1 : -0.4)]);
  L.push([130, 64, 0]);
  L.sort(() => r() - 0.5).forEach(([x, y, a]) => drawLeaf(g, x, y, a + (r() - 0.5) * 0.4, 1.25 + r() * 0.45, 150 + r() * 80, r));
  return tex(c);
}
export function leafTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(150,150,150,0.004)';
  g.fillRect(0, 0, 64, 64);
  drawLeaf(g, 32, 60, 0, 1.28, 205, null);
  return tex(c);
}
