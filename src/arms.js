// Vũ khí và áo giáp, phần hình: bốn loại vũ khí, bốn món giáp, mỗi thứ sáu bậc có dáng riêng (armGeo, giapOn),
// dáng vung, đâm, nện, bắn, lăn né, xỉu (dùng chung cho mình và bạn chơi cùng), vệt chém, vòng báo hiệu dưới đất.
import { T3, PI, sin, cos, min, max, abs, lerp, sm, CLS, part, bake, sph, cyl, cone, torus, box, limbTube, leafBlade, warp } from './kit.js';
import { mk, vm } from './materials.js';
import { TIERS } from './data.js';
import { ARMK, GIAPK, HON, ARMS } from './wardata.js';

const u = undefined,
  GL = CLS.gloss,
  WD = CLS.wood,
  CL = CLS.cloth;

/** Lưỡi dẹt mặt cắt hình thoi; rows: [y, z giữa, nửa bề ngang], th: nửa bề dày. */
export function blade(rows, th) {
  const P = [],
    ring = ([y, z, w]) => [
      [0, y, z + w],
      [w ? th : 0, y, z],
      [0, y, z - w],
      [w ? -th : 0, y, z],
    ];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = ring(rows[i]),
      b = ring(rows[i + 1]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      P.push(...a[j], ...b[j], ...a[k], ...a[k], ...b[j], ...b[k]);
    }
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  // tam giác suy biến ở mũi nhọn không có pháp tuyến: thay bằng hướng lên
  const n = g.attributes.normal.array;
  for (let i = 0; i < n.length; i += 3) if (!(abs(n[i]) + abs(n[i + 1]) + abs(n[i + 2]) > 0.01)) [n[i], n[i + 1], n[i + 2]] = [0, 1, 0];
  return g;
}
/** Chùm tua rủ xuống từ điểm p. */
const tassel = (p, c, l = 0.2, n = 7) =>
  Array.from({ length: n }, (_, i) =>
    part(
      limbTube([[p[0], p[1], p[2]], [p[0] + sin(i * 2.4) * 0.03, p[1] - l * 0.5, p[2] + cos(i * 2.4) * 0.03], [p[0] + sin(i * 2.4) * 0.022, p[1] - l, p[2] + cos(i * 2.4) * 0.022 - 0.01]], 0.009, 0.005, 5, 4),
      c, u, u, u, CL,
    ),
  );
const gem = (p, r, c) => part(new T3.OctahedronGeometry(r, 0), c, p, [0.3, 0.5, 0], [1, 1.25, 1], GL);
const bar = (r, h, c, p, r3, n = 12, cls = GL) => part(cyl(r, r, h, n), c, p, r3, u, cls);

/** Các part của vũ khí k bậc t. Cán nằm dọc trục y, lưỡi hướng +z, giống dụng cụ. */
function armParts(k, t) {
  const [S, S2, K] = TIERS[t].c,
    M = t ? GL : WD,
    HC = ['#8a5530', '#7a4a2e', '#5e3820', '#3f5f8a', '#9a2f24', '#f2ead8'][t], // màu quấn cán
    L = [];
  if (k == 'kiem') {
    const prof = [
      [[0.16, 0.06, 0.042], [0.5, 0.06, 0.044], [0.7, 0.06, 0.036], [0.79, 0.06, 0]],
      [[0.16, 0.06, 0.034], [0.34, 0.06, 0.04], [0.56, 0.06, 0.06], [0.72, 0.06, 0.044], [0.87, 0.06, 0]],
      [[0.16, 0.06, 0.044], [0.6, 0.06, 0.038], [0.86, 0.06, 0.03], [0.97, 0.06, 0]],
      [[0.16, 0.06, 0.038], [0.4, 0.056, 0.038], [0.62, 0.035, 0.038], [0.82, -0.008, 0.036], [0.97, -0.06, 0.022], [1.04, -0.095, 0]],
      [[0.16, 0.06, 0.046], [0.4, 0.062, 0.048], [0.62, 0.07, 0.062], [0.8, 0.074, 0.08], [0.9, 0.05, 0.062], [1.02, 0.02, 0]],
      [[0.16, 0.06, 0.05], [0.3, 0.06, 0.066], [0.42, 0.06, 0.05], [0.62, 0.06, 0.064], [0.86, 0.06, 0.05], [1.12, 0.06, 0]],
    ][t];
    L.push(part(blade(prof, [0.02, 0.014, 0.013, 0.012, 0.016, 0.024][t]), S, u, u, u, M));
    // sống lưỡi sáng
    if (t) L.push(part(blade(prof.map(([y, z, w]) => [y - 0.01, z, w * 0.42]), [0, 0.0165, 0.0155, 0.0145, 0.0185, 0.0275][t]), S2, u, u, u, GL));
    L.push(part(limbTube([[0, -0.16, 0.06], [0, 0.14, 0.06]], 0.024, 0.024, 4, 10), HC, u, u, u, t == 5 ? CLS.stone : CL));
    for (let i = 0; i < 6; i++) L.push(part(torus(0.0255, 0.0045, 5, 14), t > 3 ? '#f0c24a' : '#5e3820', [0, -0.13 + i * 0.045, 0.06], [PI / 2 + 0.25, 0, 0]));
    if (t == 0) {
      L.push(part(box(0.05, 0.035, 0.17, 0.012), K, [0, 0.155, 0.06], u, u, WD));
      for (let i = 0; i < 3; i++) L.push(part(torus(0.034, 0.007, 5, 14), '#d6a659', [0, 0.19 + i * 0.016, 0.06], [PI / 2, 0, 0], [0.75, 1.3, 1], CLS.straw));
    }
    if (t == 1) {
      L.push(part(box(0.04, 0.03, 0.2, 0.01), K, [0, 0.15, 0.06], u, u, GL));
      for (const s of [-1, 1]) L.push(part(torus(0.026, 0.009, 6, 16), S, [0, 0.16, 0.06 + s * 0.115], [0, PI / 2, 0], u, GL));
      L.push(part(sph(0.035, 12, 8), S, [0, -0.18, 0.06], u, [1, 0.8, 1], GL));
    }
    if (t == 2) L.push(part(box(0.045, 0.03, 0.26, 0.01), K, [0, 0.15, 0.06], u, u, GL), part(sph(0.036, 12, 10), S, [0, -0.185, 0.06], u, u, GL));
    if (t == 3) {
      L.push(
        part(torus(0.085, 0.014, 8, 24, PI * 1.25), S, [0, 0.175, 0.06], [0, PI / 2, 0.4], u, GL),
        part(sph(0.03, 10, 8), K, [0, 0.15, 0.06], u, [1, 1, 1.7], GL),
        part(cone(0.026, 0.07, 8), S, [0, -0.2, 0.06], [PI, 0, 0], u, GL),
        ...tassel([0, -0.2, 0.06], '#5f7fa8', 0.16, 6),
      );
    }
    if (t == 4) {
      L.push(bar(0.08, 0.022, S, [0, 0.15, 0.06], u, 20), part(torus(0.08, 0.011, 6, 24), K, [0, 0.15, 0.06], [PI / 2, 0, 0], u, GL), part(torus(0.034, 0.01, 6, 16), S, [0, -0.2, 0.06], [0, PI / 2, 0], u, GL));
      for (let i = 0; i < 4; i++) L.push(part(torus(0.017, 0.005, 5, 12), S, [0, 0.5 + i * 0.1, 0.02 - i * 0.004], [0, PI / 2, 0], u, GL)); // khuyên vàng trên sống đao
      L.push(...tassel([0, -0.22, 0.06], '#c8302a', 0.24, 9));
    }
    if (t == 5) {
      for (const s of [-1, 1])
        L.push(
          part(blade([[0, 0, 0.026], [0.1, 0.02, 0.03], [0.2, 0.05, 0]], 0.014), K, [0, 0.14, 0.06 + s * 0.03], [s * 1.15, s < 0 ? PI : 0, 0], u, GL),
          part(new T3.OctahedronGeometry(0.03, 0), S2, [0, 0.36 + (s + 1) * 0.12, 0.06 + s * 0.075], [0.4, 0, s * 0.3], [0.6, 2, 0.8], GL),
        );
      L.push(part(sph(0.045, 14, 10), K, [0, 0.15, 0.06], u, [0.9, 0.8, 1.2], GL), gem([0, 0.15, 0.06], 0.036, '#ff6a8a'), gem([0, -0.2, 0.06], 0.045, S));
    }
  }
  if (k == 'giao') {
    L.push(part(limbTube([[0, -0.62, 0.06], [0.004, 0, 0.062], [0, 0.98, 0.06]], 0.021, 0.018, 16, 9), ['#a5683a', '#a5683a', '#8a5530', '#4a5f80', '#8a2f24', '#f2ead8'][t], u, u, u, WD));
    const y = 0.98,
      prof = [
        [[0, 0, 0.024], [0.1, 0, 0.042], [0.27, 0, 0]],
        [[0, 0, 0.022], [0.08, 0, 0.06], [0.2, 0, 0.042], [0.36, 0, 0]],
        [[0, 0, 0.02], [0.09, 0, 0.05], [0.25, 0, 0.034], [0.42, 0, 0]],
        [[0, 0, 0.024], [0.06, 0, 0.028], [0.14, 0, 0.056], [0.3, 0, 0.03], [0.46, 0, 0]],
        [[0, 0, 0.026], [0.1, 0.006, 0.05], [0.24, 0.02, 0.075], [0.38, 0, 0.05], [0.5, -0.04, 0]],
        [[0, 0, 0.03], [0.1, 0, 0.07], [0.18, 0, 0.044], [0.32, 0, 0.056], [0.54, 0, 0]],
      ][t].map(([a, b, c]) => [y + a, 0.06 + b, c]),
      th = [0.02, 0.014, 0.014, 0.013, 0.015, 0.024][t];
    L.push(part(blade(prof, th), S, u, u, u, M));
    if (t) L.push(part(blade(prof.map(([a, b, c]) => [a, b, c * 0.4]), th * 1.2), S2, u, u, u, GL));
    L.push(part(cyl(0.027, 0.024, 0.09, 12), t ? K : '#d6a659', [0, y - 0.02, 0.06], u, u, t ? GL : CLS.straw));
    if (t == 0) for (let i = 0; i < 4; i++) L.push(part(torus(0.027, 0.006, 5, 12), '#c9984f', [0, y - 0.07 + i * 0.022, 0.06], [PI / 2, 0, 0], u, CLS.straw));
    else L.push(...tassel([0, y - 0.05, 0.06], ['', '#5f8f6a', '#c8402e', '#5f7fa8', '#c8302a', '#f0c24a'][t], 0.17, 8));
    if (t == 3) for (const s of [-1, 1]) L.push(part(blade([[0, 0, 0.018], [0.07, 0.03, 0.02], [0.17, 0.025, 0]], 0.01), S, [0, y + 0.02, 0.06 + s * 0.02], [s * 0.9, s < 0 ? PI : 0, 0], u, GL));
    if (t == 4) L.push(part(torus(0.05, 0.011, 6, 20, PI * 1.3), S, [0, y + 0.01, 0.06], [0, PI / 2, -0.5], u, GL));
    if (t == 5) L.push(gem([0, y, 0.06], 0.045, '#ff6a8a'), ...[-1, 1].map((s) => part(new T3.OctahedronGeometry(0.035, 0), S, [0, y + 0.1, 0.06 + s * 0.085], [s * 0.7, 0, 0], [0.5, 2.2, 0.7], GL)));
    L.push(part(cone(0.022, 0.09, 8), K, [0, -0.66, 0.06], [PI, 0, 0], u, M));
  }
  if (k == 'chuy') {
    const y = 0.72;
    L.push(part(limbTube([[0, -0.34, 0.06], [0, 0.2, 0.063], [0, y, 0.06]], 0.028, 0.025, 12, 10), t == 5 ? '#f2ead8' : t == 4 ? '#8a3f2a' : '#a5683a', u, u, u, WD));
    for (let i = 0; i < 5; i++) L.push(part(torus(0.0295, 0.006, 5, 14), HC, [0, -0.28 + i * 0.05, 0.06], [PI / 2 + 0.2, 0, 0], u, CL));
    if (t == 0) {
      L.push(part(cyl(0.13, 0.14, 0.32, 18), S, [0, y, 0.06], [PI / 2, 0, 0], u, WD));
      for (const s of [-1, 1]) L.push(part(cyl(0.122, 0.122, 0.012, 18), S2, [0, y, 0.06 + s * 0.163], [PI / 2, 0, 0], u, WD), part(torus(0.138, 0.012, 6, 24), '#7a5636', [0, y, 0.06 + s * 0.1], u, u, WD));
    } else if (t < 3) {
      L.push(part(box(0.2, 0.22, 0.34, 0.03), S, [0, y, 0.06], u, u, GL), part(box(0.215, 0.1, 0.12, 0.02), K, [0, y, 0.06], u, u, GL));
      for (const s of [-1, 1]) {
        L.push(part(box(0.23, 0.25, 0.06, 0.02), t == 1 ? S : K, [0, y, 0.06 + s * 0.17], u, u, GL));
        if (t == 1) for (const r of [0.07, 0.04]) L.push(part(torus(r, 0.008, 6, 20), S2, [0, y, 0.06 + s * 0.203], u, u, GL));
        else for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(part(sph(0.017, 8, 6), S2, [a * 0.08, y + b * 0.085, 0.06 + s * 0.2], u, u, GL));
      }
    } else if (t == 3) {
      L.push(part(cyl(0.07, 0.09, 0.26, 8), K, [0, y, 0.06], [PI / 2, 0, 0], u, GL), part(cone(0.04, 0.16, 8), S, [0, y + 0.13, 0.06], u, u, GL));
      for (const s of [-1, 1]) L.push(part(cyl(0.14, 0.11, 0.1, 8), S, [0, y, 0.06 + s * 0.15], [(s * PI) / 2, 0, 0], u, GL), part(torus(0.135, 0.012, 6, 8), S2, [0, y, 0.06 + s * 0.2], [0, 0, PI / 8], u, GL));
    } else if (t == 4) {
      L.push(part(sph(0.17, 20, 14), S, [0, y + 0.02, 0.06], u, [1, 0.94, 1.12], GL), part(torus(0.172, 0.016, 6, 28), K, [0, y + 0.02, 0.06], [PI / 2, 0, 0], u, GL));
      for (let i = 0; i < 8; i++) L.push(part(torus(0.17, 0.011, 5, 16, PI), S2, [0, y + 0.02, 0.06], [0, (i * PI) / 4, 0], [1, 0.98, 1], GL));
      L.push(part(cone(0.03, 0.12, 8), K, [0, y + 0.22, 0.06], u, u, GL), ...tassel([0, y - 0.16, 0.06], '#c8302a', 0.2, 9));
    } else {
      L.push(part(box(0.15, 0.2, 0.2, 0.02), K, [0, y, 0.06], u, u, GL));
      for (const s of [-1, 1]) {
        L.push(part(new T3.OctahedronGeometry(0.15, 0), S, [0, y, 0.06 + s * 0.17], [0, 0, 0.4], [0.95, 1.05, 1.1], GL));
        for (let i = 0; i < 4; i++) L.push(part(new T3.OctahedronGeometry(0.05, 0), S2, [sin(i * 1.57 + 0.6) * 0.1, y + cos(i * 1.57 + 0.6) * 0.1, 0.06 + s * 0.2], [i, i, 0], [0.7, 0.7, 2], GL));
      }
      L.push(gem([0, y + 0.13, 0.06], 0.05, '#ff6a8a'));
    }
    if (t) L.push(part(cyl(0.036, 0.036, 0.05, 10), K, [0, y - 0.15, 0.06], u, u, GL), part(sph(0.036, 10, 8), K, [0, -0.35, 0.06], u, u, GL));
  }
  if (k == 'cung') {
    const h = 0.58 + t * 0.03,
      b = 0.16,
      pt = (s) => [[0, 0, 0.1], [0, s * h * 0.35, 0.13], [0, s * h * 0.72, 0.075 - b * 0.2], [0, s * h * 0.92, -b * 0.65], [0, s * h, -b * 0.55]];
    for (const s of [-1, 1]) {
      L.push(part(limbTube(pt(s), 0.026, 0.011, 18, 8), t == 0 ? '#a5683a' : S, u, u, u, M));
      if (t) L.push(part(limbTube(pt(s).slice(1, 4).map(([x, y, z]) => [x, y, z + 0.013]), 0.016, 0.009, 10, 6), K, u, u, u, GL));
      if (t == 3) L.push(part(leafBlade(0.2, 0.07, 0.1, 4), S2, [0, s * 0.26, 0.12], [s < 0 ? 2.4 : 0.7, 0, 0], u, GL));
      if (t == 4) L.push(part(torus(0.03, 0.01, 6, 14, PI * 1.4), S, [0, s * h, -b * 0.4], [0, PI / 2, s], u, GL), part(torus(0.024, 0.007, 5, 12), K, [0, s * 0.2, 0.126], [PI / 2, 0, 0], u, GL));
      if (t == 5) L.push(part(new T3.OctahedronGeometry(0.045, 0), S2, [0, s * 0.3, 0.14], [s * 0.6, 0, 0], [0.6, 2, 0.8], GL), part(new T3.OctahedronGeometry(0.035, 0), K, [0, s * h, -b * 0.5], u, [0.8, 1.6, 0.8], GL));
      if (t < 2) for (let i = 0; i < 3; i++) L.push(part(torus(0.021, 0.006, 5, 12), '#d6a659', [0, s * (0.3 + i * 0.018), 0.115 - i * 0.004], [PI / 2, 0, 0], u, CLS.straw));
    }
    L.push(part(cyl(0.032, 0.032, 0.17, 12), HC, [0, 0, 0.1], u, u, CL), part(limbTube([[0, -h, -b * 0.55], [0, 0, -b * 0.6], [0, h, -b * 0.55]], 0.004, 0.004, 6, 4), '#f4eedc'));
    if (t == 4) L.push(...tassel([0, -h, -b * 0.45], '#c8302a', 0.18, 6));
  }
  return L;
}
const GEO = {};
export const armGeo = (k, t) => (GEO[k + t] ||= bake(armParts(k, t)));

/* hào quang của tim nguyên tố khảm vào vũ khí */
const HT = { value: 0 },
  haloM = {};
const halo = (h) =>
  (haloM[h] ||= new T3.ShaderMaterial({
    uniforms: { c: { value: new T3.Color(HON[h].c[0]) }, d: { value: new T3.Color(HON[h].c[1]) }, t: HT },
    vertexShader:
      'varying vec3 N;varying vec3 W;varying vec3 P;uniform float t;void main(){P=position;vec3 q=position+normal*(.016+.006*sin(t*5.+position.y*14.));vec4 w=modelViewMatrix*vec4(q,1.);N=normalMatrix*normal;W=-w.xyz;gl_Position=projectionMatrix*w;}',
    fragmentShader:
      'varying vec3 N;varying vec3 W;varying vec3 P;uniform vec3 c;uniform vec3 d;uniform float t;void main(){float l=length(N)*length(W);float f=l>0.?1.-abs(dot(N,W))/l:0.;float w=.5+.5*sin(P.y*11.-t*6.);float a=smoothstep(.22,.3,P.y)*f*(.35+.65*w);gl_FragColor=vec4(mix(c,d,w*f)*1.5,a*.85);}',
    transparent: true,
    depthWrite: false,
    blending: T3.AdditiveBlending,
  }));

/** Gắn sẵn bốn mesh vũ khí (chưa có hình) vào tay cầm. */
let nil = null;
export function armSet(hold) {
  nil ||= new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute([], 3));
  for (const k of ARMK) {
    const m = new T3.Mesh(nil, vm);
    m.name = k;
    m.castShadow = true;
    m.visible = false;
    m.scale.setScalar(k == 'cung' ? 1.25 : 1.18);
    hold.add(m);
  }
}
/** Đặt bậc và tim nguyên tố cho các món vũ khí đang có. A: { kiem: bậc... }, H: { kiem: 'lua'... }. */
export function armTiers(hold, A, H = {}) {
  for (const m of hold.children) {
    if (!(m.name in ARMS) || !(A[m.name] >= 0)) continue;
    const key = A[m.name] + (H[m.name] || '');
    if (m.userData.key == key) continue;
    m.userData.key = key;
    m.geometry = armGeo(m.name, A[m.name]);
    m.clear();
    const h = H[m.name];
    if (h && HON[h]) {
      const g = new T3.Mesh(m.geometry, halo(h));
      g.renderOrder = 4;
      m.add(g);
    }
  }
}

/* ---------- áo giáp ---------- */
const lathe = (p, n = 36, a = 0, l = PI * 2) =>
  new T3.LatheGeometry(
    p.map(([r, y]) => new T3.Vector2(r, y)),
    n,
    a,
    l,
  );
const dome = (r, n = 28) => new T3.SphereGeometry(r, n, 12, 0, PI * 2, 0, PI / 2);
const ringAt = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * PI * 2, i)).flat();
const onDome = (r) => Math.sqrt(max(0, 1 - (r / 0.366) ** 2)) * 0.366 * 0.9;
function giapParts(k, t) {
  const [S, S2, K] = TIERS[t].c,
    M = t ? GL : WD,
    RC = t ? K : '#d6a659', // màu viền, dây buộc
    RM = t ? GL : CLS.straw,
    O = { body: [], head: [], arm: () => [], leg: () => [] },
    cloth = ['#8f6a3c', '#5f7f5a', '#4a4f5c', '#3f5f9a', '#a32f26', '#2f6f9a'][t];
  if (k == 'ao') {
    const B = O.body;
    if (t == 0) {
      // nẹp gỗ buộc dây
      B.push(...ringAt(18, (a, i) => [part(box(0.092, 0.3, 0.026, 0.01), i % 2 ? S : '#b98a5c', [sin(a) * 0.272, 0.37, cos(a) * 0.272], [-0.13, a, 0, 'YXZ'], u, WD)]));
      for (const y of [0.28, 0.45]) B.push(part(torus(0.296 - (y - 0.28) * 0.13, 0.013, 6, 36), '#d6a659', [0, y, 0], [PI / 2, 0, 0], u, CLS.straw));
    } else {
      B.push(
        part(lathe([[0.268, 0.2], [0.296, 0.26], [0.303, 0.34], [0.282, 0.45], [0.236, 0.535], [0.172, 0.59]]), S, u, u, u, GL),
        part(torus(0.172, 0.02, 8, 30), K, [0, 0.592, 0], [PI / 2, 0, 0], u, GL),
        part(torus(0.272, 0.018, 8, 36), K, [0, 0.205, 0], [PI / 2, 0, 0], u, GL),
      );
      if (t == 1) {
        // mặt trống đồng trước ngực
        for (const r of [0.095, 0.066, 0.036]) B.push(part(torus(r, 0.008, 6, 26), S2, [0, 0.385, 0.296], [-0.12, 0, 0], u, GL));
        B.push(part(sph(0.02, 10, 8), S2, [0, 0.385, 0.3], u, u, GL));
      }
      if (t == 2) {
        B.push(part(box(0.035, 0.32, 0.03, 0.01), S2, [0, 0.38, 0.288], [-0.12, 0, 0], u, GL), part(torus(0.3, 0.012, 6, 36), K, [0, 0.34, 0], [PI / 2, 0, 0], u, GL));
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) B.push(part(sph(0.013, 8, 6), S2, [s * (0.1 + (i % 2) * 0.06), 0.28 + i * 0.065, 0.272 - i * 0.012], u, u, GL));
      }
      if (t == 3) {
        B.push(part(torus(0.1, 0.012, 6, 24, PI), S2, [0, 0.4, 0.28], [-0.1, 0, PI], u, GL), gem([0, 0.45, 0.268], 0.03, '#6ab8ff'));
        for (const s of [-1, 1]) B.push(part(leafBlade(0.2, 0.09, 0.1, 5), K, [s * 0.03, 0.44, 0.262], [0.25, s * 1.25, 0], u, GL));
      }
      if (t == 4) {
        // vảy vàng xếp lớp trên nền sơn son
        B.push(part(lathe([[0.271, 0.2], [0.299, 0.26], [0.306, 0.34], [0.285, 0.45]], 36), K, u, u, u, GL));
        for (let r = 0; r < 4; r++)
          B.push(
            ...ringAt(16, (a) => {
              const b = a + (r % 2) * 0.196,
                q = 0.302 - r * r * 0.004;
              return [part(sph(0.047, 10, 6), r % 2 ? S : '#f4c04a', [sin(b) * q, 0.24 + r * 0.066, cos(b) * q], [-0.1, b, 0, 'YXZ'], [0.95, 1.05, 0.3], GL)];
            }),
          );
        B.push(part(torus(0.3, 0.02, 6, 36), '#c8302a', [0, 0.215, 0], [PI / 2, 0, 0], u, CL));
      }
      if (t == 5) {
        B.push(part(new T3.OctahedronGeometry(0.09, 0), S2, [0, 0.39, 0.27], [0.1, 0, 0], [0.9, 1.35, 0.5], GL), part(torus(0.104, 0.013, 6, 6), K, [0, 0.39, 0.288], [-0.1, 0, 0.52], [0.95, 1.3, 1], GL));
        for (const s of [-1, 1])
          B.push(
            part(new T3.OctahedronGeometry(0.06, 0), S, [s * 0.15, 0.4, 0.235], [0, s * 0.6, s * 0.3], [0.8, 1.6, 0.5], GL),
            part(new T3.OctahedronGeometry(0.05, 0), S2, [s * 0.12, 0.5, -0.2], [0.5, 0, s * 0.3], [0.7, 2.2, 0.7], GL),
          );
      }
    }
    // áo choàng ngắn sau lưng của đồ quý
    if (t >= 3)
      for (const e of [0, 1]) {
        const g = warp(lathe([[0.25 - e * 0.004, 0.5], [0.33 - e * 0.004, 0.36], [0.37 - e * 0.004, 0.2], [0.385 - e * 0.004, 0.1]], 22, PI * 0.62, PI * 0.76), (v) => {
          v.z += sin(v.x * 26) * 0.012 * (0.6 - v.y);
        });
        B.push(part(g, cloth, u, u, e ? [-1, 1, 1] : u, CL));
      }
    O.arm = (s) => {
      const A = [part(sph(0.108, 16, 10), S, [s * 0.03, 0.01, 0], [0, 0, s * -0.3], [1.02, 0.72, 1.06], M), part(torus(0.1, 0.012, 6, 22), RC, [s * 0.04, -0.018, 0], [PI / 2, s * 0.3, 0], u, RM)];
      if (t) A.push(part(cyl(0.078, 0.072, 0.075, 14), S, [s * 0.035, -0.135, 0.005], [0, 0, s * 0.18], u, GL), part(torus(0.076, 0.009, 6, 18), K, [s * 0.042, -0.168, 0.005], [PI / 2, 0, 0], u, GL));
      if (t == 2) A.push(part(cone(0.026, 0.07, 8), S2, [s * 0.06, 0.085, 0], [0, 0, s * -0.4], u, GL));
      if (t == 4) A.push(part(limbTube([[s * 0.05, 0.05, 0.02], [s * 0.12, 0.1, 0.02], [s * 0.15, 0.18, 0]], 0.026, 0.006, 8, 7), S2, u, u, u, GL));
      if (t == 5) for (let i = 0; i < 3; i++) A.push(part(new T3.OctahedronGeometry(0.045 - i * 0.008, 0), i % 2 ? S2 : S, [s * (0.05 + i * 0.03), 0.07 - i * 0.02, (i - 1) * 0.06], [0, 0, s * -0.5], [0.7, 2, 0.7], GL));
      return A;
    };
  }
  if (k == 'mu') {
    const A = O.head;
    if (t == 0) {
      // mũ gỗ ghép nan, dây thừng quấn vành
      A.push(...ringAt(16, (a, i) => [part(box(0.142, 0.21, 0.026, 0.01), i % 2 ? S : '#b98a5c', [sin(a) * 0.318, 0.5, cos(a) * 0.318 - 0.01], [-0.48, a, 0, 'YXZ'], u, WD)]));
      A.push(part(dome(0.275), K, [0, 0.5, -0.01], u, [1, 0.62, 1], WD), part(sph(0.075, 14, 8), S2, [0, 0.665, -0.01], u, [1, 0.45, 1], WD));
      for (const y of [0, 1]) A.push(part(torus(0.352 - y * 0.012, 0.018, 7, 36), '#d6a659', [0, 0.412 + y * 0.03, -0.01], [PI / 2, 0, 0], u, CLS.straw));
    } else {
      A.push(
        part(dome(0.366), S, [0, 0.39, -0.008], u, [1, 0.9, 1], GL),
        part(lathe([[0.385, 0.2], [0.37, 0.3], [0.366, 0.4]], 26, PI * 0.42, PI * 1.16), S, [0, 0, -0.008], u, u, GL),
        part(lathe([[0.382, 0.2], [0.367, 0.3], [0.363, 0.4]], 26, PI * 0.42, PI * 1.16), K, [0, 0, -0.008], u, [-1, 1, 1], GL),
        part(torus(0.368, t == 2 ? 0.024 : 0.018, 8, 40), K, [0, 0.405, -0.008], [PI / 2, 0, 0], u, GL),
      );
      if (t == 1) {
        // mũ đồng cắm lông chim
        for (const r of [0.2, 0.28]) A.push(part(torus(r, 0.009, 6, 36), S2, [0, 0.39 + onDome(r), -0.008], [PI / 2, 0, 0], u, GL));
        A.push(part(cyl(0.045, 0.06, 0.06, 12), K, [0, 0.725, -0.008], u, u, GL));
        for (let i = 0; i < 5; i++) A.push(part(leafBlade(0.42 - abs(i - 2) * 0.05, 0.11, 0.35, 7), ['#3f8f7a', '#e2703a', '#f4e6c8', '#e2703a', '#3f8f7a'][i], [(i - 2) * 0.018, 0.73, -0.02], [-1.25, (i - 2) * 0.3, 0], u, CLS.plain));
      }
      if (t == 2)
        A.push(
          part(lathe([[0.36, 0.405], [0.46, 0.372], [0.463, 0.38], [0.362, 0.425]], 36), S, [0, 0, -0.008], u, u, GL),
          part(box(0.045, 0.14, 0.03, 0.01), S2, [0, 0.36, 0.352], [0.05, 0, 0], u, GL),
          part(box(0.05, 0.3, 0.02, 0.008), K, [0, 0.64, 0.2], [-0.9, 0, 0], u, GL),
          part(sph(0.032, 12, 8), S2, [0, 0.73, -0.008], u, u, GL),
        );
      if (t == 3) {
        A.push(part(torus(0.15, 0.014, 6, 24, PI), S2, [0, 0.47, 0.325], [-0.3, 0, 0], [1, 0.8, 1], GL), gem([0, 0.5, 0.345], 0.036, '#6ab8ff'));
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) A.push(part(leafBlade(0.3 - i * 0.05, 0.085, 0.15, 5), i % 2 ? '#e8f0f8' : S2, [s * 0.36, 0.43 + i * 0.012, -0.01 - i * 0.02], [-0.9 - i * 0.18, s * (2.5 - i * 0.1), 0], u, GL));
      }
      if (t == 4) {
        // mũ trụ mạ vàng, mào đỏ, sừng
        A.push(part(box(0.05, 0.1, 0.42, 0.02), K, [0, 0.72, -0.03], u, u, GL));
        for (let i = 0; i < 9; i++) A.push(part(cone(0.03, 0.17, 7), i % 2 ? '#d8382a' : '#b5281f', [0, 0.82 - abs(i - 4) * 0.012, 0.15 - i * 0.045], [(4 - i) * 0.1, 0, 0], u, CL));
        for (const s of [-1, 1]) A.push(part(limbTube([[s * 0.3, 0.52, 0.1], [s * 0.42, 0.58, 0.14], [s * 0.45, 0.72, 0.16], [s * 0.4, 0.84, 0.2]], 0.045, 0.008, 12, 9), S2, u, u, u, GL));
        A.push(part(torus(0.07, 0.016, 8, 20), S2, [0, 0.49, 0.335], [-0.3, 0, 0], u, GL), gem([0, 0.49, 0.338], 0.042, '#e2403a'));
      }
      if (t == 5) {
        // vương miện pha lê
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * PI * 2;
          A.push(part(new T3.OctahedronGeometry(0.06, 0), i % 2 ? S2 : S, [sin(a) * 0.33, 0.52 + cos(a) * 0.03, cos(a) * 0.33], [0.22 * cos(a), a, -0.22 * sin(a)], [0.75, 2.5 - (i % 2) * 0.8, 0.75], GL));
        }
        A.push(part(torus(0.36, 0.022, 8, 40), K, [0, 0.45, -0.008], [PI / 2, 0, 0], u, GL), gem([0, 0.47, 0.366], 0.05, '#ff6a8a'));
      }
    }
    // quai mũ dưới cằm
    for (const s of [-1, 1]) A.push(part(limbTube([[s * 0.335, 0.38, 0.03], [s * 0.3, 0.17, 0.08], [s * 0.1, 0.045, 0.14], [0, 0.035, 0.145]], 0.011, 0.011, 10, 5), t ? K : '#c9984f', u, u, u, t ? CL : CLS.straw));
  }
  if (k == 'quan') {
    O.body.push(
      part(torus(0.262, 0.024, 8, 36), RC, [0, 0.222, 0], [PI / 2, 0, 0], u, RM),
      ...ringAt(t ? 10 : 12, (a, i) => {
        const L = [part(box(t ? 0.165 : 0.135, 0.105, 0.022, 0.009), i % 2 ? S : t ? S2 : '#b98a5c', [sin(a) * 0.292, 0.165, cos(a) * 0.292], [0.3, a, 0, 'YXZ'], u, M)];
        if (t > 1) L.push(part(sph(0.012, 8, 6), K, [sin(a) * 0.3, 0.195, cos(a) * 0.3], u, u, GL));
        return L;
      }),
    );
    if (t >= 3) O.body.push(part(box(0.1, 0.13, 0.02, 0.008), cloth, [0, 0.15, 0.322], [-0.2, 0, 0], u, CL), t == 5 ? gem([0, 0.215, 0.3], 0.036, '#ff6a8a') : part(sph(0.03, 12, 8), S2, [0, 0.22, 0.29], u, [1.3, 1, 0.6], GL));
    O.leg = () => {
      const A = [part(cyl(0.094, 0.1, 0.115, 16), S, [0, -0.08, 0], u, u, M), part(torus(0.1, 0.011, 6, 22), RC, [0, -0.132, 0], [PI / 2, 0, 0], u, RM), part(torus(0.095, 0.01, 6, 22), RC, [0, -0.03, 0], [PI / 2, 0, 0], u, RM)];
      if (t) A.push(part(sph(0.042, 12, 8), S2, [0, -0.075, 0.088], u, [1, 1.1, 0.5], GL));
      if (t == 5) A.push(part(new T3.OctahedronGeometry(0.03, 0), S2, [0, -0.06, 0.108], u, [0.8, 1.8, 0.8], GL));
      return A;
    };
  }
  if (k == 'giay')
    O.leg = (s) => {
      const A = [
        part(sph(0.103, 18, 12), S, [0, -0.165, 0.04], u, [1.02, 0.62, 1.32], M),
        part(box(0.175, 0.028, 0.265, 0.012), K, [0, -0.212, 0.04], u, u, M),
        part(torus(0.092, 0.018, 7, 22), RC, [0, -0.128, 0], [PI / 2, 0, 0], u, RM),
      ];
      if (t > 0 && t < 4) A.push(part(box(0.17, 0.02, 0.05, 0.008), S2, [0, -0.128, 0.1], [0.5, 0, 0], u, GL));
      if (t == 4) A.push(part(limbTube([[0, -0.19, 0.15], [0, -0.17, 0.2], [0, -0.11, 0.2]], 0.026, 0.008, 8, 7), S2, u, u, u, GL));
      if (t == 3) A.push(part(leafBlade(0.14, 0.07, 0.1, 4), S2, [s * 0.1, -0.13, -0.01], [-0.8, s * 2.4, 0], u, GL));
      if (t == 5)
        A.push(
          part(new T3.OctahedronGeometry(0.035, 0), S2, [0, -0.135, 0.13], [0.6, 0, 0], [0.8, 1.8, 0.7], GL),
          part(new T3.OctahedronGeometry(0.03, 0), S, [s * 0.095, -0.14, 0], [0, 0, s * -0.5], [0.6, 2, 0.6], GL),
        );
      return A;
    };
  return O;
}
// part có góc xoay kiểu YXZ (tấm giáp vừa ngả vừa quay quanh người): xoay sẵn hình trước khi gộp
function fix(L) {
  for (const p of L)
    if (p.r && p.r[3]) {
      const map = p.g.userData.map;
      p.g = p.g.clone();
      if (p.s && p.s.length) p.g.scale(...p.s);
      p.g.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(...p.r)));
      p.g.userData.map = map;
      p.r = [0, 0, 0];
      p.s = [1, 1, 1];
    }
  return L;
}
const GG = {}; // hình giáp dùng chung giữa các nhân vật, đừng dispose
const giapGeo = (k, t) =>
  (GG[k + t] ||= (() => {
    const P = giapParts(k, t),
      b = (L) => (L.length ? bake(fix(L)) : null);
    return { body: b(P.body), head: b(P.head), aL: b(P.arm(-1)), aR: b(P.arm(1)), lL: b(P.leg(-1)), lR: b(P.leg(1)) };
  })());
/** Mặc giáp lên nhân vật vừa nặn (chibi). gi: chuỗi 4 chữ "mũ áo quần giày", mỗi chữ là bậc 0–5 hoặc '-'. */
export function giapOn(av, gi) {
  GIAPK.forEach((k, i) => {
    const t = +gi[i];
    if (!(t >= 0)) return;
    const P = giapGeo(k, t);
    for (const o in P)
      if (P[o]) {
        const m = new T3.Mesh(P[o], vm);
        m.castShadow = m.receiveShadow = true;
        m.userData.keep = 1;
        av[o].add(m);
      }
  });
}
export const giapStr = (g) => GIAPK.map((k) => (g && g[k] >= 0 ? g[k] : '-')).join('');

/* ---------- dáng đánh ----------
 * h: nhân vật { body, aL, aR, lL, lR, hold }, k: vũ khí, n: nhát thứ mấy trong chuỗi (0, 1, 2), q: tiến độ 0–1.
 * Cây vũ khí nằm dọc trục y của tay cầm; tổng góc xoay x bằng PI/2 là chĩa thẳng ra trước.
 */
export const HITU = { kiem: 0.4, giao: 0.44, chuy: 0.56, cung: 0.6 };
export function armPose(h, k, n, q) {
  const back = 1 - sm(0.72, 1, q); // thu về tư thế thường
  if (k == 'cung') {
    const pull = sm(0.05, 0.5, q) * (q < 0.6 ? 1 : max(0, 1 - (q - 0.6) * 9));
    h.aR.rotation.set(-1.5 * back, 0, 0.12 * back);
    h.hold.rotation.x = lerp(0.5, 1.5, back);
    h.aL.rotation.set(-1.5 * back, 0.5 * back, (0.5 - pull * 0.1) * back);
    h.aL.position.z = -0.14 * pull;
    h.body.rotation.y = -0.35 * back;
    return;
  }
  h.aL.position.z = 0;
  if (k == 'giao') {
    const st = q < 0.3 ? -q / 0.3 : lerp(-1, 1, sm(0.3, 0.46, q)) * back,
      e = q < 0.3 ? sm(0, 0.2, q) : back,
      a = -1.4;
    h.aR.rotation.set(a * e, 0, 0);
    h.hold.rotation.x = lerp(0.5, PI / 2 + 0.05 - a, e);
    h.hold.position.y = -0.2 - st * 0.34;
    h.aL.rotation.set(-1.1 * back, 0.3, 0.5 * back);
    h.body.rotation.y = -st * 0.4;
    h.body.rotation.x = max(0, st) * 0.2;
    h.lR.rotation.x = -max(0, st) * 0.6;
    h.lL.rotation.x = max(0, st) * 0.6;
    return;
  }
  if (k == 'chuy' || n == 2) {
    const up = k == 'chuy' ? 0.42 : 0.3,
      hit = k == 'chuy' ? 0.56 : 0.46,
      d = q < up ? sm(0, up, q) : 1 - sm(up, hit, q), // 1: giơ cao, 0: đã nện xuống
      low = q > up ? sm(up, hit, q) * back : 0;
    h.aR.rotation.set(lerp(q < up ? -0.2 : -0.75 * back, -2.9, d), 0, 0);
    h.hold.rotation.x = lerp(lerp(0.5, 2.5, low), 2.3, d);
    if (k == 'chuy') h.aL.rotation.set(h.aR.rotation.x, 0, 0.35);
    h.body.rotation.x = -0.22 * d + 0.42 * low;
    h.body.position.y += sin(min(1, q / hit) * PI) * 0.16;
    return;
  }
  // chém ngang: xoay cả người, nhát 0 từ phải sang trái, nhát 1 ngược lại
  const s = n ? -1 : 1,
    tw = q < 0.26 ? sm(0, 0.26, q) : lerp(1, -1.05, sm(0.26, 0.5, q)) * back,
    e = q < 0.26 ? sm(0, 0.14, q) : back;
  h.body.rotation.y = s * tw * 1.15;
  h.aR.rotation.set(lerp(-0.15, -1.35, e), 0, 0.2 * e);
  h.hold.rotation.x = lerp(0.5, PI / 2 + 1.28, e);
  h.aL.rotation.set(0.5 * e, 0, 0.6 * e);
  h.lL.rotation.x = 0.35 * tw * s;
  h.lR.rotation.x = -0.35 * tw * s;
}
/** Trả tay cầm và thân về chỗ cũ sau khi đánh, né. */
export function armRest(h) {
  h.hold.position.y = -0.2;
  h.aL.position.z = 0;
  h.body.position.z = 0;
}
/** Lộn một vòng để né; q 0–1. */
export function rollPose(h, q) {
  const a = sm(0, 0.92, q) * PI * 2,
    c = 0.42;
  h.body.rotation.x = a;
  h.body.position.y = c - c * cos(a) + sin(q * PI) * 0.12 - 0.04;
  h.body.position.z = -c * sin(a);
  h.aL.rotation.set(-1.9, 0, 0.5);
  h.aR.rotation.set(-1.9, 0, -0.5);
  h.lL.rotation.x = h.lR.rotation.x = -1.5;
}
/** Nằm xỉu; q 0–1 là đang ngã xuống. */
export function downPose(h, q) {
  const a = sm(0, 1, q);
  h.body.rotation.set(-1.45 * a, 0, 0.1 * a);
  h.body.position.y = 0.16 * a;
  h.aL.rotation.set(-0.3, 0, -0.9 * a);
  h.aR.rotation.set(-0.3, 0, 0.9 * a);
  h.lL.rotation.x = 0.1;
  h.lR.rotation.x = -0.15 * a;
}

/* ---------- vệt chém và vòng báo hiệu ---------- */
export const warG = new T3.Group();
const trailM = () =>
  new T3.ShaderMaterial({
    uniforms: { c: { value: new T3.Color() }, k: { value: 0 }, s: { value: 1 } },
    vertexShader: 'varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 U;uniform vec3 c;uniform float k;uniform float s;void main(){float x=s>0.?U.x:1.-U.x;float q=k*1.5-x;float h=smoothstep(0.,.18,q)*(1.-smoothstep(.12,.87,q));float r=smoothstep(0.,.55,U.y)*(1.-smoothstep(.86,1.,U.y));gl_FragColor=vec4(mix(c,vec3(1.),.45*r)*1.35,h*r*.8);}',
    transparent: true,
    depthWrite: false,
    side: T3.DoubleSide,
    blending: T3.AdditiveBlending,
  });
const trails = [],
  ARC = {};
let ti = 0;
function arcGeo(r0, r1, a, n = 28) {
  const p = [],
    uv = [],
    I = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < 2; j++) {
      const t = i / n,
        b = lerp(a, -a, t),
        r = j ? r1 : r0;
      p.push(sin(b) * r, 0, cos(b) * r);
      uv.push(t, j);
      if (i < n && !j) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
  g.setIndex(I);
  return g;
}
/** Vệt sáng theo nhát chém: kind 'ngang' | 'bo' (chém dọc) | 'dam' (đâm). */
export function trail(x, y, z, ry, kind, reach, col, s = 1, t = 0.26) {
  const o = (trails[ti] ||= { m: new T3.Mesh(undefined, trailM()), k: 2 });
  ti = (ti + 1) % 8;
  if (!o.m.parent) warG.add(o.m);
  o.m.geometry = ARC[kind + reach] ||= kind == 'dam' ? arcGeo(0.4, reach, 0.13, 6) : arcGeo(reach * 0.42, reach, 1.25);
  o.m.frustumCulled = false;
  o.m.renderOrder = 5;
  o.m.material.uniforms.c.value.set(col);
  o.m.material.uniforms.s.value = s;
  o.m.position.set(x, y, z);
  o.m.rotation.set(0, ry, kind == 'bo' ? PI / 2 : 0.12 * s, 'YXZ');
  o.m.visible = true;
  o.k = 0;
  o.t = t;
}
const ringM = () =>
  new T3.ShaderMaterial({
    uniforms: { c: { value: new T3.Color() }, k: { value: 0 }, w: { value: 0 } },
    vertexShader: 'varying vec2 U;void main(){U=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 U;uniform vec3 c;uniform float k;uniform float w;void main(){float d=length(U);if(d>1.)discard;float a;if(w>.5)a=(1.-smoothstep(0.,.16,abs(d-k)))*(1.-k);else{float e=smoothstep(.9,.97,d);a=(max(e*.9,step(d,k)*.42)+.1)*smoothstep(0.,.12,k);}gl_FragColor=vec4(c*1.25,a*.85);}',
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
const rings = [];
/**
 * Vòng tròn bám mặt đất bán kính r. wave: sóng lan ra; không thì là vòng báo, đầy dần trong t giây.
 * gy(x, z): độ cao mặt đất.
 */
export function ring(x, z, r, t, col, gy, wave) {
  let o = rings.find((q) => q.k >= 1);
  if (!o) {
    o = { m: new T3.Mesh(new T3.PlaneGeometry(2, 2, 14, 14).rotateX(-PI / 2), ringM()), k: 1 };
    o.m.frustumCulled = false;
    o.m.renderOrder = 2;
    rings.push(o);
    warG.add(o.m);
  }
  const p = o.m.geometry.attributes.position,
    y0 = gy(x, z);
  for (let i = 0; i < p.count; i++) {
    const X = ((i % 15) / 7 - 1) * r,
      Z = (Math.floor(i / 15) / 7 - 1) * r;
    p.setXYZ(i, X, gy(x + X, z + Z) - y0 + 0.07, Z);
  }
  p.needsUpdate = true;
  o.m.material.uniforms.w.value = wave ? 1 : 0;
  o.m.material.uniforms.c.value.set(col);
  o.m.material.uniforms.k.value = 0;
  o.m.position.set(x, y0, z);
  o.m.visible = true;
  o.k = 0;
  o.t = t;
  return o;
}
export function stepArms(dt, t) {
  HT.value = t;
  for (const o of trails) {
    if (!o.m.visible) continue;
    o.k += dt / o.t;
    o.m.material.uniforms.k.value = min(1.3, o.k);
    if (o.k > 1.25) o.m.visible = false;
  }
  for (const o of rings) {
    if (!o.m.visible) continue;
    o.k += dt / o.t;
    o.m.material.uniforms.k.value = min(1, o.k);
    if (o.k >= 1) o.m.visible = false;
  }
}
