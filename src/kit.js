// Bộ đồ nghề: toán, số ngẫu nhiên cố định, và cách ghép nhiều khối màu thành một mesh.
import * as T3 from 'three';
export { T3 };
export const $ = (s) => document.querySelector(s);
export const PI = Math.PI;
export const { sin, cos, hypot, min, max, floor, abs, atan2, sqrt, exp } = Math;
export const clamp = (v, a, b) => min(b, max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, v) => {
  v = clamp((v - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
export const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const R = rng(77);
export const rr = (a, b) => a + R() * (b - a);
export const V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z);
export const C = (h) => new T3.Color(h);
export const M4 = new T3.Matrix4(),
  Q = new T3.Quaternion(),
  E = new T3.Euler();

// Nhiễu 3D mượt, dùng cho đá, núi và thân cây.
const hash = (x, y, z) => {
  const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - floor(s);
};
export function noise3(x, y, z) {
  const i = floor(x),
    j = floor(y),
    k = floor(z),
    f = (t) => t * t * (3 - 2 * t),
    u = f(x - i),
    v = f(y - j),
    w = f(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v),
    w,
  );
}
export const fbm3 = (x, y, z, o = 4) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * noise3(x, y, z);
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    a *= 0.5;
  }
  return s;
};

// ---------- loại vật liệu: mỗi số là một lớp trong texture chi tiết (textures.js) ----------
export const CLS = { plain: 0, wood: 1, stone: 2, cloth: 3, straw: 4, bark: 5, soil: 6, leaf: 7, gloss: 8 };
const byColor = {};
const reg = (k, s) => s.split(' ').forEach((c) => (byColor['#' + c] = CLS[k]));
reg('wood', 'a5683a b5763f 96592f ad7040 7c4a28 8a5530 5e3820 6d4024 8f5f30 d89a5a c98b50 d6a060 6b4029 e0b075 b97a45');
reg('stone', '9a958c b4aea2 837f7a 8f8b86 a9a49b 7d7974 8d8880 a59f94 b5afa3 a39d92 c3bdb0 aaa59b 7d9a86 6f8f86 8ba58a');
reg('straw', 'c9984f c08e49 cfa25a b98642 c9964c b98441 d6a659 a97539 e7b84c d9b04a efd08c cfa35c b98a48');
reg('cloth', '2f5583 263d5e e2502e fff0d0 e9c987 d2522e');
reg('bark', '7b4a33 69402d 5f3b2c');
reg('soil', '7a4526 6b3a1f 4a2817 3e2012');
reg('leaf', '6bae49 89c657 5f9e3d 74b548 4f9a5c 7fae3f 99c650 4f8f4a 6bab55 86b843 3d5c36 4a6b3d 5c8a3a 5a8a4c 6f9a42');
reg('gloss', '23160f aebecb e5eef4 5fb0d6 3f86ad f6bd3a');
export const classOf = (c) => byColor[c] ?? 0;

// ---------- hình khối ----------
const tag = (g, k) => {
  g.userData.map = k;
  return g;
};
export const sph = (r, a = 24, b = 16) => new T3.SphereGeometry(r, a, b);
export const cyl = (a, b, h, n = 14) => tag(new T3.CylinderGeometry(a, b, h, n), 'round');
export const cone = (r, h, n = 14, s = 1, o = false) => tag(new T3.ConeGeometry(r, h, n, s, o), 'round');
export const cap = (r, h, a = 6, b = 16) => tag(new T3.CapsuleGeometry(r, h, a, b), 'round');
export const torus = (R_, r, a = 10, b = 32, arc = PI * 2) => new T3.TorusGeometry(R_, r, a, b, arc);

/** Hộp vát cạnh: cạnh bắt sáng nên trông như gỗ thật thay vì hộp giấy. */
export function box(x, y, z, bv = min(x, y, z) * 0.16) {
  const g = new T3.BoxGeometry(x, y, z, 3, 3, 3),
    p = g.attributes.position,
    n = g.attributes.normal,
    h = [x / 2, y / 2, z / 2],
    v = V(),
    w = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const o = v.toArray(),
      q = o.map((t, k) => (abs(t) > h[k] - 1e-4 ? t : Math.sign(t) * (h[k] - bv)));
    const inn = q.map((t, k) => clamp(t, -(h[k] - bv), h[k] - bv));
    w.set(q[0] - inn[0], q[1] - inn[1], q[2] - inn[2]).normalize();
    n.setXYZ(i, w.x, w.y, w.z);
    p.setXYZ(i, inn[0] + w.x * bv, inn[1] + w.y * bv, inn[2] + w.z * bv);
  }
  return g;
}
/** Làm méo một hình theo hàm f(v) rồi tính lại pháp tuyến. */
export function warp(g, f) {
  const p = g.attributes.position,
    v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v, i);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
export const rock = (r, seed = 0, d = 3) => {
  const g = new T3.IcosahedronGeometry(r, d),
    v = V(),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k =
      0.72 +
      0.5 * fbm3(v.x * 1.5 + seed, v.y * 1.5, v.z * 1.5 - seed) +
      0.1 * abs(noise3(v.x * 5 + seed, v.y * 5, v.z * 5) - 0.5);
    v.multiplyScalar(r * k);
    v.y = max(v.y, -r * 0.45);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return smooth(g);
};
/** Pháp tuyến mượt cho hình không có index. */
export function smooth(g) {
  const p = g.attributes.position,
    m = new Map(),
    a = V(),
    b = V(),
    c = V(),
    key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((t) => Math.round(t * 2e3)).join();
  const K = [];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    for (let j = 0; j < 3; j++) {
      const k = (K[i + j] = key(i + j));
      m.has(k) ? m.get(k).add(b) : m.set(k, b.clone());
    }
  }
  const N = new Float32Array(p.count * 3);
  K.forEach((k, i) => {
    const n = a.copy(m.get(k)).normalize();
    N[i * 3] = n.x;
    N[i * 3 + 1] = n.y;
    N[i * 3 + 2] = n.z;
  });
  g.setAttribute('normal', new T3.BufferAttribute(N, 3));
  return g;
}
/** Ống thon dần chạy theo đường cong: cành cây, sừng, đuôi. */
export function limbTube(pts, r0, r1, seg = 10, rad = 9) {
  const cv = new T3.CatmullRomCurve3(pts.map((p) => V(...p))),
    g = new T3.TubeGeometry(cv, seg, 1, rad),
    p = g.attributes.position,
    n = g.attributes.normal,
    u = new Float32Array(p.count * 2),
    len = cv.getLength();
  for (let i = 0; i < p.count; i++) {
    const k = floor(i / (rad + 1)),
      t = k / seg,
      c = cv.getPointAt(t),
      r = lerp(r0, r1, t);
    p.setXYZ(i, c.x + n.getX(i) * r, c.y + n.getY(i) * r, c.z + n.getZ(i) * r);
    u[i * 2] = t * len;
    u[i * 2 + 1] = ((i % (rad + 1)) / rad) * 6.28 * ((r0 + r1) / 2);
  }
  g.setAttribute('aU', new T3.BufferAttribute(u, 2));
  return g;
}
/** Phiến lá cong có gân giữa, hai mặt. */
export function leafBlade(L = 1, W = 0.4, droop = 0.35, seg = 6) {
  const P = [],
    I = [],
    U = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      w = W * Math.pow(max(0, sin(PI * Math.pow(t * 0.97 + 0.03, 0.72))), 0.8) * 0.5,
      y = t * 0.25 * L - droop * L * t * t;
    P.push(-w, y + w * 0.45, t * L, 0, y, t * L, w, y + w * 0.45, t * L);
    U.push(t * L, 0, t * L, W / 2, t * L, W);
    if (i < seg) {
      const a = i * 3;
      I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const n = P.length / 3,
    P2 = [...P],
    U2 = [...U, ...U],
    I2 = [...I];
  for (let i = 0; i < n; i++) P2.push(P[i * 3], P[i * 3 + 1] - 0.004, P[i * 3 + 2]);
  for (let i = 0; i < I.length; i += 3) I2.push(I[i] + n, I[i + 2] + n, I[i + 1] + n);
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(P2, 3));
  g.setAttribute('aU', new T3.Float32BufferAttribute(U2, 2));
  g.setIndex(I2);
  g.computeVertexNormals();
  return g;
}

/**
 * Nặn nhiều khối elip thành MỘT khối liền, không thấy đường ghép.
 * prims: [tâm, bán kính, màu, góc xoay x?]. k càng lớn chỗ nối càng mềm.
 */
export function blob(prims, { k = 0.08, res = 40, post } = {}) {
  const lo = [9, 9, 9],
    hi = [-9, -9, -9];
  const S = prims.map(([c, r, col, rx = 0]) => {
    const m = max(...r);
    for (let i = 0; i < 3; i++) {
      lo[i] = min(lo[i], c[i] - m - k);
      hi[i] = max(hi[i], c[i] + m + k);
    }
    return { c, r, col: C(col), s: sin(-rx), q: cos(-rx) };
  });
  const D = new Float32Array(S.length);
  const f = (x, y, z) => {
    let d = 1e3;
    for (let i = 0; i < S.length; i++) {
      const o = S[i],
        X = x - o.c[0],
        Y0 = y - o.c[1],
        Z0 = z - o.c[2],
        Y = Y0 * o.q - Z0 * o.s,
        Z = Y0 * o.s + Z0 * o.q;
      const a = sqrt((X / o.r[0]) ** 2 + (Y / o.r[1]) ** 2 + (Z / o.r[2]) ** 2),
        b = sqrt((X / o.r[0] ** 2) ** 2 + (Y / o.r[1] ** 2) ** 2 + (Z / o.r[2] ** 2) ** 2) || 1e-6;
      const e = (D[i] = (a * (a - 1)) / b),
        h = max(k - abs(d - e), 0) / k;
      d = min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
  const st = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / res,
    n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / st) + 2),
    [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz),
    id = (i, j, l) => i + nx * (j + ny * l),
    at = (i, o) => lo[o] + (i - 0.5) * st;
  for (let l = 0; l < nz; l++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, l)] = f(at(i, 0), at(j, 1), at(l, 2));
  const vi = new Int32Array(F.length).fill(-1),
    P = [],
    I = [];
  for (let l = 0; l < nz - 1; l++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let c = 0,
          x = 0,
          y = 0,
          z = 0;
        for (let a = 0; a < 8; a++)
          for (let o = 0; o < 3; o++) {
            if ((a >> o) & 1) continue;
            const b = a | (1 << o);
            const A = [a & 1, (a >> 1) & 1, a >> 2],
              B = [b & 1, (b >> 1) & 1, b >> 2],
              fa = F[id(i + A[0], j + A[1], l + A[2])],
              fb = F[id(i + B[0], j + B[1], l + B[2])];
            if (fa < 0 === fb < 0) continue;
            const t = fa / (fa - fb);
            x += lerp(A[0], B[0], t);
            y += lerp(A[1], B[1], t);
            z += lerp(A[2], B[2], t);
            c++;
          }
        if (c) {
          vi[id(i, j, l)] = P.length / 3;
          P.push(at(i + x / c, 0), at(j + y / c, 1), at(l + z / c, 2));
        }
      }
  for (let l = 1; l < nz - 1; l++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = F[id(i, j, l)] < 0;
        for (let o = 0; o < 3; o++) {
          const e = [0, 0, 0];
          e[o] = 1;
          if (s === F[id(i + e[0], j + e[1], l + e[2])] < 0) continue;
          const u = [0, 0, 0],
            w = [0, 0, 0];
          u[(o + 1) % 3] = 1;
          w[(o + 2) % 3] = 1;
          const a = vi[id(i, j, l)],
            b = vi[id(i - u[0], j - u[1], l - u[2])],
            c = vi[id(i - u[0] - w[0], j - u[1] - w[1], l - u[2] - w[2])],
            d = vi[id(i - w[0], j - w[1], l - w[2])];
          s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
        }
      }
  const N = [],
    K = [],
    col = C(0),
    e = st * 0.6,
    v = V();
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2];
    v.set(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize();
    N.push(v.x, v.y, v.z);
    f(x, y, z);
    let w = 0;
    col.setRGB(0, 0, 0);
    for (let q = 0; q < S.length; q++) {
      const t = exp(-max(D[q] + 0.02, 0) / (k * 0.3)) + 1e-6;
      w += t;
      col.r += S[q].col.r * t;
      col.g += S[q].col.g * t;
      col.b += S[q].col.b * t;
    }
    col.multiplyScalar(1 / w);
    post && post(col, x, y, z, v);
    K.push(col.r, col.g, col.b);
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T3.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  return g;
}

// ---------- ghép khối ----------
export const part = (g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], cls) => ({ g, c, p, r, s, cls });
/** Gộp các part thành một BufferGeometry: màu theo đỉnh, aU = toạ độ vân bề mặt, aC = loại vật liệu. */
export function bake(L) {
  let n = 0;
  const A = L.map((o) => {
    const s = o.s.length ? o.s : [o.s, o.s, o.s],
      g = o.g.index ? o.g.toNonIndexed() : o.g.clone(),
      p = g.attributes.position,
      c = p.count;
    let U = g.attributes.aU && g.attributes.aU.array;
    if (!U) {
      U = new Float32Array(c * 2);
      const nn = g.attributes.normal,
        ox = R() * 9,
        oy = R() * 9;
      g.computeBoundingBox();
      const d = g.boundingBox
          .getSize(V())
          .toArray()
          .map((t, i) => t * s[i]),
        ax = d.indexOf(max(...d)),
        gp = (i, a) => p.array[i * 3 + a] * s[a];
      if (o.g.userData.map === 'round') {
        const rad = max(d[0], d[2]) / 2;
        for (let i = 0; i < c; i += 3) {
          const t = [0, 1, 2].map((j) => atan2(p.getZ(i + j), p.getX(i + j)));
          if (max(...t) - min(...t) > PI) t.forEach((v, j) => v < 0 && (t[j] += 2 * PI));
          for (let j = 0; j < 3; j++) {
            const q = i + j,
              capEnd = abs(nn.getY(q)) > 0.95;
            U[q * 2] = (capEnd ? gp(q, 0) : gp(q, 1)) + ox;
            U[q * 2 + 1] = (capEnd ? gp(q, 2) : t[j] * rad) + oy;
          }
        }
      } else
        for (let i = 0; i < c; i++) {
          const m = [0, 1, 2].map((a) => abs(nn.array[i * 3 + a])),
            dn = m.indexOf(max(...m)),
            a = dn === ax ? (ax + 1) % 3 : ax,
            b = 3 - dn - a;
          U[i * 2] = gp(i, a) + ox;
          U[i * 2 + 1] = gp(i, b) + oy;
        }
    }
    g.applyMatrix4(M4.compose(V(...o.p), Q.setFromEuler(E.set(...o.r)), V(...s)));
    n += c;
    return { g, U, c };
  });
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    K = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    T = new Float32Array(n);
  let i = 0;
  A.forEach(({ g, U: u, c: cnt }, j) => {
    P.set(g.attributes.position.array, i * 3);
    N.set(g.attributes.normal.array, i * 3);
    U.set(u, i * 2);
    T.fill(L[j].cls ?? classOf(L[j].c), i, i + cnt);
    if (L[j].c) {
      const c = C(L[j].c);
      for (let k = i * 3; k < (i + cnt) * 3; k += 3) {
        K[k] = c.r;
        K[k + 1] = c.g;
        K[k + 2] = c.b;
      }
    } else K.set(g.attributes.color.array, i * 3);
    i += cnt;
  });
  const b = new T3.BufferGeometry();
  for (const [k, a, s] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', K, 3],
    ['aU', U, 2],
    ['aC', T, 1],
  ])
    b.setAttribute(k, new T3.BufferAttribute(a, s));
  return b;
}
export const grp = (...o) => {
  const g = new T3.Group();
  g.add(...o);
  return g;
};
