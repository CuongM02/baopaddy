// Sinh vật biển: đàn cá, sứa, rùa biển, cá đuối, cá heo (bơi theo thuyền), cá voi, hải cẩu, cá đèn dưới vực, bạch tuộc ở tàu đắm,
// Cụ Rùa khổng lồ cõng tháp trên lưng và Thuồng Luồng giữ Vực Thẳm. Vẫy đuôi, đập cánh đều tính trong shader.
// Không có con nào làm đau người chơi: Thuồng Luồng chỉ thổi nước đẩy ra, tặng ngọc trai thì thành bạn.
import { T3, PI, sin, cos, hypot, min, max, abs, floor, sqrt, atan2, clamp, lerp, sm, C, CLS, part, bake, box, sph, cyl, cone, torus, blob, limbTube, leafBlade, warp, rock } from './kit.js';
import { mk, vm, std, MASKS } from './materials.js';
import { H, WL, swell } from './terrain.js';
import { TRENCH, SPOTS } from './lands.js';
import { seaDepth, lureM } from './seafloor.js';

const u = undefined,
  ST = CLS.stone,
  { detail } = MASKS,
  rnd = Math.random,
  rr = (a, b) => a + rnd() * (b - a);
export const seaG = new T3.Group();

/* ---------- vật liệu cử động ---------- */
const ID = 'float(gl_InstanceID)*1.73';
/** Cá vẫy đuôi sang hai bên; L chiều dài, f nhịp, a biên độ. Cá heo, cá voi (up) vẫy lên xuống. */
const finM = (L, f, a, up) =>
  std({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.6 }, { ...detail, v: detail.v + `float tf=pow(clamp((${(L * 0.2).toFixed(3)}-position.z)/${L.toFixed(3)},0.,1.2),1.5);transformed.${up ? 'y' : 'x'}+=sin(uT*${f.toFixed(2)}+${ID}+position.z*${(3.2 / L).toFixed(3)})*tf*${a.toFixed(3)};` });
const flapM = std({ vertexColors: true, roughness: 0.5 }, { ...detail, v: detail.v + `float ax=abs(position.x);transformed.y+=sin(uT*1.7-ax*1.15+${ID})*ax*ax*.15;` });
const wiggleM = std({ vertexColors: true, roughness: 0.45 }, { ...detail, v: detail.v + 'float hy=max(0.,position.y)+length(position.xz)*.35;transformed.x+=sin(uT*1.1+position.y*1.3+position.z*1.4)*hy*.11;transformed.z+=cos(uT*.9+position.y*1.5+position.x*1.4)*hy*.11;' });
const jellyM = std({ vertexColors: true, roughness: 0.25, transparent: true, opacity: 0.62, side: T3.DoubleSide, depthWrite: false }, { ...detail, v: detail.v + `float jp=sin(uT*1.9+${ID});float jy=position.y;transformed.xz*=1.+.16*jp*smoothstep(.5,.0,jy);transformed.y+=.05*jp;transformed.x+=sin(uT*1.5+jy*2.6+${ID})*.1*max(0.,-jy);transformed.z+=cos(uT*1.3+jy*2.2+${ID})*.1*max(0.,-jy);`, emis: 'totalEmissiveRadiance+=vColor.rgb*.45;' });

/* ---------- hình cá nhỏ: đầu hướng +z ---------- */
/** Vây mỏng: đa giác P [[z, y]...] dày t trên mặt phẳng yz. */
function fin(P, t = 0.012) {
  const s = new T3.Shape(P.map(([a, b]) => new T3.Vector2(a, b))),
    g = new T3.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 4 }).translate(0, 0, -t / 2);
  g.deleteAttribute('uv');
  return g.applyMatrix4(new T3.Matrix4().makeBasis(new T3.Vector3(0, 0, 1), new T3.Vector3(0, 1, 0), new T3.Vector3(-1, 0, 0)));
}
/** Vây ngang (cánh, đuôi cá heo): đa giác [[x, z]...]. */
function finH(P, t = 0.03) {
  const g = fin(P.map(([x, z]) => [z, x]), t);
  return g.rotateZ(-PI / 2);
}
const eyes = (x, y, z, r, c = '#14171c') => [-1, 1].flatMap((s) => [part(sph(r, 10, 8), '#f6f3ea', [s * x, y, z]), part(sph(r * 0.72, 10, 8), c, [s * (x + r * 0.42), y, z + r * 0.18], u, u, CLS.gloss), part(sph(r * 0.22, 6, 5), '#ffffff', [s * (x + r * 0.98), y + r * 0.35, z + r * 0.35])]);
const FISHES = {
  // cá hề
  he: () => [part(blob([[[0, 0, 0], [0.062, 0.1, 0.17], '#f2742a'], [[0, 0, 0.085], [0.063, 0.098, 0.018], '#ffffff'], [[0, 0, -0.02], [0.067, 0.104, 0.02], '#ffffff'], [[0, 0, -0.13], [0.04, 0.06, 0.016], '#ffffff']], { k: 0.012, res: 26 }), null), part(fin([[-0.14, 0], [-0.27, 0.085], [-0.25, 0], [-0.27, -0.085]]), '#f2742a'), part(fin([[0.06, 0.08], [-0.02, 0.16], [-0.12, 0.13], [-0.13, 0.05]]), '#f2742a'), part(fin([[0.02, -0.08], [-0.06, -0.15], [-0.12, -0.06]]), '#f2742a'), ...eyes(0.048, 0.028, 0.125, 0.019)],
  // cá đuôi gai xanh
  gai: () => [part(blob([[[0, 0, 0], [0.055, 0.14, 0.2], '#2a5ae0'], [[0, 0.06, -0.03], [0.058, 0.05, 0.13], '#141a3a'], [[0, -0.01, -0.17], [0.03, 0.045, 0.08], '#ffd23a']], { k: 0.02, res: 24 }), null), part(fin([[-0.2, 0.02], [-0.34, 0.12], [-0.29, 0], [-0.34, -0.12], [-0.2, -0.02]]), '#ffd23a'), part(fin([[0.12, 0.1], [0.02, 0.19], [-0.15, 0.15], [-0.18, 0.05]]), '#2046c0'), part(fin([[0.1, -0.1], [0, -0.18], [-0.15, -0.13], [-0.18, -0.04]]), '#2046c0'), ...eyes(0.044, 0.03, 0.14, 0.02)],
  // cá bướm vàng
  buom: () => [part(blob([[[0, 0, 0], [0.045, 0.17, 0.15], '#ffd84a'], [[0, 0.02, 0.1], [0.046, 0.12, 0.016], '#1a1a22'], [[0, -0.02, 0.17], [0.022, 0.028, 0.07], '#fff4d0'], [[0, 0, -0.04], [0.048, 0.15, 0.02], '#fffbe8']], { k: 0.02, res: 24 }), null), part(fin([[-0.13, 0], [-0.23, 0.07], [-0.21, 0], [-0.23, -0.07]]), '#fff0a8'), part(fin([[0.06, 0.14], [-0.04, 0.26], [-0.17, 0.2], [-0.15, 0.04]]), '#f0a82a'), part(fin([[0.04, -0.14], [-0.06, -0.24], [-0.17, -0.16], [-0.15, -0.04]]), '#f0a82a'), ...eyes(0.036, 0.03, 0.115, 0.018)],
  // cá trích bạc: đàn đông
  trich: () => [part(blob([[[0, 0, 0], [0.035, 0.055, 0.2], '#c8d6e0'], [[0, 0.028, -0.01], [0.033, 0.035, 0.19], '#3f6f9a']], { k: 0.02, res: 20 }), null, u, u, u, CLS.gloss), part(fin([[-0.17, 0], [-0.28, 0.065], [-0.25, 0], [-0.28, -0.065]]), '#8fa8ba'), part(fin([[0.02, 0.045], [-0.03, 0.09], [-0.07, 0.04]]), '#5f7f9a'), ...eyes(0.026, 0.012, 0.15, 0.013)],
  // cá ngừ lớn
  ngu: () => [part(blob([[[0, 0, 0.05], [0.19, 0.27, 0.72], '#d8e2ea'], [[0, 0.1, 0], [0.18, 0.2, 0.7], '#24466e'], [[0, 0, -0.62], [0.06, 0.07, 0.2], '#24466e']], { k: 0.08, res: 26 }), null, u, u, u, CLS.gloss), part(fin([[-0.72, 0], [-1, 0.36], [-0.88, 0], [-1, -0.36]], 0.03), '#1c3858'), part(fin([[0.2, 0.24], [0.02, 0.46], [-0.06, 0.22]], 0.025), '#1c3858'), part(fin([[-0.05, -0.22], [-0.3, -0.46], [-0.26, -0.18]], 0.025), '#e8c23a'), ...[0, 1, 2, 3].flatMap((i) => [part(fin([[-0.3 - i * 0.09, 0.15], [-0.37 - i * 0.09, 0.22], [-0.37 - i * 0.09, 0.13]], 0.014), '#e8c23a')]), ...eyes(0.125, 0.04, 0.52, 0.045)],
  // cá nóc tròn vo
  noc: () => {
    const L = [part(blob([[[0, 0, 0], [0.16, 0.16, 0.19], '#e8c86a'], [[0, -0.07, 0.02], [0.14, 0.11, 0.16], '#fff6e0'], [[0, -0.01, 0.17], [0.05, 0.035, 0.05], '#f0b8a0']], { k: 0.04, res: 24 }), null), part(fin([[-0.17, 0.02], [-0.3, 0.07], [-0.3, -0.07], [-0.17, -0.02]]), '#e8a84a'), ...eyes(0.12, 0.06, 0.12, 0.036)];
    for (let i = 0; i < 46; i++) {
      const y = 1 - (i + 0.5) / 23,
        a = i * 2.4,
        q = sqrt(max(0, 1 - y * y));
      if (q * cos(a) > 0.75) continue;
      L.push(part(cone(0.009, 0.055, 4).rotateX(PI / 2).rotateX(-Math.asin(y)).rotateY(atan2(q * sin(a), q * cos(a))), '#c89a4a', [q * sin(a) * 0.175, y * 0.17, q * cos(a) * 0.2]));
    }
    return L;
  },
};
/** Loài cá: n con mỗi đàn, s cỡ, d [nông nhất, sâu nhất], v tốc độ, w bề rộng đàn. */
const SPEC = {
  he: { n: 9, s: 1.1, d: [2, 16], v: 0.9, w: 1.5, L: 0.4, f: 9, low: 1 },
  gai: { n: 13, s: 1.35, d: [3, 22], v: 1.5, w: 2.4, L: 0.5, f: 7 },
  buom: { n: 11, s: 1.2, d: [2.5, 20], v: 1.1, w: 2.2, L: 0.36, f: 7, low: 1 },
  trich: { n: 56, s: 1.15, d: [3, 60], v: 2.4, w: 3.1, L: 0.45, f: 11 },
  ngu: { n: 7, s: 1.15, d: [9, 60], v: 4.2, w: 4.6, L: 1.7, f: 6 },
  noc: { n: 3, s: 1.25, d: [2, 18], v: 0.55, w: 2, L: 0.45, f: 6, low: 1 },
};
const schools = [];
const Q = new T3.Quaternion(),
  E = new T3.Euler(0, 0, 0, 'YXZ'),
  MX = new T3.Matrix4(),
  P0 = new T3.Vector3(),
  S0 = new T3.Vector3();
const turnTo = (a, b, k) => {
  let d = (b - a + PI) % (2 * PI);
  if (d < 0) d += 2 * PI;
  return a + clamp(d - PI, -k, k);
};
/** Tìm chỗ nước sâu trong khoảng d quanh (x, z), cách từ r0 tới r1. */
function spotIn(x, z, r0, r1, d, tries = 8) {
  for (let i = 0; i < tries; i++) {
    const a = rnd() * 6.283,
      r = lerp(r0, r1, rnd()),
      X = x + cos(a) * r,
      Z = z + sin(a) * r,
      q = seaDepth(X, Z);
    if (q > d[0] && q < d[1]) return [X, Z, q];
  }
  return null;
}
function stepSchools(dt, S) {
  for (const s of schools) {
    const D = s.D;
    s.wait -= dt;
    if (hypot(s.x - S.x, s.z - S.z) > 66) {
      s.im.visible = false;
      if (s.wait > 0) continue;
      s.wait = 0.4 + rnd();
      const q = spotIn(S.x, S.z, 22, 52, D.d, 4);
      if (!q) continue;
      [s.x, s.z] = q;
      s.y = D.low ? H(s.x, s.z) + rr(0.8, 2.2) : lerp(H(s.x, s.z) + 1, WL - 1, rr(0.25, 0.8));
      s.tw = 0;
      s.in = 0;
    }
    s.im.visible = true;
    s.in = min(1, s.in + dt * 0.8);
    s.tw -= dt;
    const dx = s.tx - s.x,
      dz = s.tz - s.z;
    if (s.tw <= 0 || hypot(dx, dz) < 2) {
      const q = spotIn(s.x, s.z, 7, 20, D.d, 5) || [s.x + rr(-4, 4), s.z + rr(-4, 4), seaDepth(s.x, s.z)];
      [s.tx, s.tz] = q;
      const g = H(s.tx, s.tz);
      s.ty = min(WL - 0.9, D.low ? g + rr(0.7, 2) : lerp(g + 1.2, WL - 1, rr(0.2, 0.85)));
      s.tw = rr(5, 12);
    }
    // người bơi sát thì cả đàn tản ra, vọt đi
    const fx = s.x - S.x,
      fy = s.y - S.y,
      fz = s.z - S.z,
      near = hypot(fx, fy, fz);
    if (S.dive && near < 2.6 + D.w * 0.5 && !s.fr) {
      s.fr = 1;
      const a = atan2(fx, fz) + rr(-0.6, 0.6);
      s.tx = s.x + sin(a) * 14;
      s.tz = s.z + cos(a) * 14;
      s.tw = 4;
    }
    s.fr = max(0, s.fr - dt * 0.45);
    const v = D.v * (1 + s.fr * 2.4);
    s.ry = turnTo(s.ry, atan2(s.tx - s.x, s.tz - s.z), dt * (1.1 + s.fr * 4));
    s.x += sin(s.ry) * v * dt;
    s.z += cos(s.ry) * v * dt;
    s.y += clamp(s.ty - s.y, -1, 1) * dt * 0.7;
    const c = cos(s.ry),
      w = sin(s.ry),
      k = (1 + s.fr * 0.9) * D.w,
      A = s.im.instanceMatrix.array;
    s.off.forEach((o, i) => {
      const b = S.t * o[4] + o[3],
        ox = (o[0] + sin(b) * 0.16) * k,
        oz = (o[2] + cos(b * 0.8) * 0.2) * k * 1.3,
        x = s.x + ox * c + oz * w,
        z = s.z - ox * w + oz * c,
        y = clamp(s.y + (o[1] + sin(b * 1.3) * 0.14) * k * 0.55, H(x, z) + 0.35 * D.s, WL - 0.35);
      E.set(sin(b) * 0.1, s.ry + sin(b * 1.1) * 0.22, 0);
      S0.setScalar(D.s * o[5] * s.in);
      MX.compose(P0.set(x, y, z), Q.setFromEuler(E), S0).toArray(A, i * 16);
    });
    s.im.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- con lớn ---------- */
/** Tô lưng và bụng theo hướng mặt. */
function twoTone(g, top, bot, e = 0.15) {
  g.computeVertexNormals();
  const n = g.attributes.normal,
    K = new Float32Array(n.count * 3),
    a = C(top),
    b = C(bot),
    c = C(0);
  for (let i = 0; i < n.count; i++) c.lerpColors(b, a, sm(-e, e, n.getY(i) + 0.1)).toArray(K, i * 3);
  g.setAttribute('color', new T3.BufferAttribute(K, 3));
  return g;
}
/** Rùa biển; big: Cụ Rùa, lưng mọc rêu, san hô và có ngôi tháp nhỏ. */
function turtle(big) {
  const root = new T3.Group(),
    skin = big ? '#7f9a78' : '#8fae6a',
    skin2 = big ? '#5f7a62' : '#5f8a4a',
    L = [
      part(warp(sph(0.62, 34, 18), (v) => { v.y = v.y > 0 ? v.y * 0.62 : v.y * 0.28; v.z *= 1.18; v.x *= 1 - 0.14 * max(0, -v.z); }), big ? '#5a6a4a' : '#7a5a34', [0, 0.02, 0], u, u, ST),
      part(warp(torus(0.6, 0.07, 8, 34), (v) => { const a = v.x; v.y *= 1.18; }).rotateX(PI / 2), big ? '#6f7a52' : '#a5844a', [0, 0.01, 0], u, u, ST),
    ];
  // mai chia ô
  for (const [x, z, s] of [[0, 0.36, 0.2], [0, 0.02, 0.23], [0, -0.34, 0.2], [0.3, 0.22, 0.18], [-0.3, 0.22, 0.18], [0.32, -0.14, 0.18], [-0.32, -0.14, 0.18], [0.2, -0.5, 0.12], [-0.2, -0.5, 0.12], [0.18, 0.58, 0.1], [-0.18, 0.58, 0.1]]) {
    const y = 0.37 * sqrt(max(0.05, 1 - (x * x + (z / 1.18) ** 2) / 0.39));
    L.push(part(cyl(s * 0.72, s, 0.07, 6), big ? '#7d8a5a' : '#b98a4a', [x, y, z], [z * 0.75, 0.52, -x * 1.15], u, ST));
  }
  L.push(part(blob([[[0, -0.03, 0.72], [0.12, 0.1, 0.2], skin], [[0, 0.03, 0.94], [0.15, 0.13, 0.18], skin], [[0, -0.01, 1.07], [0.09, 0.075, 0.09], '#d8d0a0'], [[0, -0.06, -0.78], [0.05, 0.04, 0.1], skin2]], { k: 0.08, res: 30 }), null), ...eyes(0.115, 0.06, 1.0, 0.036), part(torus(0.05, 0.008, 5, 12, PI), '#3a3a2a', [0, 0.005, 1.15], [0.3, 0, PI]));
  if (big) {
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        d = 0.1 + sqrt(i / 26) * 0.46;
      if (d < 0.2) continue;
      const x = cos(a) * d,
        z = sin(a) * d * 1.15,
        y = 0.39 * sqrt(max(0.04, 1 - d * d / 0.39));
      L.push(part(sph(0.05 + (i % 3) * 0.02, 8, 6), ['#5f9a4a', '#7fb05a', '#e87a8a', '#f0b04a', '#8a6ac8'][i % 5], [x, y, z], u, [1.2, 0.7, 1.1]));
      if (i % 4 == 0) L.push(part(limbTube([[x, y, z], [x * 1.1, y + 0.09, z], [x * 1.05, y + 0.17, z * 1.05]], 0.014, 0.009, 4, 5), '#ff8a9a'));
    }
    // ngôi tháp đá ba tầng trên lưng
    for (let i = 0; i < 3; i++) {
      const w = 0.2 - i * 0.045,
        y = 0.42 + i * 0.115;
      L.push(part(box(w, 0.09, w, 0.006), '#b5ae98', [0, y, 0.02], u, u, ST), part(box(w * 1.35, 0.016, w * 1.35, 0.004), '#7a6a5a', [0, y + 0.052, 0.02], u, u, ST), part(cyl(0.018, 0.018, 0.012, 10).rotateX(PI / 2), '#3a342c', [0, y, 0.02 + w / 2]));
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.push(part(cone(0.012, 0.05, 5), '#7a6a5a', [a * w * 0.66, y + 0.072, 0.02 + b * w * 0.66], [b * 0.5, 0, -a * 0.5], u, ST));
    }
    L.push(part(cone(0.05, 0.09, 4), '#7a6a5a', [0, 0.79, 0.02], [0, 0.785, 0], u, ST));
  }
  root.add(mk(L));
  const fl = [];
  for (const [x, z, s, l] of [[0.46, 0.42, 1, 1], [-0.46, 0.42, -1, 1], [0.4, -0.5, 1, 0.5], [-0.4, -0.5, -1, 0.5]]) {
    const p = new T3.Group();
    p.position.set(x, -0.04, z);
    p.add(mk([part(warp(sph(0.5, 18, 8), (v) => { const t = (v.x + 0.5) / 1; v.y *= 0.11; v.z = v.z * (0.5 - 0.22 * t) - t * t * 0.28; }), skin2, [s * 0.42 * l, 0, 0], u, [s * l, 1, l < 1 ? 0.7 : 1])]));
    p.userData = { s, l };
    root.add(p);
    fl.push(p);
  }
  return { root, fl };
}
/** Cá heo, cá voi. */
function dolphin() {
  return mk(
    [
      part(blob([[[0, 0, 0.1], [0.24, 0.26, 0.72], '#6f8ea8'], [[0, -0.1, 0.16], [0.2, 0.18, 0.62], '#eef2f4'], [[0, 0.02, 0.72], [0.17, 0.17, 0.2], '#6f8ea8'], [[0, -0.05, 0.98], [0.06, 0.05, 0.15], '#8aa4b8'], [[0, -0.085, 0.95], [0.055, 0.035, 0.14], '#eef2f4'], [[0, 0.02, -0.7], [0.09, 0.11, 0.42], '#5f7e98']], { k: 0.1, res: 44 }), null, u, u, u, CLS.gloss),
      part(fin([[0.12, 0.2], [-0.16, 0.52], [-0.22, 0.17]], 0.035), '#4f6e88'),
      part(finH([[0, -1.0], [0.36, -1.32], [0.3, -1.12], [0, -1.16], [-0.3, -1.12], [-0.36, -1.32]], 0.03), '#4f6e88'),
      ...[-1, 1].map((s) => part(finH([[s * 0.16, 0.42], [s * 0.5, 0.1], [s * 0.18, 0.2]], 0.03), '#4f6e88', [0, -0.16, 0], [0, 0, -s * 0.35])),
      ...eyes(0.145, 0.0, 0.74, 0.024),
      part(torus(0.07, 0.008, 5, 12, PI * 0.8), '#4a5a68', [0, -0.055, 0.94], [0.35, 0, PI + 0.3]),
    ],
    dolM,
  );
}
const dolM = finM(2.3, 6.5, 0.34, 1),
  whaleM = finM(13.5, 1.25, 1.35, 1);
function whale() {
  const L = [
    part(blob([[[0, 0, 1.6], [1.75, 1.7, 4.2], '#3f5a74'], [[0, -0.62, 2.3], [1.6, 1.25, 3.5], '#dfe6e8'], [[0, 0.1, -3.4], [0.8, 0.85, 3], '#36506a'], [[0, -0.15, 5.1], [1.25, 0.8, 1.2], '#3f5a74']], { k: 0.7, res: 54 }), null, u, u, u, CLS.plain),
    part(limbTube([[0, 0.1, -4.2], [0, 0.12, -5.6], [0, 0.05, -6.5]], 0.5, 0.2, 12, 12), '#36506a', u, u, [1, 1.1, 1]),
    part(fin([[-1.6, 1.3], [-2.6, 2.15], [-3.1, 1.1]], 0.2), '#2f465c'),
    part(finH([[0, -5.5], [1.1, -6.3], [2.5, -7.5], [3.1, -8.1], [1.7, -7.6], [0.5, -7.2], [0, -6.9], [-0.5, -7.2], [-1.7, -7.6], [-3.1, -8.1], [-2.5, -7.5], [-1.1, -6.3]], 0.13), '#2f465c', [0, 0.08, 0]),
    ...[-1, 1].map((s) => part(finH([[s * 1.2, 3.1], [s * 3, 1.7], [s * 4.5, -0.5], [s * 4.3, -1], [s * 3, 0.1], [s * 1.4, 1.5]], 0.14), '#2f465c', [0, -0.8, 0], [0, 0, -s * 0.3])),
    // miệng cong, hai mắt hiền
    ...[-1, 1].map((s) => part(limbTube([[s * 0.1, -0.35, 6.28], [s * 0.95, -0.42, 5.75], [s * 1.42, -0.55, 4.9], [s * 1.6, -0.3, 4.25]], 0.05, 0.035, 18, 5), '#22323f')),
    ...eyes(1.6, 0.02, 3.95, 0.2),
  ];
  for (let i = -5; i <= 5; i++) L.push(part(limbTube([[i * 0.2, -1.2 + abs(i) * 0.06, 5.6 - abs(i) * 0.12], [i * 0.23, -1.9 + abs(i) * 0.1, 3.4], [i * 0.2, -1.78 + abs(i) * 0.09, 0.6]], 0.028, 0.02, 10, 4), '#9fb0ba'));
  for (let i = 0; i < 22; i++) L.push(part(sph(0.07 + (i % 3) * 0.03, 6, 4), '#c8c4b0', [sin(i * 2.2) * 0.9, 1.1 + cos(i * 2.2) * 0.4, 3.8 - (i % 7) * 0.3], u, [1, 0.5, 1]));
  return mk(L, whaleM);
}
function manta() {
  const g = warp(sph(1, 48, 18), (v) => {
    const x = abs(v.x),
      t = min(1, x);
    v.y *= 0.2 * (1 - t * t * 0.86);
    v.z = v.z * (0.78 - 0.6 * Math.pow(t, 1.15)) - 0.5 * t * t + 0.16;
    v.x *= 1.95;
  });
  g.deleteAttribute('uv');
  const L = [part(twoTone(g.toNonIndexed(), '#2b3848', '#eef2f2'), null, u, u, u, CLS.plain), part(limbTube([[0, 0.02, -0.6], [0, 0.04, -1.6], [0, 0, -2.6]], 0.045, 0.012, 12, 6), '#2b3848')];
  for (const s of [-1, 1]) L.push(part(limbTube([[s * 0.26, 0, 0.86], [s * 0.32, -0.04, 1.1], [s * 0.22, -0.1, 1.24]], 0.07, 0.03, 8, 6), '#2b3848'), part(sph(0.12, 8, 6), '#dfe8ea', [s * 0.5, 0.15, 0.3], u, [1.4, 0.25, 1]));
  L.push(...eyes(0.36, 0.04, 0.8, 0.045));
  return mk(L, flapM);
}
function jelly() {
  const L = [part(warp(new T3.SphereGeometry(0.4, 26, 12, 0, PI * 2, 0, PI * 0.56), (v) => { const a = atan2(v.z, v.x), q = sm(0.1, -0.1, v.y); v.x *= 1 + 0.07 * q * cos(a * 8); v.z *= 1 + 0.07 * q * cos(a * 8); v.y = v.y * 0.85 + 0.12; }), '#ffd8ee'), part(sph(0.17, 14, 10), '#ff9ac8', [0, 0.22, 0], u, [1.2, 0.8, 1.2])];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283,
      l = 0.9 + (i % 3) * 0.35;
    L.push(part(limbTube([[cos(a) * 0.36, 0.06, sin(a) * 0.36], [cos(a) * 0.3, -l * 0.4, sin(a) * 0.3], [cos(a) * 0.34, -l, sin(a) * 0.34]], 0.012, 0.005, 8, 4), '#ffc0e0'));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4;
    L.push(part(limbTube([[cos(a) * 0.1, 0.12, sin(a) * 0.1], [cos(a) * 0.16, -0.25, sin(a) * 0.16], [cos(a) * 0.07, -0.62, sin(a) * 0.07]], 0.05, 0.02, 8, 6), '#fff0f8'));
  }
  return bake(L);
}
function angler() {
  const L = [part(blob([[[0, 0, 0], [0.42, 0.46, 0.58], '#3a2f3a'], [[0, -0.2, 0.34], [0.36, 0.2, 0.3], '#4a3a42'], [[0, 0.04, -0.6], [0.14, 0.18, 0.34], '#3a2f3a']], { k: 0.14, res: 30 }), null), part(fin([[-0.8, 0], [-1.2, 0.34], [-1.08, 0], [-1.2, -0.34]], 0.03), '#4f3f4a'), part(fin([[0, 0.4], [-0.3, 0.68], [-0.6, 0.22]], 0.03), '#4f3f4a'), part(sph(0.3, 16, 10), '#160f14', [0, -0.06, 0.45], u, [1.05, 0.4, 0.6]), ...eyes(0.27, 0.16, 0.42, 0.07, '#0f2a2a'), part(limbTube([[0, 0.42, 0.2], [0, 0.86, 0.42], [0, 0.8, 0.86]], 0.022, 0.012, 10, 5), '#4f3f4a')];
  for (let i = -4; i <= 4; i++) L.push(part(cone(0.026, 0.14, 5), '#f4f0e0', [i * 0.06, 0.03, 0.62 - abs(i) * 0.03], [PI, 0, 0]), part(cone(0.026, 0.12, 5), '#f4f0e0', [i * 0.065, -0.15, 0.62 - abs(i) * 0.03]));
  const g = new T3.Group();
  g.add(mk(L, finM(1.8, 4, 0.22)), mk([part(sph(0.09, 12, 10), '#b8ffe8', [0, 0.76, 0.9])], lureM, false));
  return g;
}
function seal(c, c2) {
  const g = new T3.Group(),
    head = new T3.Group();
  g.add(mk([part(blob([[[0, 0.3, 0], [0.36, 0.3, 0.72], c], [[0, 0.2, 0.1], [0.3, 0.2, 0.6], c2], [[0, 0.18, -0.76], [0.15, 0.13, 0.3], c], [[0, 0.46, 0.55], [0.22, 0.26, 0.24], c]], { k: 0.16, res: 34 }), null), part(finH([[0, -0.95], [0.26, -1.34], [0.05, -1.22], [-0.05, -1.22], [-0.26, -1.34]], 0.05), c, [0, 0.16, 0]), ...[-1, 1].map((s) => part(finH([[s * 0.28, 0.42], [s * 0.66, 0.12], [s * 0.3, 0.12]], 0.05), c, [0, 0.14, 0], [0, 0, -s * 0.12]))]));
  head.position.set(0, 0.66, 0.66);
  const L = [part(blob([[[0, 0.06, 0.02], [0.2, 0.19, 0.22], c], [[0, 0, 0.2], [0.12, 0.085, 0.09], '#f4ece0']], { k: 0.08, res: 28 }), null), ...eyes(0.12, 0.1, 0.16, 0.04), part(sph(0.035, 8, 6), '#2a2226', [0, 0.045, 0.285], u, [1.2, 0.8, 0.8], CLS.gloss)];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) L.push(part(cyl(0.004, 0.002, 0.2, 3), '#f8f4ec', [s * 0.15, -0.005 + i * 0.022, 0.23], [0, 0, s * (1.45 + i * 0.16)]));
  head.add(mk(L));
  g.add(head);
  g.userData.head = head;
  return g;
}
/** Bạch tuộc khổng lồ ôm mạn tàu đắm. */
function octopus() {
  const L = [part(blob([[[0, 1.5, -0.2], [1.0, 1.15, 1.1], '#c8524a'], [[0, 2.3, -0.7], [0.85, 0.95, 1.0], '#d8685a'], [[0, 0.7, 0], [0.95, 0.6, 0.95], '#b8443e']], { k: 0.4, res: 34 }), null), ...eyes(0.72, 1.55, 0.62, 0.2), part(torus(0.2, 0.025, 6, 16, PI), '#6a1f22', [0, 1.1, 0.98], [0.1, 0, PI])];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39,
      P = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7,
        d = 0.6 + t * 4 * (0.8 + 0.2 * sin(i * 3)),
        b = a + sin(t * 3 + i) * 0.28 * t;
      P.push([cos(b) * d, 0.55 - sm(0, 0.35, t) * 0.4 + Math.pow(t, 3) * (1.6 + (i % 3)), sin(b) * d]);
    }
    L.push(part(limbTube(P, 0.32, 0.05, 30, 8), i % 2 ? '#c8524a' : '#b8443e'));
    for (let k = 2; k < 7; k++) L.push(part(sph(0.09 * (1.1 - k * 0.09), 7, 5), '#f4c8b8', [P[k][0], P[k][1] + 0.2 * (1 - k / 8), P[k][2]], u, [1, 0.5, 1]));
  }
  for (let i = 0; i < 16; i++) L.push(part(sph(0.1 + (i % 3) * 0.04, 8, 6), '#e88a6a', [cos(i * 2.4) * 0.75, 2.1 + sin(i * 1.7) * 0.7, -0.7 + sin(i * 2.4) * 0.75], u, [1, 1, 1]));
  return mk(L, wiggleM);
}
/* Thuồng Luồng: thân dài 30 m lượn bằng shader, uB là độ cong khi đổi hướng */
const uB = { value: 0 },
  TLV = 'uniform float uB;',
  TLW = 'float tz=-position.z,ta=smoothstep(0.,9.,tz);transformed.x+=sin(tz*.3-uT*1.35)*2.1*ta+uB*tz*tz*.012;transformed.y+=sin(tz*.21-uT*.9+1.)*1.15*ta;',
  tlM = std({ vertexColors: true, roughness: 0.36, envMapIntensity: 0.8 }, { ...detail, u: { uB }, vh: detail.vh + TLV, v: detail.v + TLW }),
  tlG = std({ vertexColors: true, roughness: 0.4 }, { ...detail, u: { uB }, vh: detail.vh + TLV, v: detail.v + TLW, emis: 'totalEmissiveRadiance+=vColor.rgb*(.5+.5*sin(uT*1.6+vViewPosition.z*.25));' });
function serpent() {
  const g = new T3.Group(),
    N = 30,
    rad = (t) => 0.86 * (0.72 + 0.4 * sin(min(1, t * 3.2) * PI * 0.5) - 0.28 * t) * (1 - Math.pow(t, 5)) + 0.04,
    tube = new T3.CylinderGeometry(1, 1, N, 18, 90, true);
  // ống dọc trục -z, màu lưng xanh rêu, bụng vàng nhạt, có khoang
  tube.rotateX(PI / 2).translate(0, 0, -N / 2);
  const p = tube.attributes.position,
    K = new Float32Array(p.count * 3),
    a = C('#1f7a72'),
    b = C('#e8dca0'),
    d = C('#12504f'),
    c = C(0);
  for (let i = 0; i < p.count; i++) {
    const t = -p.getZ(i) / N,
      r = rad(t),
      y = p.getY(i);
    c.lerpColors(a, d, sm(0.2, 0.8, sin(p.getZ(i) * 2.2) * 0.5 + 0.5) * 0.75).lerp(b, sm(-0.25, -0.7, y));
    c.toArray(K, i * 3);
    p.setXY(i, p.getX(i) * r * 0.92, y * r);
  }
  tube.setAttribute('color', new T3.BufferAttribute(K, 3));
  tube.computeVertexNormals();
  const L = [part(tube, null, u, u, u, CLS.gloss)],
    G = [];
  // vây lưng như lá tảo, vây bên, đuôi quạt
  for (let i = 0; i < 52; i++) {
    const t = 0.02 + (i / 52) * 0.95,
      r = rad(t),
      h = 0.6 + 0.5 * sin(t * PI) + 0.2 * (i % 2),
      l = leafBlade(h * 1.5, 0.5, 0.2, 5);
    l.rotateX(-0.75);
    l.rotateY(PI);
    L.push(part(l, i % 3 ? '#e8744a' : '#f2a04a', [0, r * 0.86, -t * N], u, u, CLS.plain));
  }
  for (const s of [-1, 1]) {
    for (const t of [0.14, 0.42]) L.push(part(finH([[0, 0.5], [s * 2, -0.9], [s * 1.5, -1.2], [s * 1.2, -0.9], [s * 0.8, -1.2], [0, -0.7]], 0.05), '#e8744a', [s * rad(t) * 0.7, -0.2, -t * N], [0, 0, -s * 0.35]));
    for (let i = 0; i < 17; i++) G.push(part(sph(0.1 - i * 0.003, 9, 7), '#7ff8e0', [s * rad(0.06 + i * 0.052) * 0.9, 0.12, -(0.06 + i * 0.052) * N], u, [0.5, 1, 1.2]));
  }
  for (let i = -3; i <= 3; i++) {
    const l = leafBlade(2.6 - abs(i) * 0.35, 0.5, 0.12, 6);
    l.rotateY(PI);
    l.rotateX(i * 0.24);
    L.push(part(l, i % 2 ? '#e8744a' : '#f2a04a', [0, 0, -N + 0.6], u, u, CLS.plain));
  }
  g.add(mk(L, tlM), mk(G, tlG, false));
  // đầu: mõm dài hiền, sừng như san hô, râu, bờm rong
  const head = new T3.Group(),
    M = [
      part(blob([[[0, 0.1, 0.2], [0.82, 0.74, 0.95], '#1f7a72'], [[0, -0.12, 1.15], [0.58, 0.4, 0.8], '#278a80'], [[0, -0.38, 1.0], [0.5, 0.26, 0.82], '#e8dca0'], [[0.26, 0.12, 1.78], [0.16, 0.13, 0.17], '#2f9a8e'], [[-0.26, 0.12, 1.78], [0.16, 0.13, 0.17], '#2f9a8e'], [[0.5, 0.5, 0.42], [0.26, 0.22, 0.34], '#1a6a64'], [[-0.5, 0.5, 0.42], [0.26, 0.22, 0.34], '#1a6a64']], { k: 0.3, res: 46 }), null, u, u, u, CLS.gloss),
    ];
  for (const s of [-1, 1]) {
    M.push(part(sph(0.24, 18, 14), '#fff6d8', [s * 0.6, 0.36, 0.66]), part(sph(0.15, 14, 12), '#e0902a', [s * 0.72, 0.37, 0.75], u, u, CLS.gloss), part(sph(0.085, 12, 10), '#14100c', [s * 0.8, 0.38, 0.8], u, [0.8, 1.3, 1], CLS.gloss), part(sph(0.03, 8, 6), '#ffffff', [s * 0.85, 0.46, 0.86]));
    M.push(part(limbTube([[s * 0.4, 0.75, 0.05], [s * 0.62, 1.3, -0.35], [s * 0.6, 1.75, -0.9], [s * 0.8, 2.1, -1.3]], 0.13, 0.05, 14, 7), '#f4dcc0', u, u, u, ST), part(limbTube([[s * 0.62, 1.35, -0.4], [s * 0.95, 1.65, -0.45], [s * 1.05, 2, -0.6]], 0.08, 0.035, 8, 6), '#f4dcc0', u, u, u, ST));
    M.push(part(limbTube([[s * 0.38, -0.02, 1.7], [s * 1.0, -0.2, 2.1], [s * 1.5, -0.1, 1.5], [s * 1.9, -0.35, 0.8]], 0.05, 0.014, 18, 5), '#f2a04a'));
    const l = finH([[0, 0.3], [s * 1.1, -0.3], [s * 0.8, -0.5], [s * 0.9, -0.9], [0, -0.5]], 0.05);
    M.push(part(l, '#e8744a', [s * 0.7, 0, 0], [0, 0, s * 0.25]));
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 15 - 0.5) * 3.6,
      l = leafBlade(1.5 + (i % 3) * 0.3, 0.34, 0.5, 6);
    l.rotateX(-0.4);
    l.rotateY(PI);
    l.rotateZ(-a);
    M.push(part(l, ['#3f9a5a', '#5fb86a', '#2f7a4a'][i % 3], [sin(a) * 0.72, 0.1 + cos(a) * 0.66, -0.25], u, u, CLS.plain));
  }
  for (let i = 0; i < 7; i++) M.push(part(cone(0.045, 0.17, 5), '#fffaf0', [(i - 3) * 0.13, -0.28, 1.78 - abs(i - 3) * 0.09], [PI, 0, 0]));
  M.push(part(limbTube([[-0.48, -0.2, 1.25], [-0.3, -0.27, 1.75], [0, -0.25, 1.92], [0.3, -0.27, 1.75], [0.48, -0.2, 1.25]], 0.022, 0.022, 18, 5), '#12403f'));
  head.add(mk(M), mk([part(sph(0.16, 14, 10), '#b8fff0', [0, 0.74, 0.75], u, [0.8, 1.2, 0.5])], lureM, false));
  g.add(head);
  return { g, head };
}

/* ---------- trạng thái và chuyển động ---------- */
const big = []; // { k, g, x, y, z, ry, ... }
let jm = null,
  jl = [],
  seals = [],
  octo = null;
/** Thuồng Luồng: mode tuan (lượn dọc vực), duoi (tới gần người lạ), ban (đã quen hoặc hôm nay vui). */
export const TL = { x: 660, y: -34, z: -60, ry: 0, mode: 'tuan', s: 3, dir: 1, cd: 0, near: 0, g: null };
const cast = (k, n, make, o) => {
  for (let i = 0; i < n; i++) {
    const m = make(i),
      g = m.root || m.g || m;
    g.visible = false;
    seaG.add(g);
    big.push({ k, i, g, m, x: 1e5, y: 0, z: 0, ry: rnd() * 6, rx: 0, tw: 0, tx: 0, ty: 0, tz: 0, ph: rnd() * 9, wait: rnd(), pet: 0, ...o });
  }
};
let made = 0;
/** Dựng dần từng loài, mỗi khung hình một loài, khi người chơi tới gần biển lần đầu. */
const MAKE = [
  ...Object.keys(SPEC).map((k) => () => {
    const D = SPEC[k],
      g = bake(FISHES[k]()),
      m = finM(D.L, D.f, D.L * 0.2);
    for (let q = 0; q < (k == 'he' || k == 'trich' ? 2 : 1); q++) {
      const im = new T3.InstancedMesh(g, m, D.n);
      im.frustumCulled = false;
      im.visible = false;
      im.receiveShadow = true;
      seaG.add(im);
      schools.push({ k, D, im, x: 1e5, y: 0, z: 0, tx: 0, ty: 0, tz: 0, tw: 0, ry: 0, fr: 0, in: 0, wait: rnd(), off: Array.from({ length: D.n }, () => [rr(-1, 1), rr(-1, 1), rr(-1, 1), rnd() * 9, rr(0.5, 1.2), rr(0.75, 1.2)]) });
    }
  }),
  () => cast('rua', 2, () => turtle(0), { v: 0.9, d: [2.5, 20], sc: 1.15, hh: 0.8, r: 1.4 }),
  () => cast('duoi', 2, manta, { v: 1.7, d: [5, 40], sc: 1.25, hh: 1.2, r: 2 }),
  () => cast('heo', 3, dolphin, { v: 4.2, d: [4, 99], sc: 1.15, hh: 1, r: 1.6 }),
  () => cast('den', 2, angler, { v: 0.7, d: [26, 99], sc: 1.1, hh: 1.4, r: 1.2 }),
  () => cast('voi', 1, whale, { v: 2.2, d: [19, 99], sc: 1, hh: 4, r: 6, far: 1 }),
  () => cast('curua', 1, () => turtle(1), { v: 0.75, sc: 5, hh: 4, r: 7, home: [SPOTS.thanh.x + 6, SPOTS.thanh.z, 12], far: 1 }),
  () => {
    const g = jelly();
    jm = new T3.InstancedMesh(g, jellyM, 16);
    jm.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(48), 3);
    const c = C(0);
    for (let i = 0; i < 16; i++) {
      c.set(['#ffffff', '#b8d0ff', '#ffe0a0', '#c8ffe0', '#e0b0ff'][i % 5]).toArray(jm.instanceColor.array, i * 3);
      jl.push({ x: 1e5, y: 0, z: 0, ph: rnd() * 9, s: rr(0.7, 1.7), wait: rnd() * 2 });
    }
    jm.frustumCulled = false;
    jm.renderOrder = 3;
    seaG.add(jm);
  },
  () => {
    // bạch tuộc ở tàu đắm
    const a = SPOTS.tau.a;
    octo = octopus();
    const X = -4.6,
      Z = 1;
    octo.position.set(SPOTS.tau.x + X * cos(a) + Z * sin(a), 0, SPOTS.tau.z - X * sin(a) + Z * cos(a));
    octo.position.y = H(octo.position.x, octo.position.z) - 0.1;
    octo.rotation.y = a - 1.5;
    seaG.add(octo);
  },
  () => {
    for (const [dx, dz, a, s, c, c2] of [[-19, 6, -1.2, 1.15, '#7d8790', '#b5bcc0'], [-16.5, 9, -0.4, 0.95, '#8f7f6f', '#c8b8a4'], [-21, 2, -1.9, 1, '#6a7480', '#a8b0b6'], [-15, 13, 0.3, 0.6, '#f0ece4', '#ffffff'], [14, 16, 0.9, 1.1, '#7d8790', '#b5bcc0']]) {
      const m = seal(c, c2);
      let x = SPOTS.cavoi.x + dx,
        z = SPOTS.cavoi.z + dz;
      for (let i = 0; i < 40 && H(x, z) < WL + 0.35; i++) (x += (SPOTS.cavoi.x - x) * 0.05), (z += (SPOTS.cavoi.z - z) * 0.05);
      m.position.set(x, H(x, z) - 0.04, z);
      m.rotation.y = a;
      m.scale.setScalar(s);
      seaG.add(m);
      seals.push({ k: 'cau', g: m, x, z, y: H(x, z), ph: rnd() * 9, r: 1.6 });
    }
  },
  () => {
    const q = serpent();
    TL.g = q.g;
    TL.head = q.head;
    TL.g.visible = false;
    seaG.add(TL.g);
  },
];

/** Bơi tới đích, đổi đích khi tới nơi. */
function cruise(o, dt, S) {
  o.tw -= dt;
  if (o.tw <= 0 || hypot(o.tx - o.x, o.tz - o.z) < 2.5) {
    let q;
    if (o.home) {
      const a = rnd() * 6.28,
        r = sqrt(rnd()) * o.home[2];
      q = [o.home[0] + cos(a) * r, o.home[1] + sin(a) * r, 0];
    } else q = spotIn(o.x, o.z, 12, o.far ? 60 : 30, o.d, 6) || [o.x + rr(-6, 6), o.z + rr(-6, 6)];
    [o.tx, o.tz] = q;
    const g = H(o.tx, o.tz) + o.hh;
    o.ty = o.k == 'den' ? g + rr(0, 2) : min(WL - o.hh * 0.7, lerp(g, WL - o.hh, o.k == 'curua' ? 0.8 : rr(0.15, 0.9)));
    o.tw = rr(8, 20);
  }
  const a0 = o.ry;
  o.ry = turnTo(o.ry, atan2(o.tx - o.x, o.tz - o.z), dt * (o.far ? 0.35 : 0.9));
  o.bank = lerp(o.bank || 0, clamp((o.ry - a0) / max(dt, 1e-3), -1, 1), min(1, dt * 2));
  const v = o.v * (1 + (o.hurry || 0));
  o.x += sin(o.ry) * v * dt;
  o.z += cos(o.ry) * v * dt;
  const dy = clamp(o.ty - o.y, -1, 1) * v * 0.45;
  o.y = max(o.y + dy * dt, H(o.x, o.z) + o.hh * 0.6);
  o.rx = lerp(o.rx, -dy / max(0.5, v), min(1, dt * 2));
}
/**
 * Mỗi khung hình. S: { x, y, z, t, dive (đang lặn), boat (đang trên thuyền), v (tốc độ), tl: 2 đã kết bạn, 1 hôm nay đã tặng ngọc }.
 * on: { splash(x, z, n), sound(tên), push(dx, dz), meet() }.
 */
export function stepSea(dt, S, on, all) {
  while (made < MAKE.length) {
    MAKE[made++]();
    if (!all) return;
  }
  seaG.visible = true;
  stepSchools(dt, S);
  for (const o of big) {
    const d = hypot(o.x - S.x, o.z - S.z),
      lim = o.far ? 190 : 85;
    if (d > lim && !(o.home && o.x < 9e4)) {
      o.g.visible = false;
      o.wait -= dt;
      if (o.wait > 0) continue;
      o.wait = 0.5 + rnd();
      if (o.home) {
        o.x = o.home[0];
        o.z = o.home[1];
        o.y = WL - o.hh - 1;
      } else {
        const q = spotIn(S.x, S.z, o.far ? 70 : 26, o.far ? 150 : 60, o.d, 5);
        if (!q) continue;
        [o.x, o.z] = q;
        o.y = lerp(H(o.x, o.z) + o.hh, WL - o.hh, 0.4);
      }
      o.tw = 0;
    }
    o.g.visible = d < lim;
    if (d > lim) continue;
    o.pet = max(0, o.pet - dt);
    if (o.k == 'heo') stepDolphin(o, dt, S, on);
    else cruise(o, dt, S);
    if (o.k == 'voi') {
      // lâu lâu nổi lên phun nước
      o.up = (o.up ?? 20) - dt;
      if (o.up < 0) {
        o.ty = WL - 1.1;
        o.tw = 12;
        if (o.y > WL - 1.7) {
          on.splash(o.x + sin(o.ry) * 3.6, o.z + cos(o.ry) * 3.6, 60, 8);
          if (d < 130) on.sound('whale');
          o.up = rr(35, 70);
          o.tw = 0;
        }
      }
    }
    if ((o.k == 'rua' || o.k == 'curua') && o.m.fl) {
      const w = S.t * (o.k == 'rua' ? 2 : 0.8) + o.ph;
      for (const p of o.m.fl) {
        p.rotation.z = p.userData.s * (sin(w) * 0.5 * p.userData.l + 0.08);
        p.rotation.y = p.userData.s * cos(w) * 0.3;
      }
    }
    o.g.position.set(o.x, o.y + (o.k == 'heo' ? 0 : sin(S.t * 0.8 + o.ph) * 0.1), o.z);
    o.g.rotation.set(o.rx, o.ry, -(o.bank || 0) * 0.5 + (o.pet > 0 ? sin(S.t * 5) * 0.25 : 0), 'YXZ');
    o.g.scale.setScalar(o.sc);
  }
  // sứa
  const A = jm.instanceMatrix.array;
  jl.forEach((o, i) => {
    if (hypot(o.x - S.x, o.z - S.z) > 48) {
      o.wait -= dt;
      o.sh = 0;
      if (o.wait < 0) {
        o.wait = 0.6 + rnd();
        const q = spotIn(S.x, S.z, 14, 40, [5, 70], 3);
        if (q) {
          [o.x, o.z] = q;
          o.y = lerp(H(o.x, o.z) + 2.4, WL - 1, rnd());
        }
      }
    }
    o.sh = min(1, (o.sh || 0) + dt);
    o.y = clamp(o.y + sin(S.t * 0.25 + o.ph) * dt * 0.3, H(o.x, o.z) + 2, WL - 0.8);
    o.x += sin(S.t * 0.1 + o.ph) * dt * 0.12;
    E.set(sin(S.t * 0.6 + o.ph) * 0.18, o.ph, cos(S.t * 0.5 + o.ph) * 0.18);
    S0.setScalar(o.x > 9e4 ? 0 : o.s * o.sh);
    MX.compose(P0.set(o.x, o.y, o.z), Q.setFromEuler(E), S0).toArray(A, i * 16);
  });
  jm.instanceMatrix.needsUpdate = true;
  for (const s of seals) {
    const h = s.g.userData.head,
      d = hypot(s.x - S.x, s.z - S.z);
    s.g.visible = d < 170;
    if (d > 170) continue;
    h.rotation.set(sin(S.t * 0.7 + s.ph) * 0.14, d < 12 ? clamp(Math.sin(atan2(S.x - s.x, S.z - s.z) - s.g.rotation.y), -0.8, 0.8) : sin(S.t * 0.4 + s.ph) * 0.4, 0);
    s.g.rotation.z = s.pet > 0 ? sin(S.t * 7) * 0.09 : 0;
    s.pet = max(0, (s.pet || 0) - dt);
  }
  stepTL(dt, S, on);
}
/** Cá heo: có thuyền chạy qua thì bơi kèm hai bên mũi, nhảy khỏi mặt nước. */
function stepDolphin(o, dt, S, on) {
  const dd = hypot(o.x - S.x, o.z - S.z),
    boat = S.boat && S.v > 2 && seaDepth(S.x, S.z) > 3;
  if (boat || (S.dive && dd < 40 && o.i == 0 && sin(S.t * 0.05) > 0)) {
    const s = [-1, 1, 0][o.i],
      r = boat ? 4.4 : 3.4;
    o.tx = S.x + sin(S.ry) * (boat ? 7 - o.i : 2) + cos(S.ry) * s * r;
    o.tz = S.z + cos(S.ry) * (boat ? 7 - o.i : 2) - sin(S.ry) * s * r;
    o.ty = boat ? WL - 1 : clamp(S.y + 0.6, H(o.x, o.z) + 1, WL - 1);
    o.tw = 1;
    o.hurry = clamp((hypot(o.tx - o.x, o.tz - o.z) - 1) * 0.2, 0, 3.2) + S.v / o.v - 1;
    o.hurry = max(-0.4, o.hurry);
  } else o.hurry = 0;
  cruise(o, dt, S);
  // nhảy: cung tròn trên mặt nước
  o.j = (o.j ?? rnd() * 6) - dt;
  if (o.j < 0 && o.y > WL - 2.6 && seaDepth(o.x, o.z) > 3) {
    const t = -o.j / 1.15;
    if (!o.jp) on.splash(o.x, o.z, 14, 2.4);
    o.jp = 1;
    o.y = WL - 1 + sin(min(1, t) * PI) * 2.7;
    o.rx = -cos(min(1, t) * PI) * 0.95;
    if (t >= 1) {
      on.splash(o.x, o.z, 22, 2.8);
      if (dd < 30) on.sound('splash');
      o.j = boat ? rr(1.2, 3.2) : rr(5, 13);
      o.jp = 0;
    }
  } else if (o.j < 1.5) o.ty = WL - 1;
}
function stepTL(dt, S, on) {
  const T = TL;
  if (!T.g) return;
  const d = hypot(T.x - S.x, T.z - S.z),
    inV = trenchD(S.x, S.z) < 36 && (S.dive || S.boat || S.swim),
    far = d > 190;
  T.cd -= dt;
  T.d3 = hypot(T.x - S.x, T.y - S.y, T.z - S.z);
  let tx, ty, tz, v;
  if (inV && (T.mode == 'duoi' || d < 85)) {
    // tới lượn vòng quanh người vào vực
    if (T.mode == 'tuan') {
      T.mode = 'duoi';
      T.near = 0;
      on.sound('roar');
      on.meet();
    }
    const a = S.t * (S.tl ? 0.3 : 0.42),
      r = S.tl ? 11 : 13;
    tx = S.x + cos(a) * r;
    tz = S.z + sin(a) * r;
    ty = S.dive ? clamp(S.y + 1 + sin(S.t * 0.5) * 2, H(T.x, T.z) + 3, WL - 1.5) : WL - 1.2 + sin(S.t * 0.8) * 1.4;
    v = T.d3 > 26 ? 11 : 5.4;
    T.near = T.d3 < 20 ? T.near + dt : 0;
    if (!S.tl && T.near > 3.4 && T.cd < 0) {
      // thổi luồng nước đẩy người lạ về phía bờ
      T.cd = 9;
      T.near = 0;
      T.blow = 1;
      on.sound('roar');
      on.push(-1, (S.z - T.z) * 0.02);
    }
  } else {
    T.mode = 'tuan';
    const [ax, az] = TRENCH[T.s];
    if (hypot(ax - T.x, az - T.z) < 10) {
      if (!TRENCH[T.s + T.dir]) T.dir *= -1;
      T.s += T.dir;
    }
    [tx, tz] = TRENCH[T.s];
    ty = min(-24, H(T.x, T.z) + 12);
    v = 3.4;
  }
  T.blow = max(0, (T.blow || 0) - dt * 0.5);
  const a0 = T.ry;
  T.ry = turnTo(T.ry, atan2(tx - T.x, tz - T.z), dt * 0.85);
  uB.value = lerp(uB.value, clamp((T.ry - a0) / max(dt, 1e-3), -1, 1), min(1, dt * 1.2));
  T.x += sin(T.ry) * v * dt;
  T.z += cos(T.ry) * v * dt;
  const dy = clamp(ty - T.y, -1, 1) * v * 0.4;
  T.y += dy * dt;
  T.rx = lerp(T.rx || 0, -dy / v, min(1, dt * 1.5));
  T.g.visible = !far;
  if (far) return;
  T.g.position.set(T.x, T.y, T.z);
  T.g.rotation.set(T.rx, T.ry, 0, 'YXZ');
  // đầu ngoái nhìn người
  const look = T.mode == 'duoi' && d < 30 ? clamp(Math.sin(atan2(S.x - T.x, S.z - T.z) - T.ry), -0.8, 0.8) : 0;
  T.head.rotation.y = lerp(T.head.rotation.y, look, min(1, dt * 2));
  T.head.rotation.x = lerp(T.head.rotation.x, S.boat && T.mode == 'duoi' ? -0.5 : 0, min(1, dt * 2)) + sin(S.t * 1.3) * 0.004;
}
/** Cách đường giữa vực bao xa. */
export function trenchD(x, z) {
  let b = 1e9;
  for (let i = 0; i < TRENCH.length - 1; i++) {
    const [ax, az] = TRENCH[i],
      [bx, bz] = TRENCH[i + 1],
      dx = bx - ax,
      dz = bz - az,
      t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    b = min(b, hypot(x - ax - dx * t, z - az - dz * t));
  }
  return b;
}
export const hideSea = () => (seaG.visible = false);
const NAMES = { rua: 'rùa biển', duoi: 'cá đuối', heo: 'cá heo', voi: 'cá voi', curua: 'Cụ Rùa', cau: 'hải cẩu', den: 'cá đèn' };
/** Con vật vuốt ve được gần nhất quanh người chơi: { k, n, o } hoặc null. */
export function seaFriend(x, y, z) {
  let b = null,
    bd = 1e9;
  for (const o of [...big, ...seals]) {
    if (!o.g.visible || !NAMES[o.k]) continue;
    const d = hypot(o.x - x, o.y - y, o.z - z) - o.r;
    if (d < 0.9 && d < bd) {
      bd = d;
      b = { k: o.k, n: NAMES[o.k], o };
    }
  }
  if (octo && hypot(octo.position.x - x, octo.position.y + 1 - y, octo.position.z - z) < 4.2) return { k: 'bach', n: 'bạch tuộc khổng lồ', o: { x: octo.position.x, y: octo.position.y + 2.5, z: octo.position.z } };
  if (TL.g && TL.g.visible && TL.d3 < 15) return { k: 'tl', n: 'Thuồng Luồng', o: TL };
  return b;
}
export const seaCount = () => ({ ca: schools.filter((s) => s.im.visible).length, lon: big.filter((o) => o.g.visible).map((o) => o.k), sua: jl.filter((o) => o.x < 9e4).length });
/** Cho kiểm thử: chỗ của từng con vật lớn. */
export const seaAll = () => [...big, ...seals].map((o) => ({ k: o.k, x: o.x, y: o.y, z: o.z, on: o.g.visible }));
