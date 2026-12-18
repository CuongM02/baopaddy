// Mô hình các mảnh nhà tự ghép: móng, cột, tường, cửa, sàn, cầu thang, lan can theo ba vật liệu (gỗ, đá, tre),
// và mái tự nối liền nhau. Chỉ có hình, không có luật ghép (frame.js).
// Gốc của mảnh cạnh (tường, cửa, lan can) ở giữa cạnh, chạy dọc trục x, mặt ngoài hướng +z, chân ở y = 0.
// Gốc của mảnh ô (móng, sàn, cầu thang) ở giữa ô, mặt sàn ở y = 0.
import { T3, PI, sin, cos, abs, min, max, floor, hypot, C, part, bake, cyl, limbTube, sph, CLS } from './kit.js';
import { std, MASKS } from './materials.js';

/** Cạnh một ô nhà và chiều cao một tầng (mét). Một ô nhà rộng bằng hai ô đất. */
export const S = 2.6,
  WH = 2.6;
/** Ô cửa chính: nửa bề rộng và chiều cao. Bề cao một bậc thềm, bề sâu một bậc. */
export const DW = 0.62,
  DH = 2.1,
  STEPH = 0.2,
  STEPD = 0.3,
  STEPW = 1.7;
const { wood: W, stone: ST, straw: SW, leaf: LF } = CLS;

/* ---------- vật liệu có thể cắt để nhìn vào trong nhà ----------
 * uCA: xyz chân người chơi, w độ cắt 0..1. uCB: xy hướng từ người tới máy quay, z độ cao cắt mái, w độ cao chân tường còn chừa.
 * Đang ở trong nhà: bỏ mái và tầng trên, tường phía máy quay chỉ chừa chân tường. Đứng ngoài bị nhà che: khoét lỗ nhỏ quanh người. */
export const CUT = { a: { value: new T3.Vector4() }, b: { value: new T3.Vector4(0, 1, 99, 0) }, hole: { value: 0.15 } };
const CUTF = `if(!gl_FrontFacing)diffuseColor.rgb=vec3(.09,.05,.03);
if(uCA.w>0.){vec2 q=vWP.xz-uCA.xz;if(dot(q,q)<500.&&(vWP.y>uCB.z+(1.-uCA.w)*5.||(dot(q,uCB.xy)>.55&&vWP.y>uCB.w+(1.-uCA.w)*4.)))discard;}
else if(uPD>0.){vec2 sc=(gl_FragCoord.xy/uRes-vec2(.5,.47))*vec2(uRes.x/uRes.y,1.);float z=1./gl_FragCoord.w;if(z<uPD-.9&&length(sc)<uHole*smoothstep(0.,.02,h2(floor(gl_FragCoord.xy))-smoothstep(uHole*.7,uHole,length(sc))))discard;}`;
/** Vật liệu mảnh nhà. a: uniform uCA riêng (nhà không có người ở trong thì để độ cắt luôn bằng 0). */
const houseM = (a) =>
  std(
  { vertexColors: true, side: T3.DoubleSide, shadowSide: T3.BackSide },
  {
    ...MASKS.detail,
    vh: MASKS.detail.vh + 'varying vec3 vWP;',
    fh: MASKS.detail.fh + 'varying vec3 vWP;uniform vec4 uCA,uCB;uniform float uHole;',
    v:
      MASKS.detail.v +
      `
#ifdef USE_INSTANCING
vWP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vWP=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`,
    color: CUTF + MASKS.detail.color,
    u: { uCA: a, uCB: CUT.b, uHole: CUT.hole },
  },
  );
export const cutM = houseM(CUT.a),
  wallM = houseM({ value: new T3.Vector4() });

/* ---------- khối vát cạnh ít đỉnh ---------- */
/** Như box() trong kit.js nhưng chỉ 44 tam giác: một bức tường có vài chục khối, một ngôi nhà có cả trăm bức. */
export function chunk(x, y, z, b = min(x, y, z) * 0.18) {
  const h = [x / 2, y / 2, z / 2],
    P = [],
    N = [];
  // đỉnh ở góc s, thuộc mặt vuông góc trục k
  const v = (s, k) => [0, 1, 2].map((a) => s[a] * (a == k ? h[a] : h[a] - b)),
    n = (s, k) => [0, 1, 2].map((a) => (a == k ? s[a] : 0));
  const tri = (L) => {
    const [p, q, r] = L.map((o) => v(...o)),
      m = L.map((o) => n(...o)),
      u = q.map((t, i) => t - p[i]),
      w = r.map((t, i) => t - p[i]),
      g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      d = [0, 1, 2].reduce((t, i) => t + g[i] * (m[0][i] + m[1][i] + m[2][i]), 0);
    for (const i of d < 0 ? [0, 2, 1] : [0, 1, 2]) {
      P.push(...[p, q, r][i]);
      N.push(...m[i]);
    }
  };
  const quad = (a, b_, c, d) => (tri([a, b_, c]), tri([a, c, d]));
  for (let k = 0; k < 3; k++) {
    const i = (k + 1) % 3,
      j = (k + 2) % 3,
      S3 = (sk, si, sj) => {
        const s = [0, 0, 0];
        s[k] = sk;
        s[i] = si;
        s[j] = sj;
        return s;
      };
    for (const q of [-1, 1]) {
      quad([S3(q, -1, -1), k], [S3(q, 1, -1), k], [S3(q, 1, 1), k], [S3(q, -1, 1), k]);
      // cạnh vát giữa mặt k và mặt i, chạy dọc trục j
      for (const r of [-1, 1]) quad([S3(q, r, -1), k], [S3(q, r, -1), i], [S3(q, r, 1), i], [S3(q, r, 1), k]);
    }
  }
  for (const a of [-1, 1])
    for (const c of [-1, 1])
      for (const d of [-1, 1])
        tri([
          [[a, c, d], 0],
          [[a, c, d], 1],
          [[a, c, d], 2],
        ]);
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
  return g;
}
/** Số ngẫu nhiên cố định theo vị trí, để dựng lại bao nhiêu lần vẫn ra cùng một hình. */
const hs = (a, b = 0, c = 0) => {
  const s = sin(a * 127.1 + b * 311.7 + c * 74.7 + 1.3) * 43758.5453;
  return s - floor(s);
};
const bk = (x, y, z, c, p, r, cls = W, b) => part(chunk(x, y, z, b), c, p, r, undefined, cls);

const COL = {
  go: { a: ['#c98b50', '#bb7d45', '#d39a5e', '#c18449'], d: '#7c4a28', m: '#96592f', l: '#d6a060' },
  da: { a: ['#a9a49b', '#b4aea2', '#9a958c', '#bdb6a9', '#a59f94'], d: '#7d7974', m: '#8f8b86', l: '#c3bdb0' },
  tre: { a: ['#dcb962', '#d0ab52', '#e6c777', '#c69f48'], d: '#8a6231', m: '#a8823c', l: '#ebd18a' },
};
const pick = (L, i) => L[floor(hs(i, 3.7) * L.length) % L.length];

/* ---------- tường ---------- */
const HL = S / 2 - 0.09, // nửa chiều dài tường, hai đầu chui vào trụ góc
  TOP = 2.4, // trên đó là thanh xà
  OPEN = { cuaso: [-0.6, 0.6, 0.9, 2.1], cua: [-DW, DW, 0, DH] };
/** Các đoạn của [a, b] còn lại sau khi bỏ khoảng [c, d]. */
const cutSeg = (a, b, c, d) =>
  [
    [a, min(b, c)],
    [max(a, d), b],
  ].filter(([p, q]) => q - p > 0.02);
function wallParts(k, m) {
  const L = [],
    c = COL[m],
    o = OPEN[k];
  if (m == 'tre') {
    // phên tre: hàng ống tre đứng, ba nẹp ngang buộc lạt
    const n = 19,
      w = (2 * HL) / n;
    for (let i = 0; i < n; i++) {
      const x = -HL + (i + 0.5) * w,
        segs = o && x > o[0] && x < o[1] ? cutSeg(0, TOP, o[2], o[3]) : [[0, TOP]];
      for (const [a, b] of segs) {
        L.push(part(cyl(w * 0.53, w * 0.53, b - a, 7), pick(c.a, i + 1), [x, (a + b) / 2, 0], [0, i, 0], undefined, SW));
        for (let y = a + 0.3 + hs(i) * 0.4; y < b - 0.05; y += 0.75) L.push(part(cyl(w * 0.58, w * 0.58, 0.035, 7), c.m, [x, y, 0], undefined, undefined, SW));
      }
    }
    for (const y of [0.35, 1.2, 2.15])
      for (const [a, b] of o && y > o[2] - 0.05 && y < o[3] ? cutSeg(-HL, HL, o[0], o[1]) : [[-HL, HL]])
        for (const z of [-0.09, 0.09]) L.push(part(cyl(0.032, 0.032, b - a, 6), c.d, [(a + b) / 2, y, z], [0, 0, PI / 2], undefined, SW));
  } else if (m == 'da') {
    // đá hộc xây: lõi vữa, từng viên lồi ra hai mặt
    for (let r = 0; r < 8; r++) {
      const y = r * 0.3 + 0.15,
        hit = o && y > o[2] && y < o[3];
      for (const [a, b] of hit ? cutSeg(-HL, HL, o[0], o[1]) : [[-HL, HL]]) {
        L.push(bk(b - a, 0.31, 0.13, '#8d8678', [(a + b) / 2, y, 0], undefined, ST, 0.005));
        const n = max(1, Math.round((b - a) / 0.52)),
          off = r % 2 && n > 1 ? 0.12 : 0;
        for (let i = 0, x = a; i < n; i++) {
          const e = i == n - 1 ? b : a + ((i + 1) * (b - a)) / n + (off ? off : -off) + (hs(r, i) - 0.5) * 0.1,
            w = e - x;
          L.push(bk(w - 0.025, 0.272, 0.2 + hs(i, r) * 0.05, pick(c.a, r * 7 + i), [x + w / 2, y, 0], undefined, ST, 0.045));
          x = e;
        }
      }
    }
  } else {
    // ván ngang chồng mí
    for (let r = 0; r < 8; r++) {
      const y = r * 0.3 + 0.15,
        hit = o && y > o[2] && y < o[3];
      for (const [a, b] of hit ? cutSeg(-HL, HL, o[0], o[1]) : [[-HL, HL]]) {
        const j = !hit && r % 2 ? (hs(r) - 0.5) * 1.2 : null; // mối nối giữa hai tấm ván
        for (const [p, q] of j == null ? [[a, b]] : cutSeg(a, b, j - 0.004, j + 0.004))
          L.push(bk(q - p, 0.315, 0.12, pick(c.a, r * 5 + p * 3 + (o ? 2 : 0)), [(p + q) / 2, y, 0], [0.045, 0, 0], W, 0.022));
      }
    }
  }
  // xà ngang trên đầu tường, thanh chân tường
  const beam = m == 'da' ? COL.go.m : c.d;
  if (m == 'tre') L.push(part(cyl(0.1, 0.1, 2 * HL, 9), c.d, [0, TOP + 0.09, 0], [0, 0, PI / 2], undefined, SW));
  else L.push(bk(2 * HL, 0.19, 0.22, beam, [0, TOP + 0.095, 0]));
  if (k != 'cua') L.push(bk(2 * HL, 0.1, 0.2, m == 'da' ? c.d : c.d, [0, 0.05, 0], undefined, m == 'da' ? ST : m == 'tre' ? SW : W));
  const f = m == 'tre' ? COL.tre.d : '#6b4226';
  if (k == 'cuaso') {
    const [x0, x1, y0, y1] = o,
      my = (y0 + y1) / 2;
    for (const x of [x0, x1]) L.push(bk(0.1, y1 - y0 + 0.1, 0.24, f, [x, my, 0]));
    L.push(bk(x1 - x0 + 0.22, 0.1, 0.26, f, [0, y1, 0]), bk(x1 - x0 + 0.36, 0.08, 0.36, f, [0, y0, 0.03]));
    L.push(bk(0.045, y1 - y0, 0.05, f, [0, my, 0]), bk(x1 - x0, 0.045, 0.05, f, [0, my, 0]));
    // hai cánh chớp mở ra ngoài
    const sc = m == 'tre' ? COL.tre.a : m == 'da' ? ['#4f7f86', '#5b8d94'] : ['#8fae6a', '#83a35f'];
    for (const s of [-1, 1]) {
      const cx = s * (x1 + 0.06 + 0.29);
      for (let i = 0; i < 2; i++) L.push(bk(0.05, 1.16, 0.045, f, [cx + (i ? 0.26 : -0.26), my, 0.15]));
      for (let i = 0; i < 7; i++) L.push(bk(0.5, 0.13, 0.03, sc[i % 2], [cx, y0 + 0.14 + i * 0.154, 0.15], [0.35, 0, 0], m == 'tre' ? SW : W, 0.008));
    }
    // bồn hoa dưới bệ cửa
    L.push(bk(1.06, 0.17, 0.2, '#b8735a', [0, y0 - 0.17, 0.22], undefined, ST));
    for (let i = 0; i < 9; i++) {
      const x = -0.45 + i * 0.113;
      L.push(part(sph(0.075 + hs(i) * 0.03, 7, 5), i % 2 ? '#6bae49' : '#5f9e3d', [x, y0 - 0.06 + hs(i, 2) * 0.04, 0.23 + hs(i, 5) * 0.05], undefined, [1, 0.8, 1], LF));
      L.push(part(sph(0.036, 6, 5), ['#f07aa8', '#f6bd3a', '#ffffff', '#e2502e'][i % 4], [x + 0.03, y0 + 0.03 + hs(i, 2) * 0.05, 0.27 + hs(i, 5) * 0.05], undefined, undefined, CLS.plain));
    }
  }
  if (k == 'cua') {
    for (const s of [-1, 1]) L.push(bk(0.12, DH, 0.26, f, [s * (DW + 0.02), DH / 2, 0]));
    L.push(bk(2 * DW + 0.34, 0.14, 0.3, f, [0, DH + 0.05, 0]), bk(2 * DW, 0.045, 0.3, f, [0, 0.0225, 0]));
  }
  return L;
}
/** Cánh cửa chính: bản lề ở x = 0, cánh chạy về phía +x. */
function leafParts(m) {
  const L = [],
    w = 2 * DW - 0.1,
    c = m == 'tre' ? COL.tre : { a: m == 'da' ? ['#8a4a34', '#97543b', '#7f4330'] : ['#a5683a', '#b0723f', '#9a5f35'], d: '#5e3820' },
    cl = m == 'tre' ? SW : W;
  for (let i = 0; i < 5; i++) L.push(bk(w / 5 - 0.008, DH - 0.1, 0.055, c.a[i % c.a.length], [(i + 0.5) * (w / 5), DH / 2, 0], undefined, cl, 0.012));
  for (const y of [0.35, DH - 0.4]) for (const z of [-1, 1]) L.push(bk(w - 0.04, 0.13, 0.03, c.d, [w / 2, y, z * 0.04], undefined, cl));
  for (const z of [-1, 1]) L.push(part(sph(0.04, 10, 8), '#f6bd3a', [w - 0.13, 1.02, z * 0.075], undefined, undefined, CLS.gloss));
  return L;
}

/* ---------- sàn, móng, cột, cầu thang, lan can ---------- */
function floorParts(m, up) {
  const L = [],
    c = COL[m];
  if (m == 'tre') {
    const n = 22,
      w = S / n;
    for (let i = 0; i < n; i++) L.push(part(cyl(w * 0.52, w * 0.52, S, 7), pick(c.a, i + 40), [0, -w * 0.52, -S / 2 + (i + 0.5) * w], [i, 0, PI / 2], undefined, SW));
    for (const x of [-S / 2 + 0.08, 0, S / 2 - 0.08]) L.push(part(cyl(0.07, 0.07, S, 8), c.d, [x, -0.19, 0], [PI / 2, 0, 0], undefined, SW));
    for (const z of [-S / 2 + 0.07, S / 2 - 0.07]) L.push(part(cyl(0.065, 0.065, S, 8), c.d, [0, -0.2, z], [0, 0, PI / 2], undefined, SW));
    return L;
  }
  if (m == 'da') {
    // đá phiến lát so le
    for (let r = 0; r < 4; r++) {
      const d = S / 4,
        cut = r % 2 ? [-S / 2, -0.35 + hs(r) * 0.2, S / 2] : [-S / 2, -S / 6 + hs(r) * 0.25 - 0.15, S / 6 + hs(r, 1) * 0.2, S / 2];
      for (let i = 0; i + 1 < cut.length; i++) {
        const w = cut[i + 1] - cut[i];
        L.push(bk(w - 0.016, up ? 0.12 : 0.3, d - 0.016, pick(c.a, r * 3 + i + 20), [cut[i] + w / 2, up ? -0.06 : -0.15, -S / 2 + (r + 0.5) * d], undefined, ST, 0.02));
      }
    }
    L.push(bk(S - 0.02, 0.05, S - 0.02, '#8d8678', [0, up ? -0.1 : -0.27, 0], undefined, ST, 0.005));
  } else {
    for (let r = 0; r < 8; r++) {
      const d = S / 8,
        j = (hs(r, 9) - 0.5) * 1.5;
      for (const [p, q] of [
        [-S / 2, j],
        [j, S / 2],
      ])
        L.push(bk(q - p - 0.006, 0.08, d - 0.008, pick(c.a, r * 3 + p), [(p + q) / 2, -0.04, -S / 2 + (r + 0.5) * d], undefined, W, 0.012));
    }
    L.push(bk(S - 0.02, 0.02, S - 0.02, '#5e3820', [0, -0.085, 0], undefined, W, 0.002)); // lớp lót dưới khe ván
  }
  if (up || m == 'go') {
    // dầm đỡ bên dưới
    const b = COL.go;
    for (const x of up ? [-S / 2 + 0.09, -0.43, 0.43, S / 2 - 0.09] : [-S / 2 + 0.08, S / 2 - 0.08]) L.push(bk(0.12, 0.15, S, b.m, [x, up ? -0.19 : -0.17, 0]));
    for (const z of [-S / 2 + 0.08, S / 2 - 0.08]) L.push(bk(S, 0.15, 0.12, b.d, [0, up ? -0.185 : -0.17, z]));
  }
  return L;
}
function postParts(m) {
  const c = COL[m];
  if (m == 'da') {
    const L = [];
    for (let i = 0; i < 8; i++) L.push(bk(0.34 + (i % 2) * 0.04, WH / 8 - 0.015, 0.34 + ((i + 1) % 2) * 0.04, pick(c.a, i + 60), [0, ((i + 0.5) * WH) / 8, 0], undefined, ST, 0.035));
    return L;
  }
  if (m == 'tre')
    return [0, 1, 2, 3].map((i) => part(cyl(0.075, 0.08, WH - 0.01, 8), pick(c.a, i + 70), [cos(i * 1.571 + 0.78) * 0.085, WH / 2, sin(i * 1.571 + 0.78) * 0.085], undefined, undefined, SW)).concat(
      [0.3, 1.3, 2.3].map((y) => part(cyl(0.175, 0.175, 0.09, 12), c.d, [0, y, 0], undefined, undefined, SW)),
    );
  return [
    part(cyl(0.2, 0.24, 0.16, 14), '#9a958c', [0, 0.08, 0], undefined, undefined, ST),
    part(
      limbTube(
        [
          [0, 0.1, 0],
          [0.008, WH / 2, 0.006],
          [0, WH - 0.12, 0],
        ],
        0.15,
        0.13,
        6,
        12,
      ),
      '#a5683a',
      undefined,
      undefined,
      undefined,
      W,
    ),
    bk(0.42, 0.12, 0.42, c.d, [0, WH - 0.07, 0]),
  ];
}
/** Trụ góc tự mọc ở chỗ các bức tường gặp nhau, che mối nối. */
function cornerParts(m) {
  const c = COL[m];
  if (m == 'da') {
    const L = [];
    for (let i = 0; i < 8; i++) L.push(bk(i % 2 ? 0.27 : 0.33, WH / 8 - 0.012, i % 2 ? 0.33 : 0.27, pick(c.a, i + 90), [0, ((i + 0.5) * WH) / 8, 0], undefined, ST, 0.03));
    return L;
  }
  if (m == 'tre') return [part(cyl(0.12, 0.12, WH - 0.01, 10), c.l, [0, WH / 2, 0], undefined, undefined, SW), ...[0.4, 1.25, 2.1].map((y) => part(cyl(0.128, 0.128, 0.04, 10), c.m, [0, y, 0], undefined, undefined, SW))];
  return [bk(0.24, WH - 0.01, 0.24, c.d, [0, WH / 2, 0], undefined, W, 0.03)];
}
function stairParts(m) {
  const L = [],
    c = COL[m],
    n = 10,
    w = S - 0.5,
    cl = m == 'da' ? ST : m == 'tre' ? SW : W;
  for (let i = 0; i < n; i++) {
    const y = ((i + 1) * WH) / n,
      z = S / 2 - ((i + 0.5) * S) / n;
    if (m == 'tre') for (let q = 0; q < 3; q++) L.push(part(cyl(0.048, 0.048, w, 7), pick(c.a, i * 3 + q), [0, y - 0.05, z + (q - 1) * 0.095], [0, 0, PI / 2], undefined, SW));
    else {
      L.push(bk(w, 0.07, S / n + 0.05, pick(c.a, i + 11), [0, y - 0.035, z], undefined, cl, 0.014));
      L.push(bk(w - 0.06, WH / n - 0.05, 0.05, m == 'da' ? c.d : c.m, [0, y - 0.07 - (WH / n - 0.05) / 2, z + S / n / 2 - 0.03], undefined, cl, 0.008));
    }
  }
  const len = hypot(S, WH);
  for (const s of [-1, 1]) {
    L.push(bk(0.1, 0.26, len - 0.1, c.d, [s * (w / 2 + 0.05), WH / 2 - 0.1, 0], [Math.atan2(WH, S), 0, 0], cl));
    // tay vịn
    for (const t of [0.04, 0.5, 0.96]) L.push(bk(0.07, 0.85, 0.07, c.d, [s * (w / 2 + 0.05), t * WH + 0.42, S / 2 - t * S], undefined, cl));
    L.push(bk(0.08, 0.07, len - 0.08, m == 'da' ? c.l : c.m, [s * (w / 2 + 0.05), WH / 2 + 0.86, 0], [Math.atan2(WH, S), 0, 0], cl));
  }
  return L;
}
function railParts(m) {
  const L = [],
    c = COL[m],
    w = S - 0.02;
  if (m == 'da') {
    L.push(bk(w, 0.12, 0.26, c.m, [0, 0.06, 0], undefined, ST), bk(w, 0.12, 0.28, c.l, [0, 0.92, 0], undefined, ST));
    for (let i = 0; i < 7; i++) L.push(part(cyl(0.06, 0.09, 0.36, 10), pick(c.a, i), [-w / 2 + 0.2 + i * 0.367, 0.3, 0], undefined, undefined, ST), part(cyl(0.085, 0.055, 0.38, 10), pick(c.a, i), [-w / 2 + 0.2 + i * 0.367, 0.67, 0], undefined, undefined, ST));
    return L;
  }
  const cl = m == 'tre' ? SW : W;
  for (const x of [-S / 2, S / 2]) L.push(bk(0.1, 1.04, 0.1, c.d, [x * 0.995, 0.52, 0], undefined, cl));
  if (m == 'tre') {
    for (const y of [0.18, 0.95]) L.push(part(cyl(0.045, 0.045, w, 8), c.l, [0, y, 0], [0, 0, PI / 2], undefined, SW));
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) {
        const x = -w / 2 + (i + 0.5) * (w / 3);
        L.push(part(cyl(0.028, 0.028, hypot(w / 3, 0.77), 6), pick(c.a, i), [x, 0.565, s * 0.03], [0, 0, s * Math.atan2(w / 3, 0.77)], undefined, SW));
      }
  } else {
    L.push(bk(w, 0.08, 0.14, c.m, [0, 0.98, 0]), bk(w, 0.07, 0.08, c.m, [0, 0.16, 0]));
    for (let i = 0; i < 9; i++) L.push(bk(0.06, 0.78, 0.05, c.l, [-w / 2 + 0.22 + i * 0.268, 0.57, 0]));
  }
  return L;
}
/** Chân đỡ móng, cao 1 m (frame.js kéo dài theo trục y cho chạm đất). */
function footParts(m) {
  const c = COL[m];
  if (m == 'da') return [bk(0.42, 1, 0.42, c.m, [0, 0.5, 0], undefined, ST, 0.03)];
  if (m == 'tre') return [0, 1, 2].map((i) => part(cyl(0.07, 0.075, 1, 8), pick(c.a, i + 5), [cos(i * 2.1) * 0.075, 0.5, sin(i * 2.1) * 0.075], undefined, undefined, SW));
  return [part(cyl(0.14, 0.15, 1, 10), '#8a5530', [0, 0.5, 0], undefined, undefined, W)];
}
/** Một hàng đá kè dưới mép móng, cao 0,3 m. */
function skirtParts() {
  const L = [bk(S, 0.3, 0.1, '#7d7668', [0, 0.15, 0], undefined, ST, 0.005)];
  for (let i = 0, x = -S / 2; i < 6; i++) {
    const e = i == 5 ? S / 2 : -S / 2 + ((i + 1) * S) / 6 + (hs(i, 8) - 0.5) * 0.16,
      w = e - x;
    L.push(bk(w - 0.02, 0.28, 0.2 + hs(i, 4) * 0.06, pick(COL.da.a, i + 30), [x + w / 2, 0.15, 0.02], undefined, ST, 0.05));
    x = e;
  }
  return L;
}
/** Một khối bậc thềm cao STEPH. */
const stepParts = (m) => {
  const c = COL[m];
  if (m == 'da') return [bk(STEPW, STEPH, STEPD + 0.02, c.l, [0, STEPH / 2, 0], undefined, ST, 0.025)];
  const cl = m == 'tre' ? SW : W;
  return [bk(STEPW, 0.07, STEPD + 0.05, c.a[0], [0, STEPH - 0.035, 0], undefined, cl, 0.014), bk(STEPW - 0.08, STEPH, STEPD - 0.04, c.m, [0, STEPH / 2 - 0.04, 0], undefined, cl, 0.01)];
};

const MAKE = {
  mong: (m) => floorParts(m, false),
  san: (m) => floorParts(m, true),
  cot: postParts,
  goc: cornerParts,
  tuong: (m) => wallParts('tuong', m),
  cuaso: (m) => wallParts('cuaso', m),
  cua: (m) => wallParts('cua', m),
  canhcua: leafParts,
  thang: stairParts,
  lancan: railParts,
  chan: footParts,
  ke: skirtParts,
  bac: stepParts,
};
const cache = {};
/** Hình của mảnh k bằng vật liệu m. Dựng khi cần lần đầu rồi dùng chung, ĐỪNG dispose. */
export const pieceGeo = (k, m) => (cache[k + m] ||= bake(MAKE[k](m)));

/* ---------- mái ----------
 * Không có mảnh mái rời: mọi ô mái cùng tầng, cùng kiểu, kề nhau thì nối thành một mái lớn. Độ cao tại một điểm
 * bằng khoảng cách tới mép mái nhân độ dốc: kiểu 0 (bốn phía) đo theo cả hai trục, kiểu 1, 2 chỉ đo theo một trục
 * (hai mái, hai đầu hồi tự bịt). Mặt mái cắt thành từng viên ngói, tấm ván hay lớp tranh. */
const SLOPE = 0.74,
  LIFT = 0.13, // mái nhấc lên khỏi đầu tường
  OV = 0.42, // đua ra ở chân mái
  RK = 0.24; // đua ra ở đầu hồi
const ROOF = {
  go: { row: 0.31, w: 0.27, lift: 0.04, col: ['#8a5d3b', '#7d5233', '#96683f', '#85573a'], cls: W, cap: '#5e3820', in: '#8a5d39', crown: 0 },
  da: { row: 0.29, w: 0.23, lift: 0.045, col: ['#c25a40', '#b34e37', '#cc6a4d', '#ba5540'], cls: ST, cap: '#9c4330', in: '#8a5d39', crown: 0.04 },
  tre: { row: 0.4, w: 0.15, lift: 0.1, col: ['#c9a860', '#bb994f', '#d4b672', '#c2a056'], cls: SW, cap: '#a98a45', in: '#a08543', crown: 0 },
};
class Buf {
  constructor() {
    this.P = [];
    this.N = [];
    this.K = [];
    this.U = [];
    this.T = [];
  }
  /** Đa giác lồi phẳng, các đỉnh ngược chiều kim đồng hồ khi nhìn từ phía up. g: hướng thớ của vân bề mặt. */
  poly(pts, c, cls, up, g = [1, 0, 0]) {
    const [a, b] = pts;
    let n = null;
    for (let i = 2; i < pts.length && !n; i++) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        w = [pts[i][0] - a[0], pts[i][1] - a[1], pts[i][2] - a[2]],
        x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        l = hypot(...x);
      if (l > 1e-9) n = x.map((t) => t / l);
    }
    if (!n) return;
    const flip = n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0;
    if (flip) n = n.map((t) => -t);
    const e = [n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]];
    for (let i = 1; i + 1 < pts.length; i++)
      for (const q of flip ? [0, i + 1, i] : [0, i, i + 1]) {
        const p = pts[q];
        this.P.push(...p);
        this.N.push(...n);
        this.K.push(c.r, c.g, c.b);
        this.U.push(p[0] * g[0] + p[1] * g[1] + p[2] * g[2], p[0] * e[0] + p[1] * e[1] + p[2] * e[2]);
        this.T.push(cls);
      }
  }
  geo() {
    const g = new T3.BufferGeometry();
    for (const [k, a, s] of [
      ['position', this.P, 3],
      ['normal', this.N, 3],
      ['color', this.K, 3],
      ['aU', this.U, 2],
      ['aC', this.T, 1],
    ])
      g.setAttribute(k, new T3.Float32BufferAttribute(a, s));
    return g;
  }
}
/** Phần của đa giác (các điểm [x, z]) nằm ở phía a*x + b*z + c >= 0. */
function clip(L, a, b, c) {
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const p = L[i],
      q = L[(i + 1) % L.length],
      u = a * p[0] + b * p[1] + c,
      w = a * q[0] + b * q[1] + c;
    if (u >= -1e-7) out.push(p);
    if ((u > 1e-7 && w < -1e-7) || (u < -1e-7 && w > 1e-7)) {
      const t = u / (u - w);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out.length > 2 ? out : null;
}
const tmp = C(0);
const tint = (hex, k) => tmp.set(hex).multiplyScalar(k);
/**
 * Hình của mọi mái trong một khung nhà, toạ độ theo khung. cells: [{ i, j, n, m, r }].
 * tall(i, j, n): ô đó là phòng cao hơn mái này. Mái áp vào tường phòng đó thì dốc lên tới tường (mái chái), không đua ra.
 */
export function roofGeo(cells, tall = () => false) {
  const B = new Buf(),
    at = new Map(cells.map((c) => [`${c.i},${c.j},${c.n}`, c])),
    get = (i, j, n) => at.get(`${i},${j},${n}`),
    DIR = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
  for (const c of cells) {
    const same = (a, b) => {
        const o = get(c.i + a, c.j + b, c.n);
        return !!o && o.r == c.r;
      },
      open = (d) => !same(...DIR[d]) && !get(c.i + DIR[d][0], c.j + DIR[d][1], c.n) && !tall(c.i + DIR[d][0], c.j + DIR[d][1], c.n), // cạnh trống: mái đua ra
      R = ROOF[c.m],
      y0 = c.n * WH + LIFT,
      cx = c.i * S,
      cz = c.j * S,
      h = S / 2,
      F = []; // mặt mái: { L: đa giác [x, z], g: hướng dốc lên, d: khoảng cách tới mép tại gốc }
    const facet = (L, gx, gz, d0) => F.push({ L, gx, gz, d0, f: (x, z) => d0 + gx * x + gz * z });
    if (c.r == 0) {
      // khoảng cách (tính theo nửa ô) từ điểm (u, v) trong ô tới mép mái, đo kiểu ô vuông
      const D = (u, v) => {
        let m = 6;
        for (let a = -3; a <= 3; a++)
          for (let b = -3; b <= 3; b++)
            if (!same(a, b) && !tall(c.i + a, c.j + b, c.n)) m = min(m, max(max(a * 2 - 1 - u, u - a * 2 - 1, 0), max(b * 2 - 1 - v, v - b * 2 - 1, 0)));
        return m;
      };
      for (const u of [-1, 0])
        for (const v of [-1, 0]) {
          const P = [
              [u, v],
              [u + 1, v],
              [u + 1, v + 1],
              [u, v + 1],
            ],
            d = P.map((p) => D(...p)),
            m = D(u + 0.5, v + 0.5),
            T3_ = abs((d[0] + d[2]) / 2 - m) < 1e-6 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
          for (const t of T3_) {
            const [p, q, r] = t.map((k) => P[k]),
              [a, b, e] = t.map((k) => d[k]),
              det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]),
              gx = ((b - a) * (r[1] - p[1]) - (e - a) * (q[1] - p[1])) / det,
              gz = ((e - a) * (q[0] - p[0]) - (b - a) * (r[0] - p[0])) / det;
            facet(
              [p, q, r].map(([x, z]) => [cx + x * h, cz + z * h]),
              gx,
              gz,
              (a - gx * p[0] - gz * p[1]) * h - gx * cx - gz * cz,
            );
          }
        }
      // phần đua ra quanh mép, góc lồi vát chéo
      for (let d = 0; d < 4; d++) {
        if (!open(d)) continue;
        const [nx, nz] = DIR[d],
          ends = [-1, 1].map((s) => {
            const tx = nz * s,
              tz = -nx * s,
              side = same(tx, tz),
              diag = same(tx + nx, tz + nz);
            const e = side ? (diag ? -OV : 0) : open(DIR.findIndex((q) => q[0] == tx && q[1] == tz)) ? OV : 0;
            return [cx + nx * h + tx * h, cz + nz * h + tz * h, tx * e, tz * e];
          });
        const [a, b] = ends;
        facet(
          [
            [a[0], a[1]],
            [b[0], b[1]],
            [b[0] + b[2] + nx * OV, b[1] + b[3] + nz * OV],
            [a[0] + a[2] + nx * OV, a[1] + a[3] + nz * OV],
          ],
          -nx,
          -nz,
          h + nx * cx + nz * cz,
        );
        F[F.length - 1].eave = [3, 2, nx, nz];
      }
    } else {
      // hai mái: trục đo u (x nếu nóc dọc theo z), tìm hai đầu dải ô theo trục đó
      const X = c.r == 2,
        st = (k) => (X ? same(k, 0) : same(0, k)),
        run = (i, j) => {
          // đầu và cuối dải chứa ô lệch (i, j)
          let a = 0,
            b = 0;
          const q = (k) => (X ? same(i + k, j) : same(i, j + k));
          while (q(a - 1)) a--;
          while (q(b + 1)) b++;
          return [a, b];
        },
        [a, b] = run(0, 0),
        end = (k) => (X ? tall(c.i + k, c.j, c.n) : tall(c.i, c.j + k, c.n)),
        ta = end(a - 1),
        tb = end(b + 1) && !ta, // áp tường một đầu thì chỉ dốc một phía
        u0 = (a * 2 - 1) * h - (ta ? 2 * (b - a + 1) * h : 0), // mép trái, mép phải tính từ tâm ô
        u1 = (b * 2 + 1) * h + (tb ? 2 * (b - a + 1) * h : 0),
        mid = (u0 + u1) / 2,
        oc = X ? [3, 1] : [2, 0], // cạnh ở đầu trục u
        os = X ? [2, 0] : [3, 1], // cạnh hai bên (đầu hồi)
        lo = st(-1) ? -h : -h - (open(oc[0]) ? OV : 0),
        hi = st(1) ? h : h + (open(oc[1]) ? OV : 0),
        v0 = -h - (open(os[0]) ? RK : 0),
        v1 = h + (open(os[1]) ? RK : 0),
        pt = (u, v) => (X ? [cx + u, cz + v] : [cx + v, cz + u]),
        dd = (u) => min(u - u0, u1 - u);
      const seg = (p, q, up) => {
        if (q - p < 1e-6) return;
        const s = up ? 1 : -1;
        facet([pt(p, v0), pt(q, v0), pt(q, v1), pt(p, v1)], X ? s : 0, X ? 0 : s, up ? -u0 - (X ? cx : cz) : u1 + (X ? cx : cz));
        const f = F[F.length - 1];
        if (up && p < -h - 1e-6) f.eave = [0, 3, X ? -1 : 0, X ? 0 : -1];
        if (!up && q > h + 1e-6) f.eave = [1, 2, X ? 1 : 0, X ? 0 : 1];
        f.rake = [v0 < -h - 1e-6 && [0, 1, X ? 0 : -1, X ? -1 : 0], v1 > h + 1e-6 && [3, 2, X ? 0 : 1, X ? 1 : 0]].filter(Boolean);
      };
      seg(lo, min(hi, mid), true);
      seg(max(lo, mid), hi, false);
      // đầu hồi: bịt tam giác dưới mái ở hai bên, nơi ô bên cạnh không cùng dáng mái
      for (const s of [-1, 1]) {
        const nb = X ? [0, s] : [s, 0];
        if (same(...nb)) {
          const [p, q] = run(...nb);
          if (p == a && q == b) continue;
        }
        const col = { go: ['#c98b50', '#bd8049', '#d39a5e'], da: ['#e6d9bd', '#dfd1b3', '#eadfc6'], tre: ['#dcb962', '#d0ab52', '#e6c777'] }[c.m],
          cl = { go: W, da: ST, tre: SW }[c.m];
        for (let q = 0; q < 10; q++) {
          const p0 = -h + (q * S) / 10,
            p1 = p0 + S / 10,
            cut = mid > p0 + 1e-6 && mid < p1 - 1e-6 ? [p0, mid, p1] : [p0, p1];
          for (const w of [-1, 1]) {
            const v = s * h + w * (0.06 + (q % 2) * 0.012),
              top = cut.map((u) => [u, c.n * WH + LIFT - 0.05 + SLOPE * dd(u)]);
            if (max(...top.map((t) => t[1])) < c.n * WH + 0.03) continue;
            const P = [[p0, c.n * WH - 0.03], [p1, c.n * WH - 0.03], ...top.reverse()].map(([u, y]) => {
              const [x, z] = pt(u, v);
              return [x, y, z];
            });
            B.poly(P, tint(col[q % 3], 1), cl, X ? [0, 0, w] : [w, 0, 0], [0, 1, 0]);
          }
        }
      }
    }
    for (const f of F) tiles(B, f, R, y0);
    // nóc và đường gờ: chỗ hai mặt mái của CÙNG ô gặp nhau thì lợp ở đây, chỗ gặp ô bên cạnh thì gom lại sau
    for (const f of F) edges.push([f, R, y0]);
  }
  ridges(B);
  return B.P.length ? B.geo() : null;
}
let edges = [];
/** Lợp một mặt mái: cắt thành hàng theo độ cao, mỗi hàng thành từng viên, viên dưới chân kênh lên như ngói thật. */
function tiles(B, f, R, y0) {
  const { L, gx, gz } = f,
    Y = (x, z) => y0 + SLOPE * f.f(x, z),
    up = [-gx * SLOPE, 1, -gz * SLOPE],
    gr = [gx / hypot(1, SLOPE), SLOPE / hypot(1, SLOPE), gz / hypot(1, SLOPE)],
    ds = L.map(([x, z]) => f.f(x, z));
  if (abs(gx) + abs(gz) < 0.5) {
    // nóc bằng (mái quá rộng)
    B.poly(L.map(([x, z]) => [x, Y(x, z) + 0.03, z]), tint(R.cap, 1), R.cls, [0, 1, 0]);
  } else {
    const es = L.map(([x, z]) => -gz * x + gx * z),
      r0 = floor(min(...ds) / R.row + 1e-6),
      r1 = Math.ceil(max(...ds) / R.row - 1e-6);
    for (let r = r0; r < r1; r++) {
      let row = clip(L, gx, gz, f.d0 - r * R.row);
      row = row && clip(row, -gx, -gz, (r + 1) * R.row - f.d0);
      if (!row) continue;
      const off = (r & 1) * 0.5,
        q0 = floor(min(...es) / R.w - off + 1e-6),
        q1 = Math.ceil(max(...es) / R.w - off - 1e-6);
      for (let q = q0; q < q1; q++) {
        const e0 = (q + off) * R.w,
          em = e0 + R.w / 2,
          halves = R.crown ? [[e0, em], [em, e0 + R.w]] : [[e0, e0 + R.w]];
        const sh = 0.86 + 0.28 * hs(q * 1.7 + gx * 31, r * 2.3 + gz * 17, floor(y0 * 3)),
          col = R.col[floor(hs(q + gz * 9, r + gx * 5, y0) * R.col.length) % R.col.length],
          ex = R.lift * (0.75 + 0.5 * hs(q, r, gx * 3 + gz));
        for (const [a, b] of halves) {
          let t = clip(row, -gz, gx, -a);
          t = t && clip(t, gz, -gx, b);
          if (!t) continue;
          const yy = ([x, z]) => {
            const d = f.f(x, z),
              e = -gz * x + gx * z;
            return Y(x, z) + ex * ((r + 1) - d / R.row) + (R.crown ? R.crown * (1 - abs(e - em) / (R.w / 2)) : 0);
          };
          const P = t.map((p) => [p[0], yy(p), p[1]]);
          B.poly(P, tint(col, sh), R.cls, up, gr);
          // gờ chân viên ngói
          for (let k = 0; k < t.length; k++) {
            const p = t[k],
              o = t[(k + 1) % t.length];
            if (abs(f.f(...p) - r * R.row) > 1e-4 || abs(f.f(...o) - r * R.row) > 1e-4) continue;
            B.poly([[p[0], Y(...p) - 0.02, p[1]], [o[0], Y(...o) - 0.02, o[1]], [o[0], yy(o), o[1]], [p[0], yy(p), p[1]]], tint(col, sh * 0.72), R.cls, [-gx, 0, -gz]);
          }
        }
      }
    }
  }
  // mặt dưới và viền mép
  B.poly(L.map(([x, z]) => [x, Y(x, z) - 0.09, z]), tint(R.in, 0.8), W, up.map((t) => -t), gr);
  for (const [a, b, nx, nz] of [f.eave, ...(f.rake || [])].filter(Boolean)) {
    const p = L[a],
      q = L[b];
    B.poly([[p[0], Y(...p) - 0.1, p[1]], [q[0], Y(...q) - 0.1, q[1]], [q[0], Y(...q) + (f.eave && f.eave[0] == a ? 0.005 : 0.05), q[1]], [p[0], Y(...p) + (f.eave && f.eave[0] == a ? 0.005 : 0.05), p[1]]], tint('#6b4226', 1), W, [nx, 0, nz], [nz, 0, -nx]);
  }
}
/** Úp gờ nóc lên các cạnh chung của hai mặt mái dốc về hai phía. */
function ridges(B) {
  const M = new Map(),
    r3 = (v) => Math.round(v * 200);
  for (const [f, R, y0] of edges)
    f.L.forEach((p, i) => {
      const q = f.L[(i + 1) % f.L.length],
        ka = r3(p[0]) + ',' + r3(p[1]),
        kb = r3(q[0]) + ',' + r3(q[1]);
      if (ka == kb) return;
      const k = (ka < kb ? ka + '|' + kb : kb + '|' + ka) + '|' + r3(y0);
      (M.get(k) || M.set(k, []).get(k)).push({ f, R, y0, p, q });
    });
  edges = [];
  for (const L of M.values()) {
    if (L.length != 2) continue;
    const [a, b] = L,
      f = a.f,
      c = f.L.reduce((s, p) => [s[0] + p[0] / f.L.length, s[1] + p[1] / f.L.length], [0, 0]);
    if (b.f.f(...c) < f.f(...c) + 0.05) continue; // phẳng hoặc là khe nước
    const P = a.p,
      Q = a.q,
      R = a.R,
      ya = a.y0 + SLOPE * f.f(...P) + 0.015,
      yb = a.y0 + SLOPE * f.f(...Q) + 0.015,
      d = [Q[0] - P[0], yb - ya, Q[1] - P[1]],
      l = hypot(...d);
    if (l < 0.02) continue;
    const t = d.map((v) => v / l),
      hl = hypot(t[0], t[2]) || 1,
      s = [-t[2] / hl, 0, t[0] / hl], // ngang
      u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
      up = u[1] < 0 ? u.map((v) => -v) : u,
      rd = R.cls == SW ? 0.15 : 0.12,
      n = Math.max(1, Math.round(l / 0.33));
    for (let k = 0; k < n; k++) {
      const c0 = [P[0] + (d[0] * k) / n, ya + (d[1] * k) / n, P[1] + (d[2] * k) / n],
        c1 = [P[0] + (d[0] * (k + 1)) / n, ya + (d[1] * (k + 1)) / n, P[1] + (d[2] * (k + 1)) / n],
        ring = (o, q, r) => {
          const g = -2 + (q * 4) / 5;
          return [0, 1, 2].map((i) => o[i] + s[i] * sin(g) * r * 1.15 + up[i] * cos(g) * r);
        },
        col = tint(R.cap, 0.9 + 0.2 * hs(k, P[0], P[1])).clone();
      for (let q = 0; q < 5; q++) {
        const g = -2 + ((q + 0.5) * 4) / 5,
          nn = [0, 1, 2].map((i) => s[i] * sin(g) + up[i] * cos(g));
        B.poly([ring(c0, q, rd), ring(c0, q + 1, rd), ring(c1, q + 1, rd * 0.86), ring(c1, q, rd * 0.86)], col, R.cls, nn, t);
      }
      for (const [o, w, rr] of [[c0, -1, rd], [c1, 1, rd * 0.86]]) B.poly([0, 1, 2, 3, 4, 5].map((q) => ring(o, q, rr)), col, R.cls, t.map((v) => v * w));
    }
  }
}
