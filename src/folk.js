// Nhân vật chibi (người chơi và dân làng), thú cưng, thú nuôi, quạ và các công trình xây được.
// Mọi nhân vật dựng từ cùng một hàm chibi(look) nên đổi loài, nón, áo, màu chỉ là đổi tham số.
import { T3, PI, sin, cos, max, abs, sqrt, floor, part, sph, cyl, cone, torus, box, blob, rock, noise3, limbTube, warp, grp, CLS } from './kit.js';
import { mk, fur, glow } from './materials.js';
import { FABRIC } from './data.js';
import { toolSet } from './characters.js';
import { armSet, giapOn } from './arms.js';
import { HY, HR, zs, onFace, SKIN, HAIRC, HAIRS, HAIR0, humanHead } from './hair.js';

const pivot = (x, y, z, ...o) => {
  const g = new T3.Group();
  g.position.set(x, y, z);
  if (o.length) g.add(...o);
  return g;
};
const lathe = (p, n = 40) =>
  new T3.LatheGeometry(
    p.map(([r, y]) => new T3.Vector2(r, y)),
    n,
  );
const half = (r) => new T3.SphereGeometry(r, 28, 12, 0, PI * 2, 0, PI / 2);
const C3 = CLS.cloth;

export { SKIN, HAIRC, HAIRS };

/* Loài: màu lông chính f, màu sáng l (mõm, bụng), màu đậm d (tai, đốm), kiểu tai, mõm, đuôi.
   Người: da lấy từ SKIN theo look.sk, không lông, có tóc, mặc quần, đi giày. */
export const SPECIES = {
  nguoi: { n: 'Người', f: SKIN[0], l: SKIN[0], d: '#6b4030', ear: '', snout: '', tail: '', human: 1 },
  capy: { n: 'Capy', f: '#b07a48', l: '#d6a46e', d: '#7d5030', ear: 'tiny', snout: 'capy', tail: '' },
  meo: { n: 'Mèo', f: '#f0a25a', l: '#fff1dc', d: '#c46e2e', ear: 'cat', snout: 'small', tail: 'long' },
  cao: { n: 'Cáo', f: '#e0743a', l: '#fff3e4', d: '#4a2a1c', ear: 'fox', snout: 'fox', tail: 'brush' },
  gau: { n: 'Gấu', f: '#9a6640', l: '#e0b890', d: '#6a4028', ear: 'round', snout: 'bear', tail: 'nub' },
  tho: { n: 'Thỏ', f: '#f4ece2', l: '#ffffff', d: '#f3b6c0', ear: 'long', snout: 'small', tail: 'puff' },
  panda: { n: 'Gấu trúc', f: '#f6f3ee', l: '#ffffff', d: '#2a2a2e', ear: 'round', snout: 'bear', tail: 'nub', patch: 1 },
  cho: { n: 'Chó', f: '#d9a066', l: '#fff4e2', d: '#8a5a34', ear: 'flop', snout: 'dog', tail: 'curl' },
  cuu: { n: 'Cừu', f: '#f2e2cc', l: '#fffaf0', d: '#6b4a3a', ear: 'flop', snout: 'small', tail: 'puff', wool: 1 },
};
export const LOOK0 = { sp: 'nguoi', hat: 'nonla', top: 'baba', acc: 'trong', c1: 0, c2: 1, c3: 2, hair: HAIR0, hc: 0, sk: 0 };

// dz, fz: độ lún và độ dẹt của mắt (mặt người nhẵn, không có lông che nên mắt lún sâu và dẹt hơn)
function eyes(L, s = 1, dz = 0.004, fz = 0.42) {
  for (const o of [1, -1]) {
    const x = o * 0.135 * s,
      y = 0.315,
      p = onFace(x, y, dz),
      e = 0.082 * fz - 0.0024; // mặt trước của tròng mắt, tính từ tâm
    L.push(
      part(sph(0.082, 20, 14), '#23160f', p, [0, o * 0.38, 0], [0.8, 1.1, fz]),
      part(sph(0.028, 10, 8), '#ffffff', [p[0] - o * 0.022, p[1] + 0.036, p[2] + e], undefined, [1, 1, fz / 0.42]),
      part(sph(0.013, 8, 6), '#ffffff', [p[0] + o * 0.024, p[1] - 0.032, p[2] + e - 0.002], undefined, [1, 1, fz / 0.42]),
      part(sph(0.058, 14, 10), '#f39aa6', onFace(o * 0.215, 0.205, 0.012), [0, o * 0.62, 0], [1, 0.62, 0.3]),
    );
  }
}
function snout(sp, prims, L) {
  const { l, d } = sp;
  if (sp.snout == 'capy') {
    prims.push([[0, 0.21, 0.19], [0.21, 0.15, 0.17], l]);
    L.push(part(sph(0.07, 16, 10), '#4a2c1d', [0, 0.25, 0.355], [-0.3, 0, 0], [1.2, 0.65, 0.5]));
  } else if (sp.snout == 'fox') {
    prims.push([[0, 0.19, 0.25], [0.11, 0.085, 0.14], l], [[0.19, 0.17, 0.12], [0.12, 0.1, 0.1], l], [[-0.19, 0.17, 0.12], [0.12, 0.1, 0.1], l]);
    L.push(part(sph(0.032, 12, 8), '#23160f', [0, 0.215, 0.39]));
  } else {
    const r = sp.snout == 'small' ? [0.1, 0.07, 0.08] : sp.snout == 'dog' ? [0.13, 0.1, 0.12] : [0.13, 0.1, 0.1];
    prims.push([[0, 0.19, 0.25], r, l]);
    const nz = 0.25 + r[2] * 0.95;
    L.push(part(sph(sp.snout == 'small' ? 0.022 : 0.034, 12, 8), sp.snout == 'small' ? '#e2718a' : '#23160f', [0, 0.215, nz], undefined, [1.2, 0.85, 0.8]));
  }
  // miệng chữ w, đặt trên mặt trước của mõm vừa thêm
  const [c, r] = prims[1],
    my = c[1] - r[1] * 0.45,
    mz = c[2] + r[2] * sqrt(max(0, 1 - ((my - c[1]) / r[1]) ** 2)) + 0.014;
  for (const o of [1, -1])
    L.push(
      part(
        limbTube(
          [
            [0, my + 0.012, mz],
            [o * 0.022, my - 0.004, mz - 0.004],
            [o * 0.046, my + 0.008, mz - 0.014],
          ],
          0.006,
          0.005,
          6,
          5,
        ),
        '#3b2115',
      ),
    );
  void d;
}
function ears(sp, L) {
  const { f, d, l } = sp;
  for (const o of [1, -1]) {
    if (sp.ear == 'tiny') L.push(part(sph(0.065, 14, 10), d, [o * 0.235, 0.53, -0.05], [0, 0, 0], [1, 1, 0.6]));
    else if (sp.ear == 'round')
      L.push(part(sph(0.095, 16, 12), d, [o * 0.24, 0.55, -0.03], [0, 0, -o * 0.3], [1, 1, 0.55]), part(sph(0.055, 12, 8), sp.patch ? d : l, [o * 0.24, 0.545, 0.012], [0, 0, 0], [1, 1, 0.3]));
    else if (sp.ear == 'cat' || sp.ear == 'fox') {
      const big = sp.ear == 'fox' ? 1.25 : 1;
      L.push(
        part(cone(0.09 * big, 0.17 * big, 12), f, [o * 0.2, 0.6 + 0.02 * big, -0.02], [0, 0, -o * 0.38]),
        part(cone(0.05 * big, 0.11 * big, 10), sp.ear == 'fox' ? d : '#f3b6c0', [o * 0.2 + o * 0.004, 0.595, 0.03], [0.12, 0, -o * 0.38]),
      );
    } else if (sp.ear == 'long')
      L.push(
        part(sph(0.065, 16, 12), f, [o * 0.12, 0.8, -0.04], [0, 0, -o * 0.16], [1, 3.1, 0.55]),
        part(sph(0.04, 12, 8), d, [o * 0.12, 0.79, -0.012], [0, 0, -o * 0.16], [1, 3, 0.3]),
      );
    else if (sp.ear == 'flop') L.push(part(sph(0.085, 14, 10), d, [o * 0.31, 0.37, 0], [0, 0, o * 0.45], [0.62, 1.45, 0.42]));
  }
}
function tailGeo(sp) {
  const { f, l, d } = sp;
  if (sp.tail == 'long')
    return [
      part(
        limbTube(
          [
            [0, 0, 0],
            [0, 0.05, -0.15],
            [0.05, 0.22, -0.25],
            [0.02, 0.38, -0.2],
          ],
          0.045,
          0.035,
          12,
          8,
        ),
        f,
      ),
    ];
  if (sp.tail == 'brush') return [part(sph(0.12, 16, 12), f, [0, 0.1, -0.17], [0.7, 0, 0], [0.8, 1.7, 0.8]), part(sph(0.07, 12, 8), l, [0, 0.3, -0.25], [0.7, 0, 0], [0.8, 1.2, 0.8])];
  if (sp.tail == 'puff') return [part(sph(0.08, 14, 10), l, [0, 0.03, -0.05])];
  if (sp.tail == 'nub') return [part(sph(0.055, 12, 8), sp.patch ? d : f, [0, 0.02, -0.04])];
  if (sp.tail == 'curl') return [part(torus(0.07, 0.035, 8, 20, PI * 1.5), f, [0, 0.1, -0.08], [0, PI / 2, 0.4])];
  return [];
}

/* Thân áo theo kiểu. Trả về danh sách part. */
const BODY = [
  [0.02, 0.16],
  [0.2, 0.17],
  [0.255, 0.24],
  [0.265, 0.33],
  [0.245, 0.44],
  [0.2, 0.53],
  [0.14, 0.6],
  [0.02, 0.62],
];
const scaleP = (P, k, y0 = 0, y1 = 9) => P.filter((p) => p[1] >= y0 && p[1] <= y1).map(([r, y]) => [r * k, y]);
function topParts(look, sp) {
  const c1 = FABRIC[look.c1] || FABRIC[0],
    c2 = FABRIC[look.c2] || FABRIC[1],
    L = [],
    folds = (g, k) =>
      warp(g, (v) => {
        const a = Math.atan2(v.z, v.x),
          q = max(0, 0.4 - v.y) * k;
        const s = 1 + sin(a * 8) * 0.03 * q + sin(a * 5 + 1) * 0.02 * q;
        v.x *= s;
        v.z *= s;
      });
  switch (look.top) {
    case 'yem':
      L.push(part(lathe(scaleP(BODY, 1.02)), c2, [0, 0, 0], undefined, undefined, C3));
      L.push(
        part(
          lathe([
            [0.02, 0.16],
            [0.215, 0.165],
            [0.272, 0.24],
            [0.284, 0.34],
            [0.02, 0.345],
          ]),
          c1,
          [0, 0, 0],
          undefined,
          undefined,
          C3,
        ),
      );
      L.push(part(box(0.3, 0.2, 0.05, 0.02), c1, [0, 0.41, 0.225], [-0.18, 0, 0], undefined, C3));
      L.push(part(box(0.11, 0.07, 0.02, 0.01), c2, [0, 0.4, 0.255], [-0.18, 0, 0], undefined, C3));
      for (const o of [1, -1])
        L.push(
          part(
            limbTube(
              [
                [o * 0.12, 0.48, 0.22],
                [o * 0.15, 0.6, 0.1],
                [o * 0.14, 0.58, -0.12],
                [o * 0.1, 0.36, -0.24],
              ],
              0.022,
              0.022,
              10,
              6,
            ),
            c1,
            undefined,
            undefined,
            undefined,
            C3,
          ),
          part(sph(0.022, 10, 8), '#f6bd3a', [o * 0.12, 0.49, 0.235]),
        );
      break;
    case 'aolen':
      L.push(part(lathe(scaleP(BODY, 1.05)), c1, [0, 0, 0], undefined, undefined, C3));
      for (const y of [0.3, 0.42]) L.push(part(torus(0.27 * (y < 0.4 ? 1.02 : 0.95), 0.025, 8, 40), c2, [0, y, 0], [PI / 2, 0, 0], undefined, C3));
      L.push(part(torus(0.15, 0.04, 8, 32), c2, [0, 0.585, 0], [PI / 2, 0, 0], undefined, C3), part(torus(0.215, 0.03, 8, 40), c2, [0, 0.185, 0], [PI / 2, 0, 0], undefined, C3));
      break;
    case 'vay':
      L.push(part(lathe(scaleP(BODY, 1.04)), c1, [0, 0, 0], undefined, undefined, C3));
      L.push(
        part(
          folds(
            lathe([
              [0.25, 0.38],
              [0.3, 0.3],
              [0.36, 0.17],
              [0.38, 0.1],
              [0.02, 0.1],
            ]),
            2.6,
          ),
          c1,
          [0, 0, 0],
          undefined,
          undefined,
          C3,
        ),
        part(torus(0.375, 0.028, 8, 48), c2, [0, 0.11, 0], [PI / 2, 0, 0], undefined, C3),
        part(torus(0.26, 0.025, 8, 40), c2, [0, 0.38, 0], [PI / 2, 0, 0], undefined, C3),
        part(sph(0.05, 12, 8), c2, [0, 0.38, 0.27], undefined, [1.6, 0.8, 0.6]),
      );
      break;
    case 'khoac':
      L.push(part(lathe(scaleP(BODY, 1.07)), c1, [0, 0, 0], undefined, undefined, C3));
      L.push(part(box(0.05, 0.4, 0.03, 0.01), c2, [0, 0.38, 0.27], [-0.1, 0, 0], undefined, C3));
      for (const o of [1, -1])
        L.push(
          part(box(0.1, 0.07, 0.02, 0.01), c2, [o * 0.13, 0.27, 0.255], [-0.05, o * 0.4, 0], undefined, C3),
          part(box(0.08, 0.17, 0.02, 0.01), c2, [o * 0.075, 0.54, 0.17], [-0.6, o * 0.4, o * 0.3], undefined, C3),
        );
      for (let i = 0; i < 3; i++) L.push(part(sph(0.018, 8, 6), '#f6bd3a', [0.035, 0.29 + i * 0.09, 0.285 - i * 0.005]));
      break;
    default: {
      // áo bà ba: cổ tròn, viền tà, hàng cúc chéo
      L.push(
        part(folds(lathe(scaleP(BODY, 1.06)), 1.5), c1, [0, 0, 0], undefined, undefined, C3),
        part(torus(0.15, 0.025, 8, 32), c2, [0, 0.59, 0], [PI / 2, 0, 0], undefined, C3),
        part(torus(0.215, 0.024, 8, 40), c2, [0, 0.18, 0], [PI / 2, 0, 0], undefined, C3),
      );
      for (let i = 0; i < 4; i++) L.push(part(sph(0.02, 8, 6), c2, [0.05 + i * 0.03, 0.27 + i * 0.08, 0.27 - i * 0.02]));
    }
  }
  void sp;
  return L;
}
function hatParts(look, human) {
  const c = FABRIC[look.c3] || FABRIC[2],
    c2 = FABRIC[look.c2] || FABRIC[1],
    L = [];
  switch (look.hat) {
    case 'nonla': {
      L.push(part(cone(0.56, 0.34, 48, 6), '#efd08c', [0, 0.73, -0.02], [-0.06, 0, 0]), part(cone(0.55, 0.31, 40, 1, true), '#b98a48', [0, 0.715, -0.02], [-0.06, 0, 0], [-1, 1, 1]));
      for (let i = 1; i < 9; i++) {
        const r = (i / 9) * 0.56;
        L.push(part(torus(r, 0.0038, 5, 44), '#cfa35c', [0, 0.9 - (r / 0.56) * 0.34 + 0.002, -0.03 + (r / 0.56) * 0.02], [PI / 2 - 0.06, 0, 0]));
      }
      L.push(part(torus(0.56, 0.012, 8, 56), '#b98a48', [0, 0.562, -0.01], [PI / 2 - 0.06, 0, 0]));
      for (const o of [1, -1])
        L.push(
          part(
            limbTube(
              // quai nón: thú có mõm thì vòng trước mõm; người thì vòng xuống dưới cằm, sát mang tai
              human
                ? [
                    [o * 0.3, 0.57, 0.02],
                    [o * 0.338, 0.36, 0.03],
                    [o * 0.27, 0.14, 0.09],
                    [o * 0.1, 0.045, 0.14],
                    [0, 0.035, 0.145],
                  ]
                : [
                    [o * 0.3, 0.57, 0.02],
                    [o * 0.32, 0.35, 0.1],
                    [o * 0.2, 0.13, 0.2],
                    [0, 0.1, 0.25],
                  ],
              0.009,
              0.009,
              12,
              5,
            ),
            human && HAIRS[look.hair]?.nam ? '#7a4a2e' : '#c43d63',
            undefined,
            undefined,
            undefined,
            C3,
          ),
        );
      break;
    }
    case 'rom':
      L.push(
        part(cyl(0.245, 0.275, 0.17, 28), '#e7b84c', [0, 0.66, -0.01], [-0.08, 0, 0]),
        part(cyl(0.52, 0.52, 0.025, 40), '#d9b04a', [0, 0.57, -0.01], [-0.08, 0, 0]),
        part(cyl(0.28, 0.28, 0.055, 28), c2, [0, 0.6, -0.01], [-0.08, 0, 0], undefined, C3),
        part(sph(0.045, 10, 8), c2, [0.27, 0.6, 0.06], undefined, [0.6, 1, 1.4]),
      );
      break;
    case 'mulen':
      L.push(
        part(half(0.35), c, [0, 0.36, -0.005], undefined, [1.02, 0.95, 1.02], C3),
        part(torus(0.335, 0.045, 10, 40), c, [0, 0.38, 0], [PI / 2, 0, 0], undefined, C3),
        part(sph(0.085, 14, 10), c2, [0, 0.72, -0.02], undefined, undefined, C3),
      );
      for (let i = 0; i < 12; i++) L.push(part(box(0.02, 0.07, 0.02, 0.005), c2, [sin(i * 0.52) * 0.345, 0.38, cos(i * 0.52) * 0.345], [0, i * 0.52, 0], undefined, C3));
      break;
    case 'no':
      for (const o of [1, -1]) L.push(part(sph(0.1, 14, 10), c, [0.16 + o * 0.1, 0.6, 0.06], [0, 0, o * 0.4], [1.2, 0.75, 0.45], C3));
      L.push(part(sph(0.05, 12, 8), c, [0.16, 0.6, 0.08], undefined, undefined, C3));
      break;
    case 'quai': {
      // nón quai thao: mặt nón phẳng rộng, thành nón cụp xuống, hai chùm tua dài hai bên
      const y = human ? 0.7 : 0.68;
      L.push(
        part(cyl(0.54, 0.54, 0.02, 48), '#efd08c', [0, y, -0.02], [-0.05, 0, 0]),
        part(new T3.CylinderGeometry(0.54, 0.555, 0.09, 48, 1, true), '#d6a659', [0, y - 0.045, -0.02], [-0.05, 0, 0]),
        part(new T3.CylinderGeometry(0.535, 0.55, 0.09, 48, 1, true), '#b98a48', [0, y - 0.045, -0.02], [-0.05, 0, 0], [-1, 1, 1]),
        part(cyl(0.2, 0.25, 0.14, 24), '#cfa35c', [0, y - 0.075, -0.02], [-0.05, 0, 0]),
        part(cyl(0.2, 0.2, 0.012, 30), c, [0, y + 0.012, -0.02], [-0.05, 0, 0], undefined, C3),
      );
      for (let i = 1; i < 7; i++) L.push(part(torus(i * 0.088, 0.0035, 5, 44), '#b98a48', [0, y + 0.011, -0.02], [PI / 2 - 0.05, 0, 0]));
      for (const o of [1, -1]) {
        L.push(part(cyl(0.02, 0.016, 0.06, 8), '#f6bd3a', [o * 0.46, y - 0.11, 0.02]));
        for (let i = 0; i < 7; i++) L.push(part(cyl(0.006, 0.009, 0.36, 5), i % 2 ? c : '#f6f1e4', [o * 0.46 + sin(i * 0.9) * 0.016, y - 0.31, 0.02 + cos(i * 0.9) * 0.016], [sin(i) * 0.05, 0, cos(i) * 0.05], undefined, C3));
      }
      break;
    }
    case 'vonghoa':
      L.push(part(torus(0.27, 0.025, 8, 40), '#6bae49', [0, 0.54, -0.02], [PI / 2 - 0.12, 0, 0]));
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698,
          col = ['#f07aa8', '#f6bd3a', '#ffffff'][i % 3],
          p = [sin(a) * 0.27, 0.55 + cos(a) * 0.03, cos(a) * 0.27 - 0.02];
        for (let j = 0; j < 5; j++) L.push(part(sph(0.028, 8, 6), col, [p[0] + sin(j * 1.26) * 0.032, p[1] + 0.02, p[2] + cos(j * 1.26) * 0.032]));
        L.push(part(sph(0.02, 8, 6), '#f6bd3a', [p[0], p[1] + 0.03, p[2]]));
      }
      break;
  }
  return L;
}
function accParts(look) {
  const c2 = FABRIC[look.c2] || FABRIC[1],
    L = [];
  if (look.acc == 'khan')
    L.push(
      part(
        warp(torus(0.16, 0.055, 12, 36), (v) => {
          const a = Math.atan2(v.y, v.x);
          v.z += sin(a * 3) * 0.012;
        }),
        c2,
        [0, 0.6, 0.01],
        [PI / 2, 0, 0],
        undefined,
        C3,
      ),
      part(box(0.09, 0.2, 0.03, 0.012), c2, [0.09, 0.48, 0.22], [-0.25, 0, 0.25], undefined, C3),
    );
  if (look.acc == 'tui')
    L.push(
      part(
        limbTube(
          [
            [-0.16, 0.56, 0.12],
            [0, 0.42, 0.27],
            [0.2, 0.24, 0.18],
          ],
          0.016,
          0.016,
          10,
          5,
        ),
        '#8a5530',
      ),
      part(box(0.16, 0.14, 0.07, 0.03), '#c98b50', [0.24, 0.22, 0.1], [0, -0.6, 0]),
      part(box(0.165, 0.06, 0.075, 0.02), '#8a5530', [0.24, 0.27, 0.1], [0, -0.6, 0]),
    );
  return L;
}

/**
 * Dựng một nhân vật chibi. look: { sp, hat, top, acc, c1, c2, c3 } (màu là chỉ số trong FABRIC).
 * Trả về các khóa root, body, head, aL, aR, lL, lR, hold, tail như capy cũ để step() dùng chung.
 */
export function chibi(look = LOOK0, opt = {}) {
  look = { ...LOOK0, ...look };
  const sp0 = SPECIES[look.sp] || SPECIES.capy,
    sp = sp0.human ? { ...sp0, f: SKIN[look.sk] || SKIN[0], l: SKIN[look.sk] || SKIN[0] } : sp0, // người: tay theo màu da
    root = new T3.Group(),
    body = new T3.Group();
  root.add(body);
  const c1 = FABRIC[look.c1] || FABRIC[0],
    gi = /^[-0-5]{4}$/.test(look.gi || '') ? look.gi : '----', // giáp đang mặc: mũ, áo, quần, giày (arms.js)
    helm = gi[0] != '-';
  // thân và áo
  body.add(mk([...topParts(look, sp), ...accParts(look)]));
  const tail = pivot(0, 0.24, -0.22);
  const tg = tailGeo(sp);
  if (tg.length) tail.add(mk(tg));
  body.add(tail);
  // đầu
  const head = pivot(0, 0.6, 0.01),
    prims = [[[0, HY, 0], HR, sp.f]],
    face = [];
  if (sp.human) humanHead(helm ? { ...look, hat: 'mulen' } : look, opt, head, face); // đội mũ giáp thì tóc ép xuống như đội mũ len
  else {
    snout(sp, prims, face);
    if (sp.wool)
      for (let i = 0; i < 7; i++)
        prims.push([[sin(i * 0.9) * 0.16, 0.55 + (i % 2) * 0.03, cos(i * 0.9) * 0.12 - 0.06], [0.13, 0.11, 0.13], sp.l]);
    const hg = blob(prims, {
      k: 0.08,
      res: opt.res || 38,
      post: sp.patch
        ? (c, x, y, z) => {
            // gấu trúc: mảng đen quanh mắt
            const e = Math.hypot((Math.abs(x) - 0.14) * 1.1, (y - 0.3) * 0.9, z - 0.25);
            if (e < 0.085 && z > 0.15) c.set(sp.d);
          }
        : undefined,
    });
    head.add(opt.flat ? mk([part(hg, null, [0, 0, 0], [0, 0, 0], [1, 1, 1], CLS.plain)]) : fur(hg, sp.wool ? 0.035 : 0.022, 90, 0.18));
  }
  if (sp.human) eyes(face, 1, -0.012, 0.3);
  else eyes(face);
  ears(sp, face);
  if (look.acc == 'kinh')
    for (const o of [1, -1])
      face.push(
        part(torus(0.075, 0.009, 6, 24), '#3b2115', onFace(o * 0.135, 0.31, 0.03), [0, o * 0.38, 0]),
        part(cyl(0.007, 0.007, 0.07, 5), '#3b2115', [o * 0.0, 0.33, zs(0, 0.33) + 0.03], [0, 0, PI / 2]),
      );
  const hat = helm ? [] : hatParts(look, sp.human);
  // mũ len của người đội cao hơn một chút cho khỏi che mắt (thú có tai nhô lên nên giữ nguyên)
  if (sp.human && look.hat == 'mulen') for (const h of hat) h.p = [h.p[0], h.p[1] + 0.05, h.p[2] - 0.015];
  face.push(...hat);
  head.add(mk(face));
  body.add(head);
  // tay chân ngắn
  const arm = (s) => {
    const g = pivot(s * 0.245, 0.5, 0);
    g.add(
      mk([
        look.top == 'vay' ? part(sph(0.08, 14, 10), c1, [s * 0.02, -0.03, 0], undefined, undefined, C3) : part(cyl(0.068, 0.072, 0.16, 16), c1, [s * 0.02, -0.07, 0], [0, 0, s * 0.18], undefined, C3),
        part(sph(0.072, 16, 12), sp.f, [s * 0.04, -0.19, 0.01]),
        part(sph(0.07, 16, 12), sp.human ? c1 : sp.f, [s * 0.0, 0, 0], undefined, [0.6, 0.6, 0.6], sp.human ? C3 : undefined),
      ]),
    );
    return g;
  };
  const leg = (s) =>
    pivot(
      s * 0.11,
      0.22,
      0,
      sp.human
        ? // người: ống quần vải sẫm, giày nâu tròn đế kem
          mk([
            part(cyl(0.078, 0.088, 0.16, 14), '#2f3445', [0, -0.08, 0], undefined, undefined, C3),
            part(sph(0.092, 16, 12), '#7a4a2e', [0, -0.17, 0.04], undefined, [1, 0.58, 1.3]),
            part(torus(0.08, 0.014, 6, 24), '#efe2c8', [0, -0.198, 0.04], [PI / 2, 0, 0], [1, 1.32, 1]),
          ])
        : mk([part(cyl(0.075, 0.085, 0.16, 14), sp.f, [0, -0.08, 0]), part(sph(0.095, 16, 12), sp.d, [0, -0.17, 0.035], undefined, [1, 0.55, 1.25])]),
    );
  const aL = arm(-1),
    aR = arm(1),
    lL = leg(-1),
    lR = leg(1);
  body.add(aL, aR, lL, lR);
  const hold = new T3.Group();
  hold.position.set(0.04, -0.2, 0.05);
  hold.scale.setScalar(0.72);
  aR.add(hold);
  if (!opt.noTools) {
    toolSet(hold);
    armSet(hold);
  }
  const av = { root, body, head, aL, aR, lL, lR, hold, tail, sp };
  giapOn(av, gi);
  return av;
}

/* ---------- thú bốn chân: thú cưng và thú nuôi ---------- */
const Q4 = {
  cho: { body: [0.2, 0.17, 0.28], hr: 0.2, legH: 0.16, ear: 'flop', tail: 'curl', snout: [0.09, 0.07, 0.08] },
  meo: { body: [0.18, 0.15, 0.27], hr: 0.19, legH: 0.15, ear: 'cat', tail: 'long', snout: [0.06, 0.045, 0.05] },
  bo: { body: [0.42, 0.36, 0.62], hr: 0.28, legH: 0.32, ear: 'side', tail: 'tuft', snout: [0.18, 0.12, 0.1], horn: 1, spots: 1 },
  cuu: { body: [0.36, 0.32, 0.46], hr: 0.2, legH: 0.24, ear: 'side', tail: 'puff', snout: [0.09, 0.07, 0.07], wool: 1 },
  lon: { body: [0.33, 0.28, 0.47], hr: 0.23, legH: 0.13, ear: 'flop', tail: 'curl', snout: [0.12, 0.1, 0.07], pig: 1 },
};
/** Thú bốn chân dễ thương. k: cho, meo, bo, cuu, lon. f/l/d: màu lông chính, sáng, đậm. */
export function quad(k, f, l = '#fff4e2', d = '#5e3a22') {
  const q = Q4[k],
    root = new T3.Group(),
    [bx, by, bz] = q.body,
    y0 = q.legH + by * 0.85;
  const bodyPrims = [[[0, y0, 0], q.body, q.wool ? '#fbf6ec' : f]];
  if (!q.wool) bodyPrims.push([[0, y0 - by * 0.35, bz * 0.3], [bx * 0.7, by * 0.55, bz * 0.5], l]);
  const bg = blob(bodyPrims, {
    k: 0.06,
    res: 30,
    post: q.spots
      ? (c, x, y, z) => {
          const n = sin(x * 9 + 1) * sin(z * 7) + sin(y * 8 + z * 5);
          if (n > 0.9) c.set(d);
        }
      : undefined,
  });
  root.add(fur(bg, q.wool ? 0.06 : 0.025, q.wool ? 40 : 90));
  // đầu to, nghiêng nhẹ lên trên
  const hr = q.hr,
    head = pivot(0, y0 + by * 0.55, bz * 0.85),
    hp = [[[0, hr * 0.3, hr * 0.2], [hr * 1.05, hr, hr * 0.95], q.wool ? '#6b4a3a' : f]];
  hp.push([[0, hr * 0.02, hr * 1.0], q.snout, k == 'bo' ? '#f2b6b0' : q.pig ? '#f3a2ad' : q.wool ? '#6b4a3a' : l]);
  head.add(fur(blob(hp, { k: 0.05, res: 28 }), 0.018, 90, 0.2));
  const F = [];
  for (const o of [1, -1]) {
    const ex = o * hr * 0.45,
      ey = hr * 0.42,
      ez = hr * 1.0;
    F.push(
      part(sph(hr * 0.2, 14, 10), '#23160f', [ex, ey, ez], [0, o * 0.4, 0], [0.85, 1.1, 0.45]),
      part(sph(hr * 0.07, 8, 6), '#ffffff', [ex - o * hr * 0.05, ey + hr * 0.08, ez + hr * 0.08]),
      part(sph(hr * 0.13, 10, 8), '#f3a0a8', [o * hr * 0.66, hr * 0.12, hr * 0.82], [0, o * 0.6, 0], [1, 0.6, 0.3]),
    );
    if (q.ear == 'flop') F.push(part(sph(hr * 0.35, 12, 8), d, [o * hr * 0.92, hr * 0.55, hr * 0.1], [0, 0, o * 0.5], [0.55, 1.35, 0.4]));
    if (q.ear == 'cat')
      F.push(part(cone(hr * 0.38, hr * 0.7, 10), f, [o * hr * 0.6, hr * 1.2, hr * 0.1], [0, 0, -o * 0.35]), part(cone(hr * 0.22, hr * 0.45, 8), '#f3b6c0', [o * hr * 0.6, hr * 1.17, hr * 0.22], [0.15, 0, -o * 0.35]));
    if (q.ear == 'side') F.push(part(sph(hr * 0.32, 12, 8), q.wool ? '#6b4a3a' : f, [o * hr * 1.12, hr * 0.5, hr * 0.1], [0, 0, o * 1.2], [0.5, 1.3, 0.35]));
    if (q.horn) F.push(part(cone(hr * 0.12, hr * 0.4, 8), '#efe0c0', [o * hr * 0.55, hr * 1.25, 0], [0, 0, -o * 0.4]));
  }
  if (q.wool) for (let i = 0; i < 5; i++) F.push(part(sph(hr * 0.42, 12, 8), '#fbf6ec', [sin(i * 1.3) * hr * 0.5, hr * 1.15, cos(i * 1.3) * hr * 0.35 - hr * 0.05]));
  const nz = hr * 1.0 + q.snout[2] * 0.9;
  if (q.pig) {
    // mũi lợn: đĩa tròn hồng đậm, hai lỗ mũi
    F.push(part(cyl(hr * 0.42, hr * 0.42, hr * 0.12, 18), '#e98a98', [0, hr * 0.02, nz - hr * 0.02], [PI / 2, 0, 0], [1, 1, 0.8]));
    for (const o of [1, -1]) F.push(part(sph(hr * 0.08, 8, 6), '#7a3a44', [o * hr * 0.15, hr * 0.02, nz + hr * 0.04], undefined, [1, 1.3, 0.5]));
  } else F.push(part(sph(hr * (k == 'bo' ? 0.08 : 0.13), 10, 8), k == 'meo' ? '#e2718a' : '#23160f', [0, hr * (k == 'bo' ? 0.02 : 0.1), nz]));
  if (k == 'bo') for (const o of [1, -1]) F.push(part(sph(hr * 0.06, 8, 6), '#8a4a4a', [o * hr * 0.12, hr * 0.02, nz + 0.005]));
  head.add(mk(F));
  root.add(head);
  // chân
  const legs = [];
  for (const [x, z] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const g = pivot(x * bx * 0.55, q.legH + 0.02, z * bz * 0.6);
    g.add(mk([part(cyl(0.045 + bx * 0.1, 0.05 + bx * 0.08, q.legH, 10), q.wool ? '#6b4a3a' : f, [0, -q.legH / 2, 0]), part(sph(0.05 + bx * 0.1, 10, 8), k == 'bo' ? '#3b2a22' : q.wool ? '#4a3228' : d, [0, -q.legH + 0.02, 0.01], undefined, [1, 0.6, 1.15])]));
    root.add(g);
    legs.push(g);
  }
  // đuôi
  const tail = pivot(0, y0 + by * 0.3, -bz * 0.95);
  const T = [];
  if (q.tail == 'curl') T.push(part(torus(0.07, 0.032, 8, 18, PI * 1.4), f, [0, 0.08, -0.03], [0, PI / 2, 0.3]));
  if (q.tail == 'long')
    T.push(
      part(
        limbTube(
          [
            [0, 0, 0],
            [0, 0.08, -0.12],
            [0, 0.25, -0.18],
            [0, 0.36, -0.1],
          ],
          0.04,
          0.03,
          12,
          8,
        ),
        f,
      ),
    );
  if (q.tail == 'tuft')
    T.push(
      part(
        limbTube(
          [
            [0, 0, 0],
            [0, -0.15, -0.06],
            [0, -0.35, -0.04],
          ],
          0.02,
          0.015,
          8,
          6,
        ),
        f,
      ),
      part(sph(0.05, 10, 8), d, [0, -0.38, -0.04], undefined, [1, 1.4, 1]),
    );
  if (q.tail == 'puff') T.push(part(sph(0.08, 10, 8), '#fbf6ec', [0, 0, -0.02]));
  if (T.length) tail.add(mk(T));
  root.add(tail);
  return { root, head, legs, tail };
}

/** Con quạ: thân đen, mỏ vàng, hai cánh vỗ được. */
export function crow() {
  const root = new T3.Group();
  root.add(
    mk([
      part(sph(0.13, 14, 10), '#2a2a33', [0, 0.14, 0], undefined, [0.85, 0.8, 1.25]),
      part(sph(0.09, 12, 8), '#2a2a33', [0, 0.25, 0.12]),
      part(cone(0.035, 0.11, 8), '#f6bd3a', [0, 0.24, 0.24], [PI / 2, 0, 0]),
      part(sph(0.02, 8, 6), '#ffffff', [0.05, 0.27, 0.17]),
      part(sph(0.02, 8, 6), '#ffffff', [-0.05, 0.27, 0.17]),
      part(box(0.1, 0.02, 0.16, 0.01), '#2a2a33', [0, 0.14, -0.2], [-0.3, 0, 0]),
      part(cyl(0.012, 0.012, 0.08, 5), '#f6bd3a', [0.04, 0.03, 0]),
      part(cyl(0.012, 0.012, 0.08, 5), '#f6bd3a', [-0.04, 0.03, 0]),
    ]),
  );
  const wing = (s) => {
    const g = pivot(s * 0.09, 0.18, 0);
    g.add(mk([part(sph(0.12, 10, 8), '#3a3a46', [s * 0.1, 0, -0.02], undefined, [1, 0.18, 0.6])]));
    root.add(g);
    return g;
  };
  return { root, wL: wing(-1), wR: wing(1) };
}

/* ---------- công trình ---------- */
const W = CLS.wood,
  ST = CLS.stone,
  SW = CLS.straw;
const prism = (r, len) => new T3.CylinderGeometry(r, r, len, 3, 1).rotateX(-PI / 2);
/** Mô hình công trình k, gốc ở giữa chân đế, mặt trước hướng +z. */
export function building(k) {
  const g = new T3.Group(),
    L = [],
    G = []; // phần phát sáng
  switch (k) {
    case 'ghe':
      L.push(part(box(1, 0.08, 0.38, 0.02), '#c98b50', [0, 0.42, 0], undefined, undefined, W), part(box(1, 0.3, 0.06, 0.02), '#b5763f', [0, 0.72, -0.17], [-0.12, 0, 0], undefined, W));
      for (const x of [-0.42, 0.42]) for (const z of [-0.14, 0.14]) L.push(part(box(0.07, 0.42, 0.07, 0.015), '#8a5530', [x, 0.21, z], undefined, undefined, W));
      for (const x of [-0.42, 0.42]) L.push(part(box(0.07, 0.42, 0.07, 0.015), '#8a5530', [x, 0.62, -0.17], undefined, undefined, W));
      break;
    case 'chau':
      L.push(part(cyl(0.3, 0.22, 0.38, 20), '#b8735a', [0, 0.19, 0], undefined, undefined, ST), part(torus(0.3, 0.035, 8, 24), '#a85f48', [0, 0.38, 0], [PI / 2, 0, 0], undefined, ST), part(cyl(0.27, 0.27, 0.03, 20), '#4a2817', [0, 0.37, 0]));
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          r = i ? 0.14 : 0,
          p = [cos(a) * r, 0.62 + (i % 2) * 0.08, sin(a) * r];
        L.push(part(cyl(0.01, 0.01, 0.26, 4), '#5c8a3a', [p[0], p[1] - 0.13, p[2]]));
        for (let j = 0; j < 5; j++) L.push(part(sph(0.04, 8, 6), ['#f07aa8', '#f6bd3a', '#ffffff', '#e2502e'][i % 4], [p[0] + cos(j * 1.26) * 0.045, p[1], p[2] + sin(j * 1.26) * 0.045]));
        L.push(part(sph(0.03, 8, 6), '#f6bd3a', p));
      }
      break;
    case 'bu':
      L.push(
        part(cyl(0.04, 0.05, 1.7, 8), '#8a5530', [0, 0.85, 0], undefined, undefined, W),
        part(cyl(0.03, 0.03, 1.2, 8), '#8a5530', [0, 1.25, 0], [0, 0, PI / 2], undefined, W),
        part(box(0.5, 0.55, 0.26, 0.06), '#2f5583', [0, 1.05, 0], undefined, undefined, C3),
        part(sph(0.2, 16, 12), '#e0b075', [0, 1.55, 0], undefined, undefined, SW),
        part(cone(0.42, 0.26, 32), '#efd08c', [0, 1.78, 0], undefined, undefined, SW),
        part(sph(0.03, 8, 6), '#3b2115', [0.07, 1.58, 0.18]),
        part(sph(0.03, 8, 6), '#3b2115', [-0.07, 1.58, 0.18]),
        part(torus(0.05, 0.012, 6, 12, PI), '#3b2115', [0, 1.5, 0.18], [0, 0, PI]),
      );
      for (const s of [1, -1]) for (let i = 0; i < 5; i++) L.push(part(cone(0.02, 0.22, 4), '#d6a659', [s * 0.62, 1.22 - i * 0.012, (i - 2) * 0.03], [0, 0, s * (PI / 2 + (i - 2) * 0.2)], undefined, SW));
      break;
    case 'gieng':
      L.push(
        part(cyl(0.55, 0.6, 0.7, 24, 1), '#9a958c', [0, 0.35, 0], undefined, undefined, ST),
        part(torus(0.56, 0.07, 8, 28), '#b4aea2', [0, 0.7, 0], [PI / 2, 0, 0], undefined, ST),
        part(cyl(0.48, 0.48, 0.02, 24), '#3f86ad', [0, 0.6, 0]),
        part(box(0.08, 1.4, 0.08, 0.02), '#8a5530', [0.55, 1.1, 0], undefined, undefined, W),
        part(box(0.08, 1.4, 0.08, 0.02), '#8a5530', [-0.55, 1.1, 0], undefined, undefined, W),
        part(prism(0.55, 1.4), '#c98b50', [0, 1.95, 0], [0, PI / 2, 0], [1, 1, 0.75], W),
        part(cyl(0.05, 0.05, 1.1, 8), '#7c4a28', [0, 1.45, 0], [0, 0, PI / 2], undefined, W),
        part(cyl(0.12, 0.1, 0.18, 12), '#5fb0d6', [0, 1.05, 0]),
        part(cyl(0.006, 0.006, 0.32, 4), '#e9c987', [0, 1.28, 0]),
      );
      break;
    case 'nhacho':
      L.push(
        part(box(0.95, 0.65, 0.9, 0.04), '#c98b50', [0, 0.36, 0], undefined, undefined, W),
        part(prism(0.62, 1.05), '#e2502e', [0, 0.85, 0], [0, PI / 2, 0], [1, 1, 0.85], W),
        part(box(0.36, 0.42, 0.02, 0.02), '#3b2115', [0, 0.27, 0.452]),
        part(box(1, 0.06, 0.95, 0.02), '#8a5530', [0, 0.03, 0], undefined, undefined, W),
        part(cyl(0.16, 0.12, 0.08, 14), '#e2502e', [0.38, 0.04, 0.62]),
      );
      break;
    case 'lo':
      L.push(
        part(half(0.62), '#b8735a', [0, 0.25, 0], undefined, [1, 1.05, 1], ST),
        part(cyl(0.66, 0.7, 0.28, 24), '#9a958c', [0, 0.14, 0], undefined, undefined, ST),
        part(box(0.42, 0.36, 0.2, 0.08), '#3b2115', [0, 0.45, 0.55]),
        part(cyl(0.1, 0.12, 0.45, 10), '#9a958c', [0.25, 0.95, -0.2], undefined, undefined, ST),
        part(cyl(0.05, 0.05, 0.6, 8), '#7c4a28', [-0.55, 0.06, 0.55], [0, 0.3, PI / 2], undefined, W),
        part(cyl(0.05, 0.05, 0.6, 8), '#8a5530', [-0.6, 0.15, 0.5], [0, 0.6, PI / 2], undefined, W),
      );
      G.push(part(sph(0.13, 10, 8), '#ff8a3c', [0, 0.38, 0.5], undefined, [1.3, 0.7, 0.5]));
      break;
    case 'loluyen':
      // lò luyện: thân đá xây, ống khói, miệng lò đỏ rực, đe và búa bên cạnh
      L.push(
        part(box(1.06, 0.2, 0.98, 0.04), '#8d8880', [-0.06, 0.1, -0.04], undefined, undefined, ST),
        part(warp(new T3.CylinderGeometry(0.36, 0.5, 1.05, 24, 8), (v) => { const n = 1 + (noise3(v.x * 5, v.y * 5, v.z * 5) - 0.5) * 0.1; v.x *= n; v.z *= n; }), '#7d7974', [-0.08, 0.7, -0.08], undefined, undefined, ST),
        part(cyl(0.2, 0.3, 0.5, 16), '#6f6b66', [-0.08, 1.42, -0.08], undefined, undefined, ST),
        part(torus(0.2, 0.05, 8, 20), '#9a958c', [-0.08, 1.68, -0.08], [PI / 2, 0, 0], undefined, ST),
        part(box(0.46, 0.46, 0.18, 0.1), '#241612', [-0.08, 0.52, 0.36]),
        part(torus(0.25, 0.055, 8, 18, PI), '#a29d95', [-0.08, 0.54, 0.42], undefined, undefined, ST),
        part(cyl(0.12, 0.15, 0.34, 12), '#7c4a28', [0.46, 0.2, 0.36], undefined, undefined, W),
        part(box(0.3, 0.12, 0.16, 0.03), '#4d565e', [0.46, 0.44, 0.36]),
        part(cone(0.06, 0.16, 10), '#4d565e', [0.46, 0.45, 0.52], [PI / 2, 0, 0]),
        part(cyl(0.018, 0.018, 0.3, 8), '#b5763f', [0.46, 0.53, 0.32], [0, 0, 1.4], undefined, W),
        part(box(0.07, 0.08, 0.14, 0.015), '#6b7681', [0.33, 0.53, 0.32]),
      );
      for (let i = 0; i < 10; i++) L.push(part(rock(0.06 + (i % 3) * 0.02, i % 5, 1), i % 3 ? '#26272d' : '#c8693a', [-0.5 + (i % 4) * 0.07, 0.25 + floor(i / 4) * 0.05, 0.36 - (i % 3) * 0.08]));
      G.push(part(sph(0.17, 12, 8), '#ff7a2a', [-0.08, 0.42, 0.4], undefined, [1.1, 0.8, 0.5]), part(cyl(0.15, 0.15, 0.03, 14), '#ff8a3c', [-0.08, 1.66, -0.08]));
      break;
    case 'chuong': {
      // chuồng gà 2x2 ô (2.6 m)
      L.push(
        part(box(2.3, 0.7, 2.1, 0.05), '#8a5530', [0, -0.05, -0.1], undefined, undefined, W),
        part(box(1.9, 1.05, 1.6, 0.05), '#e0b075', [0, 0.82, -0.2], undefined, undefined, W),
        part(prism(1.2, 2.2), '#c8693a', [0, 1.65, -0.2], [0, PI / 2, 0], [1, 0.75, 1], W),
        part(box(0.5, 0.65, 0.04, 0.02), '#5e3820', [0.35, 0.65, 0.61]),
        part(box(0.5, 0.06, 0.9, 0.02), '#b5763f', [0.35, 0.18, 1.0], [0.35, 0, 0], undefined, W),
        part(box(0.45, 0.32, 0.04, 0.02), '#3b2115', [-0.45, 0.95, 0.61]),
      );
      for (let i = 0; i < 6; i++) L.push(part(box(1.92, 0.025, 0.02, 0.008), '#c98b50', [0, 0.38 + i * 0.17, 0.61], undefined, undefined, W));
      for (const x of [-1.05, 1.05]) L.push(part(box(0.09, 0.9, 0.09, 0.02), '#8a5530', [x, 0.75, 1.05], undefined, undefined, W));
      L.push(part(box(2.2, 0.06, 0.06, 0.02), '#b5763f', [0, 1.1, 1.05], undefined, undefined, W));
      for (let i = 0; i < 9; i++) L.push(part(cone(0.06, 0.18, 4), '#e7b84c', [-0.9 + i * 0.22, 0.32, 0.9 + (i % 3) * 0.05], [0.2, i, 0.3], undefined, SW));
      break;
    }
    case 'trai': {
      // chuồng bò cừu 3x2 ô (3.9 x 2.6 m)
      L.push(
        part(box(3.8, 0.6, 2.5, 0.05), '#837f7a', [0, -0.1, 0], undefined, undefined, ST),
        part(box(3.4, 1.7, 2.1, 0.05), '#c8483a', [0, 1.05, -0.05], undefined, undefined, W),
        part(box(1.25, 1.3, 0.04, 0.02), '#f4efe4', [0, 0.85, 1.02], undefined, undefined, W),
      );
      for (const r of [0.75, -0.75]) L.push(part(box(3.7, 0.09, 1.55, 0.03), '#6b4029', [0, 2.25, r > 0 ? 0.55 : -0.65], [r, 0, 0], undefined, W));
      L.push(part(prism(1.0, 2.1), '#c8483a', [0, 2.15, -0.05], [0, PI / 2, 0], [1, 0.62, 1.6], W));
      for (const [a, b] of [
        [0.75, 1],
        [-0.75, 1],
      ])
        L.push(part(box(0.06, 1.75, 0.03, 0.01), '#f4efe4', [0, 0.85, 1.045], [0, 0, a * b * 0.75], undefined, W));
      for (const x of [-1.7, 1.7]) L.push(part(box(0.08, 1.7, 0.08, 0.02), '#f4efe4', [x, 1.05, 1.0], undefined, undefined, W));
      L.push(part(box(0.5, 0.5, 0.04, 0.02), '#f4efe4', [0, 2.1, 1.02], undefined, undefined, W), part(box(0.38, 0.38, 0.02, 0.02), '#3b2115', [0, 2.1, 1.04]));
      for (let i = 0; i < 4; i++) L.push(part(cyl(0.32, 0.32, 0.5, 14), '#e7b84c', [1.2 + (i % 2) * 0.2, 0.25 + floorDiv(i) * 0.5, 1.5], [0, 0, PI / 2], undefined, SW));
      break;
    }
    case 'nha': {
      // nhà gỗ nhỏ 3x3 ô (3.9 m)
      L.push(
        part(box(3.8, 0.7, 3.8, 0.06), '#9a958c', [0, -0.05, 0], undefined, undefined, ST),
        part(box(3.2, 1.8, 2.9, 0.05), '#b5763f', [0, 1.2, -0.25], undefined, undefined, W),
        part(prism(2.0, 3.6), '#efd08c', [0, 2.75, -0.25], [0, PI / 2, 0], [1, 0.62, 1.12], SW),
        part(box(0.7, 1.25, 0.05, 0.03), '#5e3820', [0, 0.92, 1.22], undefined, undefined, W),
        part(sph(0.04, 8, 6), '#f6bd3a', [0.24, 0.95, 1.26]),
        part(box(1.4, 0.15, 0.7, 0.03), '#8a5530', [0, 0.36, 1.55], undefined, undefined, W),
        part(box(0.5, 1.4, 0.5, 0.05), '#8d8880', [1.1, 3.0, -0.9], undefined, undefined, ST),
      );
      for (let i = 0; i < 7; i++) L.push(part(cyl(0.07, 0.07, 3.24, 8), i % 2 ? '#a5683a' : '#96592f', [0, 0.42 + i * 0.25, 1.21], [0, 0, PI / 2], undefined, W));
      for (const x of [-1.1, 1.1]) {
        L.push(part(box(0.72, 0.62, 0.06, 0.02), '#7c4a28', [x, 1.35, 1.22], undefined, undefined, W), part(box(0.8, 0.07, 0.18, 0.02), '#8a5530', [x, 1.0, 1.28], undefined, undefined, W));
        G.push(part(box(0.56, 0.48, 0.02, 0.01), '#ffd36a', [x, 1.35, 1.25]));
        L.push(part(box(0.05, 0.5, 0.03, 0.01), '#7c4a28', [x, 1.35, 1.27], undefined, undefined, W));
        for (let j = 0; j < 4; j++) L.push(part(sph(0.07, 8, 6), ['#f07aa8', '#e2502e', '#f6bd3a', '#ffffff'][j], [x - 0.27 + j * 0.18, 1.08, 1.32]));
      }
      for (const x of [-0.65, 0.65]) L.push(part(box(0.1, 1.3, 0.1, 0.02), '#8a5530', [x, 0.98, 1.85], undefined, undefined, W));
      L.push(part(box(1.6, 0.08, 0.8, 0.02), '#cfa35c', [0, 1.68, 1.55], [0.2, 0, 0], undefined, SW));
      break;
    }
    case 'ban':
      // bàn chế tạo: mặt bàn dày, ê-tô, cưa, búa, cuộn chỉ
      L.push(
        part(box(1.15, 0.1, 0.65, 0.03), '#c98b50', [0, 0.82, 0], undefined, undefined, W),
        part(box(1.05, 0.05, 0.55, 0.02), '#a5683a', [0, 0.3, 0], undefined, undefined, W),
        part(box(0.14, 0.14, 0.2, 0.02), '#6b6560', [0.42, 0.94, 0.18], undefined, undefined, ST),
        part(box(0.05, 0.05, 0.26, 0.01), '#6b6560', [0.42, 0.94, 0.35], undefined, undefined, ST),
        part(box(0.38, 0.015, 0.11, 0.005), '#c9c4bb', [-0.2, 0.88, 0.1], [0, 0.3, 0], undefined, ST),
        part(box(0.12, 0.05, 0.06, 0.01), '#8a5530', [-0.42, 0.9, 0.02], [0, 0.3, 0], undefined, W),
        part(cyl(0.015, 0.015, 0.3, 6), '#8a5530', [0.05, 0.89, -0.15], [0, 0, PI / 2], undefined, W),
        part(box(0.07, 0.06, 0.12, 0.01), '#6b6560', [0.2, 0.89, -0.15], undefined, undefined, ST),
        part(cyl(0.05, 0.05, 0.08, 12), '#e2502e', [-0.35, 0.91, -0.18], undefined, undefined, CLS.cloth),
        part(box(1.15, 0.5, 0.05, 0.02), '#8a5530', [0, 1.12, -0.3], undefined, undefined, W),
      );
      for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.26]) L.push(part(box(0.08, 0.8, 0.08, 0.015), '#8a5530', [x, 0.4, z], undefined, undefined, W));
      for (let i = 0; i < 3; i++) L.push(part(box(0.03, 0.18 - i * 0.03, 0.02, 0.005), '#6b6560', [-0.3 + i * 0.25, 1.15, -0.26], undefined, undefined, ST));
      L.push(part(box(0.3, 0.15, 0.25, 0.02), '#b5763f', [-0.3, 0.4, 0], undefined, undefined, W), part(box(0.25, 0.1, 0.2, 0.02), '#9a958c', [0.25, 0.38, 0], undefined, undefined, ST));
      break;
    case 'nhatre': {
      // nhà sàn tre: sàn cao trên cột, vách tre đan, mái rơm, cầu thang trước
      for (const x of [-1.5, 0, 1.5]) for (const z of [-1.3, 1.1]) L.push(part(cyl(0.09, 0.1, 1.0, 8), '#8a6a35', [x, 0.5, z], undefined, undefined, W));
      L.push(
        part(box(3.7, 0.12, 3.0, 0.03), '#a5823f', [0, 1.02, -0.1], undefined, undefined, W),
        part(box(3.0, 1.45, 2.3, 0.03), '#d0b874', [0, 1.8, -0.35], undefined, undefined, SW),
        part(prism(2.05, 3.9), '#d8b36a', [0, 3.15, -0.3], [0, PI / 2, 0], [1, 0.66, 1.25], SW),
        part(box(0.7, 1.2, 0.05, 0.02), '#6b4a25', [0, 1.68, 0.82], undefined, undefined, W),
      );
      for (let i = 0; i < 9; i++) L.push(part(cyl(0.035, 0.035, 1.45, 6), i % 2 ? '#b09a55' : '#9f8a48', [-1.48 + i * 0.37, 1.8, 0.81], undefined, undefined, W));
      for (const x of [-1.75, -0.9, 0.9, 1.75]) L.push(part(cyl(0.035, 0.035, 0.55, 6), '#8a6a35', [x, 1.35, 1.32], undefined, undefined, W));
      L.push(part(cyl(0.03, 0.03, 3.5, 6), '#8a6a35', [0, 1.6, 1.32], [0, 0, PI / 2], undefined, W));
      for (let i = 0; i < 4; i++) L.push(part(box(0.8, 0.06, 0.28, 0.01), '#8a6a35', [0, 0.85 - i * 0.24, 1.55 + i * 0.26], undefined, undefined, W));
      for (const x of [-0.9, 0.9]) G.push(part(box(0.5, 0.42, 0.02, 0.01), '#ffd36a', [x, 1.9, 0.82]));
      G.push(part(sph(0.13, 12, 10), '#e2502e', [0.62, 2.45, 1.0], undefined, [1, 1.15, 1]));
      break;
    }
    case 'nhada': {
      // nhà đá: tường đá xếp, mái đá phiến xanh xám, ống khói, cửa gỗ vòm
      L.push(
        part(box(3.4, 2.0, 3.0, 0.08), '#b0aba2', [0, 1.0, -0.25], undefined, undefined, ST),
        part(prism(2.1, 3.9), '#6f8f9f', [0, 2.65, -0.25], [0, PI / 2, 0], [1, 0.6, 1.08], ST),
        part(box(0.5, 1.5, 0.5, 0.05), '#8d8880', [-1.05, 3.0, -0.9], undefined, undefined, ST),
        part(box(0.8, 1.35, 0.06, 0.02), '#6b4422', [0, 0.68, 1.26], undefined, undefined, W),
        part(cyl(0.4, 0.4, 0.06, 18, 1), '#6b4422', [0, 1.36, 1.26], [PI / 2, 0, 0], [1, 1, 0.5], W),
        part(sph(0.04, 8, 6), '#f6bd3a', [0.25, 0.75, 1.31]),
      );
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 6; c++) {
          if (r < 4 && c > 1 && c < 4) continue;
          L.push(part(box(0.5, 0.33, 0.06, 0.06), ['#a39e95', '#bdb8ae', '#979289'][(r + c * 2) % 3], [-1.38 + c * 0.55 + (r % 2) * 0.12, 0.2 + r * 0.38, 1.25], undefined, undefined, ST));
        }
      for (const x of [-1.05, 1.05]) {
        L.push(part(box(0.68, 0.62, 0.08, 0.02), '#5e3820', [x, 1.25, 1.27], undefined, undefined, W), part(box(0.75, 0.15, 0.25, 0.02), '#6b4422', [x, 0.86, 1.37], undefined, undefined, W));
        G.push(part(box(0.54, 0.48, 0.02, 0.01), '#ffd36a', [x, 1.25, 1.3]));
        for (let j = 0; j < 3; j++) L.push(part(sph(0.08, 8, 6), ['#f07aa8', '#8f6fc4', '#ffffff'][j], [x - 0.2 + j * 0.2, 0.98, 1.4]));
      }
      break;
    }
    case 'nhachua': {
      // nhà chữ A: mái chạm đất, đầu hồi gỗ sáng có cửa tròn
      L.push(
        part(box(3.6, 0.2, 3.7, 0.04), '#8d8880', [0, 0.1, 0], undefined, undefined, ST),
        part(prism(2.3, 3.5), '#6b3f22', [0, 1.38, -0.1], [0, 0, 0], [1.02, 1.22, 1], W),
        part(prism(1.98, 3.58), '#c98b50', [0, 1.3, -0.1], [0, 0, 0], [1.02, 1.2, 1], W),
        part(box(0.8, 1.4, 0.06, 0.02), '#5e3820', [0, 0.9, 1.7], undefined, undefined, W),
        part(sph(0.04, 8, 6), '#f6bd3a', [0.27, 0.9, 1.74]),
        part(box(1.4, 0.12, 0.7, 0.02), '#8a5530', [0, 0.26, 2.1], undefined, undefined, W),
      );
      for (const x of [-0.55, 0.55]) L.push(part(cyl(0.05, 0.05, 1.3, 8), '#5e3820', [x, 0.9, 2.35], undefined, undefined, W));
      // xà dọc nằm trên mặt mái: mái rộng 2.03 m mỗi bên ở chân, dốc 2.1
      for (let i = 0; i < 6; i++) {
        const y = 0.4 + i * 0.62,
          x = 2.03 - y / 2.1 + 0.04;
        for (const o of [-1, 1]) L.push(part(box(0.08, 0.08, 3.56, 0.01), '#4a2c18', [o * x, y, -0.1], [0, 0, o * 0.44], undefined, W));
      }
      L.push(part(torus(0.34, 0.05, 8, 24), '#5e3820', [0, 2.35, 1.69], undefined, undefined, W));
      G.push(part(cyl(0.32, 0.32, 0.02, 24), '#ffd36a', [0, 2.35, 1.68], [PI / 2, 0, 0]), part(box(0.4, 0.5, 0.02, 0.01), '#ffd36a', [-0.95, 0.95, 1.69]), part(box(0.4, 0.5, 0.02, 0.01), '#ffd36a', [0.95, 0.95, 1.69]));
      break;
    }
    case 'nhanam': {
      // nhà nấm: thân tròn màu kem, mũ nấm đỏ chấm trắng
      L.push(
        part(cyl(1.25, 1.45, 2.1, 28), '#f3e3c3', [0, 1.05, -0.1], undefined, undefined, ST),
        part(sph(2.0, 32, 18), '#e2502e', [0, 2.15, -0.1], undefined, [1, 0.62, 1]),
        part(cyl(1.75, 1.75, 0.08, 32), '#f6d9b0', [0, 2.12, -0.1], undefined, undefined, ST),
        part(box(0.75, 1.3, 0.08, 0.02), '#8a5530', [0, 0.68, 1.28], [-0.12, 0, 0], undefined, W),
        part(cyl(0.375, 0.375, 0.08, 16), '#8a5530', [0, 1.33, 1.28], [PI / 2 - 0.12, 0, 0], [1, 1, 0.55], W),
        part(sph(0.045, 8, 6), '#f6bd3a', [0.25, 0.72, 1.36]),
      );
      // chấm trắng nằm đúng trên mặt mũ nấm (elip bán kính 2, cao 1.24, tâm y 2.15)
      for (const [h, a, r] of [[0, 0, 0.32], [1.0, 0.6, 0.26], [1.05, 2.2, 0.24], [1.1, 3.9, 0.26], [1.0, 5.2, 0.22], [1.6, 1.4, 0.2], [1.6, 3.0, 0.22], [1.55, 4.6, 0.2], [1.65, 0.1, 0.18], [1.6, 5.8, 0.2]]) {
        const y = 2.15 + 1.24 * sqrt(max(0, 1 - (h / 2) ** 2));
        L.push(part(sph(r, 12, 8), '#ffffff', [sin(a) * h, y - 0.04, -0.1 + cos(a) * h], [h * 0.45 * cos(a), 0, -h * 0.45 * sin(a)], [1, 0.4, 1]));
      }
      for (const [x, a] of [[-0.85, -0.6], [0.85, 0.6]]) {
        L.push(part(torus(0.22, 0.045, 8, 20), '#8a5530', [x, 1.25, 1.17], [0, a, 0], undefined, W));
        G.push(part(cyl(0.2, 0.2, 0.02, 20), '#ffd36a', [x, 1.25, 1.16], [PI / 2, a, 0]));
      }
      for (let i = 0; i < 3; i++) L.push(part(cyl(0.3 - i * 0.04, 0.32 - i * 0.04, 0.08, 14), '#a9a49b', [0, 0.04, 1.65 + i * 0.4], undefined, undefined, ST));
      break;
    }
    case 'nhangoi': {
      // nhà ngói đỏ 4x4 ô: nền đá, tường vôi, khung gỗ, mái ngói, hiên cột
      L.push(
        part(box(5.0, 0.35, 4.8, 0.05), '#9a958c', [0, 0.17, 0], undefined, undefined, ST),
        part(box(4.5, 2.2, 3.6, 0.04), '#efe3c8', [0, 1.45, -0.45], undefined, undefined, ST),
        part(prism(2.75, 5.1), '#c4452c', [0, 3.35, -0.4], [0, PI / 2, 0], [1, 0.55, 1.15], ST),
        part(box(0.22, 0.2, 5.6, 0.04), '#8f2f1f', [0, 4.86, -0.4], [0, PI / 2, 0], undefined, ST),
        part(box(1.3, 1.6, 0.06, 0.02), '#8a3a24', [0, 1.15, 1.37], undefined, undefined, W),
        part(box(0.02, 1.5, 0.02, 0.005), '#5e2a18', [0, 1.15, 1.41]),
        part(box(4.9, 0.1, 1.0, 0.03), '#b5763f', [0, 2.66, 2.2], [0.22, 0, 0], undefined, W),
      );
      // hàng ngói chạy theo mặt mái trước (chân z 1.98, y 2.59; nóc z -0.4, y 4.86)
      for (let r = 0; r < 7; r++) L.push(part(box(5.6, 0.05, 0.14, 0.01), '#a8392a', [0, 2.72 + r * 0.324 + 0.02, 1.86 - r * 0.34 + 0.02], [0.76, 0, 0], undefined, ST));
      for (const x of [-2.2, -0.75, 0.75, 2.2]) L.push(part(box(0.14, 2.2, 0.14, 0.02), '#7c4a28', [x, 1.45, 1.37], undefined, undefined, W));
      L.push(part(box(4.55, 0.14, 0.14, 0.02), '#7c4a28', [0, 2.5, 1.37], undefined, undefined, W));
      for (const x of [-2.15, -0.75, 0.75, 2.15]) L.push(part(cyl(0.09, 0.1, 2.3, 10), '#8a3a24', [x, 1.5, 2.4], undefined, undefined, W));
      for (const x of [-1.5, 1.5]) {
        L.push(part(box(0.95, 0.85, 0.08, 0.02), '#7c4a28', [x, 1.55, 1.38], undefined, undefined, W));
        G.push(part(box(0.78, 0.68, 0.02, 0.01), '#ffd36a', [x, 1.55, 1.42]));
        L.push(part(box(0.04, 0.68, 0.03, 0.01), '#7c4a28', [x, 1.55, 1.44], undefined, undefined, W), part(box(0.78, 0.04, 0.03, 0.01), '#7c4a28', [x, 1.55, 1.44], undefined, undefined, W));
      }
      for (const x of [-1.2, 1.2]) G.push(part(sph(0.16, 12, 10), '#e2502e', [x, 2.2, 2.3], undefined, [1, 1.2, 1]));
      for (let i = 0; i < 2; i++) L.push(part(box(1.8, 0.12, 0.35, 0.02), '#9a958c', [0, 0.29 - i * 0.14, 2.55 + i * 0.32], undefined, undefined, ST));
      break;
    }
    case 'nhatron': {
      // nhà tròn: nền đá, vách đất vàng có cột gỗ, mái nón tranh dày
      L.push(
        part(cyl(1.78, 1.86, 0.3, 28), '#9a958c', [0, 0.15, 0], undefined, undefined, ST),
        part(cyl(1.55, 1.6, 2.05, 28), '#d9c39a', [0, 1.32, 0], undefined, undefined, ST),
        part(cone(2.25, 2.4, 28), '#d8b36a', [0, 3.55, 0], undefined, undefined, SW),
        part(torus(2.02, 0.14, 8, 32), '#c9a254', [0, 2.38, 0], [PI / 2, 0, 0], undefined, SW),
        part(cyl(0.09, 0.12, 0.6, 8), '#8a5530', [0, 4.9, 0], undefined, undefined, W),
        part(sph(0.13, 10, 8), '#8a5530', [0, 5.25, 0], undefined, undefined, W),
        part(box(0.82, 1.45, 0.1, 0.02), '#5e3820', [0, 1.02, 1.56], undefined, undefined, W),
        part(cyl(0.41, 0.41, 0.1, 16, 1), '#5e3820', [0, 1.74, 1.56], [PI / 2, 0, 0], [1, 1, 0.6], W),
        part(sph(0.04, 8, 6), '#f6bd3a', [0.27, 1.05, 1.62]),
        part(box(1.1, 0.12, 0.45, 0.02), '#9a958c', [0, 0.36, 1.95], undefined, undefined, ST),
      );
      for (const y of [0.42, 2.25]) L.push(part(torus(1.6, 0.06, 6, 36), '#7c4a28', [0, y, 0], [PI / 2, 0, 0], undefined, W));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * PI * 2 + 0.31;
        L.push(part(cyl(0.07, 0.07, 2.0, 6), '#7c4a28', [sin(a) * 1.6, 1.32, cos(a) * 1.6], undefined, undefined, W));
      }
      for (const a of [-1.05, 1.05, PI]) {
        const x = sin(a) * 1.6,
          z = cos(a) * 1.6;
        L.push(part(torus(0.26, 0.055, 8, 20), '#7c4a28', [x, 1.45, z], [0, a, 0], undefined, W));
        G.push(part(cyl(0.24, 0.24, 0.02, 20), '#ffd36a', [x * 0.995, 1.45, z * 0.995], [PI / 2, 0, a]));
      }
      G.push(part(sph(0.14, 12, 10), '#e2502e', [0.62, 2.0, 1.7], undefined, [1, 1.2, 1]));
      for (const x of [-0.85, 0.85]) L.push(part(cyl(0.16, 0.12, 0.26, 12), '#b5652e', [x, 0.44, 1.9], undefined, undefined, ST), part(sph(0.2, 10, 8), '#5f9e3d', [x, 0.7, 1.9], undefined, [1, 0.8, 1], CLS.leaf));
      break;
    }
    case 'nhaL': {
      // nhà chữ L: dãy trước nằm ngang, dãy sau chạy ra phía sau bên trái; góc sau phải là vườn nhỏ
      L.push(
        part(box(5.1, 0.3, 2.7, 0.04), '#9a958c', [0, 0.15, 0.95], undefined, undefined, ST),
        part(box(2.4, 0.3, 2.4, 0.04), '#9a958c', [-1.35, 0.15, -1.35], undefined, undefined, ST),
        part(box(4.9, 2.3, 2.5, 0.03), '#e8d6b0', [0, 1.45, 0.95], undefined, undefined, ST),
        part(box(2.2, 2.3, 2.3, 0.03), '#e0cca4', [-1.35, 1.45, -1.3], undefined, undefined, ST),
        // mái: dãy trước nóc chạy theo x, dãy sau nóc chạy theo z
        part(prism(1.6, 5.5), '#4f7a5a', [0, 3.05, 0.95], [0, PI / 2, 0], [1.155, 0.625, 1], W),
        part(prism(1.45, 2.6), '#3f6a4c', [-1.35, 2.98, -1.45], [0, 0, 0], [1.155, 0.6, 1], W),
        part(box(0.18, 0.16, 5.6, 0.02), '#2f4f3a', [0, 4.05, 0.95], [0, PI / 2, 0], undefined, W),
        part(box(0.5, 1.3, 0.5, 0.04), '#8d8880', [-1.8, 3.9, -1.9], undefined, undefined, ST),
        part(box(0.95, 1.7, 0.08, 0.02), '#6b3a1e', [0, 1.15, 2.21], undefined, undefined, W),
        part(sph(0.045, 8, 6), '#f6bd3a', [0.32, 1.15, 2.27]),
        part(box(1.6, 0.14, 0.5, 0.02), '#9a958c', [0, 0.37, 2.45], undefined, undefined, ST),
        part(box(1.4, 0.08, 0.7, 0.02), '#4f7a5a', [0, 2.3, 2.5], [0.25, 0, 0], undefined, W),
      );
      // khung gỗ trên vách trước
      for (const x of [-2.42, -0.62, 0.62, 2.42]) L.push(part(box(0.12, 2.3, 0.06, 0.01), '#6b4226', [x, 1.45, 2.22], undefined, undefined, W));
      for (const y of [0.4, 2.55]) L.push(part(box(4.95, 0.12, 0.06, 0.01), '#6b4226', [0, y, 2.22], undefined, undefined, W));
      for (const x of [-1.55, 1.55]) {
        L.push(part(box(0.9, 0.8, 0.07, 0.02), '#6b4226', [x, 1.5, 2.23], undefined, undefined, W), part(box(1.0, 0.16, 0.26, 0.02), '#8a5530', [x, 1.05, 2.32], undefined, undefined, W));
        G.push(part(box(0.74, 0.64, 0.02, 0.01), '#ffd36a', [x, 1.5, 2.26]));
        for (let j = 0; j < 4; j++) L.push(part(sph(0.08, 8, 6), ['#f07aa8', '#f6bd3a', '#ffffff', '#8f6fc4'][j], [x - 0.3 + j * 0.2, 1.18, 2.38]));
      }
      // vách bên dãy sau có cửa sổ, vườn nhỏ góc sau phải
      L.push(part(box(0.07, 0.7, 0.8, 0.02), '#6b4226', [-0.24, 1.5, -1.3], undefined, undefined, W));
      G.push(part(box(0.02, 0.56, 0.64, 0.01), '#ffd36a', [-0.2, 1.5, -1.3]));
      for (const [x, z, r] of [[1.0, -1.7, 0.45], [1.8, -1.0, 0.38], [1.9, -2.0, 0.32]]) L.push(part(sph(r, 12, 9), '#5f9e3d', [x, r * 0.8, z], undefined, [1, 0.85, 1], CLS.leaf));
      for (let i = 0; i < 6; i++) L.push(part(box(0.07, 0.6, 0.07, 0.01), '#b5763f', [0.2 + i * 0.45, 0.3, -2.45], undefined, undefined, W));
      L.push(part(box(2.4, 0.06, 0.05, 0.01), '#c98b50', [1.33, 0.45, -2.45], undefined, undefined, W));
      break;
    }
    case 'nhathap': {
      // nhà tháp: chân đá tròn, tầng gỗ tám cạnh, ban công tròn, mái nhọn lợp đá xanh
      L.push(
        part(cyl(1.5, 1.65, 1.9, 22), '#a39e95', [0, 0.95, 0], undefined, undefined, ST),
        part(cyl(1.78, 1.78, 0.12, 22), '#6b4226', [0, 1.92, 0], undefined, undefined, W),
        part(cyl(1.32, 1.32, 2.0, 8), '#c98b50', [0, 2.96, 0], [0, PI / 8, 0], undefined, W),
        part(cyl(1.5, 1.5, 0.12, 8), '#6b4226', [0, 3.98, 0], [0, PI / 8, 0], undefined, W),
        part(cone(1.95, 3.0, 8), '#3f6e8f', [0, 5.5, 0], [0, PI / 8, 0], undefined, ST),
        part(cyl(0.04, 0.04, 1.0, 6), '#5e3820', [0, 7.4, 0], undefined, undefined, W),
        part(box(0.5, 0.3, 0.02, 0.01), '#e2502e', [0.26, 7.7, 0], undefined, undefined, CLS.cloth),
        part(torus(1.74, 0.045, 6, 36), '#7c4a28', [0, 2.45, 0], [PI / 2, 0, 0], undefined, W),
        part(box(0.85, 1.5, 0.1, 0.02), '#5e3820', [0, 0.8, 1.58], undefined, undefined, W),
        part(cyl(0.425, 0.425, 0.1, 16, 1), '#5e3820', [0, 1.55, 1.58], [PI / 2, 0, 0], [1, 1, 0.6], W),
        part(sph(0.045, 8, 6), '#f6bd3a', [0.28, 0.82, 1.65]),
        part(box(1.2, 0.12, 0.45, 0.02), '#8d8880', [0, 0.06, 1.85], undefined, undefined, ST),
      );
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * PI * 2;
        L.push(part(cyl(0.03, 0.03, 0.5, 5), '#7c4a28', [sin(a) * 1.74, 2.22, cos(a) * 1.74], undefined, undefined, W));
      }
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 14; c++) {
          const a = (c / 14) * PI * 2 + (r % 2) * 0.22;
          if (r < 3 && abs(sin(a)) < 0.32 && cos(a) > 0) continue;
          L.push(part(box(0.62, 0.36, 0.08, 0.06), ['#979289', '#b4afa5', '#a39e95'][(r + c) % 3], [sin(a) * 1.6, 0.22 + r * 0.46, cos(a) * 1.6], [0, a, 0], undefined, ST));
        }
      for (const k of [0, 1, 2, 3]) {
        const a = k * (PI / 2),
          x = sin(a) * 1.25,
          z = cos(a) * 1.25;
        L.push(part(box(0.62, 0.72, 0.08, 0.02), '#6b4226', [x, 3.0, z], [0, a, 0], undefined, W));
        G.push(part(box(0.48, 0.58, 0.02, 0.01), '#ffd36a', [x * 1.04, 3.0, z * 1.04], [0, a, 0]));
      }
      break;
    }
    case 'nhacoi': {
      // nhà cối xay gió: thân tròn thuôn, mũ gỗ, bốn cánh buồm quay (userData.spin)
      L.push(
        part(cyl(1.72, 1.78, 0.36, 28), '#9a958c', [0, 0.18, 0], undefined, undefined, ST),
        part(cyl(1.12, 1.6, 3.7, 28), '#efe3c8', [0, 2.2, 0], undefined, undefined, ST),
        part(cyl(1.25, 1.25, 0.2, 28), '#7c4a28', [0, 4.08, 0], undefined, undefined, W),
        part(cone(1.4, 1.6, 28), '#8a3a24', [0, 4.95, 0], undefined, undefined, W),
        part(sph(0.12, 10, 8), '#f6bd3a', [0, 5.8, 0]),
        part(cyl(0.2, 0.24, 0.7, 14), '#5e3820', [0, 4.25, 1.2], [PI / 2, 0, 0], undefined, W),
        part(box(0.82, 1.5, 0.1, 0.02), '#5e3820', [0, 1.11, 1.47], [-0.12, 0, 0], undefined, W),
        part(cyl(0.41, 0.41, 0.1, 16, 1), '#5e3820', [0, 1.84, 1.39], [PI / 2 - 0.12, 0, 0], [1, 1, 0.6], W),
        part(sph(0.045, 8, 6), '#f6bd3a', [0.27, 1.14, 1.55]),
        part(box(1.3, 0.14, 0.5, 0.02), '#9a958c', [0, 0.43, 1.85], undefined, undefined, ST),
      );
      for (const [x, y, z, a] of [[-0.75, 2.6, 1.12, -0.58], [0.75, 2.6, 1.12, 0.58], [0, 3.3, 1.12, 0]]) {
        L.push(part(box(0.5, 0.6, 0.08, 0.02), '#7c4a28', [x, y, z], [-0.1, a, 0], undefined, W));
        G.push(part(box(0.38, 0.48, 0.02, 0.01), '#ffd36a', [x * 1.03, y, z + 0.04], [-0.1, a, 0]));
      }
      for (let i = 0; i < 5; i++) L.push(part(sph(0.17, 8, 6), ['#f07aa8', '#f6bd3a', '#ffffff', '#e2502e', '#8f6fc4'][i], [-1.3 + i * 0.12 + (i > 2) * 1.9, 0.48, 1.0 - (i % 2) * 0.2], undefined, [1, 0.8, 1]));
      // cánh quạt: một nhóm quay quanh trục z ở đầu trục
      const S = [part(sph(0.2, 12, 10), '#6b4226', [0, 0, 0], undefined, undefined, W)];
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2,
          c = cos(a),
          sn = sin(a);
        S.push(part(box(0.09, 2.3, 0.07, 0.01), '#8a5530', [-sn * 1.2, c * 1.2, 0], [0, 0, a], undefined, W));
        S.push(part(box(0.62, 1.85, 0.03, 0.01), '#f4efe4', [-sn * 1.35 + c * 0.34, c * 1.35 + sn * 0.34, -0.03], [0, 0, a], undefined, CLS.cloth));
        for (let j = 0; j < 4; j++) S.push(part(box(0.66, 0.04, 0.05, 0.005), '#8a5530', [-sn * (0.6 + j * 0.45) + c * 0.34, c * (0.6 + j * 0.45) + sn * 0.34, 0.0], [0, 0, a], undefined, W));
      }
      const sp = mk(S);
      sp.position.set(0, 4.25, 1.6);
      g.add(sp);
      g.userData.spin = sp;
      break;
    }
    case 'nharong': {
      // nhà rông: sàn cao trên cột, vách tre đan, mái tranh dốc đứng cao gần 10 m
      for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [-1.7, -0.3, 1.1, 2.0]) L.push(part(cyl(0.13, 0.15, 1.6, 8), '#7c5a2c', [x, 0.8, z], undefined, undefined, W));
      L.push(
        part(box(5.6, 0.18, 4.2, 0.03), '#a5823f', [0, 1.6, 0.1], undefined, undefined, W),
        part(box(5.0, 1.8, 3.2, 0.03), '#d0b874', [0, 2.58, -0.4], undefined, undefined, SW),
        part(prism(3.0, 5.4), '#b48a4a', [0, 5.23, -0.3], [0, PI / 2, 0], [1.0, 1.422, 1], SW),
        part(box(0.2, 0.22, 6.6, 0.03), '#5e3e1e', [0, 9.5, -0.3], [0, PI / 2, 0], undefined, W),
        part(box(1.1, 1.55, 0.08, 0.02), '#5e3820', [0, 2.45, 1.22], undefined, undefined, W),
      );
      // hàng tranh chạy theo mặt mái trước (chân z 2.3, y 3.1; nóc z -0.3, y 9.5)
      for (let r = 0; r < 12; r++) {
        const t = r / 12;
        L.push(part(box(5.5, 0.06, 0.2, 0.01), r % 2 ? '#9c7638' : '#c49a56', [0, 3.18 + 6.3 * t, 2.32 - 2.58 * t], [1.19, 0, 0], undefined, SW));
      }
      // hoa văn hình thoi trên mặt mái
      for (let i = 0; i < 5; i++) L.push(part(box(0.42, 0.42, 0.05, 0.01), '#5e3e1e', [-1.6 + i * 0.8, 5.6, 1.38], [1.19, 0, PI / 4], [1, 1, 1], W));
      for (const sx of [-1, 1])
        L.push(
          part(
            limbTube(
              [
                [sx * 3.1, 9.45, -0.3],
                [sx * 3.5, 9.75, -0.3],
                [sx * 3.7, 10.35, -0.3],
              ],
              0.13,
              0.05,
              8,
              10,
            ),
            '#5e3e1e',
            [0, 0, 0],
            undefined,
            undefined,
            W,
          ),
        );
      // cầu thang dốc và lan can hiên
      for (let i = 0; i < 6; i++) L.push(part(box(1.2, 0.08, 0.26, 0.01), '#8a6a35', [0, 1.45 - i * 0.26, 2.3 + i * 0.16], undefined, undefined, W));
      for (const x of [-0.65, 0.65]) L.push(part(box(0.08, 0.1, 1.5, 0.01), '#6b4a25', [x, 0.95, 2.7], [0.95, 0, 0], undefined, W));
      for (const x of [-2.7, -1.9, -1.1, 1.1, 1.9, 2.7]) L.push(part(cyl(0.04, 0.04, 0.6, 6), '#6b4a25', [x, 1.98, 2.15], undefined, undefined, W));
      for (const sx of [-1, 1]) L.push(part(box(1.8, 0.07, 0.07, 0.01), '#6b4a25', [sx * 1.9, 2.25, 2.15], undefined, undefined, W));
      for (const x of [-1.6, 1.6]) G.push(part(sph(0.17, 12, 10), '#e2502e', [x, 3.0, 1.6], undefined, [1, 1.2, 1]));
      for (const x of [-1.9, 1.9]) G.push(part(box(0.5, 0.45, 0.02, 0.01), '#ffd36a', [x, 2.6, 1.21]));
      break;
    }
    case 'nha2tang': {
      // nhà hai tầng: tầng dưới đá, tầng trên gỗ, ban công trước có mái che cửa, hai ống khói
      L.push(
        part(box(6.2, 0.3, 4.8, 0.04), '#9a958c', [0, 0.15, 0], undefined, undefined, ST),
        part(box(5.6, 2.45, 3.8, 0.04), '#c9b59a', [0, 1.52, -0.3], undefined, undefined, ST),
        part(box(6.0, 0.2, 4.2, 0.03), '#6b4226', [0, 2.82, -0.3], undefined, undefined, W),
        part(box(5.8, 2.2, 4.0, 0.03), '#b5763f', [0, 4.0, -0.3], undefined, undefined, W),
        part(prism(2.6, 6.6), '#5a6f8f', [0, 5.6, -0.3], [0, PI / 2, 0], [1.066, 0.397, 1], ST),
        part(box(0.2, 0.18, 6.8, 0.03), '#3f4f6a', [0, 6.64, -0.3], [0, PI / 2, 0], undefined, ST),
        part(box(0.55, 1.7, 0.55, 0.05), '#8d8880', [2.2, 6.3, -1.2], undefined, undefined, ST),
        part(box(0.5, 1.4, 0.5, 0.05), '#8d8880', [-2.3, 6.1, -1.4], undefined, undefined, ST),
        part(box(1.25, 1.95, 0.08, 0.02), '#6b3a1e', [0, 1.28, 1.62], undefined, undefined, W),
        part(box(0.02, 1.85, 0.02, 0.005), '#3b2115', [0, 1.28, 1.67]),
        part(box(1.8, 0.14, 0.5, 0.02), '#9a958c', [0, 0.37, 1.95], undefined, undefined, ST),
        // ban công tầng trên, đỡ bởi hai cột: thành mái hiên che cửa chính
        part(box(3.2, 0.14, 1.0, 0.02), '#8a5530', [0, 2.86, 2.15], undefined, undefined, W),
        part(box(1.0, 1.8, 0.08, 0.02), '#6b3a1e', [0, 3.85, 1.72], undefined, undefined, W),
      );
      for (const x of [-1.5, 1.5]) L.push(part(cyl(0.09, 0.1, 2.7, 10), '#6b4226', [x, 1.45, 2.55], undefined, undefined, W));
      for (let i = 0; i < 11; i++) L.push(part(cyl(0.025, 0.025, 0.6, 5), '#6b4226', [-1.5 + i * 0.3, 3.23, 2.6], undefined, undefined, W));
      L.push(part(box(3.1, 0.07, 0.07, 0.01), '#6b4226', [0, 3.55, 2.6], undefined, undefined, W));
      for (const sx of [-1, 1]) L.push(part(box(0.07, 0.07, 0.9, 0.01), '#6b4226', [sx * 1.55, 3.55, 2.15], undefined, undefined, W));
      // ván gỗ tầng trên
      for (let i = 0; i < 6; i++) L.push(part(box(5.84, 0.04, 0.04, 0.005), '#8f5a2c', [0, 3.05 + i * 0.36, 1.71], undefined, undefined, W));
      // cửa sổ: tầng dưới 2, tầng trên 2 có cánh xanh
      for (const x of [-1.9, 1.9]) {
        L.push(part(box(0.95, 0.95, 0.08, 0.02), '#6b4226', [x, 1.55, 1.62], undefined, undefined, W), part(box(1.05, 0.15, 0.28, 0.02), '#8a5530', [x, 1.0, 1.72], undefined, undefined, W));
        G.push(part(box(0.78, 0.78, 0.02, 0.01), '#ffd36a', [x, 1.55, 1.65]));
        L.push(part(box(0.9, 0.85, 0.08, 0.02), '#6b4226', [x, 4.0, 1.72], undefined, undefined, W));
        G.push(part(box(0.72, 0.68, 0.02, 0.01), '#ffd36a', [x, 4.0, 1.75]));
        for (const s2 of [-1, 1]) L.push(part(box(0.32, 0.85, 0.05, 0.01), '#4f7a5a', [x + s2 * 0.62, 4.0, 1.75], undefined, undefined, W));
        for (let j = 0; j < 4; j++) L.push(part(sph(0.08, 8, 6), ['#f07aa8', '#e2502e', '#ffffff', '#f6bd3a'][j], [x - 0.3 + j * 0.2, 1.14, 1.78]));
      }
      G.push(part(box(0.84, 1.6, 0.02, 0.01), '#ffd36a', [0, 3.8, 1.77]));
      // cửa sổ mái nhỏ
      L.push(part(box(0.9, 0.7, 0.6, 0.02), '#b5763f', [0, 5.6, 1.1], undefined, undefined, W), part(prism(0.6, 0.8), '#5a6f8f', [0, 6.15, 1.1], [0, 0, 0], [1.2, 0.8, 1], ST));
      G.push(part(box(0.5, 0.4, 0.02, 0.01), '#ffd36a', [0, 5.6, 1.41]));
      for (const x of [-1.2, 1.2]) G.push(part(sph(0.15, 12, 10), '#e2502e', [x, 2.45, 2.45], undefined, [1, 1.2, 1]));
      break;
    }
    case 'nhaba': {
      // nhà ba gian: nền đá cao, ba gian cửa bức bàn, hiên cột tròn, mái ngói đầu đao cong
      L.push(
        part(box(7.6, 0.45, 5.6, 0.05), '#a39e95', [0, 0.22, -0.1], undefined, undefined, ST),
        part(box(6.6, 2.4, 3.2, 0.03), '#6b3a22', [0, 1.65, -0.6], undefined, undefined, W),
        part(prism(3.2, 7.8), '#a8392a', [0, 3.57, 0.15], [0, PI / 2, 0], [1.083, 0.4167, 1], ST),
        part(box(0.32, 0.3, 8.2, 0.04), '#8f2f1f', [0, 4.95, 0.15], [0, PI / 2, 0], undefined, ST),
        part(sph(0.3, 14, 10), '#f6bd3a', [0, 5.3, 0.15]),
        part(box(6.9, 0.16, 0.16, 0.02), '#5e2a18', [0, 2.75, 2.3], undefined, undefined, W),
      );
      for (let i = 0; i < 2; i++) L.push(part(box(2.8, 0.15, 0.42, 0.02), '#a39e95', [0, 0.37 - i * 0.15, 2.85 + i * 0.4], undefined, undefined, ST));
      // ba gian cửa: khung gỗ, song mắt cáo, ánh đèn sau giấy
      for (const bx of [-2.2, 0, 2.2]) {
        G.push(part(box(1.8, 1.9, 0.02, 0.01), '#ffd9a0', [bx, 1.5, 1.02]));
        for (let i = 0; i < 7; i++) L.push(part(box(0.04, 1.9, 0.05, 0.005), '#4a2414', [bx - 0.9 + i * 0.3, 1.5, 1.05], undefined, undefined, W));
        for (let i = 0; i < 5; i++) L.push(part(box(1.8, 0.04, 0.05, 0.005), '#4a2414', [bx, 0.6 + i * 0.45, 1.05], undefined, undefined, W));
        L.push(part(box(2.1, 0.14, 0.12, 0.02), '#5e2a18', [bx, 2.5, 1.04], undefined, undefined, W));
      }
      for (const x of [-3.3, -1.1, 1.1, 3.3]) L.push(part(cyl(0.13, 0.15, 2.4, 12), '#8a3a24', [x, 1.65, 2.3], undefined, undefined, W), part(cyl(0.2, 0.2, 0.12, 12), '#8d8880', [x, 0.5, 2.3], undefined, undefined, ST));
      // hàng ngói mặt trước (chân z 3.15, y 2.9; nóc z 0.15, y 4.9)
      for (let r = 0; r < 10; r++) {
        const t = r / 10;
        L.push(part(box(7.8, 0.06, 0.13, 0.01), r % 2 ? '#8f2f1f' : '#b4432f', [0, 2.97 + 2.0 * t, 3.12 - 3.0 * t], [0.588, 0, 0], undefined, ST));
      }
      // đầu đao: bốn góc mái cong vút lên, hai đầu nóc cuộn lên
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const z0 = 0.15 + sz * 3.0;
          L.push(
            part(
              limbTube(
                [
                  [sx * 3.6, 2.92, z0],
                  [sx * 4.05, 3.0, z0 + sz * 0.15],
                  [sx * 4.35, 3.5, z0 + sz * 0.3],
                ],
                0.16,
                0.05,
                8,
                10,
              ),
              '#8f2f1f',
              [0, 0, 0],
              undefined,
              undefined,
              ST,
            ),
          );
        }
      for (const sx of [-1, 1])
        L.push(
          part(
            limbTube(
              [
                [sx * 3.9, 4.95, 0.15],
                [sx * 4.3, 5.05, 0.15],
                [sx * 4.4, 5.5, 0.15],
              ],
              0.17,
              0.06,
              8,
              10,
            ),
            '#8f2f1f',
            [0, 0, 0],
            undefined,
            undefined,
            ST,
          ),
        );
      for (const x of [-2.2, 2.2]) G.push(part(sph(0.18, 12, 10), '#e2502e', [x, 2.35, 2.3], undefined, [1, 1.25, 1]));
      L.push(part(sph(0.45, 14, 10), '#7a4a2a', [3.35, 0.8, -2.3], undefined, [1, 1.1, 1], ST), part(cyl(0.3, 0.3, 0.05, 14), '#4a6a7a', [3.35, 1.26, -2.3]));
      break;
    }
  }
  if (L.length) g.add(mk(L));
  if (G.length) g.add(mk(G, glow));
  return g;
}
const floorDiv = (i) => (i < 2 ? 0 : 1);

/** Bản xem trước trong suốt của công trình khi đang chọn chỗ đặt. */
export function ghostOf(obj, mat) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.material = mat;
      o.castShadow = o.receiveShadow = false;
    }
  });
  return obj;
}
export { grp };
