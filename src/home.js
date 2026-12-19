/* Bên trong nhà: căn phòng và đồ nội thất.
 * Căn phòng dựng ngay tại chỗ ngôi nhà: khi người chơi bước qua cửa, mái và tường ngoài
 * ẩn đi, căn phòng hiện ra đúng chỗ đó, thế giới xung quanh vẫn thấy như thường.
 * Mặt trước của mọi món đồ hướng về +z, gốc ở giữa chân đế. */
import { T3, PI, sin, cos, part, sph, cyl, cone, torus, box, CLS } from './kit.js';
import { mk, glow } from './materials.js';
import { star, drum, pot, boatToy } from './wares.js';

const W = CLS.wood,
  ST = CLS.stone,
  CL = CLS.cloth,
  SW = CLS.straw,
  LF = CLS.leaf;

/** Kiểu phòng theo loại nhà: màu sàn, tường, viền và chất liệu. */
export const ROOMSTYLE = {
  home: { floor: '#a5683a', fc: W, wall: '#d8b98a', wc: SW, trim: '#7c4a28' },
  nhatre: { floor: '#c9b26a', fc: SW, wall: '#d8c27e', wc: SW, trim: '#8a6a35' },
  nha: { floor: '#a5683a', fc: W, wall: '#c98b50', wc: W, trim: '#7c4a28' },
  nhada: { floor: '#a9a49b', fc: ST, wall: '#c2bbb0', wc: ST, trim: '#7f7a72' },
  nhachua: { floor: '#b5763f', fc: W, wall: '#9a6238', wc: W, trim: '#5e3820' },
  nhanam: { floor: '#c9a46a', fc: W, wall: '#f3e3c3', wc: ST, trim: '#c4452c' },
  nhangoi: { floor: '#9a5a32', fc: W, wall: '#efe3c8', wc: ST, trim: '#8f2f1f' },
  nhatron: { floor: '#b88a52', fc: W, wall: '#d9c39a', wc: ST, trim: '#7c4a28' },
  nhaL: { floor: '#a5683a', fc: W, wall: '#e8d6b0', wc: ST, trim: '#6b4226' },
  nhathap: { floor: '#8f6a45', fc: W, wall: '#b4afa5', wc: ST, trim: '#6b4226' },
  nhacoi: { floor: '#c49a62', fc: W, wall: '#efe3c8', wc: ST, trim: '#8a3a24' },
  nharong: { floor: '#b39a58', fc: SW, wall: '#d0b874', wc: SW, trim: '#6b4a25' },
  nha2tang: { floor: '#9a5a32', fc: W, wall: '#d9c6a4', wc: ST, trim: '#4f7a5a' },
  nhaba: { floor: '#7a4a2a', fc: W, wall: '#8a5236', wc: W, trim: '#4a2414' },
};
export const WALLH = 2.6;

/**
 * Dựng căn phòng w×d mét, cửa ra ở giữa tường trước (+z).
 * Trả về { g, walls: [{ o, n: [nx, nz] }], door: [x, z] } với toạ độ trong phòng.
 */
export function room(kind, w, d) {
  const s = ROOMSTYLE[kind] || ROOMSTYLE.nha,
    g = new T3.Group(),
    L = [],
    hw = w / 2,
    hd = d / 2,
    th = 0.16;
  // sàn ván: các tấm so le màu nhẹ
  const n = Math.max(4, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const x = -hw + (i + 0.5) * (w / n);
    L.push(part(box(w / n - 0.015, 0.12, d, 0.01), i % 2 ? s.floor : shade(s.floor, 0.92), [x, -0.06, 0], undefined, undefined, s.fc));
  }
  g.add(mk(L));
  // bốn bức tường, mỗi bức một mesh để ẩn khi chắn máy quay
  const walls = [];
  const wall = (parts, nx, nz) => {
    const o = mk(parts);
    o.castShadow = false;
    g.add(o);
    walls.push({ o, n: [nx, nz] });
  };
  const H = WALLH,
    trim = (len, x, z, ry) => part(box(len, 0.14, th + 0.04, 0.02), s.trim, [x, 0.07, z], [0, ry, 0], undefined, W);
  // tường sau có hai cửa sổ sáng
  const back = [part(box(w + th * 2, H, th, 0.02), s.wall, [0, H / 2, -hd - th / 2], undefined, undefined, s.wc), trim(w, 0, -hd + 0.01, 0)];
  const winG = [];
  for (const x of [-w * 0.25, w * 0.25]) {
    back.push(part(box(0.95, 0.85, 0.08, 0.02), s.trim, [x, 1.55, -hd + 0.02], undefined, undefined, W));
    winG.push(part(box(0.78, 0.68, 0.02, 0.01), '#ffe3a0', [x, 1.55, -hd + 0.07]));
    back.push(part(box(0.05, 0.68, 0.03, 0.01), s.trim, [x, 1.55, -hd + 0.08], undefined, undefined, W), part(box(1.05, 0.06, 0.16, 0.02), s.trim, [x, 1.1, -hd + 0.08], undefined, undefined, W));
  }
  wall(back, 0, -1);
  const wg = mk(winG, glow);
  g.add(wg);
  walls[0].glow = wg;
  wall([part(box(th, H, d + th * 2, 0.02), s.wall, [-hw - th / 2, H / 2, 0], undefined, undefined, s.wc), trim(d, -hw + 0.01, 0, PI / 2)], -1, 0);
  wall([part(box(th, H, d + th * 2, 0.02), s.wall, [hw + th / 2, H / 2, 0], undefined, undefined, s.wc), trim(d, hw - 0.01, 0, PI / 2)], 1, 0);
  // tường trước có ô cửa 1.1 m
  const side = (w - 1.1) / 2;
  wall(
    [
      part(box(side, H, th, 0.02), s.wall, [-hw + side / 2, H / 2, hd + th / 2], undefined, undefined, s.wc),
      part(box(side, H, th, 0.02), s.wall, [hw - side / 2, H / 2, hd + th / 2], undefined, undefined, s.wc),
      part(box(1.1, H - 2.05, th, 0.02), s.wall, [0, 2.05 + (H - 2.05) / 2, hd + th / 2], undefined, undefined, s.wc),
      part(box(0.1, 2.05, th + 0.06, 0.02), s.trim, [-0.6, 1.025, hd + th / 2], undefined, undefined, W),
      part(box(0.1, 2.05, th + 0.06, 0.02), s.trim, [0.6, 1.025, hd + th / 2], undefined, undefined, W),
      part(box(1.3, 0.1, th + 0.06, 0.02), s.trim, [0, 2.07, hd + th / 2], undefined, undefined, W),
    ],
    0,
    1,
  );
  // thảm chùi chân ở cửa: ánh sáng ngoài trời hắt vào
  g.add(mk([part(box(1.0, 0.02, 0.6, 0.01), '#c9a46a', [0, 0.01, hd - 0.4], undefined, undefined, SW)]));
  return { g, walls, door: [0, hd - 0.35] };
}
const shade = (hex, k) => {
  const c = new T3.Color(hex);
  c.multiplyScalar(k);
  return '#' + c.getHexString();
};

/** Mô hình một món nội thất. */
export function furn(k) {
  const g = new T3.Group(),
    L = [],
    G = [];
  const legs = (w, d, h, r, col, inset = 0.06) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(part(box(r, h, r, 0.01), col, [x * (w / 2 - inset), h / 2, z * (d / 2 - inset)], undefined, undefined, W));
  };
  switch (k) {
    case 'f_giuong':
      L.push(
        part(box(1.3, 0.3, 2.1, 0.04), '#c98b50', [0, 0.25, 0], undefined, undefined, W),
        part(box(1.34, 0.95, 0.1, 0.03), '#8a5530', [0, 0.47, -1.03], undefined, undefined, W),
        part(box(1.34, 0.5, 0.08, 0.03), '#8a5530', [0, 0.27, 1.04], undefined, undefined, W),
        part(box(1.2, 0.16, 1.98, 0.06), '#f2f0ea', [0, 0.47, 0], undefined, undefined, CL),
        part(box(0.9, 0.16, 0.38, 0.07), '#ffffff', [0, 0.6, -0.75], undefined, undefined, CL),
        part(box(1.26, 0.1, 1.25, 0.04), '#6cb0e0', [0, 0.58, 0.35], undefined, undefined, CL),
        part(box(1.27, 0.04, 0.2, 0.02), '#f6f1e4', [0, 0.64, -0.22], undefined, undefined, CL),
      );
      for (let i = 0; i < 3; i++) L.push(part(box(1.27, 0.02, 0.08, 0.01), '#4f8fbf', [0, 0.635, 0.1 + i * 0.35], undefined, undefined, CL));
      break;
    case 'f_ban':
      L.push(part(box(1.2, 0.07, 0.8, 0.02), '#c98b50', [0, 0.74, 0], undefined, undefined, W));
      legs(1.2, 0.8, 0.71, 0.07, '#8a5530');
      L.push(part(cyl(0.09, 0.07, 0.12, 14), '#f6f1e4', [0.25, 0.84, 0.1], undefined, undefined, ST), part(cyl(0.11, 0.11, 0.02, 16), '#f6f1e4', [0.25, 0.785, 0.1], undefined, undefined, ST));
      G.push(part(cyl(0.035, 0.04, 0.08, 10), '#ffd36a', [-0.3, 0.82, -0.15]));
      break;
    case 'f_ghe':
      L.push(part(cyl(0.22, 0.22, 0.06, 18), '#c98b50', [0, 0.45, 0], undefined, undefined, W));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * PI * 2;
        L.push(part(cyl(0.03, 0.035, 0.44, 6), '#8a5530', [sin(a) * 0.14, 0.22, cos(a) * 0.14], [cos(a) * 0.12, 0, -sin(a) * 0.12], undefined, W));
      }
      break;
    case 'f_tu':
      L.push(
        part(box(1.1, 1.9, 0.55, 0.03), '#a5683a', [0, 0.97, 0], undefined, undefined, W),
        part(box(1.16, 0.08, 0.6, 0.02), '#7c4a28', [0, 1.95, 0], undefined, undefined, W),
        part(box(0.02, 1.7, 0.02, 0.005), '#5e3820', [0, 1.02, 0.28], undefined, undefined, W),
        part(sph(0.03, 8, 6), '#f6bd3a', [-0.07, 1.05, 0.29]),
        part(sph(0.03, 8, 6), '#f6bd3a', [0.07, 1.05, 0.29]),
      );
      for (const x of [-0.27, 0.27]) L.push(part(box(0.44, 1.55, 0.02, 0.01), '#b8774a', [x, 1.05, 0.28], undefined, undefined, W));
      break;
    case 'f_ke': {
      L.push(part(box(1.2, 1.7, 0.06, 0.02), '#7c4a28', [0, 0.85, -0.17], undefined, undefined, W));
      for (const x of [-0.58, 0.58]) L.push(part(box(0.05, 1.7, 0.4, 0.01), '#8a5530', [x, 0.85, 0], undefined, undefined, W));
      const cols = ['#e2502e', '#4f9fd0', '#f6bd3a', '#6fae5a', '#f07aa8', '#8f6fc4'];
      for (let r = 0; r < 4; r++) {
        L.push(part(box(1.15, 0.04, 0.38, 0.01), '#8a5530', [0, 0.04 + r * 0.42, 0], undefined, undefined, W));
        if (r == 3) continue;
        let x = -0.5;
        for (let b = 0; x < 0.48; b++) {
          const bw = 0.05 + ((b * 7 + r * 3) % 4) * 0.012,
            bh = 0.26 + ((b * 5 + r) % 3) * 0.04;
          if ((b + r) % 5 != 4) L.push(part(box(bw, bh, 0.24, 0.008), cols[(b + r * 2) % 6], [x + bw / 2, 0.06 + r * 0.42 + bh / 2, 0.02], [0, 0, (b + r) % 7 == 3 ? 0.18 : 0], undefined, CL));
          x += bw + 0.012;
        }
      }
      L.push(part(cyl(0.07, 0.06, 0.13, 12), '#b8735a', [0.35, 1.33, 0], undefined, undefined, ST), part(sph(0.1, 10, 8), '#5fae4a', [0.35, 1.46, 0], undefined, [1, 0.8, 1], LF));
      break;
    }
    case 'f_tham':
      L.push(
        part(cyl(1, 1, 0.02, 40), '#e8945a', [0, 0.012, 0], undefined, undefined, CL),
        part(cyl(0.72, 0.72, 0.02, 40), '#f6d28a', [0, 0.018, 0], undefined, undefined, CL),
        part(cyl(0.42, 0.42, 0.02, 32), '#c4452c', [0, 0.024, 0], undefined, undefined, CL),
        part(cyl(0.16, 0.16, 0.02, 20), '#f6d28a', [0, 0.03, 0], undefined, undefined, CL),
      );
      break;
    case 'f_cay':
      L.push(part(cyl(0.24, 0.18, 0.42, 18), '#b8735a', [0, 0.21, 0], undefined, undefined, ST), part(torus(0.24, 0.03, 8, 20), '#a85f48', [0, 0.42, 0], [PI / 2, 0, 0], undefined, ST));
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          h = 0.75 + (i % 3) * 0.18;
        L.push(part(cyl(0.012, 0.016, h - 0.4, 5), '#3f7d33', [sin(a) * 0.06, 0.4 + (h - 0.4) / 2, cos(a) * 0.06], [cos(a) * 0.25, 0, -sin(a) * 0.25], undefined, LF));
        L.push(part(sph(0.17, 10, 8), i % 2 ? '#5fae4a' : '#4f9a3f', [sin(a) * 0.2, h, cos(a) * 0.2], [0.4, a, 0], [1.2, 0.35, 0.7], LF));
      }
      break;
    case 'f_den':
      L.push(part(cyl(0.18, 0.2, 0.05, 16), '#5e3820', [0, 0.025, 0], undefined, undefined, W), part(cyl(0.025, 0.025, 1.25, 8), '#5e3820', [0, 0.65, 0], undefined, undefined, W), part(cyl(0.1, 0.1, 0.04, 12), '#3b2115', [0, 1.62, 0], undefined, undefined, W), part(cyl(0.08, 0.1, 0.04, 12), '#3b2115', [0, 1.26, 0], undefined, undefined, W));
      G.push(part(sph(0.2, 16, 12), '#ff8a3a', [0, 1.44, 0], undefined, [1, 0.95, 1]));
      for (let i = 0; i < 6; i++) L.push(part(cyl(0.006, 0.006, 0.36, 4), '#3b2115', [sin(i) * 0.2, 1.44, cos(i) * 0.2], undefined, undefined, W));
      break;
    case 'f_sofa':
      L.push(
        part(box(1.7, 0.3, 0.75, 0.05), '#4f8fbf', [0, 0.3, 0], undefined, undefined, CL),
        part(box(1.7, 0.55, 0.18, 0.06), '#4f8fbf', [0, 0.65, -0.29], undefined, undefined, CL),
        part(box(0.75, 0.14, 0.55, 0.06), '#8cc6ea', [-0.39, 0.51, 0.06], undefined, undefined, CL),
        part(box(0.75, 0.14, 0.55, 0.06), '#8cc6ea', [0.39, 0.51, 0.06], undefined, undefined, CL),
        part(box(0.3, 0.3, 0.12, 0.06), '#f6d28a', [-0.6, 0.74, -0.14], [0.2, 0.3, 0], undefined, CL),
      );
      for (const x of [-0.82, 0.82]) L.push(part(box(0.16, 0.5, 0.75, 0.05), '#3f7aa8', [x, 0.42, 0], undefined, undefined, CL));
      for (const x of [-0.75, 0.75]) for (const z of [-0.3, 0.3]) L.push(part(cyl(0.03, 0.025, 0.15, 6), '#5e3820', [x, 0.075, z], undefined, undefined, W));
      break;
    case 'f_bep':
      L.push(
        part(box(1, 0.75, 0.65, 0.05), '#a9a49b', [0, 0.37, 0], undefined, undefined, ST),
        part(box(0.5, 0.36, 0.05, 0.02), '#2a1a12', [0, 0.28, 0.31], undefined, undefined, ST),
        part(cyl(0.22, 0.17, 0.2, 18), '#3a3a46', [0, 0.85, 0], undefined, undefined, ST),
        part(torus(0.22, 0.02, 6, 18), '#3a3a46', [0, 0.95, 0], [PI / 2, 0, 0], undefined, ST),
        part(cyl(0.08, 0.08, 1.3, 10), '#8d8880', [0.38, 1.35, -0.2], undefined, undefined, ST),
      );
      for (let i = 0; i < 3; i++) L.push(part(cyl(0.035, 0.035, 0.42, 6), '#6b4a2a', [-0.12 + i * 0.12, 0.17, 0.2], [0, 0, PI / 2 + (i - 1) * 0.2], undefined, W));
      G.push(part(cone(0.1, 0.2, 8), '#ffb03a', [0, 0.27, 0.22]), part(cone(0.06, 0.14, 8), '#ffe08a', [0.08, 0.24, 0.24]));
      break;
    case 'f_binh':
      L.push(part(sph(0.13, 14, 10), '#4f9fd0', [0, 0.14, 0], undefined, [1, 1.05, 1], ST), part(cyl(0.05, 0.07, 0.14, 12), '#4f9fd0', [0, 0.3, 0], undefined, undefined, ST));
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3,
          h = 0.5 + (i % 3) * 0.08;
        L.push(part(cyl(0.007, 0.007, h - 0.3, 4), '#5fae4a', [sin(a) * 0.04, 0.3 + (h - 0.3) / 2, cos(a) * 0.04], [cos(a) * 0.22, 0, -sin(a) * 0.22], undefined, LF));
        L.push(part(sph(0.06, 10, 8), ['#f07aa8', '#ffd257', '#e2502e', '#ffffff', '#8f6fc4'][i], [sin(a) * 0.1, h, cos(a) * 0.1]));
      }
      break;
    case 'f_dongho':
      L.push(
        part(box(0.5, 1.85, 0.32, 0.03), '#8a5530', [0, 0.93, 0], undefined, undefined, W),
        part(box(0.56, 0.08, 0.36, 0.02), '#5e3820', [0, 1.88, 0], undefined, undefined, W),
        part(cyl(0.17, 0.17, 0.03, 24), '#f6f1e4', [0, 1.55, 0.16], [PI / 2, 0, 0], undefined, ST),
        part(box(0.015, 0.12, 0.01, 0.003), '#3b2115', [0, 1.6, 0.18]),
        part(box(0.09, 0.015, 0.01, 0.003), '#3b2115', [0.04, 1.55, 0.18]),
        part(box(0.32, 0.9, 0.02, 0.01), '#5e3820', [0, 0.85, 0.16], undefined, undefined, W),
      );
      G.push(part(cyl(0.06, 0.06, 0.02, 16), '#f6bd3a', [0, 0.62, 0.18], [PI / 2, 0, 0]));
      g.userData.pend = 1;
      break;
    case 'f_ruong':
      L.push(part(box(0.9, 0.42, 0.5, 0.03), '#a5683a', [0, 0.21, 0], undefined, undefined, W), part(new T3.CylinderGeometry(0.25, 0.25, 0.9, 16, 1, false, 0, PI), '#c98b50', [0, 0.42, 0], [0, 0, PI / 2], [1, 0.6, 1], W));
      for (const x of [-0.3, 0.3]) L.push(part(box(0.06, 0.44, 0.52, 0.01), '#6b6560', [x, 0.22, 0], undefined, undefined, ST), part(torus(0.25, 0.02, 6, 16, PI), '#6b6560', [x, 0.42, 0], [0, PI / 2, 0], [1, 0.6, 1], ST));
      L.push(part(box(0.1, 0.12, 0.03, 0.01), '#f6bd3a', [0, 0.38, 0.26]));
      break;
    case 'f_sao':
      L.push(part(cyl(0.2, 0.22, 0.05, 16), '#5e3820', [0, 0.025, 0], undefined, undefined, W), part(cyl(0.018, 0.022, 1.75, 7), '#b98a48', [0, 0.9, -0.03], undefined, undefined, SW), ...star(0, 1.45, 0.02, 0.34, G));
      break;
    case 'f_tho': {
      const row = (z, w, c) => L.push(part(box(2.2, 0.026, w, 0.004), c, [0, 0.014, z], undefined, undefined, CL));
      row(0, 1.4, '#a82c1c');
      for (const s of [-1, 1]) {
        row(s * 0.62, 0.09, '#2f3445'), row(s * 0.5, 0.05, '#f6bd3a'), row(s * 0.34, 0.07, '#2f3445');
        for (let i = 0; i < 11; i++) L.push(part(box(0.09, 0.03, 0.09, 0.004), i % 2 ? '#f6f1e4' : '#6fae5a', [-1 + i * 0.2, 0.015, s * 0.425], [0, PI / 4, 0], undefined, CL));
        for (let i = 0; i < 24; i++) L.push(part(box(0.1, 0.01, 0.012, 0.002), '#f6f1e4', [s * 1.14, 0.008, -0.66 + i * 0.0574], undefined, undefined, CL));
      }
      for (let i = 0; i < 7; i++) {
        const x = -0.9 + i * 0.3;
        L.push(part(box(0.2, 0.03, 0.2, 0.004), '#f6bd3a', [x, 0.015, 0], [0, PI / 4, 0], undefined, CL), part(box(0.11, 0.034, 0.11, 0.004), '#2f3445', [x, 0.015, 0], [0, PI / 4, 0], undefined, CL));
      }
      break;
    }
    case 'f_trong':
      L.push(...drum(0, 0.62, 0, 0.36));
      for (let i = 0; i < 3; i++) L.push(part(cyl(0.03, 0.04, 0.46, 7), '#5e3820', [Math.cos(i * 2.094) * 0.26, 0.2, Math.sin(i * 2.094) * 0.26], [Math.sin(i * 2.094) * 0.25, 0, -Math.cos(i * 2.094) * 0.25], undefined, W));
      for (const s of [-1, 1]) L.push(part(cyl(0.015, 0.018, 0.42, 6), '#c98b50', [s * 0.08, 0.91, 0.02], [0, s * 0.5, PI / 2], undefined, W), part(sph(0.035, 8, 6), '#c98b50', [s * 0.08 - 0.2, 0.91, 0.02 + s * 0.1], undefined, undefined, W));
      break;
    case 'f_gom':
      L.push(...pot(0, 0, 0, 1.75));
      break;
    case 'f_thuyen':
      L.push(part(box(0.8, 0.05, 0.36, 0.02), '#5e3820', [0, 0.5, 0], undefined, undefined, W));
      legs(0.8, 0.36, 0.48, 0.05, '#7c4a28', 0.05);
      L.push(...boatToy(0, 0.53, 0, 0.95));
      break;
    case 'f_phale':
      L.push(part(cyl(0.2, 0.23, 0.12, 14), '#5e3820', [0, 0.06, 0], undefined, undefined, W), part(cyl(0.17, 0.2, 0.06, 12), '#7d7974', [0, 0.14, 0], undefined, undefined, ST));
      for (const [x, z, h, r, t] of [[0, 0, 0.72, 0.075, 0], [0.09, 0.03, 0.46, 0.055, -0.3], [-0.09, 0.02, 0.52, 0.055, 0.28], [0.01, 0.09, 0.36, 0.045, 0.05]])
        G.push(part(cyl(r * 0.85, r * 0.7, h * 0.75, 6), '#59c9dc', [x - Math.sin(t) * h * 0.4, 0.16 + h * 0.375, z], [0, 0, t]), part(cone(r * 0.85, h * 0.28, 6), '#b8f4fa', [x - Math.sin(t) * h * 0.9, 0.16 + h * 0.375 + Math.cos(t) * h * 0.515, z], [0, 0, t]));
      break;
  }
  if (L.length) g.add(mk(L));
  if (G.length) g.add(mk(G, glow));
  return g;
}
