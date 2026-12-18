// Đầu người: da, tóc, lông mày, mũi, miệng. Mỗi kiểu tóc là một mục trong HAIRS, thêm kiểu mới chỉ cần thêm một mục.
import { T3, PI, sin, cos, max, abs, sqrt, part, sph, cone, torus, blob, limbTube, CLS } from './kit.js';
import { mk } from './materials.js';
import { FABRIC } from './data.js';

const C3 = CLS.cloth;

// đầu là elip tâm (0, HY, 0), bán kính HR. zs: mặt trước của đầu tại (x, y).
export const HY = 0.3,
  HR = [0.34, 0.3, 0.3];
export const zs = (x, y) => HR[2] * sqrt(max(0, 1 - (x / HR[0]) ** 2 - ((y - HY) / HR[1]) ** 2));
export const onFace = (x, y, dz = 0) => [x, y, zs(x, y) + dz];

export const SKIN = ['#f3c4a0', '#e6ad86', '#cf9166', '#a26a48'];
export const HAIRC = ['#34241e', '#5b3826', '#8f5a36', '#c99256', '#433a58'];
const tone = (c, k) => '#' + new T3.Color(c).multiplyScalar(k).getHexString();

/* Bộ dựng truyền cho từng kiểu tóc (o):
   P     khối elip nặn liền với đầu: [tâm, bán kính, màu, nghiêng quanh x]
   F     part rời gắn lên đầu
   hc    màu tóc, c2 màu dây buộc
   tight đang đội mũ len (ôm sát đầu): không mái, không gì nhô lên trên vành
   cap   độ cao vành mũ: tóc rời cao hơn mức này thì bỏ, kẻo chọc thủng mũ */
function kitOf(hc, c2, hat) {
  const o = { P: [], F: [], hc, c2, tight: hat == 'mulen', cap: hat == 'mulen' ? 0.36 : hat == 'rom' ? 0.44 : 9 };
  o.lump = (p, r, rx) => o.P.push([p, r, hc, rx]);
  o.both = (p, r, rx) => [1, -1].forEach((s) => o.lump([s * p[0], p[1], p[2]], r, rx));
  // một lọn mái ở góc a quanh đầu (0 là chính giữa trán), cao y, nghiêng theo dốc trán
  o.lock = (a, y, r = [0.086, 0.085, 0.048]) => {
    if (o.tight) return;
    const q = sqrt(max(0, 1 - ((y - HY) / HR[1]) ** 2));
    o.lump([sin(a) * (HR[0] * q + 0.012), y, cos(a) * (HR[2] * q + 0.012)], r, -0.7);
  };
  // mái: bang (bằng, sát trên mắt), giua (rẽ ngôi giữa), lech (rẽ lệch, thấp bên trái), ngan (mái ngắn đều)
  o.fringe = (k) => {
    if (k == 'bang') for (const a of [-0.64, -0.32, 0, 0.32, 0.64]) o.lock(a, 0.5 + abs(a) * 0.015, [0.078, 0.088, 0.042]);
    if (k == 'giua')
      for (const s of [1, -1])
        for (const [a, y] of [
          [0.15, 0.574],
          [0.33, 0.558],
          [0.52, 0.536],
          [0.71, 0.506],
          [0.9, 0.468],
        ])
          o.lock(s * a, y, [0.078, 0.085, 0.048]);
    if (k == 'lech') [-1.12, -0.78, -0.42, -0.06, 0.3, 0.66, 1.02].forEach((a, i) => o.lock(a, 0.505 + i * 0.0085));
    if (k == 'ngan') for (const a of [-1.1, -0.74, -0.37, 0, 0.37, 0.74, 1.1]) o.lock(a, 0.522);
  };
  // cạo sát: chỉ nhô khỏi da đầu vài mm, hai khối gần trùng nhau nên mép tóc phải vẽ theo đường chân tóc
  o.shave = (k = 0.9) => {
    o.lump([0, 0.342, -0.014], [0.347, 0.272, 0.302]);
    const st = (e0, e1, v) => ((v = Math.min(1, max(0, (v - e0) / (e1 - e0)))), v * v * (3 - 2 * v));
    o.mask = (x, y, z) => {
      const a = abs(Math.atan2(x, z)),
        line = 0.475 - 0.115 * st(0.75, 1.15, a) - 0.17 * st(1.75, 2.3, a); // trán, trên tai, gáy
      return st(-0.012, 0.022, y - line) * k; // k: độ đậm, càng nhỏ càng lộ da đầu
    };
  };
  // khối tóc lùi ra sau: mép tóc trước do các lọn mái quyết định
  o.back = () => (o.lump([0, 0.375, -0.055], [0.35, 0.265, 0.295]), o.lump([0, 0.27, -0.12], [0.295, 0.17, 0.2]));
  // tóc nữ phủ kín hai bên. front: khối tóc tự tràn xuống trán (đi với mái bằng); không thì chừa trán cho mái rẽ
  o.full = (front) => {
    if (front) o.lump([0, 0.335, -0.03], [0.352, 0.3, 0.32]);
    else (o.back(), o.lump([0, 0.3, -0.09], [0.352, 0.27, 0.255]));
    o.both([0.298, 0.31, 0.0], [0.062, 0.16, 0.13]); // nối lọn mai với tóc sau, không hở da ở mang tai
    o.both([0.298, o.tight ? 0.25 : 0.3, 0.12], [0.052, o.tight ? 0.12 : 0.16, 0.065]);
  };
  o.nape = () => o.lump([0, 0.23, -0.1], [0.29, 0.17, 0.22]); // tóc buộc lên vẫn phủ kín gáy
  o.tie = (p, r, rot = [0, 0, 0], w = 0.022) => o.F.push(part(torus(r, w, 8, 24), c2, p, rot, undefined, C3));
  o.tail = (pts, r0, r1, k = 1) => o.F.push(part(limbTube(pts, r0, r1, 16, 10), tone(hc, k)));
  // tóc thả sau lưng: các lọn sát nhau từ mang tai này sang mang tai kia, gốc giấu trong khối tóc; wave: độ gợn sóng
  o.long = (low, n, spread, wave = 0) => {
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1,
        a = PI + u * spread,
        end = low + abs(u) * 0.05 + (i % 2) * 0.025,
        pts = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8,
          w = wave * Math.min(1, t * 2.5),
          R = 0.225 + 0.085 * sin(Math.min(1, t * 2.2) * PI * 0.5) + w * 0.7 * sin(t * 12),
          b = a + w * 2.6 * cos(t * 12 + (i % 2) * 0.5);
        pts.push([sin(b) * R * 1.06, 0.34 + (end - 0.34) * t, cos(b) * R - 0.015]);
      }
      const k = i % 2 ? 0.9 : 1.06;
      o.tail(pts, 0.07, 0.045, k);
      o.F.push(part(sph(0.045, 10, 8), tone(hc, k), pts[8], undefined, [1, 1.2, 1])); // đầu lọn tròn
    }
  };
  // bím theo đường pts: các đốt so le, buộc dây ở cuối
  o.braid = (pts, n, r0, r1, end = true) => {
    const cv = new T3.CatmullRomCurve3(pts.map((p) => new T3.Vector3(...p)), !end);
    for (let i = 0; i < n; i++) {
      const t = i / (end ? n - 1 : n),
        p = cv.getPointAt(t),
        d = cv.getTangentAt(t),
        s = i % 2 ? 1 : -1,
        r = r0 + (r1 - r0) * t;
      // đốt lệch sang hai bên đường bím, theo phương vuông góc với đường và với trục đứng (hoặc trục đứng khi bím nằm ngang)
      const q = abs(d.y) > 0.6 ? new T3.Vector3(-d.z, 0, d.x).normalize() : new T3.Vector3(0, 1, 0);
      o.F.push(part(sph(r, 12, 8), tone(hc, i % 2 ? 0.9 : 1.08), [p.x + q.x * s * r * 0.22, p.y + q.y * s * r * 0.22, p.z + q.z * s * r * 0.22], undefined, [1.05, 1.1, 0.95]));
    }
    if (!end) return;
    const e = cv.getPointAt(1);
    o.F.push(part(sph(r1 * 0.95, 10, 8), c2, [e.x, e.y - r1 * 0.95, e.z], undefined, [1.4, 0.7, 1.1], C3), part(sph(r1 * 0.7, 8, 6), hc, [e.x, e.y - r1 * 1.8, e.z], undefined, [1, 1.3, 1]));
  };
  // cuộn tròn rải đều theo xoắn ốc trên elip tâm c bán kính r; low: góc thấp nhất (-1 là đáy)
  o.curls = (n, c, r, low, size, face) => {
    for (let i = 0; i < n; i++) {
      const u = 1 - (i / (n - 1)) * (1 - low),
        a = i * 2.4,
        s = sqrt(max(0, 1 - u * u)),
        p = [sin(a) * s * r[0] + c[0], c[1] + u * r[1], cos(a) * s * r[2] + c[2]];
      if (p[1] > o.cap || (p[2] > face && p[1] < 0.5)) continue; // chừa mặt và mũ
      o.F.push(part(sph(size + (i % 3) * size * 0.1, 10, 8), tone(hc, 0.92 + (i % 3) * 0.09), p));
    }
  };
  // một hàng cuộn trước trán
  o.curlFringe = (y, size) => {
    if (o.cap < 0.4) return;
    for (let i = 0; i < 7; i++) {
      const a = -1.05 + i * 0.35;
      o.F.push(part(sph(size + (i % 2) * 0.008, 10, 8), tone(hc, i % 2 ? 0.92 : 1.08), [sin(a) * 0.275, y + (i % 2) * 0.02, cos(a) * 0.245]));
    }
  };
  return o;
}

/* Kiểu tóc: n tên, nam: kiểu của nam (lộ tai, có lông mày), che: mái che mất lông mày nên bỏ, f(o): dựng. Kiểu tóc quyết định nam hay nữ,
   nên bộ đồ không cần trường giới tính. Kiểu đầu tiên của mỗi bên là mặc định khi bấm Nam hoặc Nữ. */
export const HAIRS = {
  gon: { n: 'Cắt gọn', nam: 1, f: (o) => (o.back(), o.fringe('lech')) },
  giua: { n: 'Rẽ ngôi giữa', nam: 1, f: (o) => (o.back(), o.fringe('giua')) },
  bat: {
    n: 'Đầu nấm',
    nam: 1,
    che: 1,
    f: (o) => {
      o.lump([0, 0.39, -0.035], [o.tight ? 0.35 : 0.372, 0.25, 0.3]);
      o.lump([0, 0.3, -0.11], [0.31, 0.14, 0.215]);
      for (const a of [-1.15, -0.77, -0.385, 0, 0.385, 0.77, 1.15]) o.lock(a, 0.512, [0.085, 0.078, 0.055]);
    },
  },
  vuot: {
    n: 'Vuốt ngược',
    nam: 1,
    f: (o) => {
      o.back();
      if (o.tight) return;
      for (const a of [-1.1, -0.74, -0.37, 0, 0.37, 0.74, 1.1]) o.lock(a, 0.545, [0.08, 0.07, 0.045]);
      // chỏm bồng trước trán, vuốt ra sau
      for (const x of [-0.13, 0, 0.13]) o.lump([x, o.cap < 1 ? 0.57 : 0.615, 0.1], [0.085, 0.075, 0.15], -0.25);
    },
  },
  dung: {
    n: 'Tóc dựng',
    nam: 1,
    f: (o) => {
      o.back();
      o.fringe('ngan');
      if (o.cap < 1) return;
      // các chỏm nhọn mập mọc từ mặt khối tóc, ngả dần ra ngoài
      for (const [n, r, h, off] of [
        [1, 0, 0.2, 0],
        [5, 0.15, 0.2, 0.3],
        [8, 0.255, 0.17, 0.1],
      ])
        for (let i = 0; i < n; i++) {
          const a = off + (i / n) * PI * 2,
            tilt = r * 3.4,
            y = 0.375 + 0.265 * sqrt(max(0, 1 - (r / 0.33) ** 2)),
            g = cone(0.105, h, 14);
          g.rotateX(tilt).rotateY(a);
          o.F.push(part(g, o.hc, [sin(a) * (r + sin(tilt) * h * 0.22), y + cos(tilt) * h * 0.22, cos(a) * (r * 0.9 + sin(tilt) * h * 0.22) - 0.045]));
        }
    },
  },
  xoan: {
    n: 'Tóc xoăn',
    nam: 1,
    f: (o) => {
      o.back();
      o.fringe('ngan');
      o.curls(46, [0, 0.375, -0.055], [0.335, 0.255, 0.285], o.cap < 1 ? -0.6 : -0.15, 0.07, 0.06);
      o.curlFringe(0.5, 0.062);
    },
  },
  dinh: {
    n: 'Đầu đinh',
    nam: 1,
    f: (o) => o.shave(),
  },
  mao: {
    n: 'Mào gà',
    nam: 1,
    f: (o) => {
      o.shave(0.8);
      if (o.cap < 1) return;
      // hàng chỏm nhọn chạy từ trán qua đỉnh xuống gáy, cao nhất ở đỉnh; đội mũ ôm đầu thì giấu hết
      for (let i = 0; i < 10; i++) {
        const a = 0.72 + i * 0.235, // 0 là trước mặt, PI/2 là đỉnh
          h = 0.13 + 0.09 * sin((i / 9) * PI),
          y = HY + sin(a) * (0.3 + h * 0.3);
        const g = cone(0.085, h, 14);
        g.scale(0.62, 1, 1).rotateX(PI / 2 - a);
        o.F.push(part(g, tone(o.hc, i % 2 ? 0.92 : 1.08), [0, y, cos(a) * (0.3 + h * 0.3) - 0.005]));
      }
    },
  },
  chom: {
    n: 'Búi cao',
    nam: 1,
    f: (o) => {
      o.back();
      for (const a of [-1.1, -0.74, -0.37, 0, 0.37, 0.74, 1.1]) o.lock(a, 0.545, [0.08, 0.07, 0.045]);
      // đội mũ ôm đầu thì búi thấp sau gáy
      if (o.cap < 1) (o.lump([0, 0.3, -0.4], [0.09, 0.085, 0.085]), o.tie([0, 0.3, -0.352], 0.074, [0, 0, 0], 0.018));
      else (o.lump([0, 0.69, -0.15], [0.088, 0.082, 0.088]), o.tie([0, 0.636, -0.145], 0.066, [PI / 2 - 0.35, 0, 0], 0.02));
    },
  },
  langtu: {
    n: 'Tóc lãng tử',
    nam: 1,
    f: (o) => {
      o.back();
      o.fringe('lech');
      o.both([0.3, 0.27, -0.09], [0.06, 0.15, 0.08]);
      o.long(-0.04, 11, 1.15, 0.008);
    },
  },

  ngan: {
    n: 'Tóc ngắn',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      // phồng sau gáy và hai bên mang tai
      o.lump([0, 0.21, -0.08], [0.3, 0.18, 0.22]);
      o.both([0.262, 0.19, -0.02], [0.09, 0.16, 0.16]);
    },
  },
  tem: {
    n: 'Tóc tém',
    f: (o) => {
      o.back();
      o.fringe('lech');
      o.lock(-0.95, 0.44, [0.07, 0.1, 0.045]);
      if (!o.tight) o.both([0.296, 0.42, 0.1], [0.052, 0.1, 0.07]);
      o.both([0.318, 0.33, 0.03], [0.045, 0.13, 0.09]);
      o.both([0.2, 0.14, -0.2], [0.09, 0.08, 0.08]);
      o.lump([0, 0.14, -0.23], [0.1, 0.1, 0.07]);
    },
  },
  dai: { n: 'Tóc dài', f: (o) => (o.full(1), o.fringe('bang'), o.nape(), o.long(-0.32, 13, 1.35)) },
  song: { n: 'Gợn sóng', f: (o) => (o.full(), o.fringe('giua'), o.nape(), o.long(-0.27, 13, 1.4, 0.024)) },
  nua: {
    n: 'Buộc nửa đầu',
    f: (o) => {
      o.full();
      o.fringe('lech');
      o.nape();
      o.long(-0.28, 13, 1.35);
      // nơ vải sau đầu
      const y = o.tight ? 0.31 : 0.44,
        z = -0.385;
      for (const s of [1, -1]) o.F.push(part(sph(0.085, 14, 10), o.c2, [s * 0.085, y + 0.01, z], [0, 0, s * 0.4], [1.2, 0.75, 0.45], C3), part(limbTube([[s * 0.02, y, z], [s * 0.05, y - 0.1, z - 0.03], [s * 0.075, y - 0.2, z - 0.02]], 0.022, 0.03, 8, 8), o.c2, undefined, undefined, undefined, C3));
      o.F.push(part(sph(0.04, 12, 8), o.c2, [0, y, z - 0.02], undefined, undefined, C3));
    },
  },
  duoi: {
    n: 'Đuôi ngựa',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      o.nape();
      o.lump([0, 0.44, -0.3], [0.09, 0.08, 0.08]);
      o.tail([[0, 0.45, -0.33], [0, 0.43, -0.44], [0, 0.28, -0.5], [0, 0.1, -0.47], [0, -0.02, -0.41]], 0.075, 0.025);
      o.tie([0, 0.445, -0.36], 0.07, [0.2, 0, 0]);
    },
  },
  haiduoi: {
    n: 'Hai chùm',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      o.nape();
      const y = o.tight ? 0.28 : 0.4;
      for (const s of [1, -1]) {
        o.tail([[s * 0.31, y, -0.08], [s * 0.42, y + 0.02, -0.09], [s * 0.48, y - 0.12, -0.08], [s * 0.45, y - 0.28, -0.05], [s * 0.42, y - 0.36, -0.03]], 0.072, 0.022);
        o.tie([s * 0.36, y + 0.01, -0.085], 0.064, [0, PI / 2, 0]);
      }
    },
  },
  bui: {
    n: 'Búi tóc',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      o.nape();
      const y = o.tight ? 0.27 : o.cap < 1 ? 0.36 : 0.43; // đội mũ thì búi hạ xuống dưới vành
      o.lump([0, y, -0.4], [0.145, 0.135, 0.13]);
      o.tie([0, y, -0.345], 0.122, [-0.12, 0, 0]);
    },
  },
  haibui: {
    n: 'Hai búi',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      o.nape();
      // đội mũ ôm đầu thì hai búi thấp sau mang tai
      for (const s of [1, -1])
        if (o.cap < 1) (o.lump([s * 0.27, 0.22, -0.25], [0.1, 0.095, 0.095]), o.tie([s * 0.23, 0.225, -0.21], 0.08, [0, s * 0.82, 0], 0.018));
        else (o.lump([s * 0.235, 0.625, -0.06], [0.11, 0.1, 0.1]), o.tie([s * 0.2, 0.572, -0.055], 0.085, [PI / 2, s * -0.62, 0], 0.02));
    },
  },
  bim: {
    n: 'Hai bím',
    f: (o) => {
      o.full(1);
      o.fringe('bang');
      o.nape();
      for (const s of [1, -1]) o.braid([[s * 0.27, 0.24, -0.1], [s * 0.3, 0.06, -0.01], [s * 0.315, -0.12, 0.07]], 6, 0.058, 0.044);
    },
  },
  bimlech: {
    n: 'Bím lệch',
    f: (o) => {
      o.full();
      o.fringe('lech');
      o.nape();
      o.braid([[0.1, 0.16, -0.27], [0.28, 0.08, -0.17], [0.345, -0.02, 0.02], [0.31, -0.16, 0.17], [0.25, -0.3, 0.25]], 10, 0.07, 0.045);
    },
  },
  van: {
    n: 'Vấn tóc',
    f: (o) => {
      o.full();
      o.fringe('giua');
      o.nape();
      if (o.tight) return;
      // bím quấn một vòng quanh đầu, hơi cao ở phía trước
      const ring = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        ring.push([sin(a) * 0.305, 0.5 + cos(a) * 0.035, cos(a) * 0.265 - 0.045]);
      }
      o.braid(ring, 28, 0.056, 0.056, false);
    },
  },
  xu: {
    n: 'Tóc xù',
    f: (o) => {
      o.full(1);
      o.nape();
      o.curls(70, [0, 0.33, -0.06], [0.37, 0.31, 0.32], -0.72, 0.082, 0.1);
      o.curlFringe(0.5, 0.06);
    },
  },
};
export const HAIR0 = 'gon';

/**
 * Đầu người: da mịn, tóc nặn liền một khối với đầu. Mép tóc là chỗ khối tóc trồi ra khỏi khối đầu,
 * nên tự ôm theo trán và mang tai. Thêm vào head (pivot của đầu) mesh đầu; phần rời (mũi, miệng, đuôi tóc, bím) đẩy vào face.
 */
export function humanHead(look, opt, head, face) {
  const skin = SKIN[look.sk] || SKIN[0],
    hc = HAIRC[look.hc] || HAIRC[0],
    H = HAIRS[look.hair] || HAIRS[HAIR0],
    o = kitOf(hc, FABRIC[look.c2] || FABRIC[1], look.hat);
  o.P.push([[0, HY, 0], HR, skin]);
  if (H.nam) {
    // tai, tóc mai
    for (const s of [1, -1]) {
      o.P.push([[s * 0.34, 0.265, 0.005], [0.042, 0.066, 0.05], skin]);
      o.lump([s * 0.306, 0.4, 0.075], [0.04, 0.09, 0.06]);
    }
  }
  H.f(o);
  if (H.nam && !H.che)
    for (const s of [1, -1])
      face.push(part(limbTube([[0.088, 0.424], [0.135, 0.433], [0.182, 0.418]].map(([x, y]) => onFace(s * x, y, o.mask ? 0.011 : 0.001)), 0.009, 0.007, 8, 6), hc)); // cạo sát: trán dày thêm 1 cm
  // màu trộn giữa da và tóc ở mép tóc: kéo gọn lại cho mép tóc rõ mà vẫn mềm.
  // Trên tóc: sọc sáng tối theo sợi và một vệt bóng chạy vòng quanh đầu (kiểu tóc hoạt hình).
  const A = new T3.Color(skin),
    B = new T3.Color(hc),
    HL = B.clone().multiplyScalar(2.6).add(new T3.Color(0.1, 0.085, 0.08)),
    d = [B.r - A.r, B.g - A.g, B.b - A.b],
    dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1,
    ss = (e) => (e <= 0 ? 0 : e >= 1 ? 1 : e * e * (3 - 2 * e));
  const hg = blob(o.P, {
    k: 0.035,
    res: opt.res ? max(opt.res, 44) : 56,
    post: (c, x, y, z) => {
      const m = ((c.r - A.r) * d[0] + (c.g - A.g) * d[1] + (c.b - A.b) * d[2]) / dd,
        t = o.mask ? o.mask(x, y, z) : ss((m - 0.3) / 0.4),
        a = Math.atan2(x, z + 0.03),
        strand = 0.78 + 0.45 * (0.5 + 0.5 * sin(a * 38 + y * 9)),
        band = 1 - ss(abs(y - 0.46 - 0.012 * sin(a * 9)) / 0.04);
      c.copy(B).multiplyScalar(strand).lerp(HL, band * 0.5);
      c.lerp(A, 1 - t);
    },
  });
  head.add(mk([part(hg, null, [0, 0, 0], [0, 0, 0], [1, 1, 1], CLS.plain)]));
  // mũi nhỏ và miệng cười
  face.push(part(sph(0.024, 12, 8), skin, onFace(0, 0.235, -0.008), undefined, [1.15, 0.8, 0.75]));
  face.push(part(limbTube([-0.05, -0.025, 0, 0.025, 0.05].map((x) => onFace(x, 0.178 - 0.017 * (1 - (x / 0.05) ** 2), 0.003)), 0.008, 0.008, 10, 5), '#7a3324'));
  face.push(...o.F);
}
