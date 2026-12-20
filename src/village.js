/*
 * Dựng mô hình các làng theo bố cục trong vplan.js: nhà, đình, cổng làng, cây đa, lũy tre, ao sen,
 * ruộng nước, luống hoa, chuồng, cầu, cầu tàu, thuyền. Phần tĩnh của mỗi làng gộp thành vài mesh.
 * Thú và dân làng do main.js thả vào (pets, folk).
 */
import { T3, PI, sin, cos, hypot, atan2, lerp, part, bake, cyl, sph, cone, box, torus, limbTube, leafBlade, CLS, rng } from './kit.js';
import { mk, vm, glow } from './materials.js';
import { VILLAGES, H, WL, pondAt } from './terrain.js';
import { building } from './folk.js';
import { lantern } from './crops.js';

const W = CLS.wood,
  ST = CLS.stone,
  SW = CLS.straw,
  LF = CLS.leaf,
  BK = CLS.bark,
  u = undefined;
const M4 = new T3.Matrix4(),
  Q = new T3.Quaternion(),
  E = new T3.Euler(),
  V3 = new T3.Vector3(),
  S3 = new T3.Vector3();
const prism = (r, len) => new T3.CylinderGeometry(r, r, len, 3, 1).rotateX(-PI / 2);
const waterMat = new T3.MeshStandardMaterial({ color: '#3d7478', roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.8, depthWrite: false }); // nước ao, suối, ruộng: xanh rêu, đủ trong để thấy đáy bùn

/** InstancedMesh từ danh sách [x, y, z, góc, tỉ lệ]. */
function inst(geo, mat, L, shadow = true) {
  const m = new T3.InstancedMesh(geo, mat, L.length);
  L.forEach(([x, y, z, a, s], i) => {
    Q.setFromEuler(E.set(0, a, 0));
    m.setMatrixAt(i, M4.compose(V3.set(x, y, z), Q, S3.setScalar(s)));
  });
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
/** Dời và quay một danh sách part: (lx, lz) cục bộ quay góc a rồi cộng (x, y, z). */
function place(L, x, y, z, a = 0) {
  const c = cos(a),
    s = sin(a);
  return L.map((o) => {
    const [px, py, pz] = o.p;
    const r = o.r || [0, 0, 0];
    return { ...o, p: [x + px * c + pz * s, y + py, z - px * s + pz * c], r: a ? [r[0], r[1] + a, r[2]] : r };
  });
}
/** Biển tên viết bằng canvas (vẽ lại khi phông chữ đã tải). */
export function plaque(text, w, h, bg = '#8f2f1f', fg = '#f6d36a') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const t = new T3.CanvasTexture(c);
  t.colorSpace = T3.SRGBColorSpace;
  const draw = () => {
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = fg;
    g.lineWidth = c.height * 0.07;
    g.strokeRect(c.height * 0.1, c.height * 0.1, c.width - c.height * 0.2, c.height * 0.8);
    g.fillStyle = fg;
    g.font = `800 ${c.height * 0.52}px 'Baloo 2', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, c.height * 0.55);
    t.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshStandardMaterial({ map: t, roughness: 0.75 }));
}

/* ---------------- mô hình ---------------- */
/** Đình làng: nền đá cao, ba hàng cột son, cửa bức bàn, mái ngói đầu đao, rồng chầu trên nóc. */
function dinh() {
  const g = new T3.Group(),
    L = [],
    G = [];
  L.push(part(box(10.8, 0.6, 7.8, 0.06), '#a39e95', [0, 0.3, 0], u, u, ST));
  for (let i = 0; i < 3; i++) L.push(part(box(3.4, 0.2, 0.42, 0.03), '#9a958c', [0, 0.5 - i * 0.2, 4.1 + i * 0.4], u, u, ST));
  for (const x of [-4.4, -1.5, 1.5, 4.4])
    for (const z of [-2.8, 0, 2.95]) L.push(part(cyl(0.17, 0.19, 2.9, 10), '#7a2e1e', [x, 2.05, z], u, u, W), part(cyl(0.27, 0.27, 0.14, 10), '#8d8880', [x, 0.67, z], u, u, ST));
  L.push(part(box(9.2, 2.7, 0.14, 0.02), '#6b3a22', [0, 1.95, -2.95], u, u, W));
  for (const s of [-1, 1]) L.push(part(box(0.14, 2.7, 4.2, 0.02), '#6b3a22', [s * 4.55, 1.95, -0.85], u, u, W));
  // ba gian cửa bức bàn
  for (const bx of [-2.9, 0, 2.9]) {
    G.push(part(box(2.5, 2.2, 0.02, 0.01), '#ffd9a0', [bx, 1.75, 1.2]));
    for (let i = 0; i < 9; i++) L.push(part(box(0.04, 2.2, 0.05, 0.005), '#4a2414', [bx - 1.2 + i * 0.3, 1.75, 1.23], u, u, W));
    for (let i = 0; i < 5; i++) L.push(part(box(2.5, 0.04, 0.05, 0.005), '#4a2414', [bx, 0.75 + i * 0.5, 1.23], u, u, W));
    L.push(part(box(0.14, 2.7, 0.16, 0.01), '#5e2a18', [bx + 1.3, 1.95, 1.2], u, u, W));
  }
  L.push(part(box(9.2, 0.5, 0.14, 0.02), '#5e2a18', [0, 3.1, 1.2], u, u, W), part(box(9.2, 0.14, 0.16, 0.02), '#5e2a18', [0, 0.66, 1.2], u, u, W));
  for (const z of [-2.8, 2.95]) L.push(part(box(10.0, 0.22, 0.22, 0.02), '#5e2a18', [0, 3.42, z], u, u, W));
  for (const x of [-4.4, -1.5, 1.5, 4.4]) L.push(part(box(0.2, 0.2, 6.0, 0.02), '#5e2a18', [x, 3.42, 0.08], u, u, W));
  // mái ngói lớn, hàng ngói hai mặt
  L.push(part(prism(4.6, 11.8), '#9c3a2a', [0, 4.75, 0.05], [0, PI / 2, 0], [1.21, 0.57, 1], ST));
  for (const sz of [1, -1])
    for (let r = 0; r < 12; r++) {
      const t = r / 12;
      L.push(part(box(11.8, 0.07, 0.16, 0.01), r % 2 ? '#8f2f1f' : '#b4432f', [0, 3.5 + 3.93 * t, 0.05 + sz * (4.8 - 4.77 * t)], [sz * 0.689, 0, 0], u, ST));
    }
  for (const z of [-4.8, 4.9]) L.push(part(box(11.8, 0.12, 0.14, 0.02), '#7a2a1c', [0, 3.42, z], u, u, ST));
  L.push(part(box(12.6, 0.42, 0.42, 0.05), '#8f2f1f', [0, 7.42, 0.05], u, u, ST));
  for (const sx of [-1, 1]) {
    // đuôi nóc cuộn lên, rồng gốm xanh chầu vào giữa
    L.push(
      part(
        limbTube(
          [
            [sx * 6.2, 7.42, 0.05],
            [sx * 6.9, 7.6, 0.05],
            [sx * 7.05, 8.3, 0.05],
            [sx * 6.65, 8.6, 0.05],
          ],
          0.24,
          0.08,
          10,
          8,
        ),
        '#8f2f1f',
        [0, 0, 0],
        u,
        u,
        ST,
      ),
      part(
        limbTube(
          [
            [sx * 3.1, 7.7, 0.05],
            [sx * 2.3, 8.1, 0.05],
            [sx * 1.5, 7.75, 0.05],
            [sx * 0.75, 8.05, 0.05],
          ],
          0.15,
          0.06,
          12,
          8,
        ),
        '#3f7a5a',
        [0, 0, 0],
        u,
        u,
        ST,
      ),
    );
    for (const sz of [-1, 1])
      L.push(
        part(
          limbTube(
            [
              [sx * 5.9, 3.44, 0.05 + sz * 4.8],
              [sx * 6.5, 3.55, 0.05 + sz * 5.2],
              [sx * 6.85, 4.2, 0.05 + sz * 5.45],
            ],
            0.2,
            0.06,
            8,
            8,
          ),
          '#8f2f1f',
          [0, 0, 0],
          u,
          u,
          ST,
        ),
      );
  }
  G.push(part(sph(0.36, 14, 10), '#f6bd3a', [0, 8.0, 0.05]));
  L.push(part(torus(0.52, 0.05, 6, 20), '#f6bd3a', [0, 8.0, 0.05]));
  L.push(part(box(2.9, 0.7, 0.08, 0.02), '#5e2a18', [0, 3.05, 1.27], u, u, W));
  for (const x of [-1.5, 1.5]) G.push(...lantern(x, 2.7, 2.95, 1.5));
  // lư hương trước bậc
  L.push(part(cyl(0.32, 0.26, 0.45, 12), '#6a5a3a', [0, 0.35, 6.0], u, u, ST), part(cyl(0.18, 0.2, 0.25, 10), '#5a4a30', [0, 0.1, 6.0], u, u, ST));
  for (let i = 0; i < 3; i++) G.push(part(cyl(0.012, 0.012, 0.4, 4), '#e2502e', [-0.08 + i * 0.08, 0.75, 6.0]));
  g.add(mk(L), mk(G, glow, false));
  const p = plaque('ĐÌNH LÀNG', 2.6, 0.55);
  p.position.set(0, 3.05, 1.32);
  g.add(p);
  return g;
}
/** Cổng làng. st: gach (gạch đỏ), cat (đá cát), go (gỗ), tre (gỗ Tây Nguyên có sừng trâu), hoa (vòm hoa). */
function gate(st, name) {
  const g = new T3.Group(),
    L = [],
    G = [];
  if (st == 'gach' || st == 'cat') {
    const P = st == 'gach' ? '#a85a3c' : '#d9b98a',
      TR = st == 'gach' ? '#e8d6b0' : '#f3e3c3',
      RF = st == 'gach' ? '#8f2f1f' : '#b5763f';
    for (const s of [-1, 1]) {
      L.push(
        part(box(0.95, 3.5, 0.95, 0.04), P, [s * 2.0, 1.75, 0], u, u, ST),
        part(box(1.25, 0.22, 1.25, 0.04), TR, [s * 2.0, 3.6, 0], u, u, ST),
        part(cone(0.85, 0.7, 4), RF, [s * 2.0, 4.05, 0], [0, PI / 4, 0], u, ST),
        part(sph(0.12, 8, 6), '#f6bd3a', [s * 2.0, 4.45, 0]),
        part(box(1.05, 0.1, 1.05, 0.02), TR, [s * 2.0, 0.55, 0], u, u, ST),
        part(box(2.0, 1.3, 0.38, 0.03), P, [s * 3.6, 0.65, 0], u, u, ST),
        part(box(2.2, 0.12, 0.5, 0.02), TR, [s * 3.6, 1.36, 0], u, u, ST),
      );
      L.push(
        part(
          limbTube(
            [
              [s * 2.5, 4.2, 0],
              [s * 2.85, 4.28, 0],
              [s * 3.0, 4.7, 0],
            ],
            0.12,
            0.04,
            6,
            7,
          ),
          RF,
          [0, 0, 0],
          u,
          u,
          ST,
        ),
      );
    }
    L.push(
      part(box(3.2, 0.75, 0.8, 0.03), P, [0, 3.05, 0], u, u, ST),
      part(box(3.2, 0.1, 0.84, 0.02), TR, [0, 2.66, 0], u, u, ST),
      part(prism(0.95, 5.0), RF, [0, 3.85, 0], [0, PI / 2, 0], [1.1, 0.7, 1], ST),
      part(box(5.2, 0.15, 0.15, 0.02), RF, [0, 4.32, 0], u, u, ST),
    );
    for (const z of [0.42, -0.42]) G.push(...lantern(-0.95, 2.2, z, 1.2), ...lantern(0.95, 2.2, z, 1.2));
  } else if (st == 'hoa') {
    const FC = ['#f07aa8', '#ffffff', '#f6bd3a', '#8f6fc4', '#e2502e'];
    for (const s of [-1, 1]) {
      L.push(part(box(0.2, 2.6, 0.2, 0.03), '#f4efe4', [s * 1.9, 1.3, 0], u, u, W));
      for (let i = 0; i < 8; i++) L.push(part(sph(0.13, 8, 6), FC[(i + (s > 0)) % 5], [s * (1.9 + (i % 2 ? 0.12 : -0.12)), 0.3 + i * 0.32, i % 3 ? 0.12 : -0.12]), part(sph(0.1, 6, 5), '#5f9e3d', [s * 1.9, 0.45 + i * 0.32, i % 2 ? -0.13 : 0.13], u, u, LF));
    }
    L.push(part(torus(1.9, 0.1, 8, 28, PI), '#f4efe4', [0, 2.6, 0], u, u, W));
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * PI;
      L.push(part(sph(0.15, 8, 6), FC[i % 5], [cos(t) * 1.9, 2.6 + sin(t) * 1.9, i % 2 ? 0.1 : -0.1]), part(sph(0.11, 6, 5), '#6bab55', [cos(t + 0.1) * 1.95, 2.6 + sin(t + 0.1) * 1.95, 0], u, u, LF));
    }
  } else {
    const C = st == 'tre' ? '#9f8a48' : '#6b4a2e';
    for (const s of [-1, 1]) L.push(part(cyl(0.14, 0.17, 3.6, 8), C, [s * 1.95, 1.8, 0], u, u, W));
    L.push(part(box(4.8, 0.24, 0.26, 0.03), C, [0, 3.45, 0], u, u, W), part(box(4.1, 0.16, 0.18, 0.02), C, [0, 3.0, 0], u, u, W));
    for (const s of [-1, 1])
      L.push(
        part(
          limbTube(
            [
              [s * 2.3, 3.45, 0],
              [s * 2.6, 3.55, 0],
              [s * 2.75, 3.9, 0],
            ],
            0.12,
            0.05,
            6,
            7,
          ),
          C,
          [0, 0, 0],
          u,
          u,
          W,
        ),
      );
    if (st == 'tre') {
      // sừng trâu và các thanh chéo đan
      for (const s of [-1, 1]) {
        L.push(
          part(
            limbTube(
              [
                [s * 0.15, 3.6, 0],
                [s * 0.6, 3.85, 0],
                [s * 0.9, 4.4, 0],
                [s * 0.7, 4.8, 0],
              ],
              0.11,
              0.03,
              10,
              7,
            ),
            '#efe3c8',
            [0, 0, 0],
          ),
          part(box(0.09, 2.6, 0.09, 0.01), C, [s * 1.1, 1.65, 0], [0, 0, s * 0.42], u, W),
        );
      }
      L.push(part(sph(0.22, 10, 8), '#3a2a22', [0, 3.65, 0], u, [1.3, 0.9, 1]));
    }
    for (const s of [-1, 1]) L.push(part(cyl(0.012, 0.012, 0.35, 4), '#5e3e22', [s * 0.9, 2.75, 0]));
  }
  g.add(mk(L));
  if (G.length) g.add(mk(G, glow, false));
  const big = st == 'gach' || st == 'cat',
    [w, h, y] = big ? [2.6, 0.55, 3.05] : st == 'hoa' ? [1.6, 0.4, 4.85] : [2.0, 0.42, 2.45];
  for (const sz of [1, -1]) {
    const p = big ? plaque(name, w, h) : plaque(name, w, h, '#8a5530', '#fff3d9');
    p.position.set(0, y, sz * (big ? 0.41 : 0.04));
    if (sz < 0) p.rotation.y = PI;
    g.add(p);
  }
  return g;
}
/** Cây đa: gốc to có rễ bạnh, cành xoè rộng, tán dày, rễ phụ buông xuống, miếu nhỏ dưới gốc. */
function banyan() {
  const L = [],
    r = rng(77),
    B = '#6b5a48',
    LC = ['#3d6b35', '#4a7a3c', '#2f5a2e', '#557f3f'];
  L.push(part(cyl(0.95, 1.35, 4.6, 14), B, [0, 2.3, 0], u, u, BK));
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3;
    L.push(
      part(
        limbTube(
          [
            [cos(a) * 2.2, -0.1, sin(a) * 2.2],
            [cos(a) * 1.3, 0.5, sin(a) * 1.3],
            [cos(a) * 0.7, 1.8, sin(a) * 0.7],
          ],
          0.42,
          0.25,
          6,
          7,
        ),
        B,
        [0, 0, 0],
        u,
        u,
        BK,
      ),
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.6,
      l = 4.5 + (i % 3) * 0.8;
    L.push(
      part(
        limbTube(
          [
            [0, 3.8, 0],
            [cos(a) * 1.6, 5.0, sin(a) * 1.6],
            [cos(a) * l * 0.7, 6.3, sin(a) * l * 0.7],
            [cos(a) * l, 6.9 + (i % 2) * 0.5, sin(a) * l],
          ],
          0.55,
          0.16,
          10,
          7,
        ),
        B,
        [0, 0, 0],
        u,
        u,
        BK,
      ),
    );
  }
  for (let i = 0; i < 24; i++) {
    const a = r() * PI * 2,
      d = r() * 6.3;
    L.push(part(sph(1.6 + r() * 1.2, 10, 8), LC[i % 4], [cos(a) * d, 6.7 + r() * 2.8 - d * 0.12, sin(a) * d], u, [1, 0.72, 1], LF));
  }
  for (let i = 0; i < 28; i++) {
    const a = r() * PI * 2,
      d = 1.6 + r() * 4.6,
      t = 5.6 + r() * 0.8;
    L.push(part(cyl(0.035, 0.055, t, 5), '#5a4a3a', [cos(a) * d, t / 2, sin(a) * d], u, u, BK));
  }
  L.push(part(torus(1.18, 0.06, 6, 24), '#c4452c', [0, 1.7, 0], [PI / 2, 0, 0], u, CLS.cloth));
  // miếu nhỏ
  L.push(
    ...place(
      [
        part(box(0.9, 0.85, 0.7, 0.03), '#e8d6b0', [0, 0.42, 0], u, u, ST),
        part(prism(0.6, 1.1), '#8f2f1f', [0, 1.05, 0], [0, PI / 2, 0], [1.2, 0.7, 1], ST),
        part(box(0.4, 0.4, 0.05, 0.01), '#5e2a18', [0, 0.45, 0.36], u, u, W),
      ],
      2.1,
      0,
      1.7,
      0.7,
    ),
  );
  return L;
}
const bladeG = leafBlade(1.1, 0.2, 0.55, 5);
/** Khóm tre: nhiều cây ngả ra ngoài, lá dồn về phía ngọn. */
function bamboo(L, x, y, z, s, r) {
  for (let i = 0; i < 9; i++) {
    const a = r() * PI * 2,
      o = r() * 0.5,
      lean = 0.08 + r() * 0.12,
      h = (6 + r() * 3) * s,
      bx = x + cos(a) * o,
      bz = z + sin(a) * o,
      tx = bx + cos(a) * h * lean,
      tz = bz + sin(a) * h * lean;
    L.push(
      part(
        limbTube(
          [
            [bx, y - 0.1, bz],
            [lerp(bx, tx, 0.4), y + h * 0.5, lerp(bz, tz, 0.4)],
            [tx, y + h, tz],
          ],
          0.075 * s,
          0.04 * s,
          5,
          5,
        ),
        i % 3 ? '#7fa64a' : '#91b357',
        [0, 0, 0],
        u,
        u,
        W,
      ),
    );
    // chùm lá: mỗi chùm vài lá dài toả ra rồi rủ xuống
    for (let j = 0; j < 3; j++) {
      const t = 0.6 + j * 0.16,
        p = [lerp(bx, tx, t), y + h * t, lerp(bz, tz, t)];
      for (let k = 0; k < 5; k++) L.push(part(bladeG, ['#6bab55', '#5f9e3d', '#86b843'][(j + k) % 3], p, [0, a + (k - 2) * 0.7 + r() * 0.4, 0], [s, s, s], LF));
    }
  }
}
function palm(L, x, y, z, s, a) {
  const c = cos(a),
    n = sin(a),
    top = [x + 1.1 * c * s, y + 5.2 * s, z + 1.1 * n * s];
  L.push(
    part(
      limbTube(
        [
          [x, y - 0.1, z],
          [x + 0.25 * c * s, y + 2 * s, z + 0.25 * n * s],
          [x + 0.7 * c * s, y + 4 * s, z + 0.7 * n * s],
          top,
        ],
        0.24 * s,
        0.15 * s,
        10,
        8,
      ),
      '#8a6a45',
      [0, 0, 0],
      u,
      u,
      BK,
    ),
  );
  for (let k = 0; k < 8; k++) L.push(part(leafBlade(2.4 * s, 0.8 * s, 0.5), k % 2 ? '#5f9e3d' : '#6bae49', top, [0, k * 0.785 + 0.2, 0], u, LF));
  for (let k = 0; k < 3; k++) L.push(part(sph(0.14 * s, 8, 6), '#6b4a2e', [top[0] + cos(k * 2.1) * 0.2, top[1] - 0.2, top[2] + sin(k * 2.1) * 0.2]));
}
function cactus(L, x, y, z, s, a) {
  L.push(part(cyl(0.26 * s, 0.3 * s, 2.0 * s, 10), '#5f9e3d', [x, y + 1.0 * s, z], u, u, LF), part(sph(0.26 * s, 10, 8), '#5f9e3d', [x, y + 2.0 * s, z], u, u, LF));
  for (const k of [0, 1]) {
    const b = a + k * PI,
      c = cos(b),
      n = sin(b),
      h = (0.8 + k * 0.3) * s;
    L.push(
      part(
        limbTube(
          [
            [x + 0.2 * c * s, y + h, z + 0.2 * n * s],
            [x + 0.62 * c * s, y + h + 0.05, z + 0.62 * n * s],
            [x + 0.66 * c * s, y + h + 0.7 * s, z + 0.66 * n * s],
          ],
          0.15 * s,
          0.12 * s,
          8,
          7,
        ),
        '#6bae49',
        [0, 0, 0],
        u,
        u,
        LF,
      ),
    );
  }
  L.push(part(sph(0.08 * s, 8, 6), '#f07aa8', [x, y + 2.25 * s, z]));
}
function tree(L, x, y, z, s, red, r) {
  L.push(part(cyl(0.13 * s, 0.2 * s, 2.1 * s, 8), red ? '#5a4a3a' : '#6b4a2e', [x, y + 1.05 * s, z], u, u, BK));
  const C = red ? ['#c4452c', '#e2702e', '#d9532a', '#b33a22'] : ['#5f9e3d', '#6bae49', '#4f8f4a'];
  for (let i = 0; i < (red ? 5 : 3); i++) {
    const a = i * 2.1 + r() * 0.8,
      ox = sin(a) * 0.55 * s,
      oz = cos(a) * 0.55 * s;
    L.push(part(sph((red ? 0.95 : 0.85) * s, 12, 9), C[i % C.length], [x + ox, y + (2.1 + i * 0.25) * s, z + oz], u, [1, 0.85, 1], LF));
    if (!red) for (let j = 0; j < 3; j++) L.push(part(sph(0.09 * s, 8, 6), '#f29a2e', [x + ox + sin(a + j * 1.2) * 0.75 * s, y + (1.9 + i * 0.25 + j * 0.12) * s, z + oz + cos(a + j * 1.2) * 0.75 * s]));
  }
}
/**
 * Cây trồng nhẹ cho ruộng làng (vài trăm đỉnh mỗi khóm, so với hàng chục nghìn của cropGeo
 * dùng cho ô ruộng nhà mình): ruộng làng có hàng trăm khóm nên phải rẻ. Trả về [hình, phần phát sáng].
 */
const fieldCache = {};
function fieldGeo(k) {
  if (fieldCache[k]) return fieldCache[k];
  const L = [],
    G = [],
    r = rng(k.charCodeAt(0) * 13);
  if (k == 'lua') {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        d = 0.04 + 0.2 * Math.sqrt(i / 14),
        x = cos(a) * d,
        z = sin(a) * d,
        h = 0.8 + r() * 0.25,
        lean = 0.12 + r() * 0.1;
      L.push(part(cyl(0.007, 0.011, h, 3), '#b9973f', [x + cos(a) * lean * 0.5, h / 2, z + sin(a) * lean * 0.5], [sin(a) * lean, 0, -cos(a) * lean], u, SW));
      L.push(part(sph(0.028, 4, 3), '#d9b24a', [x + cos(a) * (lean + 0.08), h - 0.06, z + sin(a) * (lean + 0.08)], [sin(a) * 1.1, 0, -cos(a) * 1.1], [1, 3.6, 1], SW));
    }
    for (let i = 0; i < 7; i++) L.push(part(leafBlade(0.72, 0.075, 0.5, 3), ['#7fa64a', '#8fae4c', '#a3a64a'][i % 3], [0, 0.03, 0], [-1.05 + (i % 2) * 0.25, i * 0.9, 0], u, LF));
  } else if (k == 'bao') {
    for (let i = 0; i < 4; i++) L.push(part(leafBlade(0.45, 0.24, 0.45, 3), i % 2 ? '#69a544' : '#5c973d', [0, 0.06, 0], [-0.5, i * 1.57 + 0.4, 0], u, LF));
    L.push(part(cyl(0.03, 0.04, 0.45, 6), '#5c973d', [0, 0.22, 0], u, u, LF));
    for (const [x, y, z] of [
      [0.08, 0.5, 0.02],
      [-0.07, 0.36, 0.08],
    ])
      L.push(part(sph(0.1, 9, 6), '#fff6e6', [x, y, z], u, [1, 0.78, 1]), part(sph(0.025, 5, 4), '#f4662f', [x, y + 0.075, z]));
  } else if (k == 'bi') {
    L.push(part(sph(0.27, 11, 7), '#f08a26', [0, 0.18, 0], u, [1, 0.72, 1]), part(cyl(0.025, 0.035, 0.14, 5), '#5c8a3a', [0.01, 0.4, 0], [0.3, 0, 0.2], u, LF));
    for (let i = 0; i < 6; i++) L.push(part(box(0.02, 0.36, 0.05, 0.01), '#e07a1f', [cos(i * 1.05) * 0.255, 0.18, sin(i * 1.05) * 0.255], [0, -i * 1.05, 0]));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5;
      L.push(part(cyl(0.2, 0.2, 0.02, 8), '#4f8a3c', [cos(a) * 0.42, 0.06, sin(a) * 0.42], [0.15, a, 0.1], u, LF));
    }
  } else {
    // cây đèn lồng: bụi lá, quả đèn đỏ phát sáng
    for (let i = 0; i < 3; i++) L.push(part(sph(0.26, 8, 6), i % 2 ? '#4f8a3c' : '#5f9e3d', [cos(i * 2.1) * 0.12, 0.42 + i * 0.08, sin(i * 2.1) * 0.12], u, [1, 0.85, 1], LF));
    L.push(part(cyl(0.03, 0.045, 0.4, 5), '#6b4a2e', [0, 0.2, 0], u, u, BK));
    for (let i = 0; i < 4; i++) {
      const a = i * 1.57 + 0.3,
        x = cos(a) * 0.3,
        z = sin(a) * 0.3,
        y = 0.38 + (i % 2) * 0.16;
      G.push(part(sph(0.075, 7, 5), '#e23d2e', [x, y, z], u, [1, 1.2, 1]));
      L.push(part(cyl(0.035, 0.035, 0.03, 6), '#f6bd3a', [x, y + 0.09, z]));
    }
  }
  return (fieldCache[k] = [bake(L), G.length ? bake(G) : null]);
}
const hay = (x, y, z, s) => [
  part(cyl(0.75 * s, 0.85 * s, 1.0 * s, 14), '#d8b36a', [x, y + 0.5 * s, z], u, u, SW),
  part(cone(0.95 * s, 1.1 * s, 14), '#c9a254', [x, y + 1.5 * s, z], u, u, SW),
  part(cyl(0.04, 0.04, 0.6 * s, 5), '#6b4226', [x, y + 2.2 * s, z], u, u, W),
];
const flowerGeo = {};
function flower(c) {
  if (flowerGeo[c]) return flowerGeo[c];
  const L = [part(cyl(0.012, 0.016, 0.42, 5), '#4f8a3c', [0, 0.21, 0]), part(sph(0.05, 6, 4), '#4f8a3c', [0.05, 0.16, 0], u, [1.4, 0.3, 0.7], LF)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2;
    L.push(part(sph(0.05, 5, 4), c, [sin(a) * 0.055, 0.43, cos(a) * 0.055], [0, a, 0], [1, 0.35, 1.3]));
  }
  L.push(part(sph(0.035, 5, 4), c == '#f6bd3a' ? '#c46e2e' : '#f6bd3a', [0, 0.45, 0]));
  return (flowerGeo[c] = bake(L));
}
/** Hàng rào theo các đoạn (toạ độ thế giới; ox, oz là gốc nhóm): gỗ, đá (tường thấp), tre. */
function fence(L, segs, style, ox, oz) {
  for (const [ax, az, bx, bz] of segs) {
    const l = hypot(bx - ax, bz - az),
      a = atan2(bx - ax, bz - az),
      mx = (ax + bx) / 2 - ox,
      mz = (az + bz) / 2 - oz,
      y = (H(ax, az) + H(bx, bz)) / 2;
    if (style == 'da') {
      L.push(part(box(0.4, 0.85, l + 0.3, 0.08), ['#9a958c', '#8d8880', '#a39e95'][Math.round(l * 7) % 3], [mx, y + 0.35, mz], [0, a, 0], u, ST));
      continue;
    }
    const C = style == 'tre' ? '#9f8a48' : '#8a5530',
      R2 = style == 'tre' ? '#b09a55' : '#a0683a';
    for (const [px, pz] of [
      [ax, az],
      [bx, bz],
    ])
      L.push(part(style == 'tre' ? cyl(0.06, 0.06, 1.0, 6) : box(0.12, 0.95, 0.12, 0.02), C, [px - ox, H(px, pz) + 0.47, pz - oz], u, u, W));
    for (const h of [0.4, 0.75]) L.push(part(box(0.06, 0.08, l, 0.01), R2, [mx, y + h, mz], [0, a, 0], u, W));
  }
}
function boat() {
  const L = [part(box(0.9, 0.1, 3.0, 0.03), '#6b4226', [0, 0.05, 0], u, u, W)];
  for (const s of [-1, 1]) L.push(part(box(0.08, 0.42, 3.0, 0.02), '#7c4a28', [s * 0.5, 0.24, 0], [0, 0, -s * 0.22], u, W), part(box(1.05, 0.42, 0.08, 0.02), '#7c4a28', [0, 0.24, s * 1.5], [s * 0.35, 0, 0], u, W));
  for (const z of [-0.6, 0.7]) L.push(part(box(0.95, 0.06, 0.25, 0.01), '#8a5530', [0, 0.36, z], u, u, W));
  L.push(part(new T3.CylinderGeometry(0.6, 0.6, 1.3, 10, 1, true, -PI / 2, PI).rotateX(-PI / 2), '#c9a254', [0, 0.38, -0.15], u, u, SW));
  L.push(part(cyl(0.025, 0.025, 3.4, 5), '#8a6a45', [0.3, 0.45, 0.2], [PI / 2 - 0.08, 0, 0], u, W));
  return mk(L);
}

/* ---------------- dựng từng làng ---------------- */
export const villageSpin = []; // cánh quạt cối xay gió
const groups = [],
  boats = [];
export function buildVillages(scene) {
  VILLAGES.forEach((V, vi) => {
    const g = new T3.Group(),
      r = rng(vi * 101 + 7),
      st = [], // phần tĩnh gộp lại (toạ độ so với gốc nhóm)
      gl = []; // phần phát sáng
    g.position.set(V.x, 0, V.z);
    const P = (x, z) => [x - V.x, H(x, z), z - V.z];
    const add = (m, x, y, z, a = 0) => {
      m.position.set(x - V.x, y, z - V.z);
      m.rotation.y = a;
      g.add(m);
      return m;
    };
    const crops = {},
      flowers = {};
    for (const o of V.items) {
      const [lx, ly, lz] = o.x != null ? P(o.x, o.z) : [0, 0, 0];
      switch (o.t) {
        case 'h': {
          const m = building(o.b);
          if (o.water) {
            add(m, o.x, WL - 0.3, o.z, o.a);
            const c = cos(o.a),
              s = sin(o.a);
            for (const px of [-1.5, 0, 1.5]) for (const pz of [-1.3, 1.1]) st.push(part(cyl(0.09, 0.1, 3.6, 7), '#6b4a25', [lx + px * c + pz * s, WL - 2.1, lz - px * s + pz * c], u, u, W));
          } else add(m, o.x, ly + 0.02, o.z, o.a);
          if (m.userData.spin) villageSpin.push(m.userData.spin);
          break;
        }
        case 'dinh':
          add(dinh(), o.x, ly, o.z, o.a);
          break;
        case 'gate':
          add(gate(o.st, V.n), o.x, ly, o.z, o.a);
          break;
        case 'da':
          st.push(...place(banyan(), lx, ly, lz, 0.3));
          break;
        case 'well':
          add(building('gieng'), o.x, ly, o.z, r() * 6);
          break;
        case 'neu': {
          const L = [part(cyl(0.06, 0.1, 9.5, 8), '#b09a55', [0, 4.75, 0], u, u, W)];
          L.push(
            part(
              limbTube(
                [
                  [0, 9.4, 0],
                  [0.3, 10.0, 0],
                  [0.95, 10.25, 0],
                ],
                0.05,
                0.02,
                6,
                5,
              ),
              '#b09a55',
              [0, 0, 0],
              u,
              u,
              W,
            ),
          );
          for (const y of [3, 5, 7]) L.push(part(torus(0.13, 0.035, 6, 12), '#c4452c', [0, y, 0], [PI / 2, 0, 0], u, CLS.cloth));
          L.push(part(torus(0.55, 0.03, 6, 20), '#8a6a35', [0, 8.6, 0], [PI / 2, 0, 0], u, W));
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * PI * 2;
            L.push(part(box(0.09, 1.5, 0.02, 0.005), ['#e2502e', '#f6bd3a', '#ffffff', '#2f5583'][i % 4], [cos(a) * 0.55, 7.85, sin(a) * 0.55], [0, -a, 0], u, CLS.cloth));
          }
          for (let i = 0; i < 4; i++) L.push(part(sph(0.1, 8, 6), ['#e2502e', '#f6bd3a', '#ffffff', '#6bab55'][i], [0.95 + (i - 1.5) * 0.06, 9.9 - i * 0.22, 0]));
          for (const [x, z] of [
            [-0.7, -0.7],
            [0.7, -0.7],
            [-0.7, 0.7],
            [0.7, 0.7],
          ])
            L.push(part(cyl(0.04, 0.04, 0.6, 5), '#9f8a48', [x, 0.3, z], u, u, W));
          for (const [x, z, a] of [
            [0, -0.7, 0],
            [0, 0.7, 0],
            [-0.7, 0, PI / 2],
            [0.7, 0, PI / 2],
          ])
            L.push(part(box(1.4, 0.05, 0.05, 0.01), '#b09a55', [x, 0.45, z], [0, a, 0], u, W));
          st.push(...place(L, lx, ly, lz));
          break;
        }
        case 'yard':
          if (o.brick) {
            const L = [part(box(o.w, 0.1, o.d, 0.02), '#b5654a', [0, 0.05, 0], u, u, ST)];
            for (let x = -o.w / 2 + 0.6; x < o.w / 2; x += 0.6) L.push(part(box(0.035, 0.012, o.d, 0.004), '#8a4a35', [x, 0.105, 0]));
            for (let z = -o.d / 2 + 0.6; z < o.d / 2; z += 0.6) L.push(part(box(o.w, 0.012, 0.035, 0.004), '#8a4a35', [0, 0.106, z]));
            for (const s of [-1, 1]) L.push(part(box(o.w + 0.3, 0.16, 0.22, 0.03), '#9a958c', [0, 0.06, s * (o.d / 2 + 0.08)], u, u, ST), part(box(0.22, 0.16, o.d + 0.3, 0.03), '#9a958c', [s * (o.w / 2 + 0.08), 0.06, 0], u, u, ST));
            st.push(...place(L, lx, ly, lz, o.a));
          }
          break;
        case 'pond': {
          // mặt nước riêng của ao (làng ở cao hơn mặt hồ chung); phần thừa ngoài bờ nằm dưới đất
          if (o.ws > WL + 0.01) {
            const w = new T3.Mesh(new T3.CircleGeometry(o.r * 1.1 + 1.3, 40).rotateX(-PI / 2), waterMat);
            w.position.set(lx, o.ws, lz);
            w.receiveShadow = true;
            g.add(w);
          }
          if (o.lotus)
            for (let i = 0; i < 12; i++) {
              const a = r() * PI * 2,
                d = r() * o.r * 0.7,
                x = lx + cos(a) * d,
                z = lz + sin(a) * d;
              st.push(part(cyl(0.42, 0.42, 0.025, 12), '#4f8a3c', [x, o.ws + 0.03, z], [0, a, 0], [1, 1, 0.9], LF));
              if (i % 3 == 0) {
                for (let k = 0; k < 6; k++) st.push(part(sph(0.1, 8, 6), '#f07aa8', [x + cos(k) * 0.08, o.ws + 0.2, z + sin(k) * 0.08], [cos(k) * 0.5, 0, sin(k) * 0.5], [0.6, 1.3, 0.6]));
                st.push(part(sph(0.06, 8, 6), '#f6bd3a', [x, o.ws + 0.24, z]));
              }
            }
          break;
        }
        case 'bridge': {
          const L = [],
            stone = o.st == 'da',
            n = 6;
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n,
              y = stone ? sin(PI * t) * 0.35 : 0.05;
            L.push(part(box(stone ? 2.3 : 2.0, 0.16, o.len / n + 0.04, 0.03), stone ? '#a39e95' : '#8a5a34', [0, 0.1 + y, -o.len / 2 + t * o.len], [stone ? (t < 0.5 ? -0.12 : 0.12) : 0, 0, 0], u, stone ? ST : W));
            for (const s of [-1, 1])
              if (stone) L.push(part(box(0.25, 0.45, o.len / n + 0.04, 0.04), '#8d8880', [s * 1.1, 0.4 + y, -o.len / 2 + t * o.len], [t < 0.5 ? -0.12 : 0.12, 0, 0], u, ST));
              else L.push(part(box(0.08, 0.8, 0.08, 0.01), '#6b4226', [s * 0.95, 0.5, -o.len / 2 + t * o.len], u, u, W));
          }
          if (!stone) for (const s of [-1, 1]) L.push(part(box(0.07, 0.07, o.len, 0.01), '#7c4a28', [s * 0.95, 0.85, 0], u, u, W));
          st.push(...place(L, lx, ly, lz, o.a));
          break;
        }
        case 'stream': {
          // dải nước theo lòng suối, cao theo mặt nước từng điểm mẫu; đoạn sát sông hồ thì nằm dưới mặt nước chung
          const S = o.sp,
            pos = [],
            idx = [];
          S.forEach((q, i) => {
            const [px, pz] = S[Math.max(0, i - 1)],
              [nx, nz] = S[Math.min(S.length - 1, i + 1)],
              l = hypot(nx - px, nz - pz) || 1,
              ex = ((nz - pz) / l) * (o.w + 0.9),
              ez = (-(nx - px) / l) * (o.w + 0.9),
              y = q[2] > WL + 0.02 ? q[2] : WL - 0.05;
            pos.push(q[0] - V.x + ex, y, q[1] - V.z + ez, q[0] - V.x - ex, y, q[1] - V.z - ez);
            if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
          });
          const geo = new T3.BufferGeometry();
          geo.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
          geo.setIndex(idx);
          geo.computeVertexNormals();
          const w = new T3.Mesh(geo, waterMat);
          w.receiveShadow = true;
          g.add(w);
          break;
        }
        case 'stones': {
          const [[ax, az], [bx, bz]] = o.pts,
            n = Math.round(hypot(bx - ax, bz - az) / 0.95);
          for (let i = 0; i <= n; i++) {
            const x = lerp(ax, bx, i / n),
              z = lerp(az, bz, i / n);
            st.push(part(sph(0.34, 9, 6), ['#8a8580', '#9a958c', '#7f7a72'][i % 3], [x - V.x, Math.max(H(x, z) + 0.05, (pondAt(x, z) ?? WL) - 0.05), z - V.z], [0, i, 0], [1, 0.4, 0.85], ST));
          }
          break;
        }
        case 'paddy': {
          const L = [];
          for (const s of [-1, 1]) L.push(part(box(o.w + 0.5, 0.32, 0.45, 0.1), '#6b4a2e', [0, 0.08, s * (o.d / 2)], u, u, CLS.soil), part(box(0.45, 0.32, o.d, 0.1), '#6b4a2e', [s * (o.w / 2), 0.08, 0], u, u, CLS.soil));
          st.push(...place(L, lx, ly, lz));
          const w = new T3.Mesh(new T3.PlaneGeometry(o.w, o.d).rotateX(-PI / 2), waterMat);
          w.position.set(lx, ly + 0.13, lz);
          w.receiveShadow = true;
          g.add(w);
          for (let x = -o.w / 2 + 0.7; x < o.w / 2 - 0.3; x += 1.15) for (let z = -o.d / 2 + 0.6; z < o.d / 2 - 0.3; z += 1.0) (crops.lua = crops.lua || []).push([lx + x, ly + 0.02, lz + z, r() * 6.3, 0.75 + r() * 0.15]);
          break;
        }
        case 'field': {
          const c = cos(o.a || 0),
            s = sin(o.a || 0),
            nr = Math.max(3, Math.round(o.d / 1.25));
          for (let j = 0; j < nr; j++) {
            const rz = -o.d / 2 + 0.65 + j * ((o.d - 1.3) / (nr - 1));
            st.push(part(box(o.w - 0.6, 0.16, 0.7, 0.06), '#6b3a1f', [lx + rz * s, H(o.x + rz * s, o.z + rz * c) + 0.02, lz + rz * c], [0, o.a || 0, 0]));
            for (let x = -o.w / 2 + 0.75; x < o.w / 2 - 0.5; x += 1.25) {
              const wx = o.x + x * c + rz * s,
                wz = o.z - x * s + rz * c;
              (crops[o.crop] = crops[o.crop] || []).push([wx - V.x, H(wx, wz) + 0.06, wz - V.z, r() * 6.3, 0.85 + r() * 0.25]);
            }
          }
          if (o.segs) fence(st, o.segs, o.fence, V.x, V.z);
          break;
        }
        case 'flow': {
          const c = cos(o.a || 0),
            s = sin(o.a || 0),
            n = o.cols.length,
            band = o.d / n;
          for (let j = 0; j < n; j++) {
            const rz = -o.d / 2 + band * (j + 0.5);
            st.push(part(box(o.w - 0.3, 0.12, band - 0.35, 0.05), '#6b3a1f', [lx + rz * s, H(o.x + rz * s, o.z + rz * c), lz + rz * c], [0, o.a || 0, 0]));
            const k = Math.round(o.w * band * 3);
            for (let i = 0; i < k; i++) {
              const x = (r() - 0.5) * (o.w - 0.6),
                z = rz + (r() - 0.5) * (band - 0.5),
                wx = o.x + x * c + z * s,
                wz = o.z - x * s + z * c;
              (flowers[o.cols[j]] = flowers[o.cols[j]] || []).push([wx - V.x, H(wx, wz) + 0.04, wz - V.z, r() * 6.3, 0.85 + r() * 0.45]);
            }
          }
          break;
        }
        case 'pen': {
          fence(st, o.segs, o.wall, V.x, V.z);
          const L = [part(box(1.3, 0.28, 0.42, 0.03), '#7c4a28', [0, 0.14, 0], u, u, W), part(box(1.16, 0.05, 0.3, 0.01), '#d8b36a', [0, 0.27, 0], u, u, SW)];
          if (o.shelter) {
            const hd = (o.d || 4) / 2;
            for (const x of [-1, 1]) L.push(part(box(0.1, 1.3, 0.1, 0.01), '#6b4226', [x, 0.65, -hd + 1.4], u, u, W));
            L.push(part(box(2.4, 0.12, 1.7, 0.03), '#c9a254', [0, 1.3, -hd + 0.75], [0.32, 0, 0], u, SW));
          }
          st.push(...place(L, lx, ly, lz, o.a || 0));
          break;
        }
        case 'tree': {
          const s = o.s || 1;
          if (o.k == 'tre') bamboo(st, lx, ly, lz, s, r);
          else if (o.k == 'palm') palm(st, lx, ly, lz, s, r() * 6.3);
          else if (o.k == 'cactus') cactus(st, lx, ly, lz, s, r() * 6.3);
          else tree(st, lx, ly, lz, s * (0.9 + r() * 0.3), o.k == 'maple', r);
          break;
        }
        case 'cacti':
          for (let i = 0; i < 9; i++) {
            const x = o.x + (r() - 0.5) * o.w,
              z = o.z + (r() - 0.5) * o.d;
            if (i < 6) cactus(st, x - V.x, H(x, z), z - V.z, 0.6 + r() * 0.6, r() * 6.3);
            else st.push(part(sph(0.4 + r() * 0.3, 9, 6), '#b4a58a', [x - V.x, H(x, z) + 0.1, z - V.z], [0, i, 0], [1, 0.55, 0.8], ST));
          }
          break;
        case 'lamp':
          st.push(part(cyl(0.07, 0.09, 2.4, 8), '#6b4226', [lx, ly + 1.2, lz], u, u, W), part(box(0.6, 0.07, 0.07, 0.01), '#6b4226', [lx + 0.25, ly + 2.35, lz], u, u, W));
          gl.push(...lantern(lx + 0.45, ly + 2.0, lz, 1.4));
          break;
        case 'hay':
          st.push(...hay(lx, ly, lz, o.s || 1));
          break;
        case 'hive': {
          const L = [];
          for (const [x, z] of [
            [-0.28, -0.22],
            [0.28, -0.22],
            [-0.28, 0.22],
            [0.28, 0.22],
          ])
            L.push(part(box(0.06, 0.35, 0.06, 0.01), '#6b4226', [x, 0.17, z], u, u, W));
          for (const y of [0.52, 0.92]) L.push(part(box(0.7, 0.36, 0.55, 0.03), '#e8c070', [0, y, 0], u, u, W), part(box(0.72, 0.04, 0.57, 0.01), '#8a5530', [0, y - 0.2, 0], u, u, W));
          L.push(part(box(0.86, 0.08, 0.7, 0.02), '#8a5530', [0, 1.15, 0], [0.08, 0, 0], u, W), part(box(0.22, 0.05, 0.02, 0.005), '#2a1a12', [0, 0.4, 0.28]));
          st.push(...place(L, lx, ly, lz, o.a));
          break;
        }
        case 'boat':
          boats.push(add(boat(), o.x, WL - 0.12, o.z, o.a));
          break;
        case 'pier': {
          const [[ax, az], [bx, bz]] = o.pts,
            l = hypot(bx - ax, bz - az),
            a = atan2(bx - ax, bz - az),
            L = [part(box(o.w, 0.12, l, 0.02), '#9a6a3c', [0, 0, 0], u, u, W)];
          for (let t = -l / 2 + 0.3; t < l / 2; t += 0.45) L.push(part(box(o.w, 0.125, 0.03, 0.005), '#6b4226', [0, 0, t]));
          for (let t = -l / 2 + 0.4; t <= l / 2; t += 2) for (const s of [-1, 1]) L.push(part(cyl(0.08, 0.08, 3.4, 6), '#5e3e22', [s * (o.w / 2 - 0.05), -1.6, t], u, u, W));
          for (const s of [-1, 1]) L.push(part(box(0.1, 0.12, l, 0.01), '#6b4226', [s * (o.w / 2 - 0.05), -0.12, 0], u, u, W));
          st.push(...place(L, (ax + bx) / 2 - V.x, WL + 0.44, (az + bz) / 2 - V.z, a));
          break;
        }
        case 'rack': {
          const L = [];
          for (const s of [-1, 1]) for (const k of [-1, 1]) L.push(part(box(0.06, 1.8, 0.06, 0.01), '#8a6a45', [s * 1.1, 0.85, k * 0.25], [k * 0.28, 0, 0], u, W));
          L.push(part(cyl(0.04, 0.04, 2.6, 5), '#8a6a45', [0, 1.66, 0], [0, 0, PI / 2], u, W), part(cyl(0.03, 0.03, 2.4, 5), '#8a6a45', [0, 1.15, 0.12], [0, 0, PI / 2], u, W));
          for (let i = 0; i < 6; i++) L.push(part(sph(0.1, 8, 6), '#c9d2d6', [-0.9 + i * 0.36, 1.42, 0], u, [0.45, 1, 0.22]), part(sph(0.08, 8, 6), '#b8c4c8', [-0.75 + i * 0.3, 0.93, 0.12], u, [0.45, 1, 0.22]));
          st.push(...place(L, lx, ly, lz, o.a));
          break;
        }
      }
    }
    for (const k in crops) {
      const [a, b] = fieldGeo(k);
      g.add(inst(a, vm, crops[k]));
      if (b) g.add(inst(b, glow, crops[k], false));
    }
    for (const c in flowers) g.add(inst(flower(c), vm, flowers[c], false));
    g.add(mk(st));
    if (gl.length) g.add(mk(gl, glow, false));
    g.userData.v = V;
    scene.add(g);
    groups.push(g);
  });
}
/** Ẩn làng ở xa, thuyền nhấp nhô. */
export function updateVillages(x, z, t, r = 110) {
  for (const g of groups) {
    const V = g.userData.v;
    // khoảng cách tới mép làng; xa hơn tầm sương mù thì không vẽ
    const dx = Math.max(V.box[0] - x, 0, x - V.box[1]),
      dz = Math.max(V.box[2] - z, 0, z - V.box[3]);
    g.visible = hypot(dx, dz) < r;
  }
  boats.forEach((b, i) => {
    b.position.y = WL - 0.12 + sin(t * 1.3 + i * 1.7) * 0.04;
    b.rotation.z = sin(t * 0.9 + i) * 0.03;
  });
}
