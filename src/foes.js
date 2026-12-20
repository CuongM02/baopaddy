// Quái vật, phần hình: mỗi loại dựng một khung mẫu có khớp (proto), mỗi con là bản sao dùng chung hình nên không tốn thêm bộ nhớ.
// foe(khóa) trả về { root, P (các khớp theo tên), anim(P, q, dt, t), h (cao bao nhiêu) }. Mặt trước hướng +z.
// q: { sp: tốc độ, ph: pha bước, g: đang lấy đà 0–1, s: đang ra đòn 0–1, ai: đòn thứ mấy, hide: đang giả làm đồ vật 0–1, n: số riêng }
import { T3, PI, sin, cos, min, max, abs, lerp, sm, rng, CLS, part, bake, sph, cyl, cone, cap, torus, box, rock, blob, limbTube, leafBlade, warp } from './kit.js';
import { mk, vm, fur, U } from './materials.js';
import { blade } from './arms.js';
import { TOC } from './wardata.js';

const u = undefined,
  ST = CLS.stone,
  WD = CLS.wood,
  GL = CLS.gloss,
  CL = CLS.cloth,
  LF = CLS.leaf,
  SW = CLS.straw,
  BK = CLS.bark;

/* ---------- vật liệu ---------- */
/** Phần tự sáng: mắt, than hồng, lõi pha lê. */
export const litM = new T3.MeshBasicMaterial({ vertexColors: true });
litM.color.setScalar(1.55);
/** Chớp trắng lúc trúng đòn. */
export const flashM = new T3.MeshBasicMaterial({ color: new T3.Color(1.5, 1.35, 1.2) });
const gel = {};
const gelM = (c) => (gel[c] ||= new T3.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.22, roughness: 0.16, transparent: true, opacity: 0.84, envMapIntensity: 1.1 }));
const iceM = new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.9, envMapIntensity: 1.5, emissive: 0x4aa8d8, emissiveIntensity: 0.22, flatShading: true });
/** Ngọn lửa ma, thân trong suốt uốn lượn. */
const ghostM = new T3.ShaderMaterial({
  uniforms: { t: U.t, a: { value: new T3.Color('#2fd0c8') }, b: { value: new T3.Color('#d8fff4') } },
  vertexShader:
    'varying float Y;varying vec3 N;varying vec3 W;uniform float t;void main(){vec3 p=position;Y=p.y;float w=smoothstep(.3,1.3,p.y);p.x+=sin(t*5.+p.y*6.+modelMatrix[3].x)*.12*w;p.z+=cos(t*4.+p.y*5.+modelMatrix[3].z)*.1*w;vec4 m=modelViewMatrix*vec4(p,1.);N=normalMatrix*normal;W=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:
    'varying float Y;varying vec3 N;varying vec3 W;uniform vec3 a;uniform vec3 b;void main(){float l=length(N)*length(W);float f=l>0.?abs(dot(N,W))/l:0.;gl_FragColor=vec4(mix(a,b,f*(1.-smoothstep(.1,1.1,Y)))*1.5,(.35+.55*f)*(1.-smoothstep(.6,1.35,Y)));}',
  transparent: true,
  depthWrite: false,
});

/* ---------- khung mẫu ---------- */
class Proto {
  constructor(h) {
    this.h = h;
    this.root = new T3.Group();
    this.N = { root: this.root };
  }
  /** Thêm khớp n gắn vào khớp p ở vị trí at. L: part thường, o.lit: part tự sáng, o.fur: [dài, dày, mặt], o.mat: vật liệu riêng. */
  add(n, p, at, L, o = {}) {
    const g = new T3.Group();
    g.name = n;
    g.position.set(...at);
    if (o.r) g.rotation.set(...o.r);
    if (L && L.length) g.add(o.fur ? fur(bake(L), ...o.fur) : mk(L, o.mat || vm, !o.mat || o.mat == vm));
    if (o.more && o.more.length) g.add(mk(o.more));
    if (o.lit && o.lit.length) g.add(mk(o.lit, litM, false));
    this.N[p].add(g);
    this.N[n] = g;
    return this;
  }
}
const CACHE = {};
export function foe(key) {
  const p = (CACHE[key] ||= build(key)),
    root = p.root.clone(true),
    P = { root };
  root.traverse((o) => o.name && (P[o.name] = o));
  return { root, P, anim: p.anim, h: p.h };
}
const build = (key) => {
  const [k, v] = key.split(':');
  return TOC[k] ? clan(k, v) : MAKE[k](v);
};

/* ---------- bộ phận dùng chung ---------- */
/** Mắt đen bóng có lông mày xếch. */
const eyes = (x, y, z, r, o = {}) =>
  [-1, 1].flatMap((s) => [
    ...(o.w ? [part(sph(r * 1.3, 14, 10), o.w, [s * x, y, z - r * 0.22], [0, s * (o.a || 0.35), 0], [1, 1.1, 0.5], GL)] : []),
    part(sph(r, 14, 10), o.c || '#23160f', [s * x, y, z + (o.w ? r * 0.14 : 0)], [0, s * (o.a || 0.35), 0], [0.85, 1.12, 0.55], GL),
    part(sph(r * 0.3, 8, 6), '#ffffff', [s * x - r * 0.22, y + r * 0.45, z + r * (o.w ? 0.62 : 0.5)]),
    ...(o.b ? [part(box(r * 2.5, r * 0.62, r * 0.9, r * 0.2), o.b, [s * x, y + r * 1.15, z + r * 0.12], [0.2, s * (o.a || 0.35), s * (o.t ?? 0.45)])] : []),
  ]);
const litEyes = (x, y, z, r, c, t = 0.4) => [-1, 1].map((s) => part(sph(r, 12, 8), c, [s * x, y, z], [0, s * 0.3, s * t], [1.35, 0.72, 0.5]));
const fangs = (x, y, z, l, r = 0.02, down = 1, c = '#f6efdc') => [-1, 1].map((s) => part(cone(r, l, 7), c, [s * x, y - (down ? l / 2 : -l / 2), z], [down ? PI : 0, 0, 0]));
const at4 = (f) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z], i) => f(x, z, i));
const tube = (P, a, b, c, cls, seg = 10, rad = 8) => part(limbTube(P, a, b, seg, rad), c, u, u, u, cls);
const ico = (r, c, p, r3, s, cls = GL) => part(new T3.OctahedronGeometry(r, 0), c, p, r3, s, cls);
const st = (q, a = 0.35, b = 0.55) => sm(0, a, q) * (1 - sm(b, 1, q)); // vọt lên rồi hạ

/* ---------- dáng chung ---------- */
const walk4 = (P, q, k = 0.6) => {
  const w = min(1, q.sp / 2);
  P.fl.rotation.x = sin(q.ph) * k * w;
  P.br.rotation.x = sin(q.ph) * k * w;
  P.fr.rotation.x = -sin(q.ph) * k * w;
  P.bl.rotation.x = -sin(q.ph) * k * w;
  P.body.position.y = P.body.userData.y + abs(sin(q.ph)) * 0.05 * w;
};
const walk2 = (P, q, k = 0.8) => {
  const w = min(1, q.sp / 2);
  P.lL.rotation.x = sin(q.ph) * k * w;
  P.lR.rotation.x = -sin(q.ph) * k * w;
  P.body.position.y = P.body.userData.y + abs(cos(q.ph)) * 0.06 * w;
  P.body.rotation.z = sin(q.ph) * 0.07 * w;
  P.body.rotation.x = w * 0.08;
};
const keepY = (p, y) => {
  p.N.body.userData.y = y;
  return p;
};

const MAKE = {
  /* Thạch Nhảy: khối thạch trong, có mầm lá trên đầu */
  thach(v = '0') {
    const c = ['#7fd06a', '#f2a0c0', '#f0c24a', '#6ab8e0'][+v] || '#7fd06a',
      d = ['#3f8a3a', '#c25a84', '#b5801f', '#2f78a8'][+v],
      p = new Proto(0.95);
    p.add('body', 'root', [0, 0, 0], [part(warp(sph(0.46, 30, 20), (w) => { if (w.y < -0.12) w.y = -0.12 + (w.y + 0.12) * 0.25; w.y += 0.2; const k = 1 + max(0, 0.18 - w.y) * 0.5; w.x *= k; w.z *= k; }), '#ffffff')], { mat: gelM(c) });
    p.add('in', 'body', [0, 0, 0], [
      part(sph(0.13, 14, 10), d, [0, 0.2, -0.16], u, [1.2, 0.8, 0.8]),
      part(sph(0.05, 8, 6), '#ffffff', [-0.2, 0.48, 0.2], u, [1.2, 0.8, 0.5], GL),
      ...eyes(0.15, 0.3, 0.4, 0.062, { b: d, t: 0.4 }),
      part(torus(0.055, 0.014, 6, 14, PI), '#23160f', [0, 0.17, 0.46], [0.1, 0, 0]),
      ...fangs(0.035, 0.205, 0.465, 0.04, 0.013),
    ]);
    p.add('la', 'body', [0, 0.62, 0], [tube([[0, 0, 0], [0.01, 0.08, 0.01], [0.03, 0.14, 0.02]], 0.014, 0.01, d, LF), part(leafBlade(0.2, 0.13, 0.4, 5), '#6bae49', [0.03, 0.13, 0.02], [-0.3, 0.9, 0], u, LF), part(leafBlade(0.17, 0.11, 0.4, 5), '#89c657', [0.03, 0.13, 0.02], [-0.3, -2, 0], u, LF)]);
    p.anim = (P, q, dt, t) => {
      const w = min(1, q.sp / 1.5),
        h = abs(sin(q.ph)),
        k = (q.s ? 1 + 0.35 * st(q.s) : 1 - 0.42 * q.g) * (1 + (h * 0.3 - 0.12) * w + sin(t * 3 + q.n) * 0.035 * (1 - w));
      P.body.position.y = h * 0.34 * w;
      P.body.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
      P.la.rotation.z = sin(t * 4 + q.n) * 0.2;
      P.la.rotation.x = -h * 0.5 * w;
    };
    return p;
  },
  /* Nấm Quậy: cây nấm đỏ có chân tay ngắn */
  nam() {
    const p = new Proto(1.05),
      dots = [];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        r = 0.1 + (i / 13) * 0.36,
        y = Math.sqrt(max(0, 1 - (r / 0.5) ** 2)) * 0.34;
      dots.push(part(sph(0.045 + (i % 3) * 0.014, 12, 8), '#fdf3dc', [sin(a) * r, 0.5 + y, cos(a) * r], [cos(a) * r * 2.2, 0, -sin(a) * r * 2.2], [1, 0.35, 1]));
    }
    p.add('body', 'root', [0, 0.12, 0], [part(blob([[[0, 0.16, 0], [0.22, 0.2, 0.2], '#f2e2c4'], [[0, 0.36, 0], [0.18, 0.2, 0.17], '#f6ead2']], { k: 0.08, res: 26 }), null), ...eyes(0.085, 0.3, 0.185, 0.04, { b: '#b5432a', t: 0.5 }), part(box(0.07, 0.016, 0.02, 0.005), '#5e3820', [0, 0.205, 0.205]), ...fangs(0.02, 0.2, 0.21, 0.03, 0.01, 0)]);
    p.add('mu', 'body', [0, 0.02, 0], [
      part(warp(sph(0.5, 34, 18), (w) => { if (w.y < 0) { w.y *= 0.16; const k = 1 - abs(w.y) * 1.2; w.x *= k; w.z *= k; } else w.y *= 0.7; w.y += 0.49; }), '#c8382a'),
      part(cyl(0.44, 0.2, 0.05, 30), '#ead2a4', [0, 0.455, 0], u, u, SW),
      ...dots,
    ]);
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.1, 0.14, 0], [part(sph(0.08, 12, 8), '#c9a77c', [0, -0.08, 0.03], u, [1, 0.8, 1.35])]);
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.2, 0.2, 0.02], [part(cap(0.038, 0.1, 4, 10), '#ead8b6', [s * 0.03, -0.05, 0], [0, 0, s * 0.5]), part(sph(0.052, 10, 8), '#f6ead2', [s * 0.07, -0.12, 0.01])]);
    }
    keepY(p, 0.12);
    p.anim = (P, q, dt, t) => {
      walk2(P, q);
      const h = q.hide || 0;
      P.body.position.y = lerp(P.body.position.y, -0.02, h);
      P.lL.visible = P.lR.visible = P.aL.visible = P.aR.visible = h < 0.6;
      P.body.rotation.x += -0.35 * q.g + 0.9 * st(q.s || 0, 0.3, 0.45);
      P.mu.scale.y = 1 - 0.15 * q.g + (q.sp > 0.2 ? sin(q.ph * 2) * 0.05 : sin(t * 2 + q.n) * 0.02);
      P.aL.rotation.x = -q.g * 1.8 + sin(q.ph) * 0.6 * min(1, q.sp);
      P.aR.rotation.x = -q.g * 1.8 - sin(q.ph) * 0.6 * min(1, q.sp);
    };
    return p;
  },
  /* Heo Rừng */
  heo() {
    const p = new Proto(1.15),
      c = '#6a4a36',
      d = '#3f2a20';
    p.add('body', 'root', [0, 0.52, 0], [part(blob([[[0, 0, -0.1], [0.3, 0.29, 0.42], c], [[0, 0.07, 0.24], [0.3, 0.32, 0.28], c], [[0, 0.2, 0.1], [0.12, 0.22, 0.36], d]], { k: 0.1, res: 32 }), null)], {
      fur: [0.05, 62],
      more: Array.from({ length: 11 }, (_, i) => part(cone(0.035, 0.2, 5), i % 2 ? d : '#523826', [sin(i * 5) * 0.02, 0.36 - abs(i - 4) * 0.016, 0.38 - i * 0.085], [-0.7, 0, sin(i * 3) * 0.2], u, CLS.plain)),
    });
    p.add('head', 'body', [0, 0.04, 0.42], [part(blob([[[0, 0, 0.06], [0.23, 0.23, 0.24], c], [[0, -0.05, 0.3], [0.13, 0.12, 0.18], '#7d5a44']], { k: 0.08, res: 28 }), null)], {
      fur: [0.03, 80, 0.3],
      more: [
        part(cyl(0.105, 0.115, 0.07, 18), '#c98a84', [0, -0.05, 0.47], [PI / 2, 0, 0], [1, 1, 0.85]),
        ...[-1, 1].map((s) => part(sph(0.024, 8, 6), '#5e3430', [s * 0.04, -0.045, 0.505], u, [1, 1.3, 0.5])),
        ...eyes(0.13, 0.08, 0.245, 0.042, { b: d, t: 0.5, a: 0.5 }),
        ...[-1, 1].flatMap((s) => [tube([[s * 0.09, -0.11, 0.36], [s * 0.17, -0.1, 0.43], [s * 0.2, 0.02, 0.45], [s * 0.17, 0.1, 0.42]], 0.028, 0.005, '#f4ead2', u, 10, 8), part(warp(sph(0.1, 12, 8), (w) => (w.z *= 0.3)), c, [s * 0.2, 0.2, -0.03], [0.3, 0, s * -0.5], [0.8, 1.5, 1])]),
      ],
    });
    at4((x, z, i) => p.add(['fr', 'fl', 'br', 'bl'][i], 'root', [x * 0.17, 0.36, z * 0.27], [part(cap(0.072, 0.16, 5, 10), c, [0, -0.13, 0]), part(cyl(0.07, 0.078, 0.08, 10), '#2f211b', [0, -0.32, 0.01])]));
    p.add('tail', 'body', [0, 0.1, -0.5], [tube([[0, 0, 0], [0.03, 0.03, -0.09], [0, -0.06, -0.14]], 0.02, 0.012, c), part(sph(0.035, 8, 6), d, [0, -0.07, -0.14])]);
    keepY(p, 0.52);
    p.anim = (P, q, dt, t) => {
      walk4(P, q, 0.8);
      // cào đất lấy đà rồi cúi đầu húc
      P.head.rotation.x = 0.35 * q.g + 0.4 * (q.s ? 1 : 0) + sin(t * 1.4 + q.n) * 0.07;
      if (q.g) P.fr.rotation.x = -0.4 + sin(t * 16) * 0.5;
      P.body.rotation.x = 0.1 * q.g;
      P.tail.rotation.y = sin(t * 8) * 0.5;
    };
    return p;
  },
  /* Sói Xám */
  soi() {
    return wolf('#8f98a6', '#e8eef4', '#5a6472', '#ffd25a');
  },
  /* Cua Đá: cõng tảng đá rêu */
  cua() {
    const p = new Proto(0.95),
      c = '#c4583a',
      d = '#8f3a28',
      R = [part(rock(0.46, 4, 3), '#8f8b86', [0, 0.16, -0.06], [0, 0.5, 0], [1.15, 0.85, 1], ST)];
    for (let i = 0; i < 6; i++) R.push(part(sph(0.12, 10, 6), '#6b8f4a', [sin(i * 2.1) * 0.28, 0.46 + cos(i * 1.7) * 0.05, cos(i * 2.1) * 0.22 - 0.06], u, [1.2, 0.35, 1.1], LF));
    R.push(part(rock(0.13, 8, 2), '#a59f94', [0.2, 0.55, -0.15], u, u, ST), part(cone(0.09, 0.14, 12), '#e8dcc0', [-0.26, 0.5, 0.06], [0.2, 0, 0.5]));
    p.add('body', 'root', [0, 0.34, 0], [part(blob([[[0, 0, 0.02], [0.44, 0.17, 0.34], c], [[0, 0.02, 0.22], [0.34, 0.14, 0.16], '#d8704a']], { k: 0.06, res: 28 }), null), ...R, part(box(0.2, 0.02, 0.03, 0.006), d, [0, -0.05, 0.385]), ...[-2, -1, 0, 1, 2].map((i) => part(cone(0.014, 0.035, 6), '#f6efdc', [i * 0.04, -0.07, 0.385], [PI, 0, 0]))]);
    for (const s of [-1, 1]) p.add(s < 0 ? 'e0' : 'e1', 'body', [s * 0.13, 0.08, 0.32], [tube([[0, 0, 0], [s * 0.02, 0.1, 0.03], [s * 0.03, 0.2, 0.03]], 0.026, 0.02, c), part(sph(0.062, 12, 10), '#fdf6e4', [s * 0.03, 0.24, 0.035]), part(sph(0.042, 10, 8), '#23160f', [s * 0.025, 0.24, 0.07], u, u, GL), part(box(0.14, 0.035, 0.1, 0.01), d, [s * 0.03, 0.3, 0.05], [0.15, 0, s * 0.4])]);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) p.add('g' + (s < 0 ? 0 : 3) + i, 'root', [s * 0.34, 0.32, 0.12 - i * 0.2], [tube([[0, 0, 0], [s * 0.2, 0.12, (1 - i) * 0.04], [s * 0.33, -0.08, (1 - i) * 0.08], [s * 0.36, -0.31, (1 - i) * 0.1]], 0.042, 0.012, i % 2 ? c : d, u, 12, 7)]);
    for (const s of [-1, 1]) {
      p.add('c' + (s < 0 ? 0 : 1), 'body', [s * 0.36, 0, 0.26], [tube([[0, 0, 0], [s * 0.15, 0.02, 0.08], [s * 0.16, 0.05, 0.24]], 0.055, 0.05, d), part(blob([[[s * 0.15, 0.06, 0.36], [0.13, 0.14, 0.17], c], [[s * 0.21, 0.08, 0.52], [0.055, 0.07, 0.13], '#d8704a']], { k: 0.05, res: 24 }), null), part(cone(0.03, 0.09, 8), '#f6efdc', [s * 0.2, 0.08, 0.66], [PI / 2, 0, 0])]);
      p.add('k' + (s < 0 ? 0 : 1), 'c' + (s < 0 ? 0 : 1), [s * 0.08, 0.06, 0.44], [part(warp(cap(0.045, 0.14, 5, 10), (w) => (w.x *= 0.8)), c, [0, 0, 0.1], [PI / 2, 0, s * 0.15]), part(cone(0.026, 0.07, 8), '#f6efdc', [s * 0.015, 0, 0.23], [PI / 2, 0, 0])]);
    }
    keepY(p, 0.34);
    p.anim = (P, q, dt, t) => {
      const w = min(1, q.sp / 1.5);
      for (let s = 0; s < 2; s++)
        for (let i = 0; i < 3; i++) {
          const g = P['g' + (s ? 3 : 0) + i],
            a = q.ph * 1.5 + i * 2.1 + s * PI;
          g.rotation.z = max(0, sin(a)) * 0.3 * w * (s ? 1 : -1);
          g.rotation.y = cos(a) * 0.35 * w;
        }
      P.body.position.y = P.body.userData.y + sin(t * 2 + q.n) * 0.015;
      const o = st(q.s || 0, 0.25, 0.5);
      P.c0.rotation.set(-0.9 * q.g, 0.5 * o, 0);
      P.c1.rotation.set(-0.9 * q.g, -0.5 * o, 0);
      P.k0.rotation.y = -0.5 * q.g + 0.1 * sin(t * 3);
      P.k1.rotation.y = 0.5 * q.g - 0.1 * sin(t * 3);
      P.body.rotation.x = -0.2 * q.g + 0.25 * o;
      P.e0.rotation.z = sin(t * 1.7) * 0.12;
      P.e1.rotation.z = sin(t * 1.9 + 1) * 0.12;
    };
    return p;
  },
  bocap: () => scorpion('#b5743a', '#7a4522', '#e8b060'),
  bocapchua: () => scorpion('#6a2f3a', '#3f1a26', '#f0b83a', 1),
  /* Hoa Cắn: cây ăn thịt mọc yên một chỗ */
  hoacan() {
    const p = new Proto(1.45),
      L = [];
    for (let i = 0; i < 9; i++) L.push(part(leafBlade(0.55 + (i % 3) * 0.1, 0.24, 0.7, 7), ['#4f8f4a', '#5f9e3d', '#3d6c36'][i % 3], [0, 0.03, 0], [-0.35, i * 0.698, 0], u, LF));
    L.push(part(sph(0.17, 16, 10), '#5c8a3a', [0, 0.08, 0], u, [1, 0.6, 1], LF));
    p.add('goc', 'root', [0, 0, 0], L);
    p.add('body', 'root', [0, 0.1, 0], [tube([[0, 0, 0], [0.04, 0.25, -0.1], [-0.02, 0.5, -0.08], [0, 0.72, 0.04]], 0.07, 0.05, '#5f9e3d', LF, 16, 9), ...[0, 1, 2, 3].map((i) => part(cone(0.02, 0.07, 6), '#3d5c36', [sin(i * 2.4) * 0.06, 0.16 + i * 0.13, -0.08 + cos(i * 2.4) * 0.05], [cos(i * 2.4), 0, -sin(i * 2.4)]))]);
    const petal = Array.from({ length: 10 }, (_, i) => part(leafBlade(0.42, 0.22, 0.5, 6).rotateX(-0.9).rotateY(i * 0.628), i % 2 ? '#c2407a' : '#e0609a', [0, 0, -0.02], [PI / 2, 0, 0], u, LF));
    p.add('head', 'body', [0, 0.74, 0.04], [...petal, part(sph(0.15, 14, 10), '#8f2f5a', [0, 0, 0.05])]);
    const jaw = (s) => [
      part(warp(sph(0.25, 22, 14), (w) => { if (w.y * s < 0) w.y *= 0.12; }), s > 0 ? '#d8508a' : '#b83a70', [0, 0, 0.16], u, [1, 0.85, 1.15]),
      part(warp(sph(0.215, 18, 10), (w) => (w.y *= 0.14)), '#5a1a34', [0, s * -0.028, 0.17], u, [1, 1, 1.12]),
      ...Array.from({ length: 7 }, (_, i) => part(cone(0.022, 0.09, 6), '#f8f0dc', [sin((i - 3) * 0.42) * 0.215, s * -0.05, 0.17 + cos((i - 3) * 0.42) * 0.235], [s > 0 ? PI : 0, 0, 0])),
    ];
    p.add('ham', 'head', [0, 0.03, 0], [...jaw(1), ...eyes(0.12, 0.2, 0.22, 0.045, { w: '#f8f0b0', b: '#5a1a34', t: 0.5 })]);
    p.add('duoi', 'head', [0, -0.03, 0], jaw(-1));
    p.anim = (P, q, dt, t) => {
      const o = st(q.s || 0, 0.2, 0.4);
      P.body.rotation.x = -0.45 * q.g + 0.7 * o + sin(t * 1.6 + q.n) * 0.06;
      P.body.rotation.z = sin(t * 1.1 + q.n) * 0.09;
      P.head.rotation.x = 0.2 * q.g - 0.2 * o;
      const m = max(0.1 + 0.08 * sin(t * 2.3), q.g * 0.7, o * 0.8);
      P.ham.rotation.x = -m;
      P.duoi.rotation.x = m * 0.8;
      P.head.scale.setScalar(1 + 0.12 * q.g);
    };
    return p;
  },
  /* Tí Lửa: cục than nghịch ngợm, tóc là lửa */
  tilua() {
    const p = new Proto(1.15),
      c = '#3a2d2b',
      crack = [];
    for (let i = 0; i < 9; i++) crack.push(part(box(0.02, 0.12 + (i % 3) * 0.04, 0.05, 0.004), i % 2 ? '#ff7a1e' : '#ffb02e', [sin(i * 0.7 + 0.9) * 0.276, 0.2 + ((i * 0.37) % 1) * 0.2, cos(i * 0.7 + 0.9) * 0.262], [0, i * 0.7 + 0.9, (i % 2 ? 1 : -1) * 0.6]));
    p.add('body', 'root', [0, 0.16, 0], [part(rock(0.3, 3, 3), c, [0, 0.3, 0], u, [1, 1.1, 0.95], ST), ...[-1, 1].map((s) => tube([[s * 0.14, 0.55, 0.04], [s * 0.22, 0.66, 0.05], [s * 0.2, 0.76, 0.1]], 0.036, 0.006, '#5a4440', ST))], {
      lit: [...crack, ...litEyes(0.1, 0.36, 0.262, 0.048, '#ffe27a', 0.5), part(warp(torus(0.09, 0.022, 6, 16, PI), (w) => (w.y *= 0.7)), '#ff9a2e', [0, 0.23, 0.265], [0, 0, PI]), ...[-1, 0, 1].map((i) => part(cone(0.014, 0.035, 5), '#3a2d2b', [i * 0.045, 0.2, 0.285], [PI, 0, 0]))],
    });
    for (let i = 0; i < 5; i++) p.add('h' + i, 'body', [sin(i * 1.256) * 0.08 * (i ? 1 : 0), 0.56, cos(i * 1.256) * 0.08 * (i ? 1 : 0)], null, { lit: [part(warp(cone(0.1 - i * 0.008, 0.42 - (i % 2) * 0.1, 9, 6), (w) => (w.x += sin(w.y * 9) * 0.03)), i ? '#ff6a1a' : '#ffd25a', [0, 0.17, 0])] });
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.28, 0.36, 0], [tube([[0, 0, 0], [s * 0.1, -0.08, 0.02], [s * 0.12, -0.2, 0.05]], 0.045, 0.04, c, ST)], { lit: [part(sph(0.062, 10, 8), '#ff8a2a', [s * 0.12, -0.23, 0.06])] });
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.12, 0.26, 0], [tube([[0, 0.06, 0], [0, -0.08, 0.01], [0, -0.18, 0.02]], 0.06, 0.05, c, ST, 6, 8), part(rock(0.1, 5 + s, 2), c, [0, -0.17, 0.04], u, [1, 0.9, 1.3], ST)]);
    }
    keepY(p, 0.16);
    p.anim = (P, q, dt, t) => {
      walk2(P, q, 0.9);
      for (let i = 0; i < 5; i++) {
        P['h' + i].rotation.z = sin(t * 7 + i * 1.9) * 0.22;
        P['h' + i].scale.y = 0.85 + 0.3 * abs(sin(t * 9 + i * 2.1)) + q.g * 0.5;
      }
      const o = st(q.s || 0, 0.15, 0.4);
      P.aR.rotation.x = -2.8 * q.g + 0.4 * o;
      P.aL.rotation.x = -0.5 * q.g + sin(q.ph) * 0.5 * min(1, q.sp);
      P.body.rotation.x += -0.25 * q.g + 0.35 * o;
    };
    return p;
  },
  /* Băng Tinh: lõi băng lơ lửng, mảnh băng bay quanh */
  bangtinh() {
    const p = new Proto(1.55);
    p.add('body', 'root', [0, 0.85, 0], [ico(0.34, '#bfe8fa', [0, 0, 0], u, [0.85, 1.35, 0.8]), ...[0, 1, 2, 3, 4].map((i) => ico(0.12, '#e8f8ff', [sin(i * 1.256) * 0.2, 0.28 + (i % 2) * 0.06, cos(i * 1.256) * 0.16 - 0.04], [cos(i * 1.256) * 0.4, 0, -sin(i * 1.256) * 0.5], [0.6, 1.9, 0.6]))], {
      mat: iceM,
      lit: [...litEyes(0.1, 0.05, 0.235, 0.05, '#2f6ad8', 0.5), part(sph(0.1, 12, 10), '#f0fbff', [0, 0, 0])],
      more: [part(box(0.09, 0.014, 0.02, 0.004), '#2f5f9a', [0, -0.1, 0.205])],
    });
    for (let i = 0; i < 6; i++) p.add('m' + i, 'body', [0, 0, 0], [ico(0.1 - (i % 2) * 0.025, i % 2 ? '#9ad4f0' : '#dff4ff', [0.52, ((i % 3) - 1) * 0.16, 0], [0, 0, 0.3], [0.5, 1.7, 0.5])], { mat: iceM });
    p.anim = (P, q, dt, t) => {
      P.body.position.y = 0.85 + sin(t * 2 + q.n) * 0.09 + q.g * 0.15;
      P.body.rotation.x = min(0.35, q.sp * 0.1) - 0.2 * q.g + 0.4 * st(q.s || 0, 0.2, 0.5);
      for (let i = 0; i < 6; i++) {
        P['m' + i].rotation.y = i * 1.047 + t * (1.1 + q.g * 6) + q.n;
        P['m' + i].scale.setScalar(1 - 0.25 * q.g + sin(t * 2 + i) * 0.06);
      }
    };
    return p;
  },
  /* Dơi Hang */
  doi() {
    const p = new Proto(1.5),
      c = '#4a3a52',
      d = '#2f2438';
    p.add('body', 'root', [0, 1.15, 0], [part(blob([[[0, 0, 0], [0.19, 0.19, 0.18], c], [[0, -0.02, 0.11], [0.12, 0.1, 0.1], '#8a6f8f']], { k: 0.06, res: 26 }), null)], {
      fur: [0.03, 80, 0.2],
      more: [
        ...eyes(0.08, 0.05, 0.165, 0.042, { w: '#ffe9a0', b: d, t: 0.5 }),
        part(sph(0.026, 8, 6), '#2f2438', [0, 0.0, 0.215]),
        ...fangs(0.035, -0.04, 0.2, 0.055, 0.013),
        ...[-1, 1].flatMap((s) => [part(warp(cone(0.1, 0.24, 10), (w) => (w.z *= 0.4)), c, [s * 0.12, 0.24, 0], [0, 0, s * -0.3]), part(warp(cone(0.06, 0.16, 8), (w) => (w.z *= 0.3)), '#c98aa0', [s * 0.12, 0.225, 0.028], [0, 0, s * -0.3]), part(cone(0.02, 0.06, 6), d, [s * 0.06, -0.2, 0], [PI, 0, 0])]),
      ],
    });
    const wingG = (s) => {
      const P = [],
        I = [],
        n = 12;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          x = s * t * 0.62,
          z0 = 0.1 * sin(t * PI) - t * 0.02,
          z1 = -0.3 + abs(sin(t * PI * 3)) * 0.09 + t * t * 0.16;
        P.push(x, 0.1 * sin(t * PI * 0.8), z0, x, 0.04 * sin(t * PI), z1);
        if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2, i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new T3.BufferGeometry();
      g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      const q = g.toNonIndexed();
      q.computeVertexNormals();
      return q;
    };
    for (const s of [-1, 1]) p.add(s < 0 ? 'wL' : 'wR', 'body', [s * 0.14, 0.04, 0], [part(wingG(s), '#6a4a5f', u, u, u, CLS.plain), tube([[0, 0.02, 0.02], [s * 0.3, 0.12, 0.09], [s * 0.62, 0.06, -0.01]], 0.018, 0.008, d)]);
    p.anim = (P, q, dt, t) => {
      const f = sin(t * (q.s ? 9 : 15) + q.n) * 0.75;
      P.wL.rotation.z = -f - 0.1;
      P.wR.rotation.z = f + 0.1;
      P.body.position.y = 1.15 - f * 0.06 + q.g * 0.35 - st(q.s || 0, 0.4, 0.6) * 0.6;
      P.body.rotation.x = min(0.5, q.sp * 0.12) - 0.5 * q.g;
    };
    return p;
  },
  /* Bọ Đá: mai đá xếp lớp, cuộn tròn để lăn */
  boda() {
    const p = new Proto(0.95),
      c = '#6f6a78',
      L = [];
    for (let i = 0; i < 5; i++) L.push(part(warp(sph(0.44 - abs(i - 2) * 0.05, 22, 12), (w) => { if (w.y < 0) w.y *= 0.2; w.z *= 0.42; }), i % 2 ? '#8a8492' : c, [0, 0.03 + (2 - abs(i - 2)) * 0.02, 0.32 - i * 0.17], [(2 - i) * 0.12, 0, 0], u, ST));
    for (let i = 0; i < 4; i++) L.push(part(rock(0.07, i, 2), '#a59f94', [sin(i * 2.2) * 0.18, 0.43 - (i % 2) * 0.03, 0.2 - i * 0.13], u, [1, 1.2, 1], ST));
    p.add('body', 'root', [0, 0.28, 0], L, { lit: [0, 1, 2].map((i) => ico(0.045, ['#7fe0d8', '#ffc24a', '#b98cff'][i], [[0.16, -0.2, 0.05][i], 0.4, [0.1, -0.05, -0.28][i]], [i, i, 0], [0.8, 1.5, 0.8])) });
    p.add('head', 'body', [0, 0, 0.4], [part(blob([[[0, 0.02, 0.06], [0.17, 0.14, 0.15], '#4f4a58']], { k: 0.04, res: 20 }), null), ...eyes(0.085, 0.07, 0.175, 0.038, { w: '#ffd98a', b: '#3a3642', t: 0.5 }), tube([[0, 0.12, 0.1], [0, 0.22, 0.24], [0, 0.34, 0.28]], 0.05, 0.01, '#c9c2b4', ST), ...[-1, 1].map((s) => tube([[s * 0.07, -0.05, 0.16], [s * 0.12, -0.04, 0.26], [s * 0.04, -0.04, 0.32]], 0.024, 0.006, '#c9c2b4', ST))]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.add('g' + (s < 0 ? 0 : 3) + i, 'root', [s * 0.3, 0.24, 0.22 - i * 0.22], [tube([[0, 0, 0], [s * 0.14, 0.04, 0], [s * 0.2, -0.22, 0.02]], 0.035, 0.016, '#3f3a48', u, 8, 7)]);
    keepY(p, 0.28);
    p.anim = (P, q, dt, t) => {
      const w = min(1, q.sp / 1.5),
        roll = q.s && q.ai == 0;
      for (const n in P) if (n[0] == 'g' && n.length == 3) P[n].visible = !roll && q.g < 0.7;
      P.head.visible = !roll;
      if (roll) {
        P.body.rotation.x += dt * 16;
        P.body.position.y = 0.36;
        P.body.scale.set(0.9, 1.15, 0.85);
        return;
      }
      P.body.scale.setScalar(1);
      P.body.rotation.x = -0.5 * q.g;
      P.body.position.y = P.body.userData.y + abs(sin(q.ph * 2)) * 0.03 * w;
      for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) P['g' + (s ? 3 : 0) + i].rotation.y = sin(q.ph * 1.6 + i * 2.1 + s * PI) * 0.45 * w;
    };
    return p;
  },
  /* Ma Trơi */
  matroi() {
    const p = new Proto(1.75);
    p.add('body', 'root', [0, 0.65, 0], [part(blob([[[0, 0.08, 0], [0.25, 0.26, 0.25], '#fff'], [[0, 0.42, 0], [0.15, 0.3, 0.15], '#fff'], [[0.03, 0.75, 0], [0.06, 0.26, 0.06], '#fff']], { k: 0.12, res: 30 }), null)], { mat: ghostM, lit: [...litEyes(0.095, 0.14, 0.215, 0.05, '#0f3a4a', 0.35), part(sph(0.045, 10, 8), '#0f3a4a', [0, 0.02, 0.24], u, [0.8, 1.2, 0.4])] });
    for (const s of [-1, 1]) p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.24, 0.05, 0.06], [part(blob([[[0, 0, 0], [0.07, 0.06, 0.07], '#fff'], [[s * 0.03, -0.06, 0.06], [0.04, 0.06, 0.05], '#fff']], { k: 0.05, res: 16 }), null)], { mat: ghostM });
    p.anim = (P, q, dt, t) => {
      P.body.position.y = 0.65 + sin(t * 2.4 + q.n) * 0.12 + 0.2 * q.g;
      const k = 1 + sin(t * 6 + q.n) * 0.04 + 0.25 * q.g;
      P.body.scale.set(k, k, k);
      P.aL.rotation.x = P.aR.rotation.x = -1.6 * q.g;
      P.body.rotation.x = min(0.4, q.sp * 0.1) + 0.5 * st(q.s || 0, 0.3, 0.6);
    };
    return p;
  },
  /* Cóc Sấm */
  cocsam() {
    const p = new Proto(1.75),
      c = '#5f5a8a',
      l = '#e8dca8',
      W = [];
    for (let i = 0; i < 15; i++) W.push(part(sph(0.05 + (i % 3) * 0.018, 10, 8), i % 2 ? '#7a74a8' : '#4a4672', [sin(i * 2.4) * (0.34 + (i % 4) * 0.06), 0.5 + ((i * 0.31) % 1) * 0.42, -0.1 + cos(i * 2.4) * 0.34], u, [1, 0.7, 1]));
    p.add('body', 'root', [0, 0, 0], [
      part(blob([[[0, 0.48, -0.1], [0.62, 0.44, 0.6], c], [[0, 0.36, 0.16], [0.5, 0.3, 0.42], l], [[0, 0.78, 0.22], [0.5, 0.26, 0.4], c], [[0.3, 1.02, 0.28], [0.15, 0.15, 0.15], c], [[-0.3, 1.02, 0.28], [0.15, 0.15, 0.15], c]], { k: 0.14, res: 40 }), null),
      ...W,
      part(warp(torus(0.42, 0.022, 6, 34, PI), (w) => (w.y *= 0.28)), '#2f2c4a', [0, 0.7, 0.34], [PI / 2 + 0.25, 0, PI], [1, 0.95, 1]),
      ...eyes(0.3, 1.06, 0.395, 0.085, { w: '#ffd84a', b: '#3f3b66', t: 0.35 }),
      ...[-1, 1].map((s) => part(sph(0.02, 8, 6), '#2f2c4a', [s * 0.06, 0.86, 0.6])),
    ], { lit: [...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => part(box(0.03, 0.17, 0.03, 0.006), '#ffe46a', [s * (0.56 + (i % 2) * 0.03), 0.62 - i * 0.13, -0.06 - i * 0.04], [0, 0, s * (i % 2 ? 0.7 : -0.7)]))), ico(0.08, '#c9a0ff', [0, 1.1, 0.08], u, [0.8, 1.8, 0.8])] });
    p.add('hau', 'body', [0, 0.42, 0.44], [part(sph(0.26, 18, 12), '#f4ecc0', [0, 0, 0], u, [1.2, 0.8, 0.7])]);
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.46, 0.3, -0.26], [part(blob([[[0, 0, 0], [0.2, 0.22, 0.32], c], [[s * 0.06, -0.2, 0.22], [0.12, 0.08, 0.2], '#4a4672']], { k: 0.08, res: 24 }), null)]);
      p.add(s < 0 ? 'aL' : 'aR', 'root', [s * 0.4, 0.4, 0.3], [tube([[0, 0, 0], [s * 0.1, -0.2, 0.04], [s * 0.06, -0.36, 0.12]], 0.1, 0.08, c), ...[-1, 0, 1].map((i) => part(sph(0.045, 8, 6), '#7a74a8', [s * 0.06 + i * 0.07, -0.37, 0.22], u, [1, 0.6, 1.4]))]);
    }
    p.anim = (P, q, dt, t) => {
      const w = min(1, q.sp / 1.5),
        h = abs(sin(q.ph * 0.8)) * w,
        k = 1 - 0.28 * q.g + 0.15 * st(q.s || 0);
      P.body.position.y = h * 0.4;
      P.body.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
      P.lL.rotation.x = P.lR.rotation.x = h * 1.1;
      P.aL.rotation.x = P.aR.rotation.x = -h * 0.8;
      P.lL.position.y = P.lR.position.y = 0.3 + h * 0.3;
      P.aL.position.y = P.aR.position.y = 0.4 + h * 0.35;
      P.hau.scale.setScalar(1 + max(0, sin(t * 2.2 + q.n)) * 0.25 + q.g * 0.5);
    };
    return p;
  },
  /* Bù Nhìn Ma */
  bunhin() {
    const p = new Proto(1.9),
      rom = '#d6a659',
      ao = '#5a4a6a',
      S = [];
    for (let i = 0; i < 14; i++) S.push(part(cone(0.02, 0.26, 4), i % 2 ? rom : '#b98642', [sin(i * 0.45) * 0.14, 0.55, cos(i * 0.45) * 0.14], [PI + cos(i * 0.45) * 0.4, 0, -sin(i * 0.45) * 0.4], u, SW));
    p.add('body', 'root', [0, 0.1, 0], [
      part(cyl(0.035, 0.03, 0.9, 8), '#7c4a28', [0, 0.36, 0]),
      part(warp(cyl(0.16, 0.23, 0.55, 16), (w) => { const a = Math.atan2(w.z, w.x); if (w.y < -0.2) w.y += sin(a * 5) * 0.07; }), ao, [0, 0.88, 0], u, u, CL),
      part(torus(0.17, 0.022, 6, 20), rom, [0, 0.8, 0], [PI / 2, 0, 0], u, SW),
      part(box(0.12, 0.12, 0.02, 0.005), '#c9a04a', [0.08, 0.95, 0.17], [0, 0.3, 0.2], u, CL),
      ...S,
    ]);
    p.add('head', 'body', [0, 1.2, 0], [
      part(sph(0.2, 18, 14), '#d9c08a', [0, 0.1, 0], u, [1, 1.05, 0.95], CL),
      part(cone(0.42, 0.28, 30, 4), '#b98642', [0, 0.33, -0.02], [-0.12, 0, 0.1], u, SW),
      part(torus(0.18, 0.018, 6, 20), '#7c4a28', [0, -0.07, 0], [PI / 2, 0, 0]),
      ...[-2, -1, 0, 1, 2].map((i) => part(box(0.008, 0.045, 0.02, 0.002), '#3a2418', [i * 0.035, 0.01 + abs(i) * 0.012, 0.188])),
      tube([[-0.09, 0.03, 0.18], [0, 0.005, 0.195], [0.09, 0.03, 0.18]], 0.006, 0.006, '#3a2418'),
      ...Array.from({ length: 8 }, (_, i) => part(cone(0.015, 0.16, 4), rom, [sin(i * 0.8) * 0.15, -0.08, cos(i * 0.8) * 0.15], [PI + 0.3, 0, 0], u, SW)),
    ], { lit: litEyes(0.075, 0.12, 0.178, 0.042, '#9dff6a', 0.5) });
    for (const s of [-1, 1])
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.15, 1.05, 0], [
        tube([[0, 0, 0], [s * 0.22, 0.01, 0], [s * 0.45, -0.02, 0]], 0.075, 0.09, ao, CL),
        ...Array.from({ length: 6 }, (_, i) => part(cone(0.014, 0.2, 4), rom, [s * 0.52, -0.03 + sin(i) * 0.05, cos(i) * 0.05], [0, 0, s * -PI / 2 + sin(i) * 0.4], u, SW)),
        ...(s > 0 ? [part(cyl(0.02, 0.022, 0.5, 8), '#7c4a28', [0.52, 0.14, 0.05], [0.4, 0, 0]), part(torus(0.2, 0.022, 4, 18, PI * 0.8), '#aebecb', [0.52, 0.4, 0.28], [0, PI / 2, 0], [1, 1, 0.5], GL)] : []),
      ]);
    p.add('lL', 'root', [0, 0, 0], null).add('lR', 'root', [0, 0, 0], null);
    p.anim = (P, q, dt, t) => {
      const h = q.hide || 0,
        w = min(1, q.sp / 1.5) * (1 - h);
      P.body.position.y = 0.1 + abs(sin(q.ph * 0.9)) * 0.3 * w;
      P.body.rotation.z = sin(q.ph * 0.9) * 0.14 * w;
      P.body.rotation.x = 0.12 * w;
      P.head.rotation.z = (1 - h) * sin(t * 1.9 + q.n) * 0.22;
      P.head.rotation.x = 0.35 * h;
      const o = st(q.s || 0, 0.3, 0.5);
      P.aR.rotation.set(-1.2 * q.g + 1.3 * o, 0.9 * q.g - 1.5 * o, 0.5 * q.g);
      P.aL.rotation.set(0, -0.5 * w, sin(t * 3) * 0.12 * (1 - h));
      P.body.rotation.y = 0.7 * q.g - 1.1 * o;
    };
    return p;
  },
  /* Người Tuyết */
  nguoituyet() {
    const p = new Proto(2.05),
      c = '#eef4fa',
      d = '#8fb0cc';
    p.add('body', 'root', [0, 0.5, 0], [part(blob([[[0, 0.35, 0], [0.5, 0.52, 0.42], c], [[0, 0.75, 0.04], [0.52, 0.4, 0.4], c], [[0, 0.3, 0.24], [0.32, 0.34, 0.24], '#d4e2ee']], { k: 0.14, res: 34 }), null)], { fur: [0.1, 34], more: [tube([[-0.36, 0.98, 0.24], [0, 0.82, 0.46], [0.36, 0.98, 0.24]], 0.04, 0.04, '#b5432a', CL), ...[-1, 0, 1].map((i) => part(cone(0.035, 0.11, 7), '#f4ead2', [i * 0.12, 0.8 + abs(i) * 0.03, 0.47 - abs(i) * 0.05], [PI, 0, 0]))] });
    p.add('head', 'body', [0, 1.08, 0.12], [part(blob([[[0, 0.14, 0], [0.3, 0.28, 0.27], c], [[0, 0.08, 0.2], [0.2, 0.17, 0.12], d]], { k: 0.07, res: 30 }), null)], {
      fur: [0.07, 44, 0.16],
      more: [...eyes(0.1, 0.17, 0.3, 0.045, { b: '#dfeaf4', t: 0.45 }), part(sph(0.045, 10, 8), '#4f6a86', [0, 0.09, 0.335], u, [1.3, 0.8, 0.7]), part(box(0.2, 0.03, 0.03, 0.008), '#3a4f66', [0, -0.02, 0.3]), ...fangs(0.06, 0.0, 0.32, 0.08, 0.02, 0), ...[-1, 1].map((s) => tube([[s * 0.2, 0.34, 0.02], [s * 0.36, 0.42, 0.02], [s * 0.4, 0.6, 0.06]], 0.06, 0.01, '#c9b48a', ST))],
    });
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.5, 0.86, 0.04], [part(blob([[[s * 0.06, -0.18, 0], [0.17, 0.3, 0.17], c], [[s * 0.1, -0.52, 0.06], [0.19, 0.24, 0.19], c]], { k: 0.1, res: 24 }), null)], { fur: [0.08, 40], more: [part(sph(0.15, 14, 10), d, [s * 0.1, -0.74, 0.1], u, [1, 0.8, 1.1]), ...[-1, 0, 1].map((i) => part(cone(0.028, 0.1, 6), '#3a4f66', [s * 0.1 + i * 0.08, -0.8, 0.22], [PI * 0.75, 0, 0]))] });
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.24, 0.5, 0], [part(blob([[[0, -0.2, 0], [0.19, 0.28, 0.2], c], [[0, -0.42, 0.1], [0.16, 0.1, 0.24], d]], { k: 0.07, res: 22 }), null)]);
    }
    keepY(p, 0.5);
    p.anim = heavy;
    return p;
  },
  /* Hồ Ly Chín Đuôi */
  holy() {
    const p = wolf('#f6ead8', '#ffffff', '#e0743a', '#ff5a3a', 1);
    return p;
  },
  /* Mộc Tinh: cây cổ thụ biết đi */
  moctinh() {
    const p = new Proto(3.3),
      r = rng(5),
      tr = warp(cyl(0.46, 0.68, 1.5, 22), (w) => {
        const a = Math.atan2(w.z, w.x),
          k = 1 + sin(a * 5 + w.y * 2) * 0.08 + sin(a * 9) * 0.03;
        w.x *= k;
        w.z *= k;
      });
    const L = [part(tr, '#7b4a33', [0, 0.75, 0], u, u, BK), part(sph(0.17, 14, 10), '#5f3b2c', [0, 0.78, 0.56], [0.2, 0, 0], [0.8, 1.2, 1], BK)];
    for (const s of [-1, 1]) L.push(part(box(0.4, 0.14, 0.2, 0.05), '#5f3b2c', [s * 0.22, 1.2, 0.5], [0.1, s * 0.3, s * 0.4], u, BK));
    for (let i = 0; i < 7; i++) L.push(part(cone(0.04, 0.14, 6), '#c9a77c', [(i - 3) * 0.08, 0.5 + (i % 2) * 0.06, 0.655 - abs(i - 3) * 0.012], [i % 2 ? PI : 0, 0, 0], u, WD));
    for (let i = 0; i < 6; i++) L.push(part(sph(0.09, 10, 6), '#6bae49', [sin(i * 0.8 + 1.2) * 0.55, 0.3 + i * 0.2, cos(i * 0.8 + 1.2) * 0.5], u, [1.4, 0.6, 1.4], LF));
    for (let i = 0; i < 4; i++) L.push(part(cyl(0.12, 0.1, 0.04, 12), '#e0a552', [sin(i * 0.5 + 2) * 0.58, 0.5 + i * 0.2, cos(i * 0.5 + 2) * 0.56], [0.2, 0, 0.2]));
    p.add('body', 'root', [0, 0.45, 0], L, { lit: [...litEyes(0.21, 1.06, 0.585, 0.09, '#ffc83a', 0.4), part(box(0.56, 0.13, 0.14, 0.03), '#c8401a', [0, 0.53, 0.57])] });
    const leaves = [],
      tw = [];
    for (let i = 0; i < 7; i++) tw.push(tube([[0, 0, 0], [sin(i * 0.9) * 0.4, 0.35, cos(i * 0.9) * 0.4], [sin(i * 0.9) * 0.75, 0.7 + (i % 2) * 0.2, cos(i * 0.9) * 0.75]], 0.11, 0.03, '#69402d', BK));
    for (let i = 0; i < 130; i++) {
      const a = r() * 6.28,
        q = Math.sqrt(r()) * 0.95,
        y = 0.35 + r() * 0.85 * (1 - q * 0.4);
      leaves.push(part(leafBlade(0.34, 0.2, 0.4, 4), ['#4f8f4a', '#6bae49', '#d8702e', '#e0a03a', '#5c8a3a'][i % 5], [sin(a) * q, y, cos(a) * q], [r() * 1.4 - 0.9, a, 0], u, LF));
    }
    for (let i = 0; i < 9; i++) leaves.push(part(sph(0.34, 12, 8), ['#4f8f4a', '#5c8a3a', '#3d6c36'][i % 3], [sin(i * 2.4) * 0.5, 0.62 + (i % 3) * 0.18, cos(i * 2.4) * 0.5], u, [1, 0.8, 1], LF));
    p.add('tan', 'body', [0, 1.45, -0.02], [...tw, ...leaves]);
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.5, 1.15, 0.05], [tube([[0, 0, 0], [s * 0.35, -0.05, 0.1], [s * 0.5, -0.5, 0.22], [s * 0.46, -0.85, 0.36]], 0.15, 0.12, '#7b4a33', BK, 16, 10), ...[-1, 0, 1, 2].map((i) => tube([[s * 0.46, -0.85, 0.36], [s * 0.46 + i * 0.09, -1.0, 0.44], [s * 0.46 + i * 0.1, -1.12, 0.4]], 0.05, 0.012, '#5f3b2c', BK)), part(leafBlade(0.24, 0.14, 0.4, 4), '#6bae49', [s * 0.36, -0.1, 0.1], [0, s * 1.4, 0], u, LF)]);
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.3, 0.55, 0], [tube([[0, 0.1, 0], [s * 0.05, -0.25, 0.02], [s * 0.04, -0.52, 0.1]], 0.21, 0.2, '#69402d', BK, 10, 10), ...[-1, 0, 1].map((i) => tube([[s * 0.04, -0.46, 0.1], [s * 0.04 + i * 0.16, -0.5, 0.28], [s * 0.04 + i * 0.22, -0.54, 0.42]], 0.09, 0.02, '#5f3b2c', BK))]);
    }
    keepY(p, 0.45);
    p.anim = (P, q, dt, t) => {
      heavy(P, q, dt, t);
      P.tan.rotation.z = sin(t * 1.3) * 0.04 + sin(q.ph) * 0.04 * min(1, q.sp);
    };
    return p;
  },
  /* Thạch Nhân */
  thachnhan() {
    const p = new Proto(2.6),
      g = (r, s, c, at, sc) => part(rock(r, s, 3), c, at, [s, s * 2, 0], sc, ST),
      A = '#8d8880',
      Bc = '#6f6a66';
    p.add('body', 'root', [0, 0.75, 0], [g(0.62, 2, A, [0, 0.55, 0], [1.15, 1, 0.85]), g(0.4, 5, Bc, [0, 0.05, 0], [1.1, 0.8, 0.95]), ...[0, 1, 2, 3].map((i) => part(sph(0.15, 10, 6), '#6b8f4a', [sin(i * 2) * 0.45, 1.0 + (i % 2) * 0.06, cos(i * 2) * 0.28 - 0.1], u, [1.5, 0.4, 1.2], LF))], {
      lit: [ico(0.2, '#7fe8ff', [0, 0.56, 0.6], [0, 0, 0.2], [0.9, 1.35, 0.7]), ...[0, 1, 2, 3, 4].map((i) => ico(0.1, ['#7fe8ff', '#c9a0ff'][i % 2], [sin(i * 1.1 - 2.2) * 0.5, 1.1 + (i % 2) * 0.14, -0.3 - (i % 3) * 0.06], [-0.5, 0, sin(i * 3) * 0.5], [0.8, 2.8, 0.8]))],
    });
    p.add('head', 'body', [0, 1.12, 0.14], [g(0.3, 7, A, [0, 0.12, 0], [1.1, 0.85, 1]), part(box(0.5, 0.1, 0.16, 0.04), Bc, [0, 0.2, 0.22], [0.15, 0, 0], u, ST), part(box(0.34, 0.1, 0.14, 0.03), Bc, [0, -0.04, 0.2], u, u, ST)], { lit: litEyes(0.11, 0.1, 0.3, 0.06, '#7fe8ff', 0.3) });
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.72, 0.82, 0], [g(0.28, 3 + s, A, [0, -0.02, 0]), g(0.2, 6 + s, Bc, [s * 0.1, -0.36, 0.04], [1, 1.3, 1]), g(0.33, 9 + s, A, [s * 0.12, -0.78, 0.12], [1, 1, 1.1])], { lit: [ico(0.07, '#7fe8ff', [s * 0.32, -0.7, 0.2], [0, 0, s * -0.8], [0.7, 2, 0.7])] });
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.3, 0.7, 0], [g(0.22, 4 + s, Bc, [0, -0.2, 0], [1, 1.2, 1]), g(0.26, 8 + s, A, [0, -0.54, 0.07], [1.05, 0.75, 1.3])]);
    }
    keepY(p, 0.75);
    p.anim = heavy;
    return p;
  },
  /* Vua Dung Nham */
  vualua() {
    const p = new Proto(4.1),
      c = '#3a2a28',
      c2 = '#57403c',
      g = (r, s, k, at, sc) => part(rock(r, s, 3), k, at, [s, s * 2, 0], sc, ST),
      lit = [];
    for (let i = 0; i < 16; i++) lit.push(part(box(0.06, 0.34 + (i % 3) * 0.12, 0.16, 0.012), i % 2 ? '#ff6a14' : '#ffb02e', [sin(i * 0.42 - 1.4) * 1.0, 0.4 + ((i * 0.41) % 1) * 0.8, cos(i * 0.42 - 1.4) * 0.77], [0, i * 0.42 - 1.4, (i % 2 ? 1 : -1) * 0.6]));
    p.add('body', 'root', [0, 1.15, 0], [g(0.98, 2, c, [0, 0.82, 0], [1.1, 1, 0.82]), g(0.62, 5, c2, [0, 0.05, 0], [1.1, 0.8, 0.95]), ...[0, 1, 2, 3, 4, 5].map((i) => part(cone(0.14, 0.5 + (i % 2) * 0.22, 6), c2, [(i - 2.5) * 0.26, 1.5, -0.42], [-0.6, 0, (2.5 - i) * 0.16], u, ST))], { lit: [...lit, part(sph(0.26, 16, 12), '#ffd25a', [0, 0.78, 0.76], u, [1, 1.1, 0.5])] });
    p.add('head', 'body', [0, 1.72, 0.22], [g(0.44, 7, c, [0, 0.2, 0], [1.1, 0.95, 1]), part(box(0.74, 0.14, 0.22, 0.05), c2, [0, 0.32, 0.32], [0.15, 0, 0], u, ST), g(0.26, 11, c2, [0, -0.1, 0.22], [1.3, 0.7, 1]), ...[-1, 1].flatMap((s) => [tube([[s * 0.34, 0.36, 0], [s * 0.7, 0.5, 0.06], [s * 0.78, 0.92, 0.16]], 0.13, 0.015, '#8a5a3a', ST), ...fangs(0.14, 0.06, 0.46, 0.16, 0.04, 0)])], {
      lit: [...litEyes(0.17, 0.22, 0.4, 0.085, '#ffe27a', 0.45), part(box(0.4, 0.07, 0.06, 0.02), '#ff7a1e', [0, 0.04, 0.43])],
    });
    for (let i = 0; i < 7; i++) p.add('h' + i, 'head', [sin(i * 0.9) * 0.22 * (i ? 1 : 0), 0.46, cos(i * 0.9) * 0.2 * (i ? 1 : 0) - 0.04], null, { lit: [part(warp(cone(0.19, 0.8 - (i % 2) * 0.2, 9, 6), (w) => (w.x += sin(w.y * 6) * 0.06)), i % 3 ? '#ff6a14' : '#ffc83a', [0, 0.3, 0])] });
    for (const s of [-1, 1]) {
      p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 1.14, 1.2, 0], [g(0.46, 3 + s, c, [0, 0, 0]), g(0.32, 6 + s, c2, [s * 0.14, -0.56, 0.06], [1, 1.35, 1]), g(0.54, 9 + s, c, [s * 0.16, -1.22, 0.2], [1, 1, 1.1]), ...[-1, 0, 1].map((i) => part(cone(0.07, 0.22, 6), '#8a5a3a', [s * (0.16 + i * 0.22), -1.5, 0.5], [PI * 0.72, 0, 0], u, ST))], { lit: [part(torus(0.34, 0.05, 6, 18), '#ff7a1e', [s * 0.14, -0.86, 0.1], [PI / 2 + 0.2, 0, 0]), part(torus(0.3, 0.04, 6, 18), '#ffb02e', [s * 0.08, -0.3, 0.02], [PI / 2, 0, 0])] });
      p.add(s < 0 ? 'lL' : 'lR', 'root', [s * 0.5, 1.1, 0], [g(0.36, 4 + s, c2, [0, -0.35, 0], [1, 1.2, 1]), g(0.44, 8 + s, c, [0, -0.88, 0.1], [1.05, 0.7, 1.3])], { lit: [part(torus(0.3, 0.04, 6, 16), '#ff7a1e', [0, -0.6, 0.04], [PI / 2, 0, 0])] });
    }
    keepY(p, 1.15);
    p.anim = (P, q, dt, t) => {
      heavy(P, q, dt, t);
      for (let i = 0; i < 7; i++) {
        P['h' + i].rotation.z = sin(t * 6 + i * 1.9) * 0.2;
        P['h' + i].scale.y = 0.85 + 0.3 * abs(sin(t * 7 + i * 2.1)) + q.g * 0.6;
      }
    };
    return p;
  },
  /* Voi Băng Ngàn Năm */
  voibang() {
    const p = new Proto(4),
      c = '#8fa6bd',
      l = '#dfeefa';
    p.add('body', 'root', [0, 1.75, 0], [part(blob([[[0, 0.1, -0.3], [0.95, 0.95, 1.25], c], [[0, 0.5, 0.5], [0.85, 0.85, 0.8], c], [[0, -0.35, -0.1], [0.75, 0.6, 1], '#728aa2']], { k: 0.25, res: 40 }), null)], {
      fur: [0.22, 15],
      more: Array.from({ length: 11 }, (_, i) => part(new T3.OctahedronGeometry(0.2 + (i % 3) * 0.07, 0), i % 2 ? l : '#b4dcf4', [sin(i * 2.1) * 0.4, 1.06 + (i % 3) * 0.1 - abs(i - 4) * 0.03, 0.7 - i * 0.2], [-0.3, i, sin(i * 2.1) * 0.4], [0.7, 2.1, 0.7], GL)),
    });
    p.add('head', 'body', [0, 0.55, 1.25], [part(blob([[[0, 0.1, 0.1], [0.62, 0.66, 0.55], c], [[0, 0.6, -0.05], [0.4, 0.34, 0.34], c]], { k: 0.16, res: 34 }), null)], {
      fur: [0.14, 24, 0.4],
      more: [
        ...eyes(0.36, 0.2, 0.56, 0.085, { b: '#5f7890', t: 0.4, a: 0.6 }),
        ...[-1, 1].flatMap((s) => [tube([[s * 0.3, -0.25, 0.45], [s * 0.5, -0.75, 0.85], [s * 0.55, -0.85, 1.4], [s * 0.3, -0.45, 1.85], [s * 0.1, -0.1, 1.95]], 0.14, 0.02, '#d4f0fc', GL, 24, 12), part(warp(sph(0.5, 20, 12), (w) => (w.x *= 0.16)), '#7c93aa', [s * 0.66, 0.15, -0.05], [0, s * 0.5, s * 0.25], [1, 1.15, 0.9])]),
        ...[0, 1, 2].map((i) => part(new T3.OctahedronGeometry(0.18, 0), l, [(i - 1) * 0.22, 0.98 + (i == 1 ? 0.14 : 0), 0.05], [0, 0, (1 - i) * 0.35], [0.7, 2, 0.7], GL)),
      ],
    });
    p.add('voi0', 'head', [0, -0.1, 0.62], [part(cap(0.21, 0.4, 6, 14), c, [0, -0.24, 0.06], [-0.25, 0, 0])]);
    p.add('voi1', 'voi0', [0, -0.5, 0.12], [part(cap(0.165, 0.34, 6, 14), '#7c93aa', [0, -0.2, 0.0])]);
    p.add('voi2', 'voi1', [0, -0.42, 0], [part(cap(0.125, 0.3, 6, 12), c, [0, -0.16, 0.02], [-0.15, 0, 0]), part(torus(0.1, 0.035, 8, 16), '#c9a0a8', [0, -0.36, 0.05], [PI / 2, 0, 0])]);
    at4((x, z, i) => p.add(['fr', 'fl', 'br', 'bl'][i], 'root', [x * 0.52, 1.2, z * 0.72 - 0.1], [part(cyl(0.3, 0.34, 1.0, 18), c, [0, -0.6, 0]), part(cyl(0.36, 0.38, 0.16, 18), '#5f7890', [0, -1.1, 0.02]), ...[-1, 0, 1].map((k) => part(sph(0.08, 10, 8), l, [k * 0.16, -1.12, 0.33], u, [1, 0.9, 0.6], GL))]));
    keepY(p, 1.75);
    p.anim = (P, q, dt, t) => {
      walk4(P, q, 0.45);
      P.body.rotation.x = -0.28 * (q.ai ? q.g : 0) + 0.12 * st(q.s || 0);
      P.head.rotation.x = 0.35 * (q.ai ? 0 : q.g) + (q.s && !q.ai ? 0.4 : 0) + sin(t * 1.1) * 0.05;
      const a = q.ai == 1 ? q.g : 0;
      P.voi0.rotation.x = sin(t * 1.3) * 0.15 - a * 1.1;
      P.voi1.rotation.x = sin(t * 1.3 - 0.6) * 0.25 - a * 0.8;
      P.voi2.rotation.x = sin(t * 1.3 - 1.2) * 0.35 - a * 0.7;
      if (q.ai == 1) P.fl.rotation.x = P.fr.rotation.x = -0.9 * q.g;
    };
    return p;
  },
  /* Chằn Tinh: mãng xà; các đốt thân s0..s15 do anim đặt theo vệt đầu đã đi qua */
  chantinh() {
    const p = new Proto(2.9),
      c = '#3f7a4a',
      l = '#e8dc9a',
      d = '#24502f',
      L = [part(blob([[[0, 0, 0], [0.5, 0.36, 0.5], c], [[0, 0.02, 0.5], [0.4, 0.24, 0.42], c], [[0, 0.2, 0.1], [0.36, 0.22, 0.4], d]], { k: 0.14, res: 34 }), null), ...eyes(0.3, 0.2, 0.46, 0.09, { w: '#ffd84a', b: d, t: 0.45, a: 0.7 }), ...[-1, 1].map((s) => part(sph(0.032, 8, 6), '#16301c', [s * 0.13, 0.13, 0.9])), ...fangs(0.2, -0.1, 0.78, 0.3, 0.05), ...fangs(0.09, -0.11, 0.88, 0.14, 0.03)];
    // mào vàng và sừng
    for (let i = 0; i < 7; i++) L.push(part(leafBlade(0.5 - abs(i - 3) * 0.05, 0.16, 0.2, 5), i % 2 ? '#e0a83a' : '#c8502e', [(i - 3) * 0.09, 0.34, -0.16], [-0.95, (i - 3) * 0.28, 0], u, CLS.plain));
    for (const s of [-1, 1]) L.push(tube([[s * 0.26, 0.34, -0.05], [s * 0.42, 0.6, -0.2], [s * 0.4, 0.85, -0.5]], 0.07, 0.01, '#f0e0b0', ST));
    p.add('body', 'root', [0, 1.5, 0], L);
    p.add('ham', 'body', [0, -0.08, 0.1], [part(blob([[[0, -0.06, 0.2], [0.34, 0.13, 0.5], '#4f8a54'], [[0, -0.12, 0.2], [0.28, 0.1, 0.44], l]], { k: 0.06, res: 24 }), null), part(box(0.44, 0.03, 0.6, 0.01), '#a83a4a', [0, 0.04, 0.32]), ...fangs(0.18, 0.04, 0.6, 0.14, 0.03, 0), tube([[0, 0.06, 0.5], [0, 0.07, 0.9], [0.06, 0.02, 1.15]], 0.03, 0.01, '#d8304a')]);
    const n = 17;
    for (let i = 0; i < n; i++) {
      const r = i < 3 ? 0.36 + i * 0.05 : lerp(0.52, 0.1, sm(6, n - 1, i));
      p.add('s' + i, 'root', [0, r, -0.5 * (i + 1)], [
        part(sph(r, 18, 12), i % 2 ? c : '#4c8a52', [0, 0, 0], u, [1, 0.92, 1.35]),
        part(sph(r * 0.86, 14, 8), l, [0, -r * 0.2, 0], u, [0.98, 0.86, 1.4]),
        part(cone(r * 0.22, r * 0.75, 6), i % 2 ? '#e0a83a' : d, [0, r * 1.02, 0], [-0.5, 0, 0]),
        ...(i % 2 ? [-1, 1].map((s) => part(new T3.OctahedronGeometry(r * 0.3, 0), d, [s * r * 0.82, r * 0.35, 0], [0, 0, s * 0.8], [0.3, 1.3, 1.6], GL)) : []),
        ...(i == n - 1 ? [part(leafBlade(0.7, 0.4, 0.2, 5), '#e0a83a', [0, 0.04, -0.05], [0, PI, 0], u, CLS.plain)] : []),
      ]);
    }
    p.trail = n;
    p.anim = (P, q, dt, t, m) => {
      const o = st(q.s || 0, 0.25, 0.5),
        up = 1.5 + sin(t * 1.5) * 0.1 + 0.5 * q.g - 0.75 * o;
      P.body.position.set(sin(t * 1.2) * 0.2, up, -0.4 * q.g + 0.7 * o);
      P.body.rotation.x = 0.15 - 0.25 * q.g + 0.3 * o;
      P.ham.rotation.x = 0.08 + 0.1 * abs(sin(t * 2)) + 0.75 * max(q.g * (q.ai == 1 ? 1 : 0.6), o);
      snake(P, q, dt, t, m, n, up);
    };
    return p;
  },
};
/** Các đốt rắn bám theo vệt đi (toạ độ thế giới đổi về cục bộ của root). */
function snake(P, q, dt, t, m, n, up) {
  const R = P.root,
    T = (m.vet ||= []),
    x = R.position.x,
    z = R.position.z,
    a = R.rotation.y;
  if (!T.length) for (let i = 0; i < 60; i++) T.push([x - sin(a) * i * 0.2, z - cos(a) * i * 0.2]);
  const l = T[0],
    d = Math.hypot(x - l[0], z - l[1]);
  if (d > 6) return void (T.length = 0);
  if (d > 0.2) {
    T.unshift([x, z]);
    if (T.length > 62) T.pop();
  }
  const c = cos(a),
    s = sin(a);
  for (let i = 0; i < n; i++) {
    const j = 1.5 + i * 2.6,
      k = min(T.length - 2, Math.floor(j)),
      f = min(1, j - k),
      w = sin(t * 2.2 - i * 0.55) * 0.3 * min(1, i / 5) * (1 + (q.s && q.ai == 2 ? 2 : 0)),
      X = lerp(T[k][0], T[k + 1][0], f) - x,
      Z = lerp(T[k][1], T[k + 1][1], f) - z,
      o = P['s' + i],
      r = i < 3 ? 0.4 : lerp(0.52, 0.1, sm(6, n - 1, i)),
      lift = i < 4 ? (up - 0.1) * (1 - i / 4) ** 1.1 : 0;
    o.position.set(X * c - Z * s + w, max(r * 0.9, lift + r * 0.3) + (m.gyAt ? m.gyAt(x + X, z + Z) : 0), X * s + Z * c);
  }
  for (let i = 0; i < n; i++) {
    const A = i ? P['s' + (i - 1)].position : P.body.position,
      Bp = P['s' + i].position;
    P['s' + i].rotation.set(-Math.atan2(A.y - Bp.y, Math.hypot(A.x - Bp.x, A.z - Bp.z) || 0.01), Math.atan2(A.x - Bp.x, A.z - Bp.z), 0, 'YXZ');
  }
}
/** Dáng người to nặng: đi lắc lư, giơ hai tay nện xuống (đòn 0), ném (đòn 1). */
function heavy(P, q, dt, t) {
  const w = min(1, q.sp / 1.4),
    o = st(q.s || 0, 0.16, 0.5);
  P.lL.rotation.x = sin(q.ph) * 0.6 * w;
  P.lR.rotation.x = -sin(q.ph) * 0.6 * w;
  P.body.position.y = P.body.userData.y + abs(cos(q.ph)) * 0.07 * w + sin(t * 1.5 + q.n) * 0.012;
  P.body.rotation.set(0.06 * w - 0.28 * q.g + 0.5 * o, 0, sin(q.ph) * 0.07 * w);
  const sw = sin(q.ph) * 0.5 * w;
  if (q.ai == 1) {
    P.aR.rotation.x = -2.9 * q.g - 0.4 * o;
    P.aL.rotation.x = -0.6 * q.g + sw;
  } else {
    P.aL.rotation.x = sw - 2.7 * q.g - 0.9 * o;
    P.aR.rotation.x = -sw - 2.7 * q.g - 0.9 * o;
  }
  P.aL.rotation.z = -0.1;
  P.aR.rotation.z = 0.1;
  if (P.head) P.head.rotation.y = sin(t * 0.9 + q.n) * 0.15 * (1 - w);
}
/** Sói và hồ ly (tails: chín đuôi). */
function wolf(c, l, d, eye, nine) {
  const p = new Proto(nine ? 2 : 1.2),
    k = nine ? 1.32 : 1,
    v = (a) => a.map((q) => q * k);
  p.add('body', 'root', v([0, 0.5, 0]), [part(blob([[v([0, -0.02, -0.14]), v([0.215, 0.215, 0.36]), c], [v([0, 0.03, 0.17]), v([0.255, 0.28, 0.25]), c], [v([0, -0.08, 0.25]), v([0.18, 0.21, 0.18]), l]], { k: 0.09 * k, res: 32 }), null)], { fur: [0.06 * k, 52 / k] });
  p.add('head', 'body', v([0, 0.22, 0.36]), [part(blob([[v([0, 0.04, 0.04]), v([0.18, 0.165, 0.17]), c], [v([0, -0.03, 0.22]), v([0.085, 0.075, 0.14]), l], [v([0.13, -0.02, 0.06]), v([0.09, 0.1, 0.09]), l], [v([-0.13, -0.02, 0.06]), v([0.09, 0.1, 0.09]), l]], { k: 0.06 * k, res: 30 }), null)], {
    fur: [0.03 * k, 80 / k, 0.16 * k],
    more: [
      ...[-1, 1].flatMap((s) => [part(warp(cone(0.075 * k, 0.2 * k, 10), (w) => (w.z *= 0.5)), c, v([s * 0.11, 0.25, 0.0]), [-0.1, 0, s * -0.22]), part(warp(cone(0.045 * k, 0.13 * k, 8), (w) => (w.z *= 0.4)), nine ? '#e0743a' : '#c98aa0', v([s * 0.11, 0.24, 0.028]), [-0.1, 0, s * -0.22])]),
      part(sph(0.034 * k, 10, 8), '#1c1512', v([0, 0.0, 0.365]), u, [1.2, 0.8, 0.8], GL),
      ...eyes(0.078 * k, 0.075 * k, 0.195 * k, 0.032 * k, { w: eye, b: nine ? d : '#4a5260', t: 0.55, a: 0.45 }),
      part(box(0.07 * k, 0.012 * k, 0.1 * k, 0.003), '#3a2420', v([0, -0.085, 0.3])),
      ...fangs(0.035 * k, -0.075 * k, 0.335 * k, 0.045 * k, 0.011 * k),
      ...(nine ? [ico(0.03 * k, '#ff5a3a', v([0, 0.16, 0.185]), u, [0.8, 1.4, 0.6]), ...[-1, 1].map((s) => part(box(0.012, 0.09, 0.012, 0.003), '#d8402e', v([s * 0.115, -0.01, 0.17]), [0, 0, s * 0.8]))] : []),
    ],
  });
  at4((x, z, i) => p.add(['fr', 'fl', 'br', 'bl'][i], 'root', v([x * 0.125, 0.42, z * 0.24 + (z < 0 ? -0.06 : 0)]), [part(blob([[v([0, -0.06, 0]), v([0.09, 0.14, 0.11]), c], [v([0, -0.25, 0.01]), v([0.054, 0.15, 0.06]), c], [v([0, -0.375, 0.04]), v([0.065, 0.042, 0.095]), nine ? d : l]], { k: 0.05 * k, res: 20 }), null)]));
  const tail = (n, at, r, len, tip) => p.add(n, 'body', at, [part(blob([[[0, 0, -len * 0.3], [r, r, len * 0.34], c], [[0, len * 0.06, -len * 0.75], [r * 1.15, r * 1.15, len * 0.32], tip]], { k: r, res: 24 }), null)], { fur: [0.07 * k, 44 / k], r: u });
  if (nine) {
    for (let i = 0; i < 9; i++) tail('t' + i, [(i - 4) * 0.035, 0.1, -0.6], 0.1, 0.95, i % 2 ? '#e0743a' : '#ffb04a');
    for (let i = 0; i < 9; i++) p.add('f' + i, 't' + i, [0, 0.08, -1.05], null, { lit: [part(warp(cone(0.06, 0.24, 8, 4), (w) => (w.x += sin(w.y * 12) * 0.02)), '#ff9a3a', [0, 0.1, 0])] });
  } else tail('t0', [0, 0.08, -0.46], 0.09, 0.5, d);
  keepY(p, 0.5 * k);
  p.anim = (P, q, dt, t) => {
    walk4(P, q, 0.9);
    const o = st(q.s || 0, 0.25, 0.5);
    P.body.rotation.x = 0.18 * q.g - 0.35 * o;
    P.body.position.y -= 0.1 * q.g;
    P.head.rotation.x = -0.25 * q.g + 0.35 * o + sin(t * 1.3 + q.n) * 0.06;
    if (o) P.fl.rotation.x = P.fr.rotation.x = -1.1 * o;
    if (!nine) P.t0.rotation.set(0.3 - q.g * 0.4, sin(t * 4 + q.n) * 0.35, 0);
    else
      for (let i = 0; i < 9; i++) {
        P['t' + i].rotation.set(0.75 - abs(i - 4) * 0.1 + sin(t * 1.8 + i) * 0.12 + q.g * 0.4, (4 - i) * 0.3 + sin(t * 1.4 + i * 0.7) * 0.12, 0);
        P['f' + i].scale.setScalar(0.8 + 0.35 * abs(sin(t * 8 + i * 2)) + q.g);
        P['f' + i].rotation.x = -P['t' + i].rotation.x;
      }
  };
  return p;
}
/** Bọ cạp thường và Bọ Cạp Chúa. */
function scorpion(c, d, e, king) {
  const p = new Proto(king ? 3.6 : 1.25),
    k = king ? 2.5 : 1,
    v = (a) => a.map((q) => q * k),
    S = (r) => sph(r * k, 18, 12),
    L = [part(S(0.26), c, v([0, 0, 0.08]), u, [1.15, 0.55, 1.2], GL)];
  for (let i = 0; i < 4; i++) L.push(part(S(0.25 - i * 0.025), i % 2 ? d : c, v([0, 0.02, -0.1 - i * 0.11]), u, [1.05, 0.55, 0.5], GL));
  if (king) {
    for (let i = 0; i < 7; i++) L.push(part(cone(0.035 * k, 0.16 * k, 6), e, v([(i - 3) * 0.06, 0.17 - abs(i - 3) * 0.012, 0.12]), [-0.3, 0, (3 - i) * 0.16], u, GL));
    L.push(part(torus(0.17 * k, 0.016 * k, 6, 24), e, v([0, 0.11, 0.12]), [PI / 2 - 0.2, 0, 0], [1.1, 0.5, 1], GL), ico(0.04 * k, '#b98cff', v([0, 0.14, 0.26]), u, [0.8, 1.2, 0.6]));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.push(part(cone(0.03 * k, 0.12 * k, 6), e, v([s * 0.24, 0.06, -0.02 - i * 0.12]), [0, 0, s * -1], u, GL));
  }
  p.add('body', 'root', v([0, 0.26, 0]), [...L, ...eyes(0.09 * k, 0.08 * k, 0.345 * k, 0.034 * k, { w: king ? '#ffd25a' : '#fff0c8', b: d, t: 0.55 }), ...[-1, 1].map((s) => tube([v([s * 0.04, -0.03, 0.36]), v([s * 0.07, -0.04, 0.43]), v([s * 0.02, -0.05, 0.46])], 0.02 * k, 0.005 * k, d, GL))]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) p.add('g' + (s < 0 ? 0 : 4) + i, 'root', v([s * 0.2, 0.25, 0.14 - i * 0.12]), [tube([v([0, 0, 0]), v([s * 0.18, 0.13, (1.5 - i) * 0.04]), v([s * 0.32, -0.06, (1.5 - i) * 0.08]), v([s * 0.36, -0.25, (1.5 - i) * 0.1])], 0.028 * k, 0.008 * k, d, GL, 12, 7)]);
    const n = s < 0 ? 0 : 1;
    p.add('c' + n, 'body', v([s * 0.22, 0, 0.24]), [tube([v([0, 0, 0]), v([s * 0.2, 0.02, 0.06]), v([s * 0.2, 0.04, 0.24])], 0.04 * k, 0.035 * k, d, GL), part(blob([[v([s * 0.18, 0.05, 0.36]), v([0.09, 0.085, 0.14]), c], [v([s * 0.22, 0.05, 0.5]), v([0.035, 0.05, 0.11]), c]], { k: 0.04 * k, res: 22 }), null, u, u, u, GL)]);
    p.add('k' + n, 'c' + n, v([s * 0.13, 0.05, 0.42]), [part(cap(0.028 * k, 0.12 * k, 5, 8), king ? e : d, v([0, 0, 0.08]), [PI / 2, 0, 0], u, GL)]);
  }
  for (let i = 0; i < 5; i++) p.add('d' + i, i ? 'd' + (i - 1) : 'body', v(i ? [0, 0, -0.17] : [0, 0.03, -0.46]), [part(S(0.1 - i * 0.011), i % 2 ? c : d, v([0, 0, -0.08]), u, [1, 0.9, 1.25], GL)]);
  p.add('kim', 'd4', v([0, 0, -0.16]), [part(S(0.085), e, v([0, 0, -0.05]), u, [1, 1, 1.15], GL), tube([v([0, 0, -0.1]), v([0, 0.06, -0.17]), v([0, 0.16, -0.16])], 0.03 * k, 0.003 * k, '#3a1a14', GL)], king ? { lit: [part(sph(0.03 * k, 10, 8), '#c9a0ff', v([0, 0.17, -0.16]))] } : {});
  keepY(p, 0.26 * k);
  p.anim = (P, q, dt, t) => {
    const w = min(1, q.sp / 1.5);
    for (let s = 0; s < 2; s++)
      for (let i = 0; i < 4; i++) {
        const g = P['g' + (s ? 4 : 0) + i],
          a = (q.ph * 1.7) / Math.sqrt(k) + i * 1.7 + s * PI;
        g.rotation.z = max(0, sin(a)) * 0.35 * w * (s ? 1 : -1);
        g.rotation.y = cos(a) * 0.35 * w;
      }
    P.body.position.y = P.body.userData.y + sin(t * 2 + q.n) * 0.012 * k;
    // đuôi cong lên lưng; lấy đà thì cong thêm, ra đòn thì quất qua đầu
    const o = st(q.s || 0, 0.16, 0.45),
      b = 0.62 + 0.16 * q.g + sin(t * 1.8 + q.n) * 0.04 - 0.16 * o;
    for (let i = 0; i < 5; i++) P['d' + i].rotation.x = b + (i > 2 ? 0.1 + 0.25 * o : 0);
    P.kim.rotation.x = 0.4 - 0.4 * o;
    P.body.rotation.x = -0.12 * q.g + 0.16 * o;
    for (const n of [0, 1]) {
      const s = n ? 1 : -1;
      P['c' + n].rotation.set(-0.35 * q.g, s * -0.35 * q.g + s * 0.1 * sin(t * 1.6), 0);
      P['k' + n].rotation.y = s * (-0.25 + 0.2 * sin(t * 3 + n) - 0.3 * q.g);
    }
  };
  return p;
}

/* ---------- bộ lạc ----------
 * Cùng một khung thân người lùn; đầu, đuôi, đồ mặc theo bộ lạc; đồ cầm tay theo vai.
 */
const HEADS = {
  chuot: (c, b) => ({
    h: [[[0, 0.12, 0], [0.2, 0.18, 0.19], c], [[0, 0.07, 0.2], [0.1, 0.09, 0.16], b], [[0, 0.07, 0.34], [0.05, 0.05, 0.06], b]],
    L: [...[-1, 1].flatMap((s) => [part(sph(0.12, 16, 10), c, [s * 0.19, 0.29, -0.03], [0, s * 0.4, 0], [1, 1.05, 0.3]), part(sph(0.09, 14, 8), '#e8a8a0', [s * 0.195, 0.29, -0.005], [0, s * 0.4, 0], [1, 1.05, 0.25]), ...[0, 1].map((i) => tube([[s * 0.06, 0.07 - i * 0.02, 0.33], [s * 0.2, 0.09 - i * 0.05, 0.36]], 0.004, 0.002, '#3a2a20', u, 3, 4))]), part(sph(0.032, 10, 8), '#d8707a', [0, 0.1, 0.4]), ...[-1, 1].map((s) => part(box(0.026, 0.055, 0.014, 0.004), '#fdf6e0', [s * 0.015, 0.005, 0.355])), ...eyes(0.095, 0.17, 0.165, 0.036, { b: '#5a4030', t: 0.4 })],
    tail: (c) => [tube([[0, 0, 0], [0.02, -0.08, -0.2], [0.1, -0.02, -0.38], [0.16, 0.12, -0.48]], 0.026, 0.008, '#d8a090', u, 16, 7)],
  }),
  coc: (c, b) => ({
    h: [[[0, 0.1, 0], [0.26, 0.17, 0.22], c], [[0, 0.03, 0.06], [0.24, 0.1, 0.2], b], [[0.13, 0.26, 0.05], [0.085, 0.085, 0.085], c], [[-0.13, 0.26, 0.05], [0.085, 0.085, 0.085], c]],
    L: [...eyes(0.13, 0.28, 0.115, 0.045, { w: '#ffd84a', b: '#4a6a30', t: 0.3 }), part(warp(torus(0.2, 0.011, 6, 26, PI), (w) => (w.y *= 0.3)), '#4a3a1c', [0, 0.07, 0.055], [PI / 2 + 0.2, 0, PI]), ...[-1, 1].map((s) => part(sph(0.012, 6, 5), '#3a4a20', [s * 0.03, 0.14, 0.215])), ...[0, 1, 2, 3, 4].map((i) => part(sph(0.03, 8, 6), '#9ab868', [sin(i * 2.4) * 0.15, 0.23 - (i % 2) * 0.02, -0.1 + cos(i * 2.4) * 0.07], u, [1, 0.6, 1]))],
    tail: () => [],
  }),
  ngan: (c, b) => ({
    h: [[[0, 0.14, -0.02], [0.19, 0.2, 0.18], b]],
    L: [
      part(warp(sph(0.2, 22, 16), (w) => { w.z = max(w.z, -0.02) * 0.55; w.y *= 1.45; w.x *= 1 - max(0, -w.y) * 1.2; }), '#b5763f', [0, 0.13, 0.13], u, u, WD),
      ...[-1, 1].flatMap((s) => [part(box(0.1, 0.03, 0.03, 0.01), '#e2502e', [s * 0.075, 0.25, 0.225], [0, s * 0.2, s * 0.35]), part(sph(0.035, 12, 8), '#23160f', [s * 0.075, 0.19, 0.225], u, [1.2, 0.6, 0.5]), part(box(0.016, 0.1, 0.02, 0.004), '#f4ead2', [s * 0.1, 0.08, 0.205], [0, 0, s * 0.3]), tube([[s * 0.12, 0.36, 0.06], [s * 0.24, 0.46, 0.04], [s * 0.22, 0.6, 0.04]], 0.026, 0.008, '#7b4a33', BK), tube([[s * 0.2, 0.44, 0.04], [s * 0.32, 0.5, 0.06]], 0.015, 0.006, '#7b4a33', BK, 4, 5)]),
      part(box(0.04, 0.12, 0.05, 0.012), '#8a5530', [0, 0.13, 0.245], [-0.1, 0, 0], u, WD),
      part(sph(0.04, 10, 6), '#3a1a10', [0, -0.02, 0.215], u, [1.6, 0.7, 0.4]),
      ...Array.from({ length: 12 }, (_, i) => part(leafBlade(0.26, 0.13, 0.5, 5), i % 2 ? '#4f8f4a' : '#6bae49', [sin(i * 0.52 + 1.6) * 0.1, 0.32, cos(i * 0.52 + 1.6) * 0.1 - 0.04], [-0.3 - (i % 3) * 0.2, i * 0.52 + 1.6, 0], u, LF)),
    ],
    lit: [-1, 1].map((s) => part(sph(0.016, 8, 6), '#ffd25a', [s * 0.075, 0.19, 0.243])),
    tail: () => Array.from({ length: 10 }, (_, i) => part(leafBlade(0.3, 0.13, 0.6, 5), i % 2 ? '#4f8f4a' : '#5c8a3a', [0, 0.06, 0.1], [0.5, i * 0.628, 0], u, LF)),
  }),
  khi: (c, b) => ({
    h: [[[0, 0.14, 0], [0.2, 0.2, 0.19], c], [[0, 0.15, 0.12], [0.15, 0.13, 0.09], b], [[0, 0.06, 0.17], [0.12, 0.08, 0.09], b]],
    L: [...[-1, 1].flatMap((s) => [part(sph(0.075, 12, 8), c, [s * 0.215, 0.16, 0], u, [0.5, 1, 0.9]), part(sph(0.05, 10, 8), b, [s * 0.235, 0.16, 0.015], u, [0.4, 1, 0.8]), part(sph(0.012, 6, 5), '#5a3a2c', [s * 0.02, 0.1, 0.255])]), part(box(0.1, 0.012, 0.02, 0.004), '#5a3a2c', [0, 0.045, 0.255]), ...fangs(0.035, 0.05, 0.262, 0.035, 0.009), part(cone(0.08, 0.12, 10), c, [0, 0.35, 0.02], [0.25, 0, 0]), ...eyes(0.07, 0.19, 0.205, 0.032, { b: '#5a4a40', t: 0.35 })],
    tail: (c) => [tube([[0, 0, 0], [0, -0.04, -0.2], [0.04, 0.14, -0.38], [0.02, 0.34, -0.34], [0, 0.3, -0.24]], 0.03, 0.018, c, u, 20, 8)],
  }),
  cat: (c, b) => ({
    h: [[[0, 0.13, 0], [0.18, 0.16, 0.18], c], [[0, 0.09, 0.2], [0.12, 0.08, 0.17], c], [[0, 0.04, 0.18], [0.11, 0.05, 0.17], b]],
    L: [...Array.from({ length: 7 }, (_, i) => part(cone(0.026, 0.14 - abs(i - 2) * 0.014, 5), i % 2 ? '#3f8f9a' : '#e2703a', [0, 0.31 - i * i * 0.008, 0.1 - i * 0.055], [-0.4 - i * 0.16, 0, 0])), ...[-1, 1].flatMap((s) => [part(sph(0.01, 6, 5), '#5a3018', [s * 0.035, 0.12, 0.355]), part(warp(sph(0.11, 14, 8), (w) => (w.x *= 0.14)), '#e2703a', [s * 0.18, 0.1, -0.03], [0, s * 0.6, s * 0.2])]), ...eyes(0.115, 0.2, 0.12, 0.04, { w: '#ffe27a', b: '#8a4f22', t: 0.3, a: 0.7 }), part(box(0.17, 0.008, 0.2, 0.003), '#5a3018', [0, 0.065, 0.24])],
    tail: (c) => [tube([[0, 0, 0], [0, -0.1, -0.2], [0, -0.16, -0.45], [0.06, -0.14, -0.7]], 0.085, 0.012, c, u, 16, 9), ...[0, 1, 2, 3].map((i) => part(cone(0.022, 0.08, 5), '#e2703a', [0, 0.06 - i * 0.045, -0.08 - i * 0.13], [-0.6, 0, 0]))],
  }),
  bang: (c, b) => ({
    h: [[[0, 0.13, 0], [0.19, 0.18, 0.18], c], [[0, 0.07, 0.2], [0.085, 0.075, 0.14], b], [[0.12, 0.06, 0.06], [0.1, 0.11, 0.09], b], [[-0.12, 0.06, 0.06], [0.1, 0.11, 0.09], b]],
    L: [...[-1, 1].flatMap((s) => [part(warp(cone(0.08, 0.2, 10), (w) => (w.z *= 0.5)), c, [s * 0.12, 0.36, 0], [-0.1, 0, s * -0.22]), part(warp(cone(0.05, 0.13, 8), (w) => (w.z *= 0.4)), '#c98aa0', [s * 0.12, 0.345, 0.028], [-0.1, 0, s * -0.22]), part(box(0.05, 0.014, 0.02, 0.004), '#3f5f9a', [s * 0.14, 0.1, 0.15], [0, s * 0.6, s * 0.2])]), part(sph(0.034, 10, 8), '#1c1512', [0, 0.1, 0.34], u, [1.2, 0.8, 0.8], GL), ...fangs(0.035, 0.03, 0.315, 0.045, 0.011), ...eyes(0.08, 0.18, 0.165, 0.034, { w: '#9ad8ff', b: '#5f6c7c', t: 0.5 })],
    tail: (c, b) => [part(blob([[[0, -0.02, -0.14], [0.07, 0.07, 0.17], c], [[0, 0.03, -0.32], [0.085, 0.085, 0.14], b]], { k: 0.07, res: 20 }), null)],
  }),
  lua: (c) => ({
    h: [[[0, 0.13, 0], [0.2, 0.18, 0.19], c], [[0, 0.04, 0.12], [0.15, 0.08, 0.1], '#5f4a46']],
    L: [part(rock(0.15, 4, 2), '#5f4a46', [0, 0.25, -0.04], u, [1.3, 0.7, 1.1], ST), part(box(0.3, 0.05, 0.08, 0.02), '#2f2422', [0, 0.23, 0.16], [0.2, 0, 0], u, ST), ...[-1, 1].map((s) => tube([[s * 0.16, 0.22, 0], [s * 0.27, 0.28, 0.02], [s * 0.28, 0.4, 0.06]], 0.045, 0.008, '#8a6a58', ST))],
    lit: [...litEyes(0.08, 0.16, 0.18, 0.035, '#ffd25a', 0.45), ...[-2, -1, 0, 1, 2].map((i) => part(box(0.024, 0.03, 0.02, 0.004), '#ff8a2a', [i * 0.034, 0.035, 0.208])), ...[0, 1, 2, 3, 4].map((i) => part(warp(cone(0.065, 0.28 - (i % 2) * 0.08, 8, 4), (w) => (w.x += sin(w.y * 12) * 0.02)), i % 2 ? '#ffb02e' : '#ff6a14', [sin(i * 1.256) * 0.07, 0.42 - (i % 2) * 0.03, cos(i * 1.256) * 0.07 - 0.04], [0, 0, sin(i * 1.256) * -0.25]))],
    tail: () => [],
  }),
};
function clan(k, vai) {
  const T = TOC[k],
    [c, b, v, son] = T.c,
    big = vai == 'truong',
    p = new Proto(big ? 2.15 : vai == 'thay' ? 1.5 : 1.25),
    H = HEADS[k](c, b),
    stone = k == 'lua',
    leaf = k == 'ngan',
    L = [part(blob([[[0, 0.18, 0], [0.2, 0.2, 0.17], c], [[0, 0.17, 0.07], [0.15, 0.16, 0.12], b], [[0, 0.36, 0.02], [0.17, 0.12, 0.14], c]], { k: 0.08, res: 26 }), null, u, u, u, stone ? ST : u)];
  // khố, dây đeo răng
  L.push(part(torus(0.19, 0.026, 7, 26), v, [0, 0.1, 0.01], [PI / 2, 0, 0], [1, 0.92, 1], leaf ? LF : CL), part(box(0.17, 0.17, 0.025, 0.008), v, [0, 0.02, 0.175], [0.1, 0, 0], u, CL), part(box(0.15, 0.16, 0.025, 0.008), v, [0, 0.02, -0.17], [-0.1, 0, 0], u, CL), part(box(0.07, 0.07, 0.02, 0.005), son, [0, 0.01, 0.192], [0.1, 0, 0.78], u, CL));
  L.push(tube([[-0.15, 0.42, 0.06], [0, 0.31, 0.175], [0.15, 0.42, 0.06]], 0.009, 0.009, '#5e3820'), ...[-1, 0, 1].map((i) => part(cone(0.016, 0.06, 6), '#f4ead2', [i * 0.055, 0.3 + abs(i) * 0.025, 0.178 - abs(i) * 0.015], [PI, 0, 0])));
  if (vai == 'nem') L.push(tube([[-0.17, 0.42, -0.02], [0, 0.26, 0.18], [0.18, 0.1, 0.06]], 0.018, 0.018, '#7c4a28', CL), part(sph(0.085, 12, 10), '#8a5530', [0.21, 0.09, 0.04], u, [0.8, 1, 1], CL), ...[0, 1, 2].map((i) => part(rock(0.035, i, 1), '#9a958c', [0.2 + sin(i * 2) * 0.03, 0.17, 0.04 + cos(i * 2) * 0.03], u, u, ST)));
  if (vai == 'thay') {
    // áo tế rủ dài, vòng xương
    L.push(part(warp(cyl(0.17, 0.27, 0.42, 22), (w) => { const a = Math.atan2(w.z, w.x); if (w.y < -0.1) w.y += sin(a * 7) * 0.04; }), v, [0, 0.16, 0], u, u, CL), part(torus(0.235, 0.014, 6, 26), son, [0, 0.05, 0], [PI / 2, 0, 0], u, CL));
    for (let i = 0; i < 8; i++) L.push(part(sph(0.026, 8, 6), i % 2 ? '#f4ead2' : son, [sin((i - 3.5) * 0.36) * 0.2, 0.37 - cos((i - 3.5) * 0.36) * 0.04, cos((i - 3.5) * 0.36) * 0.18]));
  }
  if (big) {
    // áo choàng, giáp vai xương, dây chuyền tín vật
    for (const e of [1, -1]) L.push(part(warp(new T3.CylinderGeometry(0.2, 0.36, 0.56, 20, 4, true, PI * 0.6, PI * 0.8), (w) => (w.z -= max(0, 0.1 - w.y) * 0.16 - sin(w.x * 24) * 0.012)), v, [0, 0.2, -0.02], u, [e, 1, 1], CL));
    for (const s of [-1, 1]) L.push(part(sph(0.1, 14, 10), '#e8dcc0', [s * 0.21, 0.47, 0], [0, 0, s * -0.5], [1.1, 0.7, 1.1]), ...[0, 1, 2].map((i) => part(cone(0.024, 0.12, 6), '#f4ead2', [s * (0.2 + i * 0.045), 0.54 - i * 0.035, 0.01], [0, 0, s * (-0.3 - i * 0.35)])));
    L.push(part(cyl(0.065, 0.065, 0.02, 18), '#e0a552', [0, 0.29, 0.195], [PI / 2, 0, 0], u, GL), part(torus(0.045, 0.008, 6, 16), '#7a4a20', [0, 0.29, 0.207]));
  }
  p.add('all', 'root', [0, 0, 0], null);
  p.add('body', 'all', [0, 0.28, 0], L, { lit: stone ? [0, 1, 2, 3].map((i) => part(box(0.014, 0.1, 0.02, 0.003), '#ff7a1e', [sin(i * 1.4 + 0.5) * 0.19, 0.22 + (i % 2) * 0.1, cos(i * 1.4 + 0.5) * 0.165], [0, i * 1.4 + 0.5, i % 2 ? 0.6 : -0.6])) : u });
  // đầu và mũ theo vai
  const hat = [];
  if (vai == 'linh') hat.push(part(torus(0.19, 0.02, 6, 26), son, [0, 0.235, 0.005], [PI / 2 + 0.1, 0, 0], u, CL), part(leafBlade(0.26, 0.07, 0.25, 5), ['#e2502e', '#f4e6c8', '#3f8f7a'][k.length % 3], [0.1, 0.28, -0.12], [-1.2, 0.4, 0], u, CLS.plain));
  if (vai == 'nem') hat.push(part(warp(sph(0.205, 18, 10), (w) => (w.y = max(w.y, 0.02))), v, [0, 0.16, -0.015], u, [1, 0.95, 1], CL), part(sph(0.05, 10, 8), v, [0.02, 0.2, -0.22], u, u, CL), ...[-1, 1].map((s) => part(box(0.04, 0.14, 0.012, 0.004), v, [0.02 + s * 0.035, 0.12, -0.24], [0.2, 0, s * 0.3], u, CL)));
  if (vai == 'thay') {
    hat.push(part(cyl(0.16, 0.21, 0.07, 20), '#7c4a28', [0, 0.28, 0], u, u, WD));
    for (let i = 0; i < 9; i++) hat.push(part(leafBlade(0.46 - abs(i - 4) * 0.03, 0.1, 0.15, 5), [son, '#f4e6c8', '#3f8f7a'][i % 3], [(i - 4) * 0.035, 0.3, -0.04], [-1.35, (4 - i) * 0.2, 0], u, CLS.plain));
    hat.push(part(sph(0.07, 12, 10), '#f4ead2', [0, 0.34, 0.15], u, [1, 0.95, 0.8]), ...[-1, 1].map((s) => part(sph(0.018, 8, 6), '#23160f', [s * 0.026, 0.345, 0.2])));
  }
  if (big) {
    hat.push(part(torus(0.2, 0.034, 8, 28), '#e0a552', [0, 0.25, 0], [PI / 2 + 0.12, 0, 0], u, GL), ico(0.05, son, [0, 0.27, 0.205], u, [0.9, 1.4, 0.6]));
    for (let i = 0; i < 13; i++) hat.push(part(leafBlade(0.52 - abs(i - 6) * 0.025, 0.12, 0.2, 6), [son, '#f4e6c8', v][i % 3], [sin((i - 6) * 0.22) * 0.18, 0.26, -0.09 - cos((i - 6) * 0.22) * 0.03], [-1.2, (6 - i) * 0.24, 0], u, CLS.plain));
    for (const s of [-1, 1]) hat.push(tube([[s * 0.17, 0.27, 0.04], [s * 0.33, 0.33, 0.1], [s * 0.36, 0.5, 0.14]], 0.045, 0.008, '#f4ead2', ST));
  }
  p.add('head', 'body', [0, 0.42, 0.03], [part(blob(H.h, { k: 0.06, res: 28 }), null, u, u, u, stone ? ST : u), ...H.L, ...hat], { lit: H.lit });
  // hình vẽ mặt của lính
  const tl = H.tail(c, b);
  if (tl.length) p.add('tail', 'body', [0, 0.1, -0.15], tl);
  for (const s of [-1, 1]) {
    p.add(s < 0 ? 'aL' : 'aR', 'body', [s * 0.19, 0.37, 0.01], [tube([[0, 0, 0], [s * 0.06, -0.1, 0.01], [s * 0.06, -0.21, 0.05]], 0.052, 0.042, c, stone ? ST : u), part(sph(0.054, 12, 8), leaf ? '#4f6a34' : b, [s * 0.06, -0.235, 0.06]), part(torus(0.047, 0.012, 6, 16), son, [s * 0.062, -0.17, 0.035], [PI / 2, 0, 0], u, CL)]);
    p.add(s < 0 ? 'lL' : 'lR', 'all', [s * 0.095, 0.27, 0], [tube([[0, 0, 0], [s * 0.01, -0.11, 0.02], [0, -0.2, 0.01]], 0.062, 0.045, c, stone ? ST : u), part(sph(0.065, 12, 8), leaf ? '#4f6a34' : b, [0, -0.225, 0.045], u, [1, 0.65, 1.5])]);
  }
  // đồ cầm tay
  const W = [],
    X = [];
  if (vai == 'linh') {
    W.push(tube([[0, -0.36, 0], [0, 0.2, 0], [0, 0.72, 0]], 0.017, 0.015, '#8a5530', WD), part(blade([[0, 0, 0.02], [0.07, 0, 0.05], [0.22, 0, 0]], 0.018), stone ? '#2f2a2c' : '#9a958c', [0, 0.7, 0], u, u, ST), ...[0, 1, 2].map((i) => part(torus(0.021, 0.006, 5, 12), '#d6a659', [0, 0.65 + i * 0.02, 0], [PI / 2, 0, 0], u, SW)), part(leafBlade(0.15, 0.05, 0.3, 4), son, [0, 0.66, -0.01], [-2.4, 0, 0], u, CLS.plain));
    X.push(part(cyl(0.2, 0.2, 0.035, 22), '#a5683a', [-0.1, -0.12, 0.12], [PI / 2, 0, 0.0], u, WD), part(torus(0.2, 0.018, 6, 26), '#5e3820', [-0.1, -0.12, 0.13], u, u, WD), part(torus(0.1, 0.014, 6, 20), son, [-0.1, -0.12, 0.142]), part(sph(0.04, 10, 8), '#e0a552', [-0.1, -0.12, 0.145], u, [1, 1, 0.6], GL));
  }
  if (vai == 'nem') W.push(tube([[0, 0, 0], [0, 0.1, 0.03], [0.02, 0.24, 0.02]], 0.012, 0.01, '#7c4a28'), part(rock(0.065, 3, 2), stone ? '#ff8a2a' : '#8f8b86', [0.02, 0.28, 0.02], u, u, ST));
  let wl;
  if (vai == 'thay') {
    W.push(tube([[0, -0.4, 0], [0.02, 0.1, 0.01], [-0.02, 0.6, 0], [0.04, 0.78, 0.03]], 0.022, 0.016, '#7b4a33', BK, 14, 7), part(torus(0.085, 0.016, 6, 20, PI * 1.5), '#7b4a33', [0.02, 0.85, 0.02], [0, 0.4, 0.5], u, BK), ...[0, 1, 2].map((i) => part(leafBlade(0.18, 0.06, 0.3, 4), [son, '#f4e6c8', '#3f8f7a'][i], [0, 0.74, 0], [-2.3, (i - 1) * 0.9, 0], u, CLS.plain)));
    wl = [ico(0.05, { chuot: '#ffd25a', coc: '#9dff6a', ngan: '#b6ff8a', khi: '#7fe8ff', cat: '#ff9a5a', bang: '#9ad8ff', lua: '#ffb02e' }[k], [0.02, 0.85, 0.02], u, [0.9, 1.5, 0.9])];
  }
  if (big) {
    W.push(tube([[0, -0.3, 0], [0, 0.2, 0], [0, 0.66, 0]], 0.028, 0.025, '#7c4a28', WD), part(rock(0.18, 6, 3), stone ? '#2f2a2c' : '#8d8880', [0, 0.7, 0], u, [0.9, 0.95, 1.35], ST), part(torus(0.1, 0.02, 6, 18), '#d6a659', [0, 0.7, 0], [0, 0, 0.8], [1, 1, 1], SW), part(torus(0.1, 0.02, 6, 18), '#d6a659', [0, 0.7, 0], [0, 0, -0.8], u, SW), ...[0, 1, 2, 3].map((i) => part(cone(0.03, 0.12, 6), '#f4ead2', [sin(i * 1.57 + 0.78) * 0.13, 0.7 + cos(i * 1.57 + 0.78) * 0.13, 0.12], [0.8, 0, -i * 1.57 - 0.78])));
    if (stone) wl = [part(torus(0.15, 0.018, 6, 18), '#ff7a1e', [0, 0.7, 0.04], [0, 0.3, 0])];
  }
  p.add('cam', 'aR', [0.06, -0.235, 0.07], W, { lit: wl, r: [0.4, 0, 0] });
  if (X.length) p.add('khien', 'aL', [0, 0, 0], X);
  if (big) p.N.all.scale.setScalar(1.62);
  if (vai == 'thay') p.N.all.scale.setScalar(1.06);
  keepY(p, 0.28);
  p.anim = (P, q, dt, t) => {
    const w = min(1, q.sp / 1.8),
      o = st(q.s || 0, 0.18, 0.5),
      s = sin(q.ph);
    P.lL.rotation.x = s * 0.85 * w;
    P.lR.rotation.x = -s * 0.85 * w;
    P.body.position.y = 0.28 + abs(cos(q.ph)) * 0.05 * w + sin(t * 2.4 + q.n) * 0.008;
    P.body.rotation.set(0.12 * w, 0, s * 0.06 * w);
    P.head.rotation.set(-0.05 * w + sin(t * 1.3 + q.n) * 0.05, sin(t * 0.8 + q.n) * 0.25 * (1 - w), 0);
    P.aL.rotation.set(-s * 0.6 * w - 0.3, 0, 0);
    P.aR.rotation.set(s * 0.4 * w - 0.2, 0, 0);
    P.cam.rotation.x = 0.35;
    if (P.tail) P.tail.rotation.y = sin(t * 3 + q.n) * 0.25;
    if (q.vui) {
      // nhảy múa quanh lửa, gõ giáo
      const a = t * 6 + q.n;
      P.body.position.y = 0.28 + abs(sin(a)) * 0.16;
      P.body.rotation.y = sin(a * 0.5) * 0.4;
      P.aL.rotation.set(-2.3 + sin(a) * 0.4, 0, 0.3);
      P.aR.rotation.set(-2.3 - sin(a) * 0.4, 0, -0.3);
      P.lL.rotation.x = max(0, sin(a)) * -0.9;
      P.lR.rotation.x = max(0, -sin(a)) * -0.9;
      return;
    }
    if (q.hide) {
      // ngủ gật: ngồi thụp, đầu gục
      P.body.position.y = 0.16;
      P.lL.rotation.x = P.lR.rotation.x = -1.4;
      P.head.rotation.set(0.55 + sin(t * 1.6 + q.n) * 0.06, 0, 0.15);
      return;
    }
    if (vai == 'linh' && q.ai == 0) {
      // đâm giáo
      P.aR.rotation.x = lerp(P.aR.rotation.x, -1.3, max(q.g, o));
      P.cam.rotation.x = lerp(0.35, 2.85, max(q.g, o));
      P.cam.position.z = 0.07;
      P.cam.position.y = -0.235 + 0.16 * q.g - 0.26 * o;
      P.body.rotation.y = 0.5 * q.g - 0.5 * o;
      P.body.rotation.x += 0.25 * o;
    } else {
      P.aR.rotation.x = lerp(P.aR.rotation.x, -2.9, q.g) + (q.s ? lerp(-0.6, 0.2, sm(0, 0.3, q.s)) * (1 - sm(0.6, 1, q.s)) : 0);
      if (big || vai == 'thay') P.aL.rotation.x = lerp(P.aL.rotation.x, vai == 'thay' ? -2.2 : -2.7, q.g) - 0.6 * o;
      P.cam.rotation.x = lerp(0.35, 1.7, o);
      P.body.rotation.x += -0.3 * q.g + 0.5 * o;
      P.body.position.y += 0.08 * q.g;
    }
  };
  return p;
}

/* ---------- vật bay ra: đạn, mũi tên ---------- */
const SG = {};
const SHOT = {
  ten: () => [[tube([[0, 0, -0.42], [0, 0, 0.3]], 0.011, 0.011, '#c98b50', WD, 2, 6), part(cone(0.026, 0.1, 6), '#8b96a1', [0, 0, 0.35], [PI / 2, 0, 0], u, GL), ...[0, 1, 2].map((i) => part(leafBlade(0.14, 0.05, 0, 3), i ? '#f4ead2' : '#c8402e', [0, 0, -0.28], [0, PI, i * 2.09], u, CLS.plain))], []],
  lua: () => [[], [part(sph(0.15, 14, 10), '#ff7a1e'), part(sph(0.1, 12, 8), '#ffe27a', [0, 0, 0.06]), ...[0, 1, 2].map((i) => part(cone(0.08 - i * 0.015, 0.4, 8), '#ff5a14', [sin(i * 2.1) * 0.05, cos(i * 2.1) * 0.05, -0.2], [-PI / 2, 0, 0]))]],
  bang: () => [[], [ico(0.1, '#bfeaff', [0, 0, 0], [PI / 2, 0, 0], [0.7, 3, 0.7]), ico(0.06, '#ffffff', [0, 0, 0.05], [PI / 2, 0, 0], [0.7, 3, 0.7])]],
  da: () => [[part(rock(0.14, 2, 2), '#8f8b86', u, u, u, ST)], []],
  doc: () => [[], [part(sph(0.11, 12, 8), '#9ad84a'), part(sph(0.06, 10, 8), '#e8ffb0', [0.03, 0.03, 0.05]), part(sph(0.05, 8, 6), '#7ab82e', [-0.03, 0.02, -0.14])]],
  ma: () => [[], [part(sph(0.12, 12, 10), '#2fd0c8'), part(sph(0.07, 10, 8), '#eafffb', [0, 0, 0.05]), part(cone(0.07, 0.34, 8), '#1fa8a8', [0, 0, -0.2], [-PI / 2, 0, 0])]],
  sam: () => [[], [ico(0.11, '#d8b8ff', [0, 0, 0], [PI / 2, 0, 0], [0.8, 2, 0.8]), part(sph(0.07, 10, 8), '#fff6c0')]],
  tuyet: () => [[part(sph(0.24, 16, 12), '#f4f9ff', u, u, u, CLS.plain)], []],
  phep: () => [[], [part(sph(0.11, 12, 10), '#ffd25a'), part(sph(0.06, 10, 8), '#ffffff', [0, 0, 0.05]), ico(0.16, '#ff9a5a', u, [0.5, 0.5, 0], [1, 0.3, 1])]],
  dalua: () => [[part(rock(0.4, 5, 2), '#3a2a28', u, u, u, ST)], [part(sph(0.34, 12, 10), '#ff6a14'), part(cone(0.3, 1.3, 10), '#ffa02e', [0, 0.7, 0])]],
};
export function shotMesh(k) {
  const g = (SG[k] ||= SHOT[k]().map((L) => (L.length ? bake(L) : null))),
    o = new T3.Group();
  if (g[0]) o.add(new T3.Mesh(g[0], vm));
  if (g[1]) o.add(new T3.Mesh(g[1], litM));
  return o;
}
export const shotKinds = Object.keys(SHOT);
export const foeKinds = Object.keys(MAKE);
