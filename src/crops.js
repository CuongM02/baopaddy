// Hình dáng cây trồng theo 4 giai đoạn (0 hạt, 1 mầm, 2 lớn, 3 chín) và vật cản trên đất.
import {
  T3,
  PI,
  sin,
  cos,
  abs,
  max,
  sqrt,
  rng,
  part,
  bake,
  sph,
  cyl,
  cone,
  cap,
  box,
  torus,
  limbTube,
  leafBlade,
  warp,
  rock,
} from './kit.js';

const LB = [leafBlade(0.5, 0.2, 0.3), leafBlade(0.5, 0.3, 0.2), leafBlade(0.7, 0.05, 0.75, 7)];
const leaf = (c, x, y, z, ry, tilt, s = 1, w = 0) => part(LB[w], c, [x, y, z], [tilt, ry, 0, 'YXZ'], [s, s, s], 7);
const pumpkin = warp(new T3.SphereGeometry(0.3, 60, 28), (v) => {
  const a = Math.atan2(v.z, v.x),
    h = sqrt(v.x * v.x + v.z * v.z) / 0.3,
    k = 1 - 0.16 * Math.pow(abs(cos(a * 4.5)), 6) * h;
  v.x *= k;
  v.z *= k;
  v.y = v.y * 0.78 - 0.07 * Math.exp(-h * h * 9) * Math.sign(v.y);
});
const bun = warp(new T3.SphereGeometry(0.2, 64, 32), (v) => {
  const a = Math.atan2(v.z, v.x),
    t = max(0, v.y / 0.2),
    h = sqrt(v.x * v.x + v.z * v.z) / 0.2;
  const k = 1 - 0.13 * t * Math.pow(max(0, 0.5 + 0.5 * cos(a * 11 + t * 5)), 1.5) * (h > 0.12 ? 1 : 0.2);
  v.x *= k * 1.1;
  v.z *= k * 1.1;
  v.y = v.y < 0 ? v.y * 0.62 : v.y * 0.9 + 0.035 * Math.exp(-h * h * 22);
});
const lampG = warp(new T3.SphereGeometry(0.2, 40, 40), (v) => {
  const a = Math.atan2(v.z, v.x),
    k = 1 - 0.045 * Math.pow(abs(cos(a * 7)), 8);
  v.x *= k;
  v.z *= k;
  v.y *= 0.84;
});
/** Đèn lồng lụa: khung nan, nắp và tua. */
export const lantern = (x, y, z, s = 1) => {
  const G = '#f6bd3a',
    L = [
      part(lampG, '#d8321f', [x, y, z], [0, 0, 0], [s, s, s], 3),
      part(cyl(0.1 * s, 0.115 * s, 0.045 * s), G, [x, y + 0.172 * s, z]),
      part(cyl(0.115 * s, 0.1 * s, 0.045 * s), G, [x, y - 0.172 * s, z]),
      part(sph(0.028 * s, 12, 8), G, [x, y - 0.23 * s, z]),
      part(torus(0.03 * s, 0.006 * s, 6, 16), G, [x, y + 0.22 * s, z]),
    ];
  for (let i = 0; i < 7; i++)
    L.push(
      part(
        cyl(0.004 * s, 0.006 * s, 0.17 * s, 4),
        '#d8321f',
        [x + cos(i * 0.9) * 0.014 * s, y - 0.335 * s, z + sin(i * 0.9) * 0.014 * s],
        [sin(i) * 0.06, 0, cos(i) * 0.06],
        undefined,
        3,
      ),
    );
  return L;
};
const cache = {};
export function cropGeo(k, st) {
  const id = k + st;
  if (cache[id]) return cache[id];
  const L = [],
    Gw = [],
    r = rng(k.charCodeAt(0) * 9 + st),
    q = (a, b) => a + r() * (b - a);
  if (st === 0)
    for (let i = 0; i < 5; i++) {
      const x = q(-0.35, 0.35),
        z = q(-0.35, 0.35);
      L.push(part(rock(0.06, i, 1), '#7a4526', [x, 0.09, z]));
      if (i < 4) L.push(leaf('#89c657', x, 0.1, z, q(0, 6), -0.9, 0.22), leaf('#89c657', x, 0.1, z, q(0, 6), -0.9, 0.2));
    }
  else if (k === 'lua') {
    const n = [0, 16, 26, 34][st],
      h = [0, 0.4, 0.72, 0.95][st],
      ripe = st === 3,
      gr = ripe ? '#c9a03f' : '#86b843';
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        d = 0.08 + 0.45 * sqrt(i / n),
        x = cos(a) * d,
        z = sin(a) * d,
        hh = h * q(0.8, 1.12),
        b = a + q(-0.8, 0.8),
        l = ripe ? 0.17 : 0.06;
      const tip = [x + cos(b) * l, hh, z + sin(b) * l],
        end = [x + cos(b) * l * 2.2, hh - 0.1, z + sin(b) * l * 2.2];
      L.push(
        part(
          limbTube(
            [
              [x, 0, z],
              [x + cos(b) * l * 0.25, hh * 0.6, z + sin(b) * l * 0.25],
              tip,
              ripe ? end : [tip[0], tip[1] + 0.06, tip[2]],
            ],
            0.011,
            0.005,
            8,
            5,
          ),
          gr,
          undefined,
          undefined,
          undefined,
          7,
        ),
      );
      if (i % 2) L.push(part(LB[2], gr, [x, hh * q(0.2, 0.5), z], [-1.0, -b + PI / 2, 0, 'YXZ'], [0.6, 0.6, 0.6 * h], 7));
      if (ripe)
        for (let j = 0; j < 9; j++) {
          const t = j / 8,
            px = tip[0] + (end[0] - tip[0]) * t * 1.15,
            py = hh + 0.015 - t * t * 0.13,
            pz = tip[2] + (end[2] - tip[2]) * t * 1.15;
          L.push(
            part(
              sph(0.024, 7, 5),
              j % 2 ? '#e9bd55' : '#d79f35',
              [px + (j % 2 ? 0.016 : -0.016), py, pz + (j % 3) * 0.008],
              [q(-0.5, 0.5), b, 0.5],
              [0.8, 1.6, 0.8],
              4,
            ),
          );
        }
    }
  } else if (k === 'bi') {
    const n = [0, 5, 11, 15][st];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        d = 0.12 + i * 0.026,
        x = cos(a) * d,
        z = sin(a) * d,
        h = q(0.14, 0.3);
      L.push(
        part(
          limbTube(
            [
              [x * 0.5, 0, z * 0.5],
              [x * 0.8, h * 0.8, z * 0.8],
              [x, h, z],
            ],
            0.013,
            0.009,
            5,
            5,
          ),
          '#6f9a42',
        ),
      );
      for (const w of [-0.7, 0, 0.7]) L.push(leaf(i % 2 ? '#5f9e3d' : '#74b548', x, h, z, PI / 2 - a + w, -0.1, 0.55, 1));
    }
    if (st > 0)
      L.push(
        part(
          limbTube(
            [
              [-0.4, 0.06, 0.2],
              [0, 0.1, -0.05],
              [0.3, 0.06, -0.3],
              [0.5, 0.05, -0.1],
            ],
            0.02,
            0.01,
            14,
            6,
          ),
          '#5c8a3a',
        ),
      );
    if (st === 2)
      for (let i = 0; i < 5; i++)
        L.push(part(leafBlade(0.16, 0.1, -0.1), '#f5b52c', [0.2, 0.3, 0.1], [-0.6, i * 1.257, 0, 'YXZ']));
    if (st === 3)
      for (const [x, y, z, s, t] of [
        [0, 0.26, 0, 1.12, 0.1],
        [0.42, 0.17, 0.26, 0.62, -0.25],
        [-0.36, 0.15, 0.3, 0.5, 0.3],
      ])
        L.push(
          part(pumpkin, s > 1 ? '#e0741a' : '#e8892a', [x, y, z], [t, s * 9, t * 0.6], [s, s, s], 7),
          part(
            limbTube(
              [
                [0, 0.19, 0],
                [0.01, 0.27, 0.01],
                [0.05, 0.33, 0.02],
                [0.1, 0.34, 0],
              ],
              0.042,
              0.022,
              8,
              7,
            ),
            '#7b7a42',
            [x, y, z],
            [0, s * 5, 0],
            [s, s, s],
            5,
          ),
        );
  } else if (k === 'bao') {
    const h = [0, 0.32, 0.62, 0.8][st];
    L.push(
      part(
        limbTube(
          [
            [0, 0, 0],
            [0.03, h * 0.5, 0.02],
            [0, h, 0],
          ],
          0.04,
          0.026,
          8,
          9,
        ),
        '#6f9a42',
      ),
    );
    for (let i = 0; i < 4 + st * 3; i++) {
      const a = i * 2.1;
      L.push(
        leaf(i % 2 ? '#6bae49' : '#5f9e3d', cos(a) * 0.04, h * (0.15 + 0.055 * i), sin(a) * 0.04, PI / 2 - a, -0.45, 0.95, 1),
      );
    }
    if (st > 1) {
      const bn = (x, y, z, s) => {
        if (x || z)
          L.push(
            part(
              limbTube(
                [
                  [0, y - 0.15, 0],
                  [x * 0.6, y - 0.17, z * 0.6],
                  [x, y - 0.1 * s, z],
                ],
                0.018,
                0.013,
                6,
                6,
              ),
              '#6f9a42',
            ),
          );
        L.push(
          part(bun, '#f6ead4', [x, y, z], [x * 0.5, s * 7, -z * 0.5], [s, s, s], 0),
          part(sph(0.018 * s, 10, 8), '#d8402a', [x, y + 0.212 * s, z]),
        );
        for (let i = 0; i < 6; i++)
          L.push(part(leafBlade(0.2, 0.09, -0.12), '#74b548', [x, y - 0.12 * s, z], [0.25, i * 1.047, 0, 'YXZ'], [s, s, s], 7));
      };
      if (st === 2) bn(0, h + 0.1, 0, 0.55);
      else {
        bn(0, h + 0.16, 0, 1.25);
        bn(0.37, 0.55, 0.12, 0.92);
        bn(-0.3, 0.62, 0.22, 0.95);
        bn(-0.06, 0.5, -0.38, 0.86);
      }
    }
  } else {
    const h = [0, 0.42, 0.92, 1.3][st];
    L.push(
      part(
        limbTube(
          [
            [0, 0, 0],
            [0.04, h * 0.4, 0],
            [-0.02, h * 0.75, 0.02],
            [0, h, 0],
          ],
          0.036,
          0.016,
          12,
          8,
        ),
        '#5a8a4c',
      ),
    );
    for (let i = 0; i < 4 + st * 3; i++) {
      const a = i * 2.4;
      L.push(leaf(i % 2 ? '#4f9a5c' : '#5a8a4c', cos(a) * 0.03, 0.08 + (i * h) / 14, sin(a) * 0.03, PI / 2 - a, -0.5, 0.9));
    }
    if (st > 1)
      for (const [a, o] of st === 2
        ? [[0, 0]]
        : [
            [0, 0],
            [2.1, 1],
            [4.2, 1],
          ]) {
        const x = o ? cos(a) * 0.34 : 0.12,
          z = o ? sin(a) * 0.34 : 0,
          y = o ? h - 0.28 : h - 0.05;
        L.push(
          part(
            limbTube(
              [
                [0, h - 0.2, 0],
                [x * 0.5, h + (o ? 0.03 : 0.16), z * 0.5],
                [x * 0.95, h + (o ? 0 : 0.15), z * 0.95],
                [x, y + (st === 2 ? 0.14 : 0.24), z],
              ],
              0.014,
              0.007,
              9,
              6,
            ),
            '#5a8a4c',
          ),
        );
        Gw.push(...lantern(x, y, z, st === 2 ? 0.6 : 1));
      }
  }
  return (cache[id] = [bake(L), Gw.length ? bake(Gw) : null]);
}
export const soilG = [
  ['#7a4526', '#6b3a1f'],
  ['#4a2817', '#3e2012'],
].map(([a, b]) => {
  const T = 1.3,
    g = warp(new T3.BoxGeometry(T - 0.04, 0.2, T - 0.04, 34, 1, 34), (v) => {
      if (v.y > 0) {
        const e = max(abs(v.x), abs(v.z)) / (T / 2 - 0.02);
        v.y = 0.07 + 0.065 * cos(v.x * PI * 2 * 2.4) + 0.05 * (sin(v.x * 31 + v.z * 23) * sin(v.z * 37 - v.x * 11)) * 0.5;
        v.y *= 1 - Math.pow(e, 8) * 0.8;
      }
    });
  const L = [part(g, b)],
    r = rng(4);
  for (let i = 0; i < 26; i++)
    L.push(part(rock(0.02 + r() * 0.035, i, 1), a, [(r() - 0.5) * 1.1, 0.07 + r() * 0.03, (r() - 0.5) * 1.1]));
  return bake(L);
});
const wood = '#8a5530';
export const debris = {
  rock: [
    part(rock(0.5, 1, 4), '#8f8b86', [0, 0.16, 0]),
    part(rock(0.27, 4), '#a9a49b', [0.46, 0.08, 0.25]),
    part(rock(0.17, 7), '#7d7974', [-0.44, 0.06, 0.3]),
    part(rock(0.1, 9, 2), '#a9a49b', [0.1, 0.04, 0.56]),
  ],
  log: [
    part(
      warp(new T3.CylinderGeometry(0.21, 0.24, 1.2, 28, 10), (v) => {
        const a = Math.atan2(v.z, v.x),
          k = 1 + 0.05 * sin(a * 5 + v.y * 2) + 0.03 * sin(a * 11);
        v.x *= k;
        v.z *= k;
      }),
      '#69402d',
      [0, 0.22, 0],
      [0, 0.5, PI / 2],
    ),
    part(cyl(0.19, 0.19, 1.215, 24), '#e0b075', [0, 0.22, 0], [0, 0.5, PI / 2]),
    part(
      limbTube(
        [
          [0.1, 0.35, 0.05],
          [0.16, 0.5, 0.1],
          [0.2, 0.62, 0.1],
        ],
        0.07,
        0.045,
      ),
      '#69402d',
    ),
    ...[
      [-0.3, 0.44, 0.1, 1],
      [-0.16, 0.45, 0.14, 0.7],
      [-0.42, 0.42, 0.22, 0.6],
    ].flatMap(([x, y, z, s]) => [
      part(cyl(0.02 * s, 0.03 * s, 0.1 * s), '#f3e6cc', [x, y + 0.03, z]),
      part(new T3.SphereGeometry(0.085 * s, 20, 10, 0, 7, 0, 1.6), '#cf3a25', [x, y + 0.07 * s, z], undefined, [1, 0.75, 1]),
      part(sph(0.014 * s, 6, 5), '#fff6e6', [x + 0.03 * s, y + 0.125 * s, z + 0.02 * s]),
    ]),
  ],
  weed: Array.from({ length: 18 }, (_, i) =>
    leaf(
      i % 2 ? '#7fae3f' : '#5f9e3d',
      cos(i * 2.4) * 0.06,
      0.03,
      sin(i * 2.4) * 0.06,
      PI / 2 - i * 2.4,
      -0.35 - (i / 18) * 0.9,
      1.1 + (i % 3) * 0.15,
      i % 3 ? 0 : 1,
    ),
  ),
};
for (const k in debris) debris[k] = bake(debris[k]);
export const pathG = bake(
  [
    [-0.33, -0.33, 0.56, 0.54],
    [0.3, -0.28, 0.6, 0.62],
    [-0.28, 0.31, 0.64, 0.6],
    [0.35, 0.36, 0.5, 0.5],
    [0.02, 0.03, 0.2, 0.2],
    [0.6, 0.06, 0.16, 0.2],
  ].map(([x, z, a, b], i) =>
    part(
      warp(new T3.CylinderGeometry(0.5, 0.55, 0.12, 28, 1), (v) => {
        const t = Math.atan2(v.z, v.x),
          k = 0.93 + 0.1 * sin(t * 3 + i * 2) + 0.05 * sin(t * 7 + i);
        v.x *= k;
        v.z *= k;
      }),
      ['#b5afa3', '#a39d92', '#c3bdb0', '#aaa59b'][i % 4],
      [x, 0.035, z],
      [0, i * 1.1, 0],
      [a, 1, b],
    ),
  ),
);
export { wood };
