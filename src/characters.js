// Capy, trâu Mộng, gà, vịt. Thân nặn bằng blob() nên liền khối, phủ lông bằng fur().
import {
  T3,
  V,
  PI,
  sin,
  cos,
  max,
  abs,
  part,
  sph,
  cyl,
  cone,
  cap,
  torus,
  box,
  blob,
  limbTube,
  warp,
  grp,
  CLS,
  C,
  bake,
} from './kit.js';
import { mk, fur, vm } from './materials.js';
import { TIERS } from './data.js';

const eye = (x, y, z, s = 1) => {
  const o = x > 0 ? 1 : -1;
  return [
    part(sph(0.052 * s), '#23160f', [x, y, z], [0, o * 0.7, 0], [1, 1.08, 0.7]),
    part(sph(0.0095 * s, 10, 8), '#ffffff', [x + o * 0.012 * s, y + 0.024 * s, z + 0.032 * s]),
    part(sph(0.006 * s, 8, 6), '#ffffff', [x + o * 0.03 * s, y - 0.016 * s, z + 0.024 * s]),
  ];
};
const pivot = (x, y, z, ...o) => {
  const g = new T3.Group();
  g.position.set(x, y, z);
  g.add(...o);
  return g;
};
const lathe = (p, n = 48) =>
  new T3.LatheGeometry(
    p.map(([r, y]) => new T3.Vector2(r, y)),
    n,
  );
const add = (g, L) => (g.add(mk(L)), g);

export function capy() {
  const F = '#b07a48',
    D = '#7d5030',
    Y = '#d0a06c',
    I = '#2f5583',
    G = '#e9c987',
    RD = '#e2502e';
  const root = new T3.Group(),
    body = new T3.Group();
  root.add(body);
  // áo chàm có nếp gấp
  const coat = warp(
    lathe(
      [
        [0.02, 0.3],
        [0.3, 0.3],
        [0.375, 0.285],
        [0.39, 0.31],
        [0.365, 0.4],
        [0.345, 0.52],
        [0.335, 0.64],
        [0.3, 0.76],
        [0.23, 0.86],
        [0.17, 0.92],
        [0.02, 0.93],
      ],
      72,
    ),
    (v) => {
      const a = Math.atan2(v.z, v.x),
        k = max(0, 0.62 - v.y) * 1.9;
      const f = 1 + (sin(a * 9 + 1) * 0.045 + sin(a * 5) * 0.035) * k + sin(v.y * 38 + a * 2) * 0.008;
      v.x *= f;
      v.z *= f * 0.93;
    },
  );
  const tor = [
    part(coat, I, undefined, undefined, undefined, CLS.cloth),
    part(
      warp(torus(0.375, 0.022, 10, 72), (v) => {
        const a = Math.atan2(v.y, v.x),
          f = 1 + (sin(-a * 9 + 1) * 0.045 + sin(-a * 5) * 0.035) * 0.6;
        v.x *= f;
        v.y *= f * 0.93;
      }),
      G,
      [0, 0.31, 0],
      [PI / 2, 0, 0],
    ),
    part(box(0.012, 0.5, 0.012), '#1f3d63', [0.02, 0.57, 0.325], [-0.06, 0, 0], undefined, 3),
  ];
  for (let i = 0; i < 4; i++)
    tor.push(
      part(cap(0.013, 0.07), G, [0.02, 0.43 + i * 0.105, 0.34 - i * 0.012], [0, 0, PI / 2]),
      part(sph(0.02), '#f6bd3a', [0.05, 0.43 + i * 0.105, 0.35 - i * 0.012]),
    );
  // khăn rằn quấn cổ
  tor.push(
    part(
      warp(torus(0.205, 0.078, 14, 48), (v) => {
        const a = Math.atan2(v.y, v.x);
        v.z += sin(a * 3) * 0.018;
        const n = 1 + sin(a * 7 + v.z * 40) * 0.025;
        v.x *= n;
        v.y *= n;
      }),
      RD,
      [0, 0.9, 0.02],
      [PI / 2, 0, 0],
    ),
    part(sph(0.075), RD, [0.12, 0.85, 0.24], [0, 0, 0], [1, 0.85, 0.8], 3),
  );
  for (const [x, r, l] of [
    [0.16, 0.16, 0.3],
    [0.08, -0.1, 0.24],
  ])
    for (let i = 0; i < 6; i++)
      tor.push(
        part(
          box(0.125, l / 6 + 0.004, 0.022),
          i % 2 ? '#fff0d0' : RD,
          [x + r * i * 0.045, 0.79 - (i * l) / 6, 0.33 + sin(i * 0.9) * 0.008],
          [-0.12, 0, r],
        ),
      );
  body.add(mk(tor), pivot(0, 0.44, -0.36, fur(blob([[[0, 0, 0], [0.075, 0.07, 0.07], D]], { res: 14 }), 0.05, 60)));
  // đầu capybara: sọ dài, mõm vuông
  const head = new T3.Group();
  head.position.y = 0.93;
  head.add(
    fur(
      blob(
        [
          [[0, 0.27, -0.06], [0.27, 0.25, 0.29], F],
          [[0, 0.23, 0.18], [0.205, 0.19, 0.25], F],
          [[0, 0.215, 0.35], [0.175, 0.165, 0.13], Y],
          [[0.12, 0.17, 0.2], [0.13, 0.12, 0.18], Y],
          [[-0.12, 0.17, 0.2], [0.13, 0.12, 0.18], Y],
          [[0, 0.07, 0.2], [0.12, 0.06, 0.18], Y],
          [[0, 0.06, -0.05], [0.2, 0.16, 0.2], F],
          [[0, 0.4, 0.06], [0.16, 0.08, 0.22], D],
        ],
        {
          k: 0.1,
          res: 46,
          post: (c, x, y, z) => {
            const e = Math.hypot((abs(x) - 0.2) * 1.2, y - 0.315, (z - 0.17) * 0.9);
            c.lerp(C('#5a3620'), max(0, 1 - e / 0.1) * 0.75);
          },
        },
      ),
      0.046,
      74,
      0.2,
    ),
  );
  const face = [
    part(sph(0.1), '#4a2c1d', [0, 0.277, 0.472], [-0.25, 0, 0], [1.18, 0.72, 0.5], 7),
    part(sph(0.026), '#1c0f0a', [0.052, 0.272, 0.518], [0, 0.3, 0.5], [1, 0.62, 0.5]),
    part(sph(0.026), '#1c0f0a', [-0.052, 0.272, 0.518], [0, -0.3, -0.5], [1, 0.62, 0.5]),
    part(
      limbTube(
        [
          [0, 0.215, 0.492],
          [0, 0.175, 0.5],
          [0, 0.15, 0.488],
        ],
        0.008,
        0.006,
      ),
      '#3b2115',
    ),
    ...[1, -1].map((s) =>
      part(
        limbTube(
          [
            [0, 0.15, 0.488],
            [s * 0.05, 0.128, 0.478],
            [s * 0.105, 0.145, 0.432],
          ],
          0.0075,
          0.004,
        ),
        '#3b2115',
      ),
    ),
    ...eye(0.196, 0.325, 0.222, 1.55),
    ...eye(-0.196, 0.325, 0.222, 1.55),
  ];
  for (const s of [1, -1])
    for (let i = 0; i < 4; i++)
      face.push(
        part(
          limbTube(
            [
              [s * 0.13, 0.2 - i * 0.018, 0.43],
              [s * 0.24, 0.205 - i * 0.03, 0.45],
              [s * 0.33, 0.17 - i * 0.04, 0.42],
            ],
            0.0028,
            0.0008,
            6,
            4,
          ),
          '#e9dcc6',
        ),
      );
  add(head, face);
  for (const s of [1, -1])
    head.add(
      pivot(
        s * 0.225,
        0.43,
        -0.07,
        fur(
          blob(
            [
              [[0, 0, 0], [0.075, 0.085, 0.045], D],
              [[0, 0, 0.03], [0.045, 0.05, 0.02], '#b77a5c'],
            ],
            { k: 0.02, res: 18 },
          ),
          0.026,
          80,
        ),
      ),
    );
  // nón lá: vân lá toả tròn, vành tre, quai lụa
  const hat = [
    part(cone(0.64, 0.4, 64, 10), '#efd08c', [0, 0.71, -0.04], [-0.07, 0, 0]),
    part(cone(0.625, 0.36, 48, 1, true), '#b98a48', [0, 0.69, -0.04], [-0.07, 0, 0], [-1, 1, 1]),
  ];
  for (let i = 1; i < 12; i++) {
    const r = (i / 12) * 0.64;
    hat.push(
      part(
        torus(r, 0.0042, 5, 56),
        '#cfa35c',
        [0, 0.912 - (r / 0.64) * 0.4 + 0.002, -0.054 + (r / 0.64) * 0.028],
        [PI / 2 - 0.07, 0, 0],
      ),
    );
  }
  hat.push(
    part(torus(0.64, 0.014, 8, 64), '#b98a48', [0, 0.512, -0.026], [PI / 2 - 0.07, 0, 0]),
    part(sph(0.022), '#b98a48', [0, 0.915, -0.054]),
  );
  for (const s of [1, -1])
    hat.push(
      part(
        limbTube(
          [
            [s * 0.33, 0.6, 0.02],
            [s * 0.285, 0.3, 0.06],
            [s * 0.17, 0.05, 0.12],
            [0, -0.005, 0.15],
          ],
          0.011,
          0.011,
          14,
          6,
        ),
        '#c43d63',
        undefined,
        undefined,
        undefined,
        3,
      ),
    );
  add(head, hat);
  const sleeve = (s) =>
    warp(new T3.CylinderGeometry(0.1, 0.125, 0.27, 24, 10), (v) => {
      const k = 1 + sin(v.y * 60 + v.x * 9) * 0.035;
      v.x *= k;
      v.z *= k;
    });
  const paw = (w) =>
    fur(
      blob(
        [[[0, 0, 0], [0.08, 0.085, 0.075], F], ...[-1, 0, 1].map((i) => [[i * 0.04, -0.065, 0.035], [0.026, 0.04, 0.028], D])],
        { k: 0.03, res: 22 },
      ),
      0.02,
      90,
    );
  const arm = (s) => {
    const g = pivot(
        s * 0.3,
        0.79,
        0,
        mk([
          part(sph(0.115), I, [0, -0.02, 0]),
          part(sleeve(s), I, [s * 0.055, -0.15, 0], [0, 0, s * 0.3], undefined, 3),
          part(torus(0.122, 0.018, 8, 28), G, [s * 0.095, -0.275, 0], [PI / 2, s * 0.3, 0]),
        ]),
      ),
      p = paw();
    p.position.set(s * 0.115, -0.345, 0.01);
    g.add(p);
    return g;
  };
  const leg = (s) => {
    const g = pivot(
        s * 0.15,
        0.37,
        0,
        mk([
          part(
            warp(new T3.CylinderGeometry(0.125, 0.14, 0.26, 24, 8), (v) => {
              const k = 1 + sin(v.y * 50 + v.z * 8) * 0.03;
              v.x *= k;
              v.z *= k;
            }),
            '#263d5e',
            [0, -0.13, 0],
            undefined,
            undefined,
            3,
          ),
        ]),
      ),
      f = fur(
        blob(
          [
            [[0, 0, 0], [0.1, 0.065, 0.135], D],
            ...[-1, 0, 1].map((i) => [[i * 0.055, -0.02, 0.12], [0.034, 0.034, 0.045], '#4b2d1a']),
          ],
          { k: 0.04, res: 22 },
        ),
        0.02,
        90,
      );
    f.position.set(0, -0.305, 0.045);
    g.add(f);
    return g;
  };
  const aL = arm(-1),
    aR = arm(1),
    lL = leg(-1),
    lR = leg(1);
  body.add(head, aL, aR, lL, lR);
  const hold = new T3.Group();
  hold.position.set(0.12, -0.35, 0.06);
  aR.add(hold);
  toolSet(hold);
  return { root, body, head, aL, aR, lL, lR, hold };
}

/** Gắn các dụng cụ cầm tay (cuốc, rìu, cuốc chim, cần câu, bình tưới) vào nhóm hold; chỉ hiện cái đang chọn. */
export function toolSet(hold) {
  for (const k of Object.keys(TOOLG)) {
    const m = mk(TOOLG[k](), vm);
    m.name = k;
    hold.add(m);
  }
}
/** Đổi dụng cụ trong nhóm hold theo bậc { hoe, can, axe, pick, rod } (TIERS trong data.js). Hình đã dựng thì dùng lại. */
const tierG = {};
export function toolTiers(hold, T) {
  for (const m of hold.children) {
    const t = T[m.name];
    if (t == null || m.userData.t === t) continue;
    m.userData.t = t;
    m.geometry = tierG[m.name + t] ||= bake(TOOLG[m.name](TIERS[t], t));
  }
}
const TOOLG = Object.fromEntries(['hoe', 'can', 'axe', 'pick', 'rod'].map((k) => [k, (t, n) => toolParts(t, n)[k]]));
/** Hình các dụng cụ; tier bỏ trống là đồ sắt của dân làng. */
function toolParts(tier, lv) {
  const H = part(
      limbTube(
        [
          [0, -0.3, 0.06],
          [0.006, 0.1, 0.066],
          [-0.004, 0.45, 0.058],
          [0, 0.76, 0.06],
        ],
        0.026,
        0.021,
        14,
        10,
      ),
      lv == 5 ? '#f2ead8' : lv == 4 ? '#8a3f2a' : '#b5763f',
    ),
    S = tier ? tier.c[0] : '#aebecb',
    S2 = tier ? tier.c[1] : '#e5eef4',
    K = tier ? tier.c[2] : '#6b7681',
    MC = tier ? (lv ? CLS.gloss : CLS.wood) : undefined, // loại vật liệu phần lưỡi
    // đồ quý có khâu, núm cán và viên đá
    deco = (y) =>
      lv >= 3
        ? [part(cyl(0.034, 0.034, 0.03, 12), S, [0, 0.3, 0.062], undefined, undefined, 8), part(cyl(0.034, 0.034, 0.03, 12), S, [0, -0.1, 0.064], undefined, undefined, 8), part(sph(0.036, 12, 10), S2, [0, -0.31, 0.06], undefined, undefined, 8), part(new T3.OctahedronGeometry(0.036), lv == 3 ? '#2f6fd8' : lv == 4 ? '#c81e3c' : '#eafdff', [0, y, 0.105], undefined, undefined, 8)]
        : [];
  const tl = {
    hoe: [
      H,
      part(cyl(0.036, 0.036, 0.09), K, [0, 0.72, 0.06], undefined, undefined, 8),
      part(box(0.21, 0.02, 0.26, 0.008), S, [0, 0.69, 0.2], [0.35, 0, 0], undefined, MC),
      part(box(0.21, 0.012, 0.05, 0.005), S2, [0, 0.643, 0.325], [0.35, 0, 0], undefined, MC),
      ...deco(0.72),
    ],
    axe: [
      H,
      part(box(0.05, 0.11, 0.12, 0.012), K, [0, 0.67, 0.07], undefined, undefined, 8),
      part(
        warp(box(0.035, 0.2, 0.17, 0.008), (v) => {
          const k = (v.z + 0.085) / 0.17;
          v.y *= 0.55 + k * 0.75;
          v.x *= 1 - k * 0.75;
        }),
        S,
        [0, 0.67, 0.2],
        undefined,
        undefined,
        MC,
      ),
      part(box(0.008, 0.25, 0.02, 0.003), S2, [0, 0.67, 0.288], undefined, undefined, MC),
      ...deco(0.67),
    ],
    pick: [
      H,
      part(cyl(0.036, 0.036, 0.09), K, [0, 0.7, 0.06], undefined, undefined, 8),
      part(
        limbTube(
          [
            [0, 0.62, -0.2],
            [0, 0.71, -0.02],
            [0, 0.73, 0.1],
            [0, 0.66, 0.3],
          ],
          0.03,
          0.012,
          12,
          8,
        ),
        S,
        undefined,
        undefined,
        undefined,
        MC,
      ),
      part(cone(0.016, 0.09, 8), S2, [0, 0.6, -0.235], [-2.6, 0, 0], undefined, MC),
      part(cone(0.014, 0.09, 8), S2, [0, 0.645, 0.33], [2.1, 0, 0], undefined, MC),
      ...deco(0.7),
    ],
    rod: [
      part(
        limbTube(
          [
            [0, -0.25, 0.06],
            [0, 0.4, 0.12],
            [0, 1.1, 0.35],
            [0, 1.6, 0.7],
          ],
          0.024,
          0.008,
          16,
          6,
        ),
        lv ? S : '#9a6235',
        undefined,
        undefined,
        undefined,
        lv ? MC : undefined,
      ),
      part(cyl(0.05, 0.05, 0.06, 12), tier ? K : '#5e3820', [0.05, 0.05, 0.1], [0, 0, PI / 2]),
    ],
    can: [
      part(
        lathe(
          [
            [0.01, -0.16],
            [0.15, -0.16],
            [0.16, -0.14],
            [0.15, 0.02],
            [0.14, 0.12],
            [0.12, 0.15],
            [0.1, 0.15],
          ],
          32,
        ),
        tier ? S : '#5fb0d6',
        [0, -0.12, 0.1],
      ),
      part(torus(0.152, 0.009), tier ? K : '#3f86ad', [0, -0.2, 0.1], [PI / 2, 0, 0]),
      part(torus(0.148, 0.009), tier ? K : '#3f86ad', [0, -0.08, 0.1], [PI / 2, 0, 0]),
      part(torus(0.12, 0.014, 8, 24, PI), tier ? K : '#3f86ad', [0, 0.02, 0.1]),
      part(
        limbTube(
          [
            [0, -0.2, 0.22],
            [0, -0.14, 0.34],
            [0, 0.0, 0.43],
            [0, 0.08, 0.5],
          ],
          0.034,
          0.02,
          12,
          12,
        ),
        tier ? S : '#5fb0d6',
      ),
      part(cone(0.065, 0.07, 20), '#f6bd3a', [0, 0.105, 0.525], [-2.4, 0, 0]),
    ],
  };
  return tl;
}

// Lưng trâu ở chỗ ngồi cao 1,69 m, đáy thân capy cách gốc 0,16 m: người cưỡi đặt gốc cao hơn trâu 1,55 m.
// Dùng chung cho capy của mình (main.js) và capy của bạn chơi cùng (mates.js).
export const RIDEY = 1.55;
export function buffalo() {
  const B = '#776d6c',
    D = '#5a5152',
    L = '#a39792',
    root = new T3.Group(),
    head = new T3.Group();
  const top = fur(
    blob(
      [
        [[0, 1.02, -0.15], [0.53, 0.5, 0.82], B],
        [[0, 1.12, 0.45], [0.45, 0.47, 0.45], B],
        [[0, 1.02, -0.72], [0.46, 0.45, 0.38], B],
        [[0, 0.82, -0.1], [0.46, 0.4, 0.7], L],
        [[0, 1.2, 0.8], [0.27, 0.3, 0.32], B],
        [[0, 1.42, 0.2], [0.14, 0.16, 0.5], D],
        ...[1, -1].flatMap((s) => [
          [[s * 0.3, 0.85, 0.55], [0.18, 0.34, 0.2], B],
          [[s * 0.3, 0.87, -0.72], [0.2, 0.36, 0.25], B],
        ]),
      ],
      { k: 0.2, res: 48 },
    ),
    0.034,
    46,
  );
  const tack = [
    part(
      limbTube(
        [
          [0, 1.15, -1.08],
          [0, 0.95, -1.2],
          [0.03, 0.65, -1.17],
          [0.05, 0.42, -1.12],
        ],
        0.04,
        0.018,
      ),
      D,
    ),
    part(sph(0.065), '#1f1b1f', [0.05, 0.36, -1.11], undefined, [0.8, 1.9, 0.8], 5),
  ];
  // thổ cẩm trên lưng
  const cloth = (r, col, y0) =>
    part(new T3.SphereGeometry(r, 40, 18, 0, PI * 2, 0, y0), col, [0, 1.02, -0.12], [0, 0, 0], [0.575, 0.56, 0.5], 3);
  tack.push(
    cloth(1, '#e2502e', 1.15),
    part(
      torus(1, 0.028, 8, 60),
      '#e9c987',
      [0, 1.02 + 0.56 * cos(1.15), -0.12],
      [PI / 2, 0, 0],
      [0.575 * sin(1.15) * 1.01, 0.5 * sin(1.15) * 1.01, 1],
    ),
    part(
      torus(1, 0.02, 8, 60),
      '#2f5583',
      [0, 1.02 + 0.565 * cos(0.95), -0.12],
      [PI / 2, 0, 0],
      [0.578 * sin(0.95), 0.505 * sin(0.95), 1],
    ),
  );
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * PI * 2;
    tack.push(
      part(cap(0.012, 0.07, 3, 6), i % 2 ? '#e9c987' : '#e2502e', [
        cos(a) * 0.575 * sin(1.15) * 1.03,
        1.18,
        -0.12 + sin(a) * 0.5 * sin(1.15) * 1.03,
      ]),
    );
  }
  tack.push(
    part(torus(0.31, 0.022, 8, 36), '#8a5530', [0, 1.14, 0.88], [0.4, 0, 0]),
    part(cyl(0.05, 0.075, 0.12), '#f6bd3a', [0, 0.83, 1.02]),
    part(sph(0.025), '#5e3820', [0, 0.76, 1.02]),
  );
  head.position.set(0, 1.24, 1.0);
  head.add(
    fur(
      blob(
        [
          [[0, 0.02, 0.02], [0.25, 0.26, 0.27], B],
          [[0, -0.1, 0.26], [0.18, 0.19, 0.28], B],
          [[0, -0.2, 0.46], [0.175, 0.14, 0.13], L],
          [[0, 0.2, 0.0], [0.2, 0.1, 0.15], D],
          [[0.12, -0.05, 0.1], [0.14, 0.16, 0.16], B],
          [[-0.12, -0.05, 0.1], [0.14, 0.16, 0.16], B],
        ],
        { k: 0.1, res: 40 },
      ),
      0.026,
      60,
      0.3,
    ),
  );
  const hp = [
    part(sph(0.125), '#2b2529', [0, -0.165, 0.555], [-0.3, 0, 0], [1.15, 0.7, 0.4], 7),
    ...[1, -1].map((s) => part(sph(0.028), '#0f0b0d', [s * 0.07, -0.16, 0.6], [0, s * 0.3, s * 0.6], [1.1, 0.65, 0.5])),
    ...eye(0.205, 0.05, 0.2, 1.35),
    ...eye(-0.205, 0.05, 0.2, 1.35),
    part(
      limbTube(
        [
          [0.1, -0.275, 0.54],
          [0, -0.29, 0.565],
          [-0.1, -0.275, 0.54],
        ],
        0.008,
        0.008,
      ),
      '#1f1b1f',
    ),
  ];
  for (const s of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * 2.15;
      pts.push([s * (0.16 + sin(a) * 0.44), 0.2 + (1 - cos(a)) * 0.24, -0.05 - i * 0.032]);
    }
    hp.push(part(limbTube(pts, 0.085, 0.012, 34, 16), '#8d7d68', undefined, undefined, undefined, 1));
    for (let i = 1; i < 5; i++) {
      const p = pts[i];
      hp.push(part(torus(0.083 - i * 0.0085, 0.008, 6, 18), '#6e604f', p, [0, PI / 2, 0], [1, 1, 1], 1));
    }
    const e = fur(
      blob(
        [
          [[0, 0, 0], [0.15, 0.065, 0.045], D],
          [[s * 0.02, 0, 0.03], [0.1, 0.04, 0.02], '#8c6f6a'],
        ],
        { k: 0.02, res: 22 },
      ),
      0.04,
      55,
    );
    e.position.set(s * 0.33, 0.05, -0.06);
    e.rotation.z = -s * 0.35;
    head.add(e);
  }
  add(head, hp);
  const legs = [
    [0.29, 0.56],
    [-0.29, 0.56],
    [0.29, -0.72],
    [-0.29, -0.72],
  ].map(([x, z]) =>
    pivot(
      x,
      0.68,
      z,
      fur(
        blob(
          [
            [[0, -0.05, 0], [0.145, 0.25, 0.16], B],
            [[0, -0.28, 0.01], [0.092, 0.2, 0.1], B],
            [[0, -0.46, 0.01], [0.1, 0.1, 0.105], D],
          ],
          { k: 0.08, res: 26 },
        ),
        0.024,
        55,
      ),
      mk([part(cyl(0.1, 0.125, 0.12), '#1f1b1f', [0, -0.61, 0.02])]),
    ),
  );
  root.add(top, mk(tack), head, ...legs);
  root.scale.setScalar(1.05);
  return { root, head, legs };
}

export function hen(c) {
  const d = c === '#fff4e0' ? '#d8c19a' : '#6e3417',
    c2 = c === '#fff4e0' ? '#f3e6cc' : '#a55a28',
    root = new T3.Group(),
    head = new T3.Group();
  root.add(
    fur(
      blob(
        [
          [[0, 0.31, -0.01], [0.17, 0.17, 0.22], c2],
          [[0, 0.36, 0.13], [0.11, 0.15, 0.1], c2],
          [[0.145, 0.33, -0.04], [0.045, 0.11, 0.17], d],
          [[-0.145, 0.33, -0.04], [0.045, 0.11, 0.17], d],
          [[0, 0.43, -0.2], [0.07, 0.12, 0.08], d, 0.6],
          [[0, 0.52, -0.26], [0.045, 0.12, 0.05], d, 0.5],
        ],
        { k: 0.07, res: 34 },
      ),
      0.032,
      42,
    ),
  );
  const L = [];
  for (let i = -2; i < 3; i++)
    L.push(
      part(
        limbTube(
          [
            [i * 0.015, 0.45, -0.2],
            [i * 0.035, 0.6, -0.3],
            [i * 0.05, 0.64, -0.4],
            [i * 0.06, 0.58, -0.47],
          ],
          0.028,
          0.008,
          10,
          6,
        ),
        i % 2 ? d : '#3b4a45',
        undefined,
        undefined,
        undefined,
        4,
      ),
    );
  for (const s of [1, -1]) {
    L.push(part(cyl(0.011, 0.013, 0.17, 8), '#e39a2c', [s * 0.07, 0.085, 0.02]));
    for (const a of [-0.6, 0, 0.6, PI])
      L.push(
        part(
          limbTube(
            [
              [0, 0.012, 0],
              [sin(a) * 0.04, 0.016, cos(a) * 0.04],
              [sin(a) * 0.075, 0.004, cos(a) * 0.075],
            ],
            0.009,
            0.004,
            5,
            6,
          ),
          '#e39a2c',
          [s * 0.07, 0, 0.02],
        ),
      );
  }
  root.add(mk(L));
  head.position.set(0, 0.48, 0.17);
  head.add(
    fur(
      blob(
        [
          [[0, 0.1, 0.01], [0.085, 0.09, 0.09], c2],
          [[0, 0, -0.02], [0.085, 0.12, 0.08], c2],
        ],
        { k: 0.06, res: 24 },
      ),
      0.022,
      60,
    ),
    mk([
      part(cone(0.03, 0.085, 10), '#f0a02c', [0, 0.095, 0.125], [PI / 2 + 0.1, 0, 0]),
      ...[-1, 0, 1, 2].map((i) =>
        part(sph(0.032, 12, 10), '#cf2f25', [0, 0.215 - abs(i) * 0.012, 0.03 - i * 0.034], undefined, [0.45, 1.25, 0.8], 7),
      ),
      part(sph(0.026, 12, 10), '#cf2f25', [0.02, 0.025, 0.1], undefined, [0.6, 1.4, 0.6], 7),
      part(sph(0.026, 12, 10), '#cf2f25', [-0.02, 0.025, 0.1], undefined, [0.6, 1.4, 0.6], 7),
      ...eye(0.078, 0.125, 0.055, 0.42),
      ...eye(-0.078, 0.125, 0.055, 0.42),
    ]),
  );
  root.add(head);
  return { root, head, legs: [] };
}
export function duck(baby) {
  const c = baby ? '#f0cf6a' : '#f4ead6',
    d = baby ? '#d9ac45' : '#d6c5a5';
  const g = grp(
    fur(
      blob(
        [
          [[0, 0.06, 0], [0.17, 0.12, 0.27], c],
          [[0, 0.16, -0.27], [0.06, 0.06, 0.1], d, -0.5],
          [[0.13, 0.1, -0.03], [0.05, 0.08, 0.18], d],
          [[-0.13, 0.1, -0.03], [0.05, 0.08, 0.18], d],
          [[0, 0.2, 0.18], [0.065, 0.13, 0.065], c],
          [[0, 0.34, 0.21], [0.092, 0.09, 0.1], c],
        ],
        { k: 0.07, res: 36 },
      ),
      0.022,
      60,
    ),
    mk([
      part(sph(0.055), '#e8892a', [0, 0.315, 0.325], [0.1, 0, 0], [0.85, 0.3, 1.25], 7),
      ...eye(0.07, 0.37, 0.265, 0.42),
      ...eye(-0.07, 0.37, 0.265, 0.42),
    ]),
  );
  g.scale.setScalar(baby ? 0.6 : 1);
  return g;
}

/** Thỏ rừng: thân tròn, tai dài, đuôi bông. Mặt hướng +z. */
export function rabbit(c = '#c8a27a') {
  const B2 = '#f3ebdd',
    root = new T3.Group(),
    head = new T3.Group();
  root.add(
    fur(
      blob(
        [
          [[0, 0.19, -0.04], [0.15, 0.14, 0.2], c],
          [[0, 0.17, -0.14], [0.16, 0.14, 0.14], c],
          [[0, 0.13, 0.05], [0.1, 0.09, 0.11], B2],
          [[0.1, 0.1, -0.14], [0.06, 0.08, 0.11], c],
          [[-0.1, 0.1, -0.14], [0.06, 0.08, 0.11], c],
          [[0, 0.22, -0.31], [0.06, 0.06, 0.05], '#fffaf2'],
        ],
        { k: 0.07, res: 30 },
      ),
      0.03,
      50,
    ),
    mk([
      part(cap(0.025, 0.06, 4, 8), c, [0.06, 0.04, 0.12], [0.3, 0, 0]),
      part(cap(0.025, 0.06, 4, 8), c, [-0.06, 0.04, 0.12], [0.3, 0, 0]),
      part(cap(0.035, 0.1, 4, 8), c, [0.1, 0.03, -0.12], [PI / 2, 0, 0]),
      part(cap(0.035, 0.1, 4, 8), c, [-0.1, 0.03, -0.12], [PI / 2, 0, 0]),
    ]),
  );
  head.position.set(0, 0.3, 0.13);
  head.add(
    fur(
      blob(
        [
          [[0, 0, 0], [0.1, 0.095, 0.11], c],
          [[0, -0.035, 0.07], [0.065, 0.055, 0.06], B2],
        ],
        { k: 0.05, res: 24 },
      ),
      0.024,
      60,
    ),
    mk([
      ...eye(0.075, 0.03, 0.068, 0.42),
      ...eye(-0.075, 0.03, 0.068, 0.42),
      part(sph(0.018, 8, 6), '#e88a9a', [0, -0.01, 0.135]),
      ...[1, -1].flatMap((s) => [
        part(cap(0.036, 0.17, 4, 10), c, [s * 0.045, 0.17, -0.03], [-0.25, 0, -s * 0.18], [1, 1, 0.5]),
        part(cap(0.022, 0.13, 4, 10), '#e8b0b0', [s * 0.045, 0.17, -0.012], [-0.25, 0, -s * 0.18], [1, 1, 0.3]),
      ]),
    ]),
  );
  root.add(head);
  return { root, head, legs: [] };
}

/** Hươu sao: chân dài có khớp hông để bước, hươu đực có gạc. Mặt hướng +z. */
export function deer(antler, C1 = '#b4723f', spots = 1) {
  const
    BL = '#efdcc0',
    D = '#5e3a22',
    root = new T3.Group(),
    head = new T3.Group();
  root.add(
    fur(
      blob(
        [
          [[0, 0.95, 0], [0.24, 0.24, 0.5], C1],
          [[0, 0.83, 0], [0.18, 0.12, 0.42], BL],
          [[0, 1.17, 0.45], [0.11, 0.25, 0.12], C1, -0.55],
          [[0, 1.08, -0.5], [0.08, 0.09, 0.06], '#fffaf2'],
        ],
        { k: 0.12, res: 40, post: (c, x, y, z) => (spots && y > 1.02 && abs(Math.sin(x * 40) * Math.sin(z * 30)) > 0.85 ? c.lerp(C('#f4e7d0'), 0.7) : c) },
      ),
      0.02,
      55,
    ),
  );
  const legs = [];
  for (const [x, z] of [
    [0.13, 0.36],
    [-0.13, 0.36],
    [0.13, -0.36],
    [-0.13, -0.36],
  ]) {
    const g = pivot(
      x,
      0.9,
      z,
      mk([
        part(
          limbTube(
            [
              [0, 0, 0],
              [0, -0.35, z < 0 ? -0.05 : 0.02],
              [0, -0.62, 0],
              [0, -0.84, 0.02],
            ],
            0.06,
            0.03,
            10,
            8,
          ),
          C1,
        ),
        part(cyl(0.034, 0.03, 0.07, 8), '#2b211b', [0, -0.86, 0.02]),
      ]),
    );
    legs.push(g);
    root.add(g);
  }
  head.position.set(0, 1.42, 0.6);
  const H2 = [
    ...eye(0.085, 0.04, 0.06, 0.55),
    ...eye(-0.085, 0.04, 0.06, 0.55),
    part(sph(0.035, 10, 8), '#23160f', [0, -0.02, 0.27]),
    ...[1, -1].map((s) => part(sph(0.08, 12, 8), C1, [s * 0.14, 0.12, -0.05], [0, 0, s * 0.9], [1.6, 0.45, 0.8])),
  ];
  if (antler)
    for (const s of [1, -1]) {
      const A = '#d9c4a0';
      H2.push(
        part(
          limbTube(
            [
              [s * 0.05, 0.1, -0.02],
              [s * 0.12, 0.3, -0.05],
              [s * 0.16, 0.5, 0.02],
              [s * 0.13, 0.62, 0.1],
            ],
            0.025,
            0.012,
            10,
            6,
          ),
          A,
        ),
        part(
          limbTube(
            [
              [s * 0.13, 0.3, -0.05],
              [s * 0.2, 0.4, 0.06],
              [s * 0.22, 0.46, 0.12],
            ],
            0.016,
            0.008,
            6,
            5,
          ),
          A,
        ),
      );
    }
  head.add(
    fur(
      blob(
        [
          [[0, 0.02, 0], [0.1, 0.11, 0.14], C1],
          [[0, -0.02, 0.16], [0.065, 0.065, 0.1], C1],
          [[0, -0.06, 0.12], [0.06, 0.04, 0.1], BL],
        ],
        { k: 0.06, res: 26 },
      ),
      0.018,
      60,
    ),
    mk(H2),
  );
  root.add(head);
  return { root, head, legs };
}
