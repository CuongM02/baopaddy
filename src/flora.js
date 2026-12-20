// Cây cỏ khắp thung lũng: rừng, tre, cọ, xương rồng, lau sậy, hoa, cỏ, đá tảng và quà nhặt được.
// Mọi thứ được rải một lần theo hạt giống cố định, rồi mỗi khi capy đi xa vài mét thì chọn lại
// những cái ở gần để vẽ chi tiết, ở xa vẽ bản đơn giản (LOD), xa hơn nữa thì bỏ.
import {
  T3,
  PI,
  sin,
  cos,
  hypot,
  min,
  max,
  floor,
  abs,
  atan2,
  sqrt,
  clamp,
  lerp,
  sm,
  rng,
  R,
  rr,
  V,
  M4,
  Q,
  E,
  sph,
  cyl,
  cone,
  torus,
  rock,
  limbTube,
  leafBlade,
  warp,
  part,
  bake,
  CLS,
} from './kit.js';
import { vm, treeM, leafMat, litterMat, inj, MASKS } from './materials.js';
import { leafTexture } from './textures.js';
import {
  H,
  B,
  WL,
  HALF,
  EDGE,
  IN,
  T,
  biomeAt,
  sandAt,
  slopeAt,
  pathAt,
  villageAt,
  POND,
  PR,
  HOUSE,
  BARN,
  SHOP,
  FIRE,
  FORD,
  RIVER,
  BIOMES,
  pondAt,
} from './terrain.js';
import { VIL } from './data.js';

const touch = matchMedia('(pointer:coarse)').matches;
export const flora = new T3.Group();
export const ZERO = new T3.Matrix4().makeScale(0, 0, 0);
export const cut = new Set(); // id cây đã chặt / đá đã đập (main.js giữ bản lưu)
export const bare = new Set(); // id cây đã chặt nằm dưới nền nhà tự ghép: không vẽ gốc, không cản đường
export const away = new Set(); // id cây, đá nằm dưới nhà của bạn chơi cùng: tạm coi như không có, bạn đi thì hiện lại
export const dug = new Set(); // id cây đã đào cả gốc: không còn gì, không mọc lại
export const young = new Map(); // id cây đã chặt đang mọc lại -> cỡ so với lúc đủ lớn (0 tới 1), main.js tính theo ngày
export const PID = 1e9; // id cây người chơi tự trồng bắt đầu từ đây, không trùng cây có sẵn
export const SPARE = 200; // trồng được nhiều nhất bao nhiêu cây
export const BID = 2e9; // id cây của bạn chơi cùng trồng bắt đầu từ đây
export const PALS = 400; // chừa chỗ cho chừng này cây của bạn bè (tính chung cả phòng)
export const sown = new Set(); // id cây con tự trồng chưa lớn đủ cỡ lần nào: bên dưới không có gốc cũ
export const TALL = 0.8; // từ cỡ này cây non coi như cây thật: chắn đường, chặt được
/** Cây, đá còn nguyên (hoặc đã mọc lại đủ cao). */
const grown = (id) => !cut.has(id) || (young.get(id) || 0) >= TALL;

// ---------- vật liệu ----------
// vP: màu lá của từng cây, lấy theo chỗ đứng (cùng công thức với bản đơn giản ở xa), không theo thứ tự vẽ
const LV = 'attribute vec2 aK;varying vec2 vK;varying float vP;',
  LF = 'varying vec2 vK;varying float vP;',
  LW =
    'float w=sin(uT*1.3+instanceMatrix[3].x+position.y*1.1)*.05+sin(uT*3.1+position.x*4.+instanceMatrix[3].z)*.022;transformed.x+=w*position.y*.4;transformed.z+=w*position.y*.25;transformed.y+=sin(uT*2.3+position.x*5.+position.z*4.)*.012;vK=aK;vP=h2(floor(instanceMatrix[3].xz*.37));',
  MAPLE = 'vec3 m1=vec3(.6,.06,.02),m2=vec3(.9,.25,.03),m3=vec3(.97,.55,.07);';
/** Lá phong: đỏ cam quanh năm, mùa đông phủ tuyết. */
export const mapleLeaf = inj(new T3.MeshLambertMaterial({ side: T3.DoubleSide, map: leafMat.map, alphaTest: 0.42 }), {
  soft: 1,
  back: 0.5,
  vh: LV,
  fh: LF,
  v: LW,
  color: `${MAPLE}float lum=diffuseColor.r;float k=vK.x;vec3 lc=vP<.33?mix(m1,m2,k*.6):vP<.66?mix(m2,m3,k*.5):mix(m2,m1,k*.5);lc=mix(lc,vec3(.86,.9,.95),uSnow*.7);diffuseColor.rgb=lc*(.35+lum*.95)*(.42+.72*vK.y);${MASKS.CLEAR}`,
});
const LODV = { vh: 'attribute float aL;varying float vL;varying vec3 vI;', fh: 'varying float vL;varying vec3 vI;', v: 'vL=aL;vI=instanceMatrix[3].xyz;' };
export const lodSeason = inj(new T3.MeshLambertMaterial({ vertexColors: true }), {
  ...LODV,
  color:
    'float q=h2(floor(vI.xz*.37));vec3 lc=q<.33?mix(uLA,uLB,.3):q<.66?mix(uLB,uLA,.4):mix(uLC,uLA,.4);diffuseColor.rgb=mix(diffuseColor.rgb,lc*.72,vL);',
});
const lodMaple = inj(new T3.MeshLambertMaterial({ vertexColors: true }), {
  ...LODV,
  color: `${MAPLE}float q=h2(floor(vI.xz*.37));vec3 lc=q<.33?mix(m1,m2,.3):q<.66?mix(m2,m3,.25):mix(m2,m1,.25);lc=mix(lc,vec3(.85,.9,.95),uSnow*.75);diffuseColor.rgb=mix(diffuseColor.rgb,lc*.72,vL);`,
});
// lá xanh quanh năm của đại ngàn
const EVER = 'vec3 m1=vec3(.035,.15,.03),m2=vec3(.1,.28,.045),m3=vec3(.22,.36,.06);';
export const everLeaf = inj(new T3.MeshLambertMaterial({ side: T3.DoubleSide, map: leafMat.map, alphaTest: 0.42 }), {
  soft: 1,
  back: 0.5,
  vh: LV,
  fh: LF,
  v: LW,
  color: `${EVER}float lum=diffuseColor.r;float k=vK.x;vec3 lc=vP<.33?mix(m1,m2,k*.6):vP<.66?mix(m2,m3,k*.5):mix(m2,m1,k*.5);diffuseColor.rgb=lc*(.35+lum*.95)*(.5+.8*vK.y);${MASKS.CLEAR}`,
});
export const everLod = inj(new T3.MeshLambertMaterial({ vertexColors: true }), {
  ...LODV,
  color: `${EVER}float q=h2(floor(vI.xz*.37));vec3 lc=q<.33?mix(m1,m2,.4):q<.66?mix(m2,m3,.3):mix(m2,m1,.3);diffuseColor.rgb=mix(diffuseColor.rgb,lc*.85,vL);`,
});
const mapleLitter = new T3.MeshLambertMaterial({ side: T3.DoubleSide, map: leafTexture(), alphaTest: 0.4, color: '#e2541c' });

/** Đánh dấu các đỉnh màu trắng tinh bằng thuộc tính name = 1 (để shader tô lại). */
export function flag(g, name) {
  const c = g.attributes.color.array,
    a = new Float32Array(c.length / 3);
  for (let i = 0; i < a.length; i++) a[i] = c[i * 3] > 0.98 && c[i * 3 + 1] > 0.98 && c[i * 3 + 2] > 0.98 ? 1 : 0;
  g.setAttribute(name, new T3.BufferAttribute(a, 1));
  return g;
}

// ---------- hình cây ----------
/** Tán lá: rải các tấm hình cành lá quanh những quả cầu, pháp tuyến toả từ tâm nên bóng mềm. */
export function canopy(blobs, n, size) {
  const p = [],
    N = [],
    UV = [],
    K = [],
    I = [],
    o = V(),
    v = V(),
    u = V(),
    t = V(),
    d = V(),
    nn = V(),
    w = V(),
    tot = blobs.reduce((s, b) => s + b[3] ** 2, 0),
    y0 = min(...blobs.map((b) => b[1] - b[3])),
    y1 = max(...blobs.map((b) => b[1] + b[3]));
  let q = 0;
  for (const b of blobs) {
    const m = floor((n * b[3] ** 2) / tot);
    for (let i = 0; i < m; i++) {
      const y = 1 - (2 * (i + 0.5)) / m,
        r = sqrt(1 - y * y),
        a = i * 2.39996;
      o.set(cos(a) * r, y, sin(a) * r);
      const rad = b[3] * rr(0.62, 1.04);
      v.set(b[0] + o.x * rad, b[1] + o.y * rad * 0.86, b[2] + o.z * rad);
      nn.copy(o)
        .multiplyScalar(0.7)
        .add(
          w
            .set(v.x, v.y - (y0 + y1) / 2, v.z)
            .normalize()
            .multiplyScalar(0.5),
        )
        .add(w.set(0, 0.3, 0))
        .normalize();
      d.copy(o)
        .multiplyScalar(0.9)
        .add(w.set(rr(-1, 1), rr(-1.1, 0.5), rr(-1, 1)))
        .normalize();
      u.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(d).normalize();
      const s = size * rr(0.75, 1.25),
        k = R(),
        sh = clamp((v.y - y0) / (y1 - y0), 0, 1) * 0.6 + clamp(rad / b[3] - 0.6, 0, 0.45) * 0.75 + rr(0, 0.18);
      for (const [x, yy] of [
        [-1, 0],
        [1, 0],
        [1, 2],
        [-1, 2],
      ]) {
        t.copy(v)
          .addScaledVector(u, x * s)
          .addScaledVector(d, (yy - 0.7) * s);
        p.push(t.x, t.y, t.z);
        N.push(nn.x, nn.y, nn.z);
        UV.push((x + 1) / 2, yy / 2);
        K.push(k, sh);
      }
      I.push(q, q + 1, q + 2, q, q + 2, q + 3);
      q += 4;
    }
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(UV, 2));
  g.setAttribute('aK', new T3.Float32BufferAttribute(K, 2));
  g.setIndex(I);
  g.userData.leafy = true;
  return g;
}
export const VARS = [
  [
    [0, 3.9, 0, 1.5],
    [1.15, 3.3, 0.3, 1.1],
    [-1.05, 3.4, -0.4, 1.15],
    [0.1, 3.2, 1.15, 1],
    [-0.2, 4.9, -0.2, 1],
  ],
  [
    [0, 3.4, 0, 1.35],
    [0, 4.7, 0.1, 1.15],
    [0.8, 3.9, -0.6, 0.95],
    [-0.8, 3.5, 0.6, 0.95],
  ],
  [
    [0.9, 3.2, 0, 1.2],
    [-1, 3.7, 0.2, 1.3],
    [0, 4.5, -0.4, 1.15],
    [0, 3.1, -1.1, 0.95],
    [1.6, 3.9, 0.4, 0.8],
  ],
];
const BIRCH = [
  [0, 4.6, 0, 0.95],
  [0.55, 3.9, 0.2, 0.75],
  [-0.5, 4.1, -0.3, 0.8],
  [0, 5.5, 0, 0.7],
];
const WILLOW = [
  [0, 3.5, 0, 1.6],
  [1.35, 2.7, 0, 1.15],
  [-1.35, 2.8, 0.3, 1.15],
  [0.2, 2.6, 1.35, 1.1],
  [-0.1, 2.7, -1.35, 1.1],
];
export const BUSH = [
  [0, 0.35, 0, 0.5],
  [0.4, 0.25, 0.15, 0.36],
  [-0.35, 0.28, -0.1, 0.38],
];
export function trunk(bl, c = '#7b4a33', root = '#69402d', th = 0.27) {
  const L = [
    part(
      limbTube(
        [
          [0, -0.2, 0],
          [0.05, 0.8, 0.03],
          [-0.06, 1.7, 0],
          [0.02, 2.7, 0],
          [bl[0][0], bl[0][1], bl[0][2]],
        ],
        th,
        0.07,
        12,
        10,
      ),
      c,
    ),
  ];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.3;
    L.push(
      part(
        limbTube(
          [
            [cos(a) * 0.1, 0.5, sin(a) * 0.1],
            [cos(a) * 0.3, 0.14, sin(a) * 0.3],
            [cos(a) * 0.72, -0.1, sin(a) * 0.72],
          ],
          0.15,
          0.04,
          6,
          7,
        ),
        root,
      ),
    );
  }
  bl.slice(1).forEach((b, i) => {
    const y = 1.7 + i * 0.22;
    L.push(
      part(
        limbTube(
          [
            [0, y, 0],
            [b[0] * 0.45, y + 0.5, b[2] * 0.45],
            [b[0] * 0.95, b[1], b[2] * 0.95],
          ],
          0.12,
          0.025,
          8,
          7,
        ),
        c,
      ),
    );
  });
  return L;
}
const birchTrunk = () => {
  const L = trunk(BIRCH, '#e9e4d8', '#cfc8b8', 0.2);
  for (let i = 0; i < 26; i++) {
    const a = rr(0, 6.28),
      y = rr(0.3, 3.6),
      r = 0.2 - y * 0.03;
    L.push(part(sph(0.06, 6, 4), '#2b2a28', [cos(a) * r, y, sin(a) * r], [0, -a, 0], [1.4, 0.35, 0.5]));
  }
  return bake(L);
};
/** Cây ở xa: vài quả cầu đơn giản và thân, tán tô màu bằng shader. */
export function lodTree(bl, tc = '#6b4029') {
  const L = [part(cyl(0.16, 0.28, bl[0][1], 6), tc, [0, bl[0][1] / 2, 0])];
  for (const b of bl) L.push(part(new T3.IcosahedronGeometry(b[3] * 1.05, 1), '#ffffff', [b[0], b[1], b[2]]));
  return flag(bake(L), 'aL');
}
export function pineGeo(snowy) {
  const bough = leafBlade(1, 0.42, 0.28, 4),
    L = [
      part(
        limbTube(
          [
            [0, -0.2, 0],
            [0.03, 3, 0],
            [0, 7.4, 0],
          ],
          0.24,
          0.03,
          10,
          8,
        ),
        '#5f3b2c',
      ),
    ];
  for (let i = 0; i < 11; i++) {
    const t = i / 10,
      n = floor(lerp(10, 5, t)),
      l = lerp(2, 0.4, Math.pow(t, 0.85));
    for (let k = 0; k < n; k++)
      L.push(
        part(
          bough,
          snowy && (k + i) % 2 == 0 ? '#e4ecf2' : (i + k) % 3 ? '#3d5c36' : '#4a6b3d',
          [0, 1.35 + t * 5.9 + rr(-0.1, 0.1), 0],
          [0.18 - t * 0.5 + rr(-0.1, 0.1), (k / n) * 6.28 + i * 1.3 + rr(-0.15, 0.15), rr(-0.25, 0.25), 'YXZ'],
          [l * 0.8, l, l * rr(0.8, 1.1)],
          CLS.leaf,
        ),
      );
  }
  return bake(L);
}
export const lodPine = (snowy) =>
  bake([
    part(cyl(0.15, 0.25, 2, 5), '#5f3b2c', [0, 1, 0]),
    ...[
      [2.6, 2.1, 3.2],
      [4.3, 1.6, 2.8],
      [5.9, 1.05, 2.4],
    ].map(([y, r, h], i) => part(cone(r, h, 7), snowy && i > 0 ? '#dfe7ee' : '#3f5f38', [0, y, 0], undefined, undefined, CLS.leaf)),
  ]);
export function bambooGeo(far) {
  const L = [],
    r = rng(far ? 5 : 9),
    bl = leafBlade(0.45, 0.075, 0.25, 3);
  for (let c = 0; c < (far ? 4 : 6); c++) {
    const a = r() * 6.28,
      d = r() * 0.55,
      x = cos(a) * d,
      z = sin(a) * d,
      h = 6 + r() * 4,
      lx = (r() - 0.5) * 0.9,
      lz = (r() - 0.5) * 0.9;
    L.push(
      part(
        far
          ? cyl(0.05, 0.07, h, 5)
          : limbTube(
              [
                [x, 0, z],
                [x + lx * 0.25, h * 0.5, z + lz * 0.25],
                [x + lx, h, z + lz],
              ],
              0.07,
              0.045,
              10,
              7,
            ),
        c % 2 ? '#7fae3f' : '#6f9a37',
        far ? [x + lx / 2, h / 2, z + lz / 2] : undefined,
        far ? [lz * 0.1, 0, -lx * 0.1] : undefined,
      ),
    );
    if (far) {
      L.push(part(new T3.IcosahedronGeometry(1.1, 0), '#5f9e3d', [x + lx, h * 0.85, z + lz], undefined, [1, 1.5, 1], CLS.leaf));
      continue;
    }
    for (let k = 1; k < h / 0.75; k++) {
      const t = (k * 0.75) / h;
      L.push(part(torus(0.058, 0.012, 5, 10), '#a9c763', [x + lx * t * t, k * 0.75, z + lz * t * t], [PI / 2, 0, 0]));
    }
    for (let k = 0; k < 24; k++) {
      const t = 0.45 + r() * 0.55;
      L.push(
        part(
          bl,
          r() < 0.5 ? '#5f9e3d' : '#74b548',
          [x + lx * t * t, h * t, z + lz * t * t],
          [-0.2 - r() * 0.7, r() * 6.28, 0, 'YXZ'],
          [1, 1, 1],
          CLS.leaf,
        ),
      );
    }
  }
  return bake(L);
}
export function palmGeo() {
  const L = [],
    h = 5.6;
  L.push(
    part(
      limbTube(
        [
          [0, -0.2, 0],
          [0.3, 2, 0],
          [0.9, 4, 0],
          [1.5, h, 0],
        ],
        0.24,
        0.15,
        14,
        9,
      ),
      '#8a6a4a',
      undefined,
      undefined,
      undefined,
      CLS.bark,
    ),
  );
  const fr = leafBlade(2.7, 0.8, 0.6, 7);
  for (let i = 0; i < 9; i++)
    L.push(part(fr, i % 2 ? '#5f9e3d' : '#4f8f4a', [1.5, h, 0], [-0.25 + (i % 3) * 0.18, i * 0.698, 0, 'YXZ'], [1, 1, 1], CLS.leaf));
  for (let i = 0; i < 4; i++) L.push(part(sph(0.15, 10, 8), '#6b4a2b', [1.5 + cos(i * 1.6) * 0.2, h - 0.25, sin(i * 1.6) * 0.2]));
  return bake(L);
}
export function cactusGeo(k) {
  const rib = (r, h) =>
      warp(new T3.CylinderGeometry(r, r * 1.05, h, 18, 6), (p) => {
        const a = atan2(p.z, p.x),
          q = 1 + 0.08 * cos(a * 9);
        p.x *= q;
        p.z *= q;
      }),
    G = '#4f8a45',
    L = [];
  if (k == 0) {
    const h = 2.8;
    L.push(part(rib(0.3, h), G, [0, h / 2, 0]), part(sph(0.31, 18, 10), G, [0, h, 0], undefined, [1, 0.7, 1]));
    for (const s of [1, -1]) {
      const y = s > 0 ? 1.2 : 1.6;
      L.push(
        part(
          limbTube(
            [
              [0, y, 0],
              [s * 0.6, y + 0.05, 0],
              [s * 0.75, y + 0.4, 0],
              [s * 0.75, y + 1.1, 0],
            ],
            0.19,
            0.17,
            10,
            10,
          ),
          G,
        ),
        part(sph(0.17, 12, 8), G, [s * 0.75, y + 1.1, 0]),
      );
    }
    for (let i = 0; i < 5; i++) L.push(part(sph(0.07, 8, 6), '#f06a9a', [cos(i * 1.26) * 0.14, h + 0.2, sin(i * 1.26) * 0.14]));
  } else {
    L.push(part(rib(0.4, 0.55), '#5c9248', [0, 0.27, 0]), part(sph(0.41, 18, 10), '#5c9248', [0, 0.55, 0], undefined, [1, 0.6, 1]));
    for (let i = 0; i < 6; i++) L.push(part(sph(0.06, 8, 6), '#f3c23a', [cos(i * 1.05) * 0.12, 0.78, sin(i * 1.05) * 0.12]));
  }
  return bake(L);
}
export const deadBush = () => {
  const L = [],
    r = rng(3);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28,
      l = 0.5 + r() * 0.6;
    L.push(
      part(
        limbTube(
          [
            [0, 0, 0],
            [cos(a) * l * 0.4, l * 0.5, sin(a) * l * 0.4],
            [cos(a) * l, l * (0.7 + r() * 0.4), sin(a) * l],
          ],
          0.03,
          0.008,
          5,
          4,
        ),
        '#7a5a3a',
      ),
    );
  }
  return bake(L);
};
export const boulderGeo = (c, top) =>
  bake([
    part(rock(1.1, 3, 3), c, [0, 0.45, 0], [0, 0, 0], [1.3, 0.95, 1.1], CLS.stone),
    part(rock(0.55, 5, 2), c, [1.05, 0.18, 0.45], undefined, undefined, CLS.stone),
    part(rock(0.32, 8, 2), c, [-0.95, 0.1, 0.6], undefined, undefined, CLS.stone),
    ...(top ? [part(rock(1.02, 3, 3), top, [0, 0.62, 0], [0, 0, 0], [1.28, 0.5, 1.08])] : []),
  ]);
export const fernG = () =>
  bake(
    Array.from({ length: 9 }, (_, i) =>
      part(leafBlade(0.95, 0.3, 0.55, 5), i % 2 ? '#4f8a3a' : '#5f9e3d', [0, 0.05, 0], [-0.55 - (i % 3) * 0.15, i * 0.698, 0, 'YXZ'], [1, 1, 1], CLS.leaf),
    ),
  );
export function reedG() {
  const L = [],
    reed = leafBlade(1.25, 0.045, 0.5, 6),
    r = rng(12);
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28,
      d = r() * 0.35,
      x = cos(a) * d,
      z = sin(a) * d,
      h = 0.9 + r() * 0.9;
    L.push(part(reed, i % 2 ? '#7f9a45' : '#99a94f', [x, -0.1, z], [-1.25 - r() * 0.2, r() * 6, 0, 'YXZ'], [1, 1, h], CLS.leaf));
    if (i % 3 == 0)
      L.push(
        part(
          limbTube(
            [
              [x, -0.1, z],
              [x + 0.03, h * 0.5, z],
              [x + (r() - 0.5) * 0.2, h, z + (r() - 0.5) * 0.2],
            ],
            0.012,
            0.007,
            6,
            5,
          ),
          '#8b9a45',
        ),
        part(cyl(0.035, 0.035, 0.2, 6), '#5d3219', [x, h * 0.98, z]),
      );
  }
  return bake(L);
}
const pad = (s) =>
  warp(new T3.CircleGeometry(s, 20, 0.25, 5.8), (v) => {
    const d = hypot(v.x, v.y) / s;
    v.z = d ** 4 * 0.035 * s + sin(atan2(v.y, v.x) * 9) * 0.008 * d;
  });
export function lilyG() {
  const L = [],
    petal = leafBlade(0.3, 0.17, -0.55, 4),
    r = rng(21);
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28,
      d = r() * 0.9;
    L.push(part(pad(0.28 + r() * 0.3), i % 2 ? '#4f8f4a' : '#6bab55', [cos(a) * d, 0.01 + i * 0.002, sin(a) * d], [-PI / 2, 0, r() * 6], undefined, CLS.leaf));
  }
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 7; k++)
      L.push(part(petal, ['#f3b4c8', '#ee94b2', '#f8d6e0'][j], [0, 0.04 + j * 0.015, 0], [-0.15 - j * 0.42, k * 0.9 + j * 0.4, 0, 'YXZ'], [1 - j * 0.16, 1, 1 - j * 0.16]));
  L.push(part(sph(0.05, 10, 8), '#f0b93a', [0, 0.1, 0]));
  return bake(L);
}

// ---------- rải cây theo vùng ----------
const EDGE0 = 333; // cây cỏ của thung lũng rải trong khung này từ bản đồ cũ: giữ nguyên để id không đổi (vùng mới ở wilds.js)
let nid = 1; // chỉ dùng cho đá kê lội sông
export const ALL = {};
// chỗ đứng của dân làng sống quanh vườn nhà (cùng công thức với vilHome trong main.js): để trống cho họ đi lại
const FOLKH = VIL.filter((v) => v.at == 'home').map((v) => [HOUSE[0] + v.dx, HOUSE[1] + v.dz + 12]);
const homeOK = (x, z) =>
  hypot(x, z) > 17 &&
  FOLKH.every(([a, b]) => hypot(x - a, z - b) > 6) &&
  hypot(x - HOUSE[0], z - HOUSE[1]) > 7.5 &&
  hypot(x - BARN[0], z - BARN[1]) > 6.5 &&
  hypot(x - SHOP[0], z - SHOP[1]) > 5 &&
  hypot(x - FIRE[0], z - FIRE[1]) > 5 &&
  hypot(x - POND[0], z - POND[1]) > PR + 3 &&
  hypot(x - FORD[0], z - FORD[1]) > 7;
export const land = (x, z, h) => h > WL + 0.25 && pathAt(x, z) < 0.1 && homeOK(x, z) && villageAt(x, z)[0] < 0.05;
const pick = (a, i) => a[i] ?? 0;
/*
 * Rải một loại cây theo lưới ô cell mét. id = hạt giống × 100000 + số thứ tự ô, nên đổi địa hình
 * (san nền làng...) không làm lệch id của cây ở chỗ khác (bản lưu nhớ cây đã chặt theo id).
 */
function gen(kind, cell, seed, dens) {
  const r = rng(seed),
    L = [];
  let ci = 0;
  for (let gx = -EDGE0; gx < EDGE0; gx += cell)
    for (let gz = -EDGE0; gz < EDGE0; gz += cell) {
      ci++;
      const x = gx + r() * cell,
        z = gz + r() * cell,
        p = r(),
        ry = r() * 6.283,
        s = r(),
        h = H(x, z),
        d = dens(biomeAt(x, z), x, z, h, s);
      if (p < d) L.push({ x, z, y: h, ry, s, id: seed * 100000 + ci, k: kind });
    }
  return (ALL[kind] = L);
}
const treeOK = (x, z, h) => land(x, z, h) && slopeAt(x, z) < 0.9 && sandAt(x, z) < 0.3;

gen('broad', 4, 101, (b, x, z, h) =>
  treeOK(x, z, h) ? (b == B.home ? (hypot(x, z) < 40 ? 0.2 : 0.06) : pick([0, 0.035, 0.03, 0.01, 0, 0.02, 0.05, 0, 0.012], b)) : 0,
);
gen('maple', 4, 102, (b, x, z, h) => (treeOK(x, z, h) ? (b == B.maple ? 0.42 : b == B.meadow ? 0.008 : 0) : 0));
gen('birch', 4, 103, (b, x, z, h) => (treeOK(x, z, h) ? (b == B.meadow ? (x < -60 ? 0.12 : 0.03) : b == B.pine ? 0.03 : 0) : 0));
gen('pine', 4, 104, (b, x, z, h) =>
  treeOK(x, z, h) ? pick([0, 0.008, 0.03, 0.45, 0, 0.012], b) + (b == B.home && hypot(x, z) > 30 && z < 0 ? 0.04 : 0) : 0,
);
gen('spine', 4, 105, (b, x, z, h) => (treeOK(x, z, h) && b == B.snow ? (h < 26 ? 0.22 : h < 34 ? 0.05 : 0) : 0));
gen('willow', 5, 106, (b, x, z, h) => (land(x, z, h) && b == B.swamp ? 0.14 : 0));
gen('bamboo', 4, 107, (b, x, z, h) => (land(x, z, h) && slopeAt(x, z) < 1 && b == B.bamboo ? 0.4 : 0));
gen('palm', 4, 108, (b, x, z, h) => (land(x, z, h) && sandAt(x, z) > 0.45 && b != B.swamp && b != B.desert ? 0.2 : b == B.desert && land(x, z, h) && h < 2.2 ? 0.004 : 0));
gen('cactus', 5, 109, (b, x, z, h) => (land(x, z, h) && b == B.desert && slopeAt(x, z) < 0.6 ? 0.09 : 0));
gen('dead', 5, 110, (b, x, z, h) => (land(x, z, h) && (b == B.desert ? 0.06 : b == B.snow && h < 30 ? 0.02 : 0)));
gen('rock', 6, 111, (b, x, z, h) =>
  land(x, z, h) && hypot(x, z) > 24 ? pick([0.02, 0.03, 0.04, 0.08, 0.22, 0.05, 0.03, 0.01, 0.02, 0.1], b) : 0,
);
gen('bush', 4, 112, (b, x, z, h) => (treeOK(x, z, h) ? pick([0.1, 0.08, 0, 0.05, 0, 0.06, 0.05, 0, 0.03], b) : 0));
gen('mbush', 4, 113, (b, x, z, h) => (treeOK(x, z, h) && b == B.maple ? 0.12 : 0));
gen('fern', 3, 114, (b, x, z, h) => (land(x, z, h) ? pick([0, 0, 0.1, 0.22, 0, 0.16, 0, 0.1], b) : 0));
gen('reed', 2, 115, (b, x, z, h) =>
  h > WL - 0.5 && h < WL + 0.55 && homeOK(x, z) ? (b == B.swamp ? 0.45 : sandAt(x, z) < 0.6 ? 0.25 : 0.06) : 0,
);
gen('lily', 3, 116, (b, x, z, h) => (h < WL - 0.25 && h > WL - 1.6 ? (b == B.swamp ? 0.35 : 0.05) : 0));
// đá kê lội qua sông
{
  const L = (ALL.ford = []),
    dx = 9 / hypot(9, 6),
    dz = -6 / hypot(9, 6);
  for (let i = -4; i <= 4; i++) {
    const x = FORD[0] + dx * i * 1.25,
      z = FORD[1] + dz * i * 1.25;
    L.push({ x, z, y: WL - 0.18, ry: i * 1.7, s: 0.5, id: nid++, k: 'ford' });
  }
}
export const fordAt = (x, z) => ALL.ford.some((p) => hypot(p.x - x, p.z - z) < 0.75);

// cỡ và lực cản theo loài
export const SIZE = {
  broad: [0.95, 1.5],
  maple: [0.95, 1.45],
  birch: [0.85, 1.25],
  pine: [0.95, 1.55],
  spine: [0.9, 1.5],
  willow: [0.9, 1.3],
  bamboo: [0.85, 1.2],
  palm: [0.85, 1.2],
  cactus: [0.8, 1.3],
  dead: [0.8, 1.4],
  rock: [0.55, 1.3],
  bush: [0.8, 1.4],
  mbush: [0.8, 1.4],
  fern: [0.7, 1.2],
  reed: [0.8, 1.3],
  lily: [0.8, 1.3],
  ford: [1, 1],
};
for (const k in ALL)
  for (const p of ALL[k]) {
    p.sc = lerp(...SIZE[k], p.s);
    if (k == 'lily') p.y = WL + 0.01;
  }
// cây trong vườn nhỏ hơn một chút cho khỏi che nhà
for (const p of ALL.broad) if (hypot(p.x, p.z) < 30) p.sc *= 0.92;

// ---------- vật cản ----------
const SG = new Map(),
  sk = (i, j) => i * 4096 + j;
export const SOLID = { broad: 0.5, maple: 0.5, birch: 0.35, pine: 0.45, spine: 0.45, willow: 0.6, bamboo: 0.6, palm: 0.35, cactus: 0.45, rock: 1.25 };
export const KIND = { broad: 'tree', maple: 'tree', birch: 'tree', pine: 'tree', spine: 'tree', willow: 'tree', palm: 'tree', bamboo: 'bamboo', cactus: 'cactus', rock: 'rock' };
export function solid(p, k) {
  const key = sk(floor(p.x / 8), floor(p.z / 8)),
    r = p.rad ?? SOLID[k] * (k == 'rock' ? p.sc : 1);
  (SG.get(key) || SG.set(key, []).get(key)).push([p.x, p.z, r, p.id, KIND[k], k]);
}
for (const k in SOLID) for (const p of ALL[k]) solid(p, k);
/** Đẩy một vật tròn bán kính r ra khỏi thân cây, đá tảng. */
export function pushOut(x, z, r) {
  const ci = floor(x / 8),
    cj = floor(z / 8);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++) {
      const L = SG.get(sk(ci + a, cj + b));
      if (!L) continue;
      for (const s of L) {
        // cây đã chặt còn gốc thấp: vẫn chắn nhưng nhỏ hơn; tre, đá, gốc đã đào thì hết hẳn
        if (away.has(s[3])) continue;
        const st = !grown(s[3]);
        if (st && (s[4] != 'tree' || bare.has(s[3]) || dug.has(s[3]) || sown.has(s[3]))) continue;
        const dx = x - s[0],
          dz = z - s[1],
          d = hypot(dx, dz),
          q = (st ? 0.3 : s[2]) + r;
        if (d < q && d > 1e-3) {
          x = s[0] + (dx / d) * q;
          z = s[1] + (dz / d) * q;
        }
      }
    }
  return [x, z];
}
/** Mọi cây, đá (cả cây đã chặt) có tâm cách (x, z) không quá m. */
export function solidsNear(x, z, m) {
  const out = [],
    q = Math.ceil(m / 8);
  for (let a = -q; a <= q; a++)
    for (let b = -q; b <= q; b++)
      for (const s of SG.get(sk(floor(x / 8) + a, floor(z / 8) + b)) || [])
        if (hypot(x - s[0], z - s[1]) < m) out.push({ x: s[0], z: s[1], r: s[2], id: s[3], kind: s[4], cut: !grown(s[3]), sown: sown.has(s[3]) });
  return out;
}
/** Gốc cây, gốc tre gần nhất còn trong đất (kể cả đã nhú chồi) hoặc cây con tự trồng (sown), cách mép không quá maxd. */
export function nearStump(x, z, maxd) {
  let best = null,
    bd = maxd;
  const ci = floor(x / 8),
    cj = floor(z / 8);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const s of SG.get(sk(ci + a, cj + b)) || []) {
        const id = s[3];
        if (grown(id) || dug.has(id) || bare.has(id) || away.has(id) || (s[4] != 'tree' && s[4] != 'bamboo')) continue;
        const d = hypot(x - s[0], z - s[1]) - 0.3;
        if (d < bd) {
          bd = d;
          best = { x: s[0], z: s[1], r: 0.3, id, kind: s[4], sp: s[5], sown: sown.has(id) };
        }
      }
  return best;
}
/** Vật cản gần nhất thuộc các loại kinds, cách mép không quá maxd. */
export function nearSolid(x, z, maxd, kinds) {
  let best = null,
    bd = maxd;
  const ci = floor(x / 8),
    cj = floor(z / 8);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++)
      for (const s of SG.get(sk(ci + a, cj + b)) || []) {
        if (!grown(s[3]) || away.has(s[3]) || !kinds.includes(s[4])) continue;
        const d = hypot(x - s[0], z - s[1]) - s[2];
        if (d < bd) {
          bd = d;
          best = { x: s[0], z: s[1], r: s[2], id: s[3], kind: s[4], sp: s[5] };
        }
      }
  return best;
}

// ---------- cây bị chặt: gốc còn lại, vết rìu, bản sao để đổ ----------
export const CUTY = 0.5; // độ cao vết chặt, theo toạ độ gốc của cây (nhân p.sc ra mét)
export const held = new Set(); // cây đang chặt dở: lớp chung không vẽ, bản sao riêng vẽ thay
/** Loài và chỗ của một cây hay tảng đá chặt được: { k (loài), x, z }. */
export const plantAt = (id) => {
  const e = IDX.get(id);
  return e ? e[0].list[e[1]] : null;
};
const CLIP = new Map();
/** Bỏ thuộc tính theo cây (instanced) và chỉ số, để thành dãy tam giác rời. */
export function soup(g) {
  const names = Object.keys(g.attributes).filter((k) => !g.attributes[k].isInstancedBufferAttribute);
  let s = new T3.BufferGeometry();
  for (const k of names) s.setAttribute(k, g.attributes[k]);
  if (g.index) {
    s.setIndex(g.index);
    s = s.toNonIndexed();
  }
  return [s, names];
}
/** Cắt hình theo mặt ngang y = y0, giữ phần trên (up) hoặc dưới; nội suy mọi thuộc tính đỉnh, ghi điểm cắt vào pts. */
const clipY = (g, y0, up, pts) => clipPlane(g, 0, up ? 1 : -1, 0, up ? y0 : -y0, pts);
/** Cắt hình theo mặt phẳng, giữ phần có nx·x + ny·y + nz·z ≥ w. */
export function clipPlane(g, nx, ny, nz, w, pts) {
  const [s, names] = soup(g),
    A = names.map((k) => s.attributes[k]),
    O = A.map(() => []),
    P = s.attributes.position.array,
    n = s.attributes.position.count,
    d = (i) => P[i * 3] * nx + P[i * 3 + 1] * ny + P[i * 3 + 2] * nz - w,
    put = (i, j, t) =>
      A.forEach((a, k) => {
        const z = a.itemSize,
          r = a.array;
        for (let c = 0; c < z; c++) O[k].push(lerp(r[i * z + c], r[j * z + c], t));
      });
  for (let i = 0; i < n; i += 3) {
    const poly = [];
    for (let e = 0; e < 3; e++) {
      const a = i + e,
        b = i + ((e + 1) % 3),
        da = d(a),
        db = d(b);
      if (da >= 0) poly.push([a, a, 0]);
      if (da >= 0 != db >= 0) {
        const t = da / (da - db);
        poly.push([a, b, t]);
        if (pts) pts.push([lerp(P[a * 3], P[b * 3], t), lerp(P[a * 3 + 1], P[b * 3 + 1], t), lerp(P[a * 3 + 2], P[b * 3 + 2], t)]);
      }
    }
    for (let k = 1; k + 1 < poly.length; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) put(...q);
  }
  if (!O[0].length) return null;
  const r = new T3.BufferGeometry();
  names.forEach((k, j) => r.setAttribute(k, new T3.BufferAttribute(new Float32Array(O[j]), A[j].itemSize)));
  return r;
}
/** Phần ngọn (top) và phần gốc (bot) của một hình, cắt ở CUTY; pts là các điểm trên mặt cắt. */
function clipOf(g) {
  let c = CLIP.get(g);
  if (c) return c;
  g.computeBoundingBox();
  const b = g.boundingBox,
    pts = [];
  c = b.min.y >= CUTY ? { top: g, bot: null } : b.max.y <= CUTY ? { top: null, bot: g } : { top: clipY(g, CUTY, 1, pts), bot: clipY(g, CUTY, 0) };
  c.pts = pts;
  CLIP.set(g, c);
  return c;
}
/** Mặt cắt tròn của thân: tâm và bán kính, lấy trung vị của điểm xa nhất theo 12 hướng để bỏ qua rễ, đốm vỏ. */
function discOf(pts) {
  if (pts.length < 8) return null;
  let cx = 0,
    cz = 0;
  for (const [x, , z] of pts) {
    cx += x / pts.length;
    cz += z / pts.length;
  }
  const B = [];
  for (const [x, , z] of pts) {
    const a = floor(((atan2(z - cz, x - cx) + PI) / (2 * PI)) * 12) % 12,
      d = hypot(x - cx, z - cz);
    if (!B[a] || d > B[a][2]) B[a] = [x, z, d];
  }
  const F = B.filter(Boolean);
  if (F.length < 8) return null;
  cx = F.reduce((s, q) => s + q[0], 0) / F.length;
  cz = F.reduce((s, q) => s + q[1], 0) / F.length;
  const D = F.map((q) => hypot(q[0] - cx, q[1] - cz)).sort((a, b) => a - b);
  return [cx, cz, D[F.length >> 1]];
}
/** Hình tự dựng cho vm: tam giác (mỗi đỉnh [x, y, z, màu]) quay mặt theo pháp tuyến nf(đỉnh). */
function rawGeo(tris, nf) {
  const P = [],
    N = [],
    K = [],
    U = [],
    T = [],
    a = new T3.Vector3(),
    b = new T3.Vector3(),
    c = new T3.Vector3();
  for (let [p, q, r] of tris) {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]);
    const n = nf((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3);
    if (c.crossVectors(a, b).dot(V(...n)) < 0) [q, r] = [r, q];
    for (const v of [p, q, r]) {
      P.push(v[0], v[1], v[2]);
      N.push(...n);
      const k = new T3.Color(v[3]);
      K.push(k.r, k.g, k.b);
      // vân gỗ: mặt ngang lấy x, z; mặt đứng lấy góc quanh thân và độ cao
      U.push(abs(n[1]) > 0.5 ? v[0] * 2 : atan2(v[0], v[2]) * 0.6, abs(n[1]) > 0.5 ? v[2] * 2 : v[1] * 2);
      T.push(CLS.wood);
    }
  }
  const g = new T3.BufferGeometry();
  for (const [k, A, s] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', K, 3],
    ['aU', U, 2],
    ['aC', T, 1],
  ])
    g.setAttribute(k, new T3.Float32BufferAttribute(A, s));
  return g;
}
/** Mặt gỗ ở chỗ cắt: vòng vỏ sẫm ngoài cùng, các vòng tuổi nhạt sẫm xen nhau; mặt trên cho gốc, mặt dưới cho thân đổ. */
function discGeo([cx, cz, r]) {
  const S = 22,
    RC = ['#b97a45', '#d6a060', '#e0b075', '#d6a060', '#e0b075', '#d89a5a', '#e0b075', '#c98b50', '#6b4029'],
    tris = [];
  for (const sgn of [1, -1]) {
    const y = CUTY + sgn * 0.006,
      pt = (k, j) => {
        const rr_ = (r * 0.96 * k) / (RC.length - 1),
          a = (j / S) * 2 * PI;
        return [cx + cos(a) * rr_, y, cz + sin(a) * rr_, RC[k]];
      };
    for (let k = 0; k < RC.length - 1; k++)
      for (let j = 0; j < S; j++) {
        const A = pt(k, j),
          B = pt(k, j + 1),
          C = pt(k + 1, j + 1),
          D = pt(k + 1, j);
        if (k) tris.push([A, B, C]);
        tris.push([A, C, D]);
      }
  }
  return rawGeo(tris, (x, y) => [0, y > CUTY ? 1 : -1, 0]);
}
/* Vết rìu khoét thật vào thân: đoạn thân quanh vết cắt được chia nhỏ (mặt trước), rồi mỗi nhát đẩy các đỉnh
   lọt vào hình nêm chữ V về đúng hai mặt phẳng: mặt trên vát, mặt dưới gần phẳng. Gỗ lộ ra tô màu nhạt. */
const BD0 = CUTY - 0.14,
  BD1 = CUTY + 0.44,
  BANDS = new Map(),
  NUP = 1.5, // mặt vát trên: lên 1,5 m cho mỗi mét khoét vào
  NLO = 0.3, // mặt dưới gần phẳng
  depth = (k) => 0.12 + 0.55 * k; // độ sâu đỉnh nêm theo bán kính thân
/** Ba khúc của một hình: dưới vết (lo), quanh vết (mid, sẽ khoét), trên vết (hi). null nếu hình không chạm khúc giữa. */
function bandOf(g) {
  if (BANDS.has(g)) return BANDS.get(g);
  g.computeBoundingBox();
  const b = g.boundingBox;
  let r = null;
  if (b.min.y < BD1 && b.max.y > BD0) {
    const up = clipY(g, BD0, 1);
    r = { lo: clipY(g, BD0, 0), mid: up && clipY(up, BD1, 0), hi: up && clipY(up, BD1, 1) };
  }
  BANDS.set(g, r);
  return r;
}
/** Chia mỗi tam giác ở mặt trước (hướng a, toạ độ gốc của cây) thành 64 tam giác nhỏ để vết khoét có cạnh gọn. */
function subdiv(g, [cx, cz, r], a) {
  const names = Object.keys(g.attributes),
    A = names.map((k) => g.attributes[k]),
    S = A.map((q) => q.itemSize),
    W = S.reduce((s, v) => s + v, 0),
    P = g.attributes.position.array,
    n = g.attributes.position.count,
    nx = sin(a),
    nz = cos(a),
    out = [],
    vert = (i) => {
      const v = new Float32Array(W);
      let o = 0;
      A.forEach((q, k) => {
        v.set(q.array.subarray(i * S[k], (i + 1) * S[k]), o);
        o += S[k];
      });
      return v;
    },
    mid = (u, v) => {
      const w = new Float32Array(W);
      for (let c = 0; c < W; c++) w[c] = (u[c] + v[c]) / 2;
      return w;
    },
    split = (a_, b, c, l) => {
      if (!l) return out.push(a_, b, c);
      const ab = mid(a_, b),
        bc = mid(b, c),
        ca = mid(c, a_);
      split(a_, ab, ca, l - 1);
      split(ab, b, bc, l - 1);
      split(ca, bc, c, l - 1);
      split(ab, bc, ca, l - 1);
    };
  for (let i = 0; i < n; i += 3) {
    let f = false;
    for (let j = 0; j < 3; j++) if ((P[(i + j) * 3] - cx) * nx + (P[(i + j) * 3 + 2] - cz) * nz > r * 0.15) f = true;
    split(vert(i), vert(i + 1), vert(i + 2), f ? 3 : 0);
  }
  const res = new T3.BufferGeometry();
  let o = 0;
  A.forEach((q, k) => {
    const arr = new Float32Array(out.length * S[k]);
    out.forEach((v, j) => arr.set(v.subarray(o, o + S[k]), j * S[k]));
    res.setAttribute(names[k], new T3.BufferAttribute(arr, S[k]));
    o += S[k];
  });
  return res;
}
const WOOD = [C3('#a5683a'), C3('#f2d29c'), C3('#e6b87a')];
function C3(h) {
  return new T3.Color(h);
}
/** Khoét nêm chữ V sâu theo k (0 tới 1) vào bản chia nhỏ, trả về hình mới; đỉnh bị khoét đổi sang gỗ nhạt, pháp tuyến phẳng. */
function carve(g0, [cx, cz, r], a, k) {
  const g = g0.clone(),
    P = g.attributes.position.array,
    N = g.attributes.normal.array,
    K = g.attributes.color && g.attributes.color.array,
    T = g.attributes.aC && g.attributes.aC.array,
    n = P.length / 3,
    nx = sin(a),
    nz = cos(a),
    D = r * depth(k),
    s0 = r - D,
    mv = new Uint8Array(n),
    c = new T3.Color();
  for (let i = 0; i < n; i++) {
    const y = P[i * 3 + 1],
      up = y >= CUTY,
      s = (P[i * 3] - cx) * nx + (P[i * 3 + 2] - cz) * nz,
      lim = s0 + (up ? (y - CUTY) / NUP : (CUTY - y) / NLO);
    if (s <= lim) continue;
    P[i * 3] -= nx * (s - lim);
    P[i * 3 + 2] -= nz * (s - lim);
    mv[i] = 1;
    // nếp lõm ở đỉnh nêm sẫm, ra tới mép thì nhạt dần
    const f = up ? (y - CUTY) / max(1e-3, NUP * D) : (CUTY - y) / max(1e-3, NLO * D);
    c.copy(WOOD[0]).lerp(WOOD[up ? 1 : 2], sm(0, up ? 0.3 : 0.5, f));
    if (K) c.toArray(K, i * 3);
    if (T) T[i] = CLS.wood;
  }
  const e1 = new T3.Vector3(),
    e2 = new T3.Vector3(),
    fn = new T3.Vector3();
  for (let i = 0; i < n; i += 3) {
    if (!mv[i] && !mv[i + 1] && !mv[i + 2]) continue;
    e1.set(P[i * 3 + 3] - P[i * 3], P[i * 3 + 4] - P[i * 3 + 1], P[i * 3 + 5] - P[i * 3 + 2]);
    e2.set(P[i * 3 + 6] - P[i * 3], P[i * 3 + 7] - P[i * 3 + 1], P[i * 3 + 8] - P[i * 3 + 2]);
    fn.crossVectors(e1, e2);
    const l = fn.length();
    if (l < 1e-10) continue; // tam giác dẹt: giữ pháp tuyến cũ, tránh NaN
    fn.multiplyScalar(1 / l);
    for (let j = 0; j < 3; j++) fn.toArray(N, (i + j) * 3);
  }
  return g;
}
const IDX = new Map(); // id cây → [lớp, số thứ tự trong lớp]
/** Hình và ma trận thế giới của một vật cản có thể chặt/đập (đá tảng), để dựng bản sao bị nứt. */
export function solidSrc(id) {
  const e = IDX.get(id);
  if (!e) return null;
  const [L, i] = e;
  return { g: L.T[0].meshes[0].geometry, m: new T3.Matrix4().fromArray(L.M, i * 16), p: L.list[i] };
}
/** Thu nhỏ ma trận 16 số theo k, giữ nguyên chỗ đứng. */
function shrink(a, k) {
  for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) a[j] *= k;
  return a;
}
/** Bản sao gốc cây (kèm chồi non nếu đã nhú) để đào lên: root đặt đúng mặt đất ở gốc. */
export function stumpCopy(id) {
  const e = IDX.get(id);
  if (!e || !e[0].S) return null;
  const [L, i] = e,
    p = L.list[i],
    y = young.get(id),
    root = new T3.Group(),
    inner = new T3.Group(),
    m = new T3.Matrix4().fromArray(L.M, i * 16),
    one = (im, m) => {
      const o = new T3.InstancedMesh(im.geometry, im.material, 1);
      o.setMatrixAt(0, m);
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      inner.add(o);
    };
  root.add(inner);
  root.position.set(p.x, p.y, p.z);
  inner.position.set(-p.x, -p.y, -p.z);
  for (const im of L.S) one(im, m);
  if (y) {
    const s = m.clone();
    shrink(s.elements, y);
    for (const im of L.T[0].meshes) one(im, s);
  }
  return { root, p };
}
/**
 * Bản sao riêng của một cây ở đúng chỗ, đúng dáng: root quay quanh điểm cắt (rung, đổ).
 * mark(a, k) khắc vết rìu hướng a (góc thế giới); fell() bỏ phần gốc (lớp vẽ gốc cây lo), chỉ còn thân ngọn;
 * free() gỡ khỏi cảnh.
 */
export function treeProxy(id) {
  const e = IDX.get(id);
  if (!e) return null;
  const [L, i] = e,
    y = young.get(id) || 1, // cây mọc lại chưa hết cỡ
    p = { ...L.list[i], sc: L.list[i].sc * y },
    m = new T3.Matrix4().fromArray(L.M, i * 16),
    root = new T3.Group(),
    inner = new T3.Group(),
    own = [],
    bands = [];
  shrink(m.elements, y);
  root.add(inner);
  root.position.set(p.x, p.y + CUTY * p.sc, p.z);
  inner.position.copy(root.position).negate();
  const one = (g, mat) => {
    const o = new T3.InstancedMesh(g, mat, 1);
    o.setMatrixAt(0, m);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    inner.add(o);
    return o;
  };
  const P = {
    root,
    p,
    k: L.kind,
    disc: L.disc,
    la: null,
    mark(a, k) {
      if (!L.disc) return;
      P.la = a - p.ry;
      P.kk = k;
      for (const q of bands) {
        if (!q.mesh) continue;
        q.sub ||= subdiv(q.b.mid, L.disc, P.la);
        const g = carve(q.sub, L.disc, P.la, k);
        if (q.cur) q.cur.dispose();
        q.mesh.geometry = q.cur = g;
      }
    },
    fell() {
      inner.clear();
      // thân ngọn: phần trên mặt cắt của khúc đã khoét, cộng các khúc phía trên; mặt gỗ ở đầu khúc chừa chỗ nêm
      for (const im of L.T[0].meshes) {
        const q = bands.find((b) => b.im === im);
        if (!q) {
          const c = clipOf(im.geometry);
          if (c.top) one(c.top, im.material);
          continue;
        }
        if (q.b.hi) one(q.b.hi, im.material);
        const g = q.b.mid && clipY(q.cur || q.b.mid, CUTY, 1);
        if (g) {
          own.push(g);
          one(g, im.material);
        }
        if (q.cur) q.cur.dispose();
        q.cur = null;
      }
      if (L.discG) {
        let d = L.discG;
        if (P.la != null) {
          const [cx, cz, r] = L.disc,
            nx = sin(P.la),
            nz = cos(P.la),
            s0 = r - r * depth(P.kk);
          d = clipPlane(L.discG, -nx, 0, -nz, -(s0 + cx * nx + cz * nz)) || L.discG;
          if (d !== L.discG) own.push(d);
        }
        one(d, vm);
      }
    },
    free() {
      root.removeFromParent();
      for (const q of bands) if (q.cur) q.cur.dispose();
      for (const g of own) g.dispose();
    },
  };
  for (const im of L.T[0].meshes) {
    const b = L.disc && bandOf(im.geometry);
    if (!b) {
      one(im.geometry, im.material);
      continue;
    }
    if (b.lo) one(b.lo, im.material);
    if (b.hi) one(b.hi, im.material);
    bands.push({ im, b, mesh: b.mid && one(b.mid, im.material), sub: null, cur: null });
  }
  return P;
}

// ---------- lớp hiển thị theo khoảng cách ----------
const LAYERS = [];
const near2 = (r) => r * r;
/** Ghi chỗ, dáng của cây p vào vị trí i của lớp L. */
function setAt(L, i, p) {
  M4.compose(V(p.x, p.y, p.z), Q.setFromEuler(E.set(p.rx || 0, p.ry, p.rz || 0)), V(p.sc, p.sc, p.sc)).toArray(L.M, i * 16);
  L.pos[i * 2] = p.x;
  L.pos[i * 2 + 1] = p.z;
  L.ids[i] = p.id;
}
/** tiers: [{ r: bán kính, parts: [[geo, mat, đổ bóng?]] }] xếp từ gần ra xa. */
export function layer(list, tiers, o = {}) {
  const n = list.length;
  if (!n) return;
  const cap = n + (o.stump && !o.more ? SPARE + PALS : 0), // loài trồng được thì chừa chỗ cho cây người chơi trồng
    Ly = { M: new Float32Array(cap * 16), pos: new Float32Array(cap * 2), ids: new Int32Array(cap), n, list: o.stump ? [...list] : list, kind: list[0].k, cuttable: !!o.cuttable, o };
  list.forEach((p, i) => setAt(Ly, i, p));
  const T = tiers.map((t) => ({
    r2: near2(t.r),
    meshes: t.parts.map(([g, m, cs]) => {
      if (g.userData.leafy) {
        g.userData.leafy = false;
        for (let i = 0; i < n; i++) R(); // trước đây bốc màu lá ở đây: giữ đúng số lần bốc để cây cỏ dựng sau không đổi dáng
      }
      const im = new T3.InstancedMesh(g, m, cap);
      im.count = 0;
      im.castShadow = !!cs;
      im.receiveShadow = true;
      im.frustumCulled = false;
      if (o.layer1) im.layers.set(1);
      flora.add(im);
      return im;
    }),
  }));
  Ly.T = T;
  // cây đã chặt để lại gốc: phần dưới vết cắt của hình gần nhất, thêm mặt gỗ (tre thì để ống rỗng)
  if (o.stump) {
    const S = [];
    for (const [g, m] of tiers[0].parts) {
      const c = clipOf(g);
      if (!c.bot) continue;
      S.push([c.bot, m]);
      if (!Ly.disc && !o.nodisc) Ly.disc = discOf(c.pts);
    }
    if (Ly.disc) S.push([(Ly.discG = discGeo(Ly.disc)), vm]);
    Ly.S = S.map(([g, m]) => {
      const im = new T3.InstancedMesh(g, m, cap);
      im.count = 0;
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      flora.add(im);
      return im;
    });
  }
  LAYERS.push(Ly);
  if (o.cuttable) list.forEach((p, i) => IDX.set(p.id, [Ly, i]));
}
/** Thêm một loạt cây cùng loài với lớp đã có (dùng lại hình), cho vùng đất mới ở wilds.js. swap: Map đổi vật liệu. */
export function moreOf(kind, list, swap) {
  const Ls = LAYERS.filter((L) => L.kind == kind && !L.o.more);
  Ls.forEach((L, q) =>
    layer(
      list.filter((_, i) => i % Ls.length == q),
      L.T.map((t) => ({ r: sqrt(t.r2), parts: t.meshes.map((m) => [m.geometry, swap?.get(m.material) || m.material, m.castShadow]) })),
      { ...L.o, more: 1 },
    ),
  );
}
export const LQ = touch ? 0.6 : 1,
  RS = 30, // bán kính đổ bóng
  RN = touch ? 42 : 55, // bán kính vẽ chi tiết
  RF = touch ? 170 : 240; // bán kính vẽ bản đơn giản
const
  RN2 = RN * RN;
{
  // cây lá rộng: 3 dáng
  const groups = [[], [], []];
  ALL.broad.forEach((p, i) => groups[i % 3].push(p));
  groups.forEach((L, k) => {
    const cg = canopy(VARS[k], 760 * LQ, 0.36),
      tg = bake(trunk(VARS[k]));
    layer(
      L,
      [
        { r: RS, parts: [[cg, leafMat, 1], [tg, treeM, 1]] },
        { r: RN, parts: [[cg, leafMat], [tg, vm]] },
        { r: RF, parts: [[lodTree(VARS[k]), lodSeason]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  });
  const mg = [[], []];
  ALL.maple.forEach((p, i) => mg[i % 2].push(p));
  mg.forEach((L, k) => {
    const v = VARS[k * 2],
      cg = canopy(v, 760 * LQ, 0.34),
      tg = bake(trunk(v, '#5e3a2c', '#4f3024'));
    layer(
      L,
      [
        { r: RS, parts: [[cg, mapleLeaf, 1], [tg, treeM, 1]] },
        { r: RN, parts: [[cg, mapleLeaf], [tg, vm]] },
        { r: RF, parts: [[lodTree(v, '#4f3024'), lodMaple]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  });
  {
    const cg = canopy(BIRCH, 520 * LQ, 0.3),
      tg = birchTrunk();
    layer(
      ALL.birch,
      [
        { r: RS, parts: [[cg, leafMat, 1], [tg, treeM, 1]] },
        { r: RN, parts: [[cg, leafMat], [tg, vm]] },
        { r: RF, parts: [[lodTree(BIRCH, '#e9e4d8'), lodSeason]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  }
  {
    const cg = canopy(WILLOW, 820 * LQ, 0.34),
      tg = bake(trunk(WILLOW, '#5a4636', '#4b3a2d', 0.34));
    layer(
      ALL.willow,
      [
        { r: RS, parts: [[cg, leafMat, 1], [tg, treeM, 1]] },
        { r: RN, parts: [[cg, leafMat], [tg, vm]] },
        { r: RF, parts: [[lodTree(WILLOW, '#5a4636'), lodSeason]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  }
  for (const [k, sn] of [
    ['pine', 0],
    ['spine', 1],
  ]) {
    const g = pineGeo(sn);
    layer(
      ALL[k],
      [
        { r: RS, parts: [[g, treeM, 1]] },
        { r: RN - 8, parts: [[g, vm]] },
        { r: RF, parts: [[lodPine(sn), vm]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  }
  {
    const g = bambooGeo(0);
    layer(
      ALL.bamboo,
      [
        { r: RS, parts: [[g, treeM, 1]] },
        { r: RN - 12, parts: [[g, vm]] },
        { r: RF - 40, parts: [[bambooGeo(1), vm]] },
      ],
      { cuttable: 1, stump: 1, nodisc: 1 },
    );
  }
  {
    const g = palmGeo();
    layer(
      ALL.palm,
      [
        { r: RS, parts: [[g, treeM, 1]] },
        { r: RF - 60, parts: [[g, vm]] },
      ],
      { cuttable: 1, stump: 1 },
    );
  }
  {
    const c = [[], []];
    ALL.cactus.forEach((p, i) => c[i % 3 ? 0 : 1].push(p));
    c.forEach((L, k) => {
      const g = cactusGeo(k);
      layer(L, [
        { r: RS, parts: [[g, treeM, 1]] },
        { r: RF - 70, parts: [[g, vm]] },
      ]);
    });
  }
  layer(ALL.dead, [{ r: 80, parts: [[deadBush(), vm, 1]] }]);
  {
    const L = [[], [], []];
    ALL.rock.forEach((p) => {
      const b = biomeAt(p.x, p.z);
      L[b == B.desert ? 1 : b == B.snow ? 2 : 0].push(p);
    });
    const G = [boulderGeo('#8f8b86'), boulderGeo('#b9734a'), boulderGeo('#8a8f96', '#eef3f8')];
    L.forEach((l, k) =>
      layer(
        l,
        [
          { r: RS, parts: [[G[k], vm, 1]] },
          { r: RF - 50, parts: [[G[k], vm]] },
        ],
        { cuttable: 1 },
      ),
    );
  }
  {
    const bg = canopy(BUSH, 140, 0.2),
      bg2 = canopy(BUSH, 140, 0.2);
    layer(ALL.bush, [{ r: RN + 10, parts: [[bg, leafMat, 1]] }]);
    layer(ALL.mbush, [{ r: RN + 10, parts: [[bg2, mapleLeaf, 1]] }]);
  }
  layer(ALL.fern, [{ r: 45, parts: [[fernG(), vm]] }], { layer1: 1 });
  layer(ALL.reed, [{ r: 50, parts: [[reedG(), vm]] }], { layer1: 1 });
  layer(ALL.lily, [{ r: 70, parts: [[lilyG(), vm]] }], { layer1: 1 });
  layer(ALL.ford, [{ r: 140, parts: [[bake([part(rock(1, 2, 3), '#8f8b86', [0, 0, 0], [0, 0, 0], [1.4, 0.55, 1.2], CLS.stone)]), vm, 1]] }]);
}

// ---------- cây người chơi tự trồng: nối vào cuối lớp của loài đó ----------
/** Trồng một cây loài k tại (x, z); id phải từ PID trở lên, s (0 tới 1) là dáng to nhỏ. Trả về null nếu hết chỗ. */
export function addTree({ id, k, x, z, s, ry }) {
  const Ls = LAYERS.filter((L) => L.S && L.kind == k && !L.o.more),
    L = Ls[id % Ls.length];
  if (!L || IDX.has(id) || L.n >= L.ids.length) return null;
  const p = { x, z, y: H(x, z), ry, s, id, k, sc: lerp(...SIZE[k], s) };
  setAt(L, L.n, p);
  L.list[L.n] = p;
  IDX.set(id, [L, L.n++]);
  solid(p, k);
  dirty = true;
  return p;
}
/** Bỏ hẳn một cây tự trồng: cây cuối lớp dời vào chỗ trống. */
export function dropTree(id) {
  const e = IDX.get(id);
  if (!e || id < PID) return;
  const [L, i] = e,
    p = L.list[i],
    q = L.list.pop(),
    S = SG.get(sk(floor(p.x / 8), floor(p.z / 8)));
  L.n--;
  if (q !== p) {
    L.list[i] = q;
    setAt(L, i, q);
    IDX.set(q.id, [L, i]);
  }
  IDX.delete(id);
  S.splice(
    S.findIndex((t) => t[3] == id),
    1,
  );
  sown.delete(id);
  dirty = true;
}
/** Bỏ mọi cây tự trồng (mở bản lưu khác). */
export function clearTrees() {
  for (const id of [...IDX.keys()]) if (id >= PID) dropTree(id);
}
/** Hình đơn giản của một loài cây, để xem trước chỗ trồng. */
export const treeGeo = (k) => LAYERS.find((L) => L.S && L.kind == k).T.at(-1).meshes[0].geometry;

// ---------- lá rụng dưới gốc ----------
export const litter = [];
{
  const r = rng(77),
    pts = (list, n) => {
      const L = [];
      for (const t of list)
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28,
            d = sqrt(r()) * 3.4,
            x = t.x + cos(a) * d,
            z = t.z + sin(a) * d;
          L.push({ x, z, y: H(x, z) + 0.03 + r() * 0.03, ry: r() * 6, rx: (r() - 0.5) * 0.8, rz: (r() - 0.5) * 0.8, s: r(), sc: 0.6 + r() * 0.5, id: 0 });
        }
      return L;
    },
    g = new T3.PlaneGeometry(0.2, 0.2).rotateX(-PI / 2),
    n0 = LAYERS.length;
  layer(pts([...ALL.broad, ...ALL.birch, ...ALL.willow], touch ? 6 : 12), [{ r: 40, parts: [[g, litterMat]] }], { own: 1 });
  layer(pts([...ALL.maple, ...ALL.mbush], touch ? 10 : 20), [{ r: 45, parts: [[g, mapleLitter]] }], { own: 1 });
  for (let i = n0; i < LAYERS.length; i++) litter.push(...LAYERS[i].T[0].meshes);
}

// ---------- cỏ và hoa: rải theo lưới quanh capy, vị trí gắn với thế giới nên không trôi ----------
// mật độ cỏ, hoa và kiểu cỏ từng mét: tính dần theo mảnh 32 m khi người chơi tới gần
const GB = 32,
  GDEN = [1, 1, 0.85, 0.45, 0.3, 0.6, 0.9, 0.75, 0.9, 0.07, 0.015, 0.02, 0.95, 0.03, 0.7, 0.85, 0.06, 0, 0],
  FDEN = [0.04, 0.32, 0.03, 0.012, 0.03, 0.03, 0.06, 0.04, 0.04, 0.012, 0.003, 0.002, 0.05, 0.006, 0.07, 0.07, 0.02, 0, 0],
  RICE = BIOMES.length, // kiểu cỏ riêng của mặt ruộng bậc thang
  gBlocks = new Map();
function gBlock(bi, bj) {
  const key = bi * 4096 + bj;
  let q = gBlocks.get(key);
  if (q) return q;
  q = { d: new Float32Array(GB * GB), f: new Float32Array(GB * GB), t: new Uint8Array(GB * GB) };
  for (let j = 0; j < GB; j++)
    for (let i = 0; i < GB; i++) {
      const x = bi * GB + i,
        z = bj * GB + j,
        k = j * GB + i,
        b = biomeAt(x, z),
        h = H(x, z),
        sl = slopeAt(x, z),
        pa = pathAt(x, z),
        sd = sandAt(x, z);
      let d = GDEN[b],
        f = FDEN[b];
      if (b == B.snow && h > 18) d = f = 0;
      if (h < WL + 0.12) d = f = 0;
      if (hypot(x - POND[0], z - POND[1]) < PR + 0.75 || (abs(x - HOUSE[0]) < 3.4 && abs(z - HOUSE[1] - 0.5) < 3)) d = f = 0;
      if (hypot(x, z) < 8) f = 0;
      if (b > 9 && d && h < (pondAt(x, z) ?? -99) + 0.1) d = f = 0;
      d *= (1 - sm(0.2, 0.5, pa)) * (1 - 0.8 * sm(0.9, 1.4, sl)) * (1 - sd);
      f *= (1 - sm(0.1, 0.3, pa)) * (1 - sm(0.6, 1, sl)) * (1 - sd);
      if (b > 9) d *= 1 - sm(1, 1.5, sl);
      q.d[k] = d;
      q.f[k] = f;
      q.t[k] = b == B.rice && sl < 0.12 ? RICE : b;
    }
  if (gBlocks.size > 400) gBlocks.clear();
  gBlocks.set(key, q);
  return q;
}
let gb,
  gi0 = 1e9,
  gj0 = 1e9;
/** Mảnh mật độ chứa (x, z); trả về chỉ số trong mảnh, mảnh nằm ở gb. */
function gAt(x, z) {
  const i = floor(x + 0.5),
    j = floor(z + 0.5),
    bi = floor(i / GB),
    bj = floor(j / GB);
  if (bi != gi0 || bj != gj0) {
    gb = gBlock(bi, bj);
    gi0 = bi;
    gj0 = bj;
  }
  return (j - bj * GB) * GB + i - bi * GB;
}
const hsh = (i, j, s) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const tileBlock = new Set(),
  tkey = (x, z) => (floor(x / T + 0.5) + 999) * 4000 + floor(z / T + 0.5) + 999;
/** main.js báo ô đất nào đang có đồ để ẩn cỏ trên ô đó. */
/** Vùng không mọc cỏ, hoa: căn phòng đang ở trong. h = { cx, cz, a, hw, hd } hoặc null. */
/** Ụ đất đang đào: [x, z, bán kính], cỏ không mọc lên trong đó. */
export const pits = [];
export const grassRedo = () => (grassDirty = true);
const inPit = (x, z) => pits.length && pits.some((p) => hypot(p[0] - x, p[1] - z) < p[2]);
let hole = null;
export function setHole(h) {
  hole = h;
  grassDirty = true;
}
/** f(x, z, lề): chỗ có nền nhà tự ghép (frame.js), cỏ hoa bụi rậm không mọc. null là chưa có nhà nào. */
let floorAt = null;
export function setFloors(f) {
  floorAt = f;
  dirty = true;
}
const inHole = (x, z, m) => {
  if (floorAt && floorAt(x, z, m * 0.4)) return true;
  if (!hole) return false;
  const dx = x - hole.cx,
    dz = z - hole.cz,
    c = cos(hole.a),
    s = sin(hole.a);
  return abs(dx * c - dz * s) < hole.hw + m && abs(dx * s + dz * c) < hole.hd + m;
};
export function markTile(k, on) {
  const [i, j] = k.split(',').map(Number),
    key = (i + 999) * 4000 + j + 999;
  on ? tileBlock.add(key) : tileBlock.delete(key);
  grassDirty = true;
}
const uGR = { value: touch ? 22 : 30 },
  uFR = { value: touch ? 32 : 45 };
export let grass;
let grassCap = 0,
  grassAttr,
  grassQ = 1,
  grassDirty = true;
// màu riêng của cỏ theo vùng: [màu, mức pha]. mức 2 = dùng màu lúa theo mùa
const GTINT = [
  [0, 0],
  [0, 0],
  ['#e0742c', 0.85],
  ['#4d6a2c', 0.5],
  ['#8d9a70', 0.6],
  ['#7fae3f', 0.3],
  [0, 0],
  ['#5d6b2a', 0.6],
  [0, 0],
  ['#c9b06a', 0.9],
  ['#a9b8b0', 0.7],
  ['#6a5a3a', 0.9],
  ['#4d8a30', 0.9],
  ['#c98a4a', 0.9],
  ['#8fbf4a', 0.35],
  ['#7aa35a', 0.3],
  ['#b9b56a', 0.8],
  [0, 0],
  [0, 0],
  [0, 2],
].map(([c, a]) => (c ? [...new T3.Color(c).toArray(), a] : [0, 0, 0, a]));
const GSC = [1, 1, 1.1, 1, 0.8, 1.1, 1, 1.5, 1, 0.8, 0.7, 0.8, 1.6, 0.8, 0.9, 1.1, 0.9, 1, 1, 1.35];
{
  const p = [],
    N = [],
    h = [],
    I = [];
  let q = 0;
  for (let b = 0; b < 8; b++) {
    const a = b * 0.785 + rr(0, 0.6),
      ox = cos(a) * rr(0.02, 0.2),
      oz = sin(a) * rr(0.02, 0.2),
      hh = rr(0.26, 0.62),
      w = rr(0.013, 0.021),
      be = rr(0.08, 0.3),
      px = -sin(a + 0.5) * w,
      pz = cos(a + 0.5) * w,
      tone = R();
    for (let i = 0; i < 4; i++) {
      const t = i / 3,
        x = ox + cos(a) * be * t * t,
        z = oz + sin(a) * be * t * t,
        y = hh * (t - 0.18 * t * t * be * 3),
        k = 1 - t * t;
      if (i < 3) {
        p.push(x - px * k, y, z - pz * k, x + px * k, y, z + pz * k);
        h.push(t, tone, t, tone);
        N.push(0, 1, 0, 0, 1, 0);
        if (i < 2) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
        else I.push(q, q + 1, q + 2);
        q += 2;
      } else {
        p.push(x, y, z);
        h.push(1, tone);
        N.push(0, 1, 0);
        q++;
      }
    }
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
  g.setAttribute('aH', new T3.Float32BufferAttribute(h, 2));
  g.setIndex(I);
  grassCap = touch ? 15000 : 32000;
  grassAttr = new T3.InstancedBufferAttribute(new Float32Array(grassCap * 4), 4);
  g.setAttribute('aT', grassAttr);
  const m = inj(new T3.MeshLambertMaterial({ side: T3.DoubleSide }), {
    soft: 1,
    back: 0.55,
    u: { uGR },
    vh: 'uniform float uGR;attribute vec2 aH;attribute vec4 aT;varying vec2 vH;varying vec3 vO;varying vec4 vT;',
    fh: 'varying vec2 vH;varying vec3 vO;varying vec4 vT;',
    v: 'vec3 o=instanceMatrix[3].xyz;vH=aH;vO=o;vT=aT;float hq=aH.x*aH.x;float gu=ns(o.xz*.16+uT*.45);float w=(sin(uT*2.1+o.x*.8+o.z*.6+aH.y*3.)*.06+gu*.3-.1)*hq;vec2 d=o.xz-uPl.xz;float q=smoothstep(1.,.1,length(d));transformed.x+=w;transformed.z+=w*.5;transformed.y*=1.-q*.65;vec2 cq=abs(o.xz-uCur);transformed.y*=mix(.2,1.,smoothstep(.62,.95,max(cq.x,cq.y)));transformed*=smoothstep(uGR,uGR-7.,length(d));',
    color:
      'float n=ns(vO.xz*.35)*.6+ns(vO.xz*1.7)*.4;vec3 b=mix(uGA,uGB,.08+n*.38);vec3 tp=mix(b,uGB,.35+vH.y*.6)*(.8+vH.y*.25);vec3 tc=vT.a>1.5?uRice:vT.rgb;float k=min(vT.a,1.)*(1.-uSnow*.85);b=mix(b,tc*.7,k);tp=mix(tp,tc*(.9+vH.y*.3),k);diffuseColor.rgb=mix(b*.52,tp,smoothstep(0.,.85,vH.x));',
  });
  grass = new T3.InstancedMesh(g, m, grassCap);
  grass.count = 0;
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  grass.layers.set(1);
  flora.add(grass);
}
export const setGrassDensity = (k) => {
  grassQ = k;
  grassDirty = true;
};
const GS = 0.33;
function rebuildGrass(px, pz) {
  const R0 = uGR.value,
    a = grass.instanceMatrix.array,
    t = grassAttr.array,
    i0 = floor((px - R0) / GS),
    i1 = floor((px + R0) / GS),
    j0 = floor((pz - R0) / GS),
    j1 = floor((pz + R0) / GS),
    q = grassQ * 0.92;
  let n = 0;
  for (let i = i0; i <= i1 && n < grassCap; i++)
    for (let j = j0; j <= j1; j++) {
      const x = (i + hsh(i, j, 1)) * GS,
        z = (j + hsh(i, j, 2)) * GS,
        dx = x - px,
        dz = z - pz;
      if (dx * dx + dz * dz > R0 * R0) continue;
      const gi = gAt(x, z);
      if (hsh(i, j, 3) >= gb.d[gi] * q || tileBlock.has(tkey(x, z)) || inHole(x, z, 0.3) || inPit(x, z)) continue;
      const ty = gb.t[gi],
        s = (0.75 + hsh(i, j, 4) * 0.55) * GSC[ty],
        sy = s * (0.8 + hsh(i, j, 5) * 0.5),
        r = hsh(i, j, 6) * 6.28,
        c = cos(r),
        sn = sin(r),
        o = n * 16;
      a[o] = s * c;
      a[o + 1] = 0;
      a[o + 2] = -s * sn;
      a[o + 3] = 0;
      a[o + 4] = 0;
      a[o + 5] = sy;
      a[o + 6] = 0;
      a[o + 7] = 0;
      a[o + 8] = s * sn;
      a[o + 9] = 0;
      a[o + 10] = s * c;
      a[o + 11] = 0;
      a[o + 12] = x;
      a[o + 13] = H(x, z) - 0.02;
      a[o + 14] = z;
      a[o + 15] = 1;
      t.set(GTINT[ty], n * 4);
      if (++n >= grassCap) break;
    }
  grass.count = n;
  grass.instanceMatrix.needsUpdate = true;
  grassAttr.needsUpdate = true;
}
// hoa dại: một mesh, cánh hoa tô màu theo từng cây
let flowers, flowerCap, flowerC;
const FPAL = [
  ['#f3ead2', '#d9547c', '#e9b53a', '#9a72cf'],
  ['#f6f0e0', '#f08cb0', '#f3c23a', '#a77de0', '#e5482f', '#7fb3f0'],
  ['#f3a23a', '#e8d24a', '#f6f0e0'],
  ['#f6f0e0', '#b9a3e8'],
  ['#ffffff', '#f6f0e0'],
  ['#f6f0e0', '#e9d55a'],
  ['#f6f0e0', '#f3c23a', '#7fb3f0'],
  ['#b58ae0', '#f6f0e0'],
  ['#f3c23a', '#f6f0e0'],
  ['#f06a9a', '#f3c23a'],
  ['#dff0ff', '#b9d4f0'],
  ['#ff8a4a', '#f3c23a'],
  ['#e5486a', '#f3a23a', '#b58ae0', '#f6f0e0'],
  ['#f3a23a', '#f06a9a'],
  ['#f6f0e0', '#f3c23a', '#f3b4c8'],
  ['#f6f0e0', '#9a72cf', '#f3c23a'],
  ['#c98ae0', '#f6f0e0'],
  ['#ffffff'],
  ['#ffffff'],
  ['#f3c23a', '#f6f0e0'],
].map((a) => a.map((c) => new T3.Color(c).toArray()));
{
  const pt = leafBlade(0.1, 0.06, 0.03, 4),
    st = leafBlade(0.26, 0.035, 0.12, 4),
    hh = 0.48,
    F = [
      part(
        limbTube(
          [
            [0, 0, 0],
            [0.02, hh * 0.6, 0],
            [0.05, hh, 0],
          ],
          0.008,
          0.005,
          5,
          4,
        ),
        '#5f9e3d',
      ),
      part(st, '#5f9e3d', [0, hh * 0.2, 0], [-0.7, 0, 0, 'YXZ']),
      part(st, '#5f9e3d', [0, hh * 0.1, 0], [-0.8, 2.6, 0, 'YXZ']),
      part(sph(0.026, 8, 6), '#c9861f', [0.05, hh + 0.012, 0], undefined, [1, 0.6, 1]),
    ];
  for (let j = 0; j < 8; j++) F.push(part(pt, '#ffffff', [0.05, hh, 0], [-0.25, j * 0.785, 0, 'YXZ']));
  const g = flag(bake(F), 'aPet');
  flowerCap = touch ? 2500 : 6000;
  flowerC = new T3.InstancedBufferAttribute(new Float32Array(flowerCap * 3), 3);
  g.setAttribute('aFC', flowerC);
  const m = inj(new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }), {
    u: { uFR },
    vh: 'uniform float uFR;attribute float aPet;attribute vec3 aFC;varying float vPe;varying vec3 vFC;',
    fh: 'varying float vPe;varying vec3 vFC;',
    v: 'vPe=aPet;vFC=aFC;vec3 o=instanceMatrix[3].xyz;float w=sin(uT*2.+o.x*.7+o.z*.5)*.05*position.y;transformed.x+=w;transformed*=smoothstep(uFR,uFR-6.,length(o.xz-uPl.xz));vec2 cq=abs(o.xz-uCur);transformed.y*=mix(.2,1.,smoothstep(.62,.95,max(cq.x,cq.y)));',
    color: 'diffuseColor.rgb=mix(diffuseColor.rgb,vFC,vPe);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.9,.95),uSnow*.6);',
  });
  flowers = new T3.InstancedMesh(g, m, flowerCap);
  flowers.count = 0;
  flowers.frustumCulled = false;
  flowers.receiveShadow = true;
  flowers.layers.set(1);
  flora.add(flowers);
}
function rebuildFlowers(px, pz) {
  const R0 = uFR.value,
    FS = 1.1,
    a = flowers.instanceMatrix.array,
    c = flowerC.array,
    i0 = floor((px - R0) / FS),
    i1 = floor((px + R0) / FS),
    j0 = floor((pz - R0) / FS),
    j1 = floor((pz + R0) / FS);
  let n = 0;
  for (let i = i0; i <= i1 && n < flowerCap; i++)
    for (let j = j0; j <= j1; j++) {
      const x = (i + hsh(i, j, 11)) * FS,
        z = (j + hsh(i, j, 12)) * FS,
        dx = x - px,
        dz = z - pz;
      if (dx * dx + dz * dz > R0 * R0) continue;
      const gi = gAt(x, z);
      if (hsh(i, j, 13) >= gb.f[gi] * min(1, grassQ + 0.3) || tileBlock.has(tkey(x, z)) || inHole(x, z, 0.8) || inPit(x, z)) continue;
      const pal = FPAL[gb.t[gi]],
        s = 0.8 + hsh(i, j, 14) * 0.6,
        r = hsh(i, j, 15) * 6.28;
      M4.compose(V(x, H(x, z) - 0.01, z), Q.setFromEuler(E.set(0, r, 0)), V(s, s * (0.8 + hsh(i, j, 16) * 0.5), s));
      M4.toArray(a, n * 16);
      // hoa mọc thành khóm cùng màu
      c.set(pal[floor(hsh(floor(i / 4), floor(j / 4), 17) * pal.length)], n * 3);
      if (++n >= flowerCap) break;
    }
  flowers.count = n;
  flowers.instanceMatrix.needsUpdate = true;
  flowerC.needsUpdate = true;
}

// ---------- quà thiên nhiên nhặt được ----------
// k: khoá đồ vật (data.js FORAGE), b: vùng, ô lưới, mật độ, điều kiện riêng
const FG = {
  dau() {
    const L = [part(sph(0.24, 12, 8), '#4f8a3a', [0, 0.15, 0], undefined, [1, 0.7, 1], CLS.leaf)];
    for (let i = 0; i < 9; i++) L.push(part(sph(0.05, 8, 6), i % 3 ? '#d8243a' : '#9b1530', [cos(i * 2.4) * 0.2, 0.2 + (i % 3) * 0.05, sin(i * 2.4) * 0.2]));
    return L;
  },
  nam() {
    const L = [];
    for (const [x, z, s] of [
      [0, 0, 1],
      [0.16, 0.08, 0.7],
      [-0.12, 0.12, 0.6],
    ])
      L.push(
        part(cyl(0.03 * s, 0.045 * s, 0.16 * s), '#f3e6cc', [x, 0.08 * s, z]),
        part(new T3.SphereGeometry(0.12 * s, 20, 10, 0, 7, 0, 1.6), '#cf3a25', [x, 0.15 * s, z], undefined, [1, 0.75, 1]),
        part(sph(0.02 * s, 6, 5), '#fff6e6', [x + 0.04 * s, 0.23 * s, z + 0.03 * s]),
        part(sph(0.017 * s, 6, 5), '#fff6e6', [x - 0.05 * s, 0.21 * s, z - 0.02 * s]),
      );
    return L;
  },
  thong() {
    const L = [];
    for (const [x, z, r] of [
      [0, 0, 0],
      [0.18, 0.06, 1.2],
    ]) {
      L.push(part(sph(0.09, 10, 8), '#6b4029', [x, 0.07, z], [r, 0, PI / 2], [1, 1.6, 1]));
      for (let i = 0; i < 14; i++)
        L.push(part(cone(0.035, 0.06, 5), '#8f5f30', [x + cos(i * 2.4) * 0.07, 0.07 + sin(i * 1.7) * 0.04, z + sin(i * 2.4) * 0.07], [cos(i * 2.4), 0, sin(i * 2.4)]));
    }
    return L;
  },
  tuyet() {
    const pt = leafBlade(0.11, 0.05, 0.02, 3),
      L = [part(cyl(0.012, 0.015, 0.22, 5), '#7f9a70', [0, 0.11, 0])];
    for (let j = 0; j < 9; j++) L.push(part(pt, '#ffffff', [0, 0.22, 0], [-0.15, j * 0.698, 0, 'YXZ']));
    L.push(part(sph(0.03, 8, 6), '#f3c23a', [0, 0.23, 0]));
    return L;
  },
  mang() {
    const L = [];
    for (let i = 0; i < 5; i++) L.push(part(cone(0.12 - i * 0.02, 0.18, 10), i % 2 ? '#a88a4a' : '#7a8a3a', [0, 0.08 + i * 0.1, 0], [0, i, 0.08]));
    return L;
  },
  so() {
    const sh = warp(new T3.SphereGeometry(0.14, 24, 10, 0, PI * 2, 0, PI / 2), (v) => {
      const a = atan2(v.z, v.x);
      v.y *= 0.45 * (1 + 0.12 * cos(a * 12));
      v.z *= 1.15;
    });
    return [part(sh, '#f3cbb8', [0, 0.01, 0]), part(sh, '#fff0e0', [0.2, 0.01, 0.1], [0, 1.2, 0], [0.7, 0.7, 0.7])];
  },
  sen() {
    const petal = leafBlade(0.3, 0.17, -0.55, 5),
      L = [part(pad(0.42), '#4f8f4a', [0, 0.01, 0], [-PI / 2, 0, 0])];
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 8; k++)
        L.push(part(petal, ['#f07aa8', '#f3a0c0', '#fbd6e4'][j], [0, 0.05 + j * 0.03, 0], [-0.3 - j * 0.4, k * 0.785 + j * 0.4, 0, 'YXZ'], [1.3 - j * 0.2, 1.3, 1.3 - j * 0.2]));
    L.push(part(sph(0.06, 10, 8), '#f0b93a', [0, 0.14, 0]));
    return L;
  },
  rau() {
    const L = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = 0.06 + (i % 3) * 0.06;
      L.push(part(sph(0.07, 10, 6), i % 2 ? '#6aa84f' : '#7fbf5a', [cos(a) * d, 0.08 + (i % 2) * 0.03, sin(a) * d], [0.3, a, 0], [1, 0.25, 1]));
    }
    return L;
  },
  xr() {
    const L = [
      part(sph(0.2, 14, 8), '#5c9248', [0, 0.2, 0], [0, 0, 0.2], [1, 1.2, 0.35]),
      part(sph(0.15, 14, 8), '#5c9248', [0.16, 0.42, 0], [0, 0, -0.5], [1, 1.2, 0.35]),
    ];
    for (const [x, y] of [
      [-0.08, 0.42],
      [0.06, 0.4],
      [0.24, 0.58],
    ])
      L.push(part(sph(0.05, 10, 8), '#c8264e', [x, y, 0], undefined, [1, 1.3, 1]));
    return L;
  },
};
const FSPEC = {
  dau: [B.meadow, (x, z, h) => true],
  nam: [B.maple, () => true],
  thong: [B.pine, () => true],
  tuyet: [B.snow, (x, z, h) => h > 12 && h < 32],
  mang: [B.bamboo, () => true],
  so: [B.lake, (x, z, h) => sandAt(x, z) > 0.5],
  sen: [B.swamp, (x, z, h) => h < WL - 0.2 && h > WL - 1.4],
  rau: [B.rice, (x, z) => slopeAt(x, z) < 0.12],
  xr: [B.desert, () => true],
};
export const forage = [];
{
  let seed = 500;
  for (const k in FSPEC) {
    const [b, ok] = FSPEC[k],
      wet = k == 'sen',
      L = gen('f_' + k, 9, seed++, (bb, x, z, h) => (bb == b && (wet || land(x, z, h)) && ok(x, z, h) ? 0.11 : 0));
    const g = bake(FG[k]()),
      im = new T3.InstancedMesh(g, vm, L.length);
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    L.forEach((p, i) => {
      p.y = wet ? WL + 0.01 : p.y;
      p.m = M4.compose(V(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.ry, 0)), V(1.4, 1.4, 1.4)).clone();
      im.setMatrixAt(i, p.m);
      forage.push({ id: 'f' + k + i, k, x: p.x, y: p.y, z: p.z, im, i, m: p.m, on: true });
    });
    flora.add(im);
  }
}
// Nguyên liệu tự nhiên: dùng chung danh sách forage, có cờ mat để main.js cộng vào G.res
const MG = {
  soi() {
    const L = [];
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = 0.04 + (i % 4) * 0.035;
      L.push(part(leafBlade(0.55 + (i % 3) * 0.12, 0.05, 0.25, 4), i % 2 ? '#9ab84a' : '#b7c25a', [cos(a) * r, 0, sin(a) * r], [-0.25, a, 0, 'YXZ']));
    }
    L.push(part(torus(0.07, 0.02, 6, 14), '#d6a659', [0, 0.18, 0], [PI / 2, 0, 0]));
    return L;
  },
  set() {
    return [
      part(sph(0.3, 14, 8), '#b8735a', [0, 0.02, 0], undefined, [1.2, 0.4, 1]),
      part(sph(0.16, 12, 8), '#c98670', [0.18, 0.08, 0.06], undefined, [1, 0.6, 1]),
      part(sph(0.1, 10, 6), '#a8644e', [-0.2, 0.05, -0.05], undefined, [1, 0.6, 1]),
    ];
  },
  cat() {
    return [part(cone(0.36, 0.3, 16), '#ecc98a', [0, 0.12, 0]), part(cone(0.2, 0.18, 12), '#f3d9a4', [0.22, 0.07, 0.1])];
  },
  nhua() {
    return [
      part(cyl(0.22, 0.27, 0.32, 12), '#7b4a33', [0, 0.16, 0]),
      part(cyl(0.2, 0.2, 0.02, 12), '#d6a060', [0, 0.33, 0]),
      part(sph(0.07, 10, 8), '#e8a23a', [0.2, 0.22, 0.08], undefined, [0.8, 1.3, 0.8]),
      part(sph(0.05, 10, 8), '#f0b44a', [0.05, 0.36, 0.05]),
    ];
  },
  quang() {
    return [
      part(rock(0.32, 11, 2), '#7d7974', [0, 0.12, 0]),
      part(sph(0.07, 6, 4), '#c8693a', [0.16, 0.24, 0.12]),
      part(sph(0.06, 6, 4), '#d9884a', [-0.1, 0.3, 0.14]),
      part(sph(0.05, 6, 4), '#c8693a', [0.04, 0.36, -0.08]),
    ];
  },
  hoa() {
    const L = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        p = [cos(a) * 0.14, 0.26 + (i % 2) * 0.06, sin(a) * 0.14],
        col = ['#f07aa8', '#ffffff', '#f6bd3a', '#8f6cc9'][i % 4];
      L.push(part(cyl(0.008, 0.008, p[1], 4), '#5c8a3a', [p[0], p[1] / 2, p[2]]));
      for (let j = 0; j < 5; j++) L.push(part(sph(0.032, 6, 5), col, [p[0] + cos(j * 1.26) * 0.035, p[1], p[2] + sin(j * 1.26) * 0.035]));
    }
    return L;
  },
};
const MSPEC = {
  soi: (b, x, z, h) => (b == B.meadow || b == B.swamp || b == B.rice || b == B.home ? 0.2 : 0),
  set: (b, x, z, h) => ((b == B.swamp || b == B.lake) && h > WL - 0.15 && h < WL + 0.7 ? 0.5 : 0),
  cat: (b, x, z, h) => (b == B.desert ? 0.16 : b == B.lake && sandAt(x, z) > 0.5 ? 0.25 : 0),
  nhua: (b) => (b == B.pine ? 0.16 : b == B.snow ? 0.06 : 0),
  quang: (b, x, z, h) => (b == B.snow && h < 36 ? 0.14 : b == B.desert ? 0.1 : 0),
  hoa: (b) => (b == B.meadow ? 0.22 : b == B.home ? 0.08 : b == B.maple ? 0.04 : 0),
};
{
  let seed = 900;
  for (const k in MSPEC) {
    const L = gen('m_' + k, 8, seed++, (bb, x, z, h) => (k == 'set' || land(x, z, h) ? MSPEC[k](bb, x, z, h) : 0));
    const g = bake(MG[k]()),
      im = new T3.InstancedMesh(g, vm, L.length);
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    L.forEach((p, i) => {
      p.y = max(p.y, WL + 0.02);
      p.m = M4.compose(V(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.ry, 0)), V(1.3, 1.3, 1.3)).clone();
      im.setMatrixAt(i, p.m);
      forage.push({ id: 'm' + k + i, k, mat: 1, x: p.x, y: p.y, z: p.z, im, i, m: p.m, on: true });
    });
    flora.add(im);
  }
}
export function setForage(f, on) {
  f.on = on;
  f.im.setMatrixAt(f.i, on ? f.m : ZERO);
  f.im.instanceMatrix.needsUpdate = true;
}
const FQ = new Map();
let fqn = 0;
export function nearForage(x, z, r) {
  for (; fqn < forage.length; fqn++) {
    const f = forage[fqn],
      k = sk(floor(f.x / 16) + 512, floor(f.z / 16) + 512);
    (FQ.get(k) || FQ.set(k, []).get(k)).push(f);
  }
  let best = null,
    bd = r;
  const L = [],
    q = Math.ceil(r / 16);
  for (let a = -q; a <= q; a++) for (let b = -q; b <= q; b++) L.push(...(FQ.get(sk(floor(x / 16) + a + 512, floor(z / 16) + b + 512)) || []));
  for (const f of L) {
    if (!f.on) continue;
    const d = hypot(f.x - x, f.z - z);
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}
// lấp lánh trên quà ở gần để dễ thấy
const SPN = 40,
  spP = new Float32Array(SPN * 3),
  spG = new T3.BufferGeometry();
spG.setAttribute('position', new T3.BufferAttribute(spP, 3));
const spC = document.createElement('canvas');
spC.width = spC.height = 32;
{
  const g = spC.getContext('2d'),
    q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, '#fff');
  q.addColorStop(0.3, '#fff3b0');
  q.addColorStop(1, '#fff3b000');
  g.fillStyle = q;
  g.fillRect(0, 0, 32, 32);
}
export const sparkle = new T3.Points(
  spG,
  new T3.PointsMaterial({ size: 0.32, map: new T3.CanvasTexture(spC), transparent: true, depthWrite: false, blending: 2, color: 0xfff0b0 }),
);
sparkle.frustumCulled = false;
flora.add(sparkle);
let spL = [];

// ---------- cập nhật theo vị trí capy ----------
let lx = 1e9,
  lz = 1e9,
  dirty = true;
export const floraDirty = () => (dirty = true);
const YM = new Float32Array(16);
/** Chỉ gửi lên card đồ họa phần ma trận vừa ghi (n bản đầu). */
function push(m, n) {
  if (!n) return;
  const a = m.instanceMatrix;
  a.clearUpdateRanges();
  a.addUpdateRange(0, n * 16);
  a.needsUpdate = true;
}
/** Nhìn từ trên cao (cưỡi chim): cây xa vẽ tới chừng 400 m, bù lại bớt cây chi tiết. k từ 0 (dưới đất) tới 1. */
let reach = 0;
export function setReach(k) {
  if (abs(k - reach) < 0.12 && (k > 0.02 || !reach)) return;
  reach = k < 0.02 ? 0 : k;
  dirty = true;
}
export function updateFlora(px, pz, t) {
  const rk = [1 - reach * 0.75, 1 + reach * 1.8];
  const mv = hypot(px - lx, pz - lz);
  if (mv > 5 || dirty) {
    dirty = false;
    lx = px;
    lz = pz;
    for (const L of LAYERS) {
      const c = new Int32Array(L.T.length);
      let ns = 0;
      for (let i = 0; i < L.n; i++) {
        const dx = L.pos[i * 2] - px,
          dz = L.pos[i * 2 + 1] - pz,
          d2 = dx * dx + dz * dz;
        let src = null;
        if (L.cuttable) {
          const id = L.ids[i];
          // đang chặt, đang đào dở: bản sao riêng vẽ thay
          if (held.has(id) || away.has(id)) continue;
          // đã chặt: còn gốc (vẽ ở gần), vài ngày sau có cây non mọc lên từ gốc
          if (cut.has(id)) {
            if (bare.has(id) || dug.has(id)) continue;
            const y = young.get(id) || 0;
            src = L.M.subarray(i * 16, i * 16 + 16);
            if (L.S && d2 < RN2 && y < TALL && !sown.has(id)) {
              for (const m of L.S) m.instanceMatrix.array.set(src, ns * 16);
              ns++;
            }
            if (!y) continue;
            src = (YM.set(src), shrink(YM, y));
          }
        } else if (floorAt && d2 < 1e4 && floorAt(L.pos[i * 2], L.pos[i * 2 + 1], 0.25)) continue;
        for (let k = 0; k < L.T.length; k++)
          if (d2 < L.T[k].r2 * (L.T.length < 2 ? 1 : rk[k ? 1 : 0])) {
            src ||= L.M.subarray(i * 16, i * 16 + 16);
            for (const m of L.T[k].meshes) m.instanceMatrix.array.set(src, c[k] * 16);
            c[k]++;
            break;
          }
      }
      L.T.forEach((tt, k) =>
        tt.meshes.forEach((m) => {
          m.count = c[k];
          if (!L.o.own) m.visible = c[k] > 0;
          push(m, c[k]);
        }),
      );
      if (L.S)
        for (const m of L.S) {
          m.count = ns;
          m.visible = ns > 0;
          push(m, ns);
        }
    }
    rebuildFlowers(px, pz);
    grassDirty = true;
    spL = forage.filter((f) => f.on && hypot(f.x - px, f.z - pz) < 32).slice(0, SPN);
  }
  if (grassDirty) {
    grassDirty = false;
    rebuildGrass(px, pz);
  }
  for (let i = 0; i < SPN; i++) {
    const f = spL[i];
    if (f && f.on) {
      spP[i * 3] = f.x + sin(t * 1.3 + i) * 0.25;
      spP[i * 3 + 1] = f.y + 0.55 + sin(t * 2.1 + i * 2) * 0.15;
      spP[i * 3 + 2] = f.z + cos(t * 1.1 + i) * 0.25;
    } else spP[i * 3 + 1] = -999;
  }
  spG.attributes.position.needsUpdate = true;
  sparkle.material.size = 0.26 + sin(t * 4) * 0.08;
}
/** Điểm ngẫu nhiên trên cạn thuộc vùng b, dùng để thả thú hoang. */
export function spots(b, n, seed) {
  const r = rng(seed),
    L = [];
  for (let k = 0; k < (b > 9 ? 20000 : 6000) && L.length < n; k++) {
    const E0 = (b > 9 ? EDGE : EDGE0) - 10,
      x = (r() * 2 - 1) * E0,
      z = (r() * 2 - 1) * E0,
      h = H(x, z);
    if (biomeAt(x, z) == b && h > WL + 0.3 && slopeAt(x, z) < 0.7 && homeOK(x, z)) L.push([x, z]);
  }
  return L;
}
export { RIVER };
