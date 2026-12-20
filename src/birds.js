// Chim lớn: đại bàng lượn trên núi và sa mạc, sếu đầu đỏ đứng ở đầm hồ (lại gần thì bay lên), hồng hoàng trong Đại Ngàn,
// hải âu ngoài biển, và Chim Lạc khổng lồ bước ra từ mặt trống đồng (gọi bằng cách đánh trống, kết bạn rồi cưỡi bay được).
// Vỗ cánh tính trong shader theo |x|; aF là độ vỗ (0 là dang cánh lượn).
import { T3, PI, sin, cos, hypot, min, max, abs, atan2, sqrt, clamp, lerp, sm, CLS, part, bake, sph, cyl, cone, torus, blob, limbTube, leafBlade, warp } from './kit.js';
import { mk, std, MASKS } from './materials.js';
import { H, WL, biomeAt, seaDist, pondAt } from './terrain.js';
import { GIANTS } from './wilds.js';

const u = undefined,
  { detail } = MASKS,
  rnd = Math.random,
  rr = (a, b) => a + rnd() * (b - a);
export const birdsG = new T3.Group();

const flap = (w0, f, span) =>
  `float bx=max(0.,abs(position.x)-${w0.toFixed(2)}),bq=uT*${f.toFixed(2)}+aF.y;float bl=bx/${span.toFixed(2)};transformed.y+=aF.x*(sin(bq)*bx*.62+sin(bq-1.)*bx*bl*.5)+bx*bl*(.16-.1*aF.x);transformed.x-=sign(position.x)*aF.x*abs(sin(bq))*bx*.16;transformed.z+=aF.x*cos(bq)*bx*.05;`;
const birdM = (w0, f, span) => std({ vertexColors: true, roughness: 0.8, side: T3.DoubleSide }, { ...detail, vh: detail.vh + 'attribute vec2 aF;', v: detail.v + flap(w0, f, span) });

/** Một cánh dang ra phía x dương (s = 1) hoặc âm: xương cánh, lông phủ, lông sơ cấp xòe đầu cánh. */
function wing(L, s, o) {
  const { y = 0, z = 0.1, w = 0.1, span, ch, c, c2, tip = 6, sec = 8 } = o,
    ax = (t) => s * (w + t * (span - w)),
    zf = (t) => z + ch * (0.32 * sin(min(1, t * 1.5) * PI * 0.5) - 0.42 * t * t);
  L.push(part(warp(sph(0.5, 20, 8), (v) => { const t = v.x + 0.5; v.y *= 0.13 * (1 - 0.6 * t); v.z = v.z * 0.62 * (1 - 0.45 * t); }), c, [s * (w + span * 0.33), y, zf(0.35) - ch * 0.1], [0, s * 0.12, 0], [s * span * 0.78, ch, ch]));
  for (let i = 0; i < sec; i++) {
    const t = 0.04 + (i / sec) * 0.62,
      g = leafBlade(ch * (0.95 - 0.12 * t), ch * 0.4, 0.06, 4);
    g.rotateY(PI + s * 0.08);
    L.push(part(g, i % 2 ? c2 : c, [ax(t), y - 0.012 - (i % 2) * 0.004, zf(t) - ch * 0.12], u, u, CLS.plain));
  }
  for (let i = 0; i < tip; i++) {
    const t = i / (tip - 1),
      g = leafBlade(ch * (1.05 + 0.25 * sin(t * PI)), ch * 0.24, 0.05, 4);
    g.rotateY(s * lerp(PI - 0.12, PI / 2 + 0.1, t));
    L.push(part(g, c2, [ax(0.66 + t * 0.16), y - 0.016, zf(0.7) - ch * 0.04 + t * 0.06], u, u, CLS.plain));
  }
}
function tail(L, n, l, w, c, z, sp = 0.5, y = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * sp,
      g = leafBlade(l * (1 - abs(a) * 0.25), w, 0.05, 4);
    g.rotateY(PI + a);
    L.push(part(g, Array.isArray(c) ? c[i % c.length] : c, [0, y, z], u, u, CLS.plain));
  }
}
const eye = (x, y, z, r, c = '#f2b01e') => [-1, 1].flatMap((s) => [part(sph(r, 10, 8), c, [s * x, y, z]), part(sph(r * 0.62, 8, 6), '#14110c', [s * (x + r * 0.5), y, z + r * 0.25], u, u, CLS.gloss)]);
const GEO = {
  ung: () => {
    const L = [part(blob([[[0, 0, 0], [0.15, 0.14, 0.36], '#5a3a22'], [[0, 0.05, 0.36], [0.1, 0.1, 0.13], '#f4ead8'], [[0, -0.03, 0.1], [0.14, 0.12, 0.22], '#6f4a2c']], { k: 0.08, res: 28 }), null), part(limbTube([[0, 0.05, 0.46], [0, 0.04, 0.56], [0, -0.02, 0.585]], 0.034, 0.01, 6, 6), '#f2b01e'), ...eye(0.075, 0.085, 0.42, 0.02)];
    for (const s of [-1, 1]) wing(L, s, { span: 1.5, ch: 0.46, c: '#5a3a22', c2: '#3a2414', tip: 7 });
    tail(L, 7, 0.46, 0.14, ['#f4ead8', '#e8dcc4'], -0.28, 0.7);
    return L;
  },
  seu: () => {
    const L = [part(blob([[[0, 0, 0], [0.14, 0.14, 0.34], '#b8bcc0'], [[0, 0.04, 0.3], [0.07, 0.07, 0.12], '#b8bcc0']], { k: 0.08, res: 24 }), null), part(limbTube([[0, 0.05, 0.34], [0, 0.09, 0.62], [0, 0.07, 0.92]], 0.05, 0.034, 10, 7), '#c8ccd0'), part(sph(0.058, 12, 9), '#d8382a', [0, 0.085, 0.96], u, [1, 1, 1.25]), part(sph(0.04, 10, 8), '#b8c0a8', [0, 0.115, 0.98], u, [1, 0.6, 1.2]), part(cone(0.018, 0.24, 7), '#8a8a6a', [0, 0.07, 1.13], [PI / 2, 0, 0]), ...eye(0.045, 0.1, 1.0, 0.011, '#f2a01e')];
    for (const s of [-1, 1]) {
      wing(L, s, { span: 1.45, ch: 0.42, c: '#b8bcc0', c2: '#6a7076', tip: 6, w: 0.09 });
      L.push(part(limbTube([[s * 0.04, -0.06, -0.2], [s * 0.045, -0.05, -0.62], [s * 0.04, -0.07, -1.05]], 0.014, 0.01, 6, 5), '#c86a5a'));
    }
    tail(L, 5, 0.3, 0.12, '#7a8086', -0.26, 0.5);
    return L;
  },
  hoang: () => {
    const L = [part(blob([[[0, 0, 0], [0.14, 0.14, 0.32], '#16161a'], [[0, 0.05, 0.3], [0.08, 0.09, 0.14], '#f0c84a'], [[0, 0.07, 0.43], [0.085, 0.09, 0.1], '#16161a']], { k: 0.07, res: 26 }), null), part(limbTube([[0, 0.05, 0.48], [0, 0.05, 0.7], [0, -0.05, 0.86]], 0.06, 0.012, 10, 7), '#f2c230'), part(limbTube([[0, 0.14, 0.4], [0, 0.185, 0.56], [0, 0.16, 0.7]], 0.05, 0.03, 8, 7), '#f09a1e'), ...eye(0.062, 0.1, 0.46, 0.016, '#e03020')];
    for (const s of [-1, 1]) {
      wing(L, s, { span: 1.15, ch: 0.44, c: '#16161a', c2: '#2a2a30', tip: 6 });
      for (let i = 0; i < 5; i++) {
        const g = leafBlade(0.3, 0.2, 0.05, 4);
        g.rotateY(PI);
        L.push(part(g, '#f8f4e8', [s * (0.3 + i * 0.12), 0.01, 0.04], u, u, CLS.plain));
      }
    }
    tail(L, 5, 0.62, 0.16, '#f8f4e8', -0.24, 0.34);
    tail(L, 5, 0.46, 0.17, '#16161a', -0.22, 0.34, 0.006);
    return L;
  },
  hai: () => {
    const L = [part(blob([[[0, 0, 0], [0.085, 0.085, 0.22], '#fbfaf5'], [[0, 0.035, 0.22], [0.06, 0.062, 0.08], '#fbfaf5']], { k: 0.05, res: 22 }), null), part(cone(0.02, 0.1, 7), '#f2a01e', [0, 0.03, 0.335], [PI / 2 + 0.1, 0, 0]), ...eye(0.046, 0.05, 0.255, 0.01, '#2a2a2a')];
    for (const s of [-1, 1]) wing(L, s, { span: 0.8, ch: 0.2, c: '#dfe5ea', c2: '#aab4bd', tip: 4, w: 0.05, sec: 6 });
    tail(L, 5, 0.18, 0.08, '#fbfaf5', -0.17, 0.6);
    return L;
  },
};
/** Sếu đứng: cổ cao, cánh khép, chân dài. */
function crane() {
  const L = [part(blob([[[0, 0.95, 0], [0.15, 0.17, 0.32], '#b8bcc0'], [[0, 0.98, -0.2], [0.13, 0.14, 0.26], '#9aa0a6'], [[0, 1.08, 0.2], [0.08, 0.12, 0.1], '#b8bcc0']], { k: 0.1, res: 28 }), null)];
  tail(L, 6, 0.42, 0.13, '#5f656b', -0.28, 0.5, 0.96);
  for (const s of [-1, 1]) {
    L.push(part(limbTube([[s * 0.06, 0.84, 0.02], [s * 0.065, 0.46, -0.03], [s * 0.06, 0.02, 0.02]], 0.02, 0.013, 8, 6), '#c86a5a'), part(sph(0.024, 8, 6), '#b85a4a', [s * 0.065, 0.45, -0.03]));
    for (const a of [-0.5, 0, 0.5]) L.push(part(limbTube([[s * 0.06, 0.02, 0.02], [s * 0.06 + sin(a) * 0.1, 0.012, 0.02 + cos(a) * 0.12]], 0.01, 0.006, 3, 4), '#b85a4a'));
    const g = leafBlade(0.6, 0.2, 0.2, 5);
    g.rotateZ(s * 1.1);
    g.rotateY(PI);
    L.push(part(g, '#a8adb2', [s * 0.13, 1.04, 0.16], u, u, CLS.plain));
  }
  const g = new T3.Group(),
    neck = new T3.Group();
  g.add(mk(L));
  neck.position.set(0, 1.1, 0.24);
  neck.add(mk([part(limbTube([[0, -0.04, 0], [0, 0.22, 0.06], [0, 0.48, -0.02], [0, 0.66, 0.06]], 0.06, 0.035, 14, 8), '#c8ccd0'), part(sph(0.058, 12, 9), '#d8382a', [0, 0.69, 0.08], u, [1, 1, 1.25]), part(sph(0.042, 10, 8), '#b8c0a8', [0, 0.725, 0.09], u, [1, 0.6, 1.2]), part(cone(0.018, 0.22, 7), '#8a8a6a', [0, 0.68, 0.24], [PI / 2 + 0.12, 0, 0]), ...eye(0.045, 0.705, 0.115, 0.011, '#f2a01e')]));
  g.add(neck);
  g.userData.neck = neck;
  return g;
}
/* loài bay: n con, cao bao nhiêu trên đất, bán kính lượn, tốc độ, nhịp vỗ, có ở đâu */
const SP = {
  ung: { n: 4, y: [17, 34], r: [12, 26], v: 7.5, f: 5, w0: 0.1, span: 1.5, s: 1.35, glide: 0.8, at: (x, z) => [3, 4, 9, 11, 13, 10].includes(biomeAt(x, z)) && seaDist(x, z) < -30 },
  hoang: { n: 5, y: [25, 38], r: [10, 24], v: 6, f: 8, w0: 0.1, span: 1.15, s: 1.2, glide: 0.4, at: (x, z) => biomeAt(x, z) == 12 },
  hai: { n: 11, y: [4, 15], r: [7, 20], v: 6.5, f: 7.5, w0: 0.05, span: 0.8, s: 1.15, glide: 0.65, at: (x, z) => seaDist(x, z) > -24 },
  seu: { n: 5, y: [22, 30], r: [60, 80], v: 8, f: 4.6, w0: 0.09, span: 1.45, s: 1.3, glide: 0.35, flock: 1, at: (x, z) => [0, 6, 7, 5, 12, 14, 1, 8].includes(biomeAt(x, z)) && seaDist(x, z) < -20 },
};
const flocks = [],
  MX = new T3.Matrix4(),
  Q = new T3.Quaternion(),
  E = new T3.Euler(0, 0, 0, 'YXZ'),
  P0 = new T3.Vector3(),
  S0 = new T3.Vector3();
let made = 0;
const KEYS = Object.keys(SP);
/* sếu đứng thành nhóm ở bờ nước */
const CR = [];
export const cranes = () => CR.filter((c) => c.g.visible);
/** Bờ nước cạn gần (x, z). */
function shore(x, z) {
  for (let i = 0; i < 10; i++) {
    const a = rnd() * 6.283,
      r = rr(26, 52),
      X = x + cos(a) * r,
      Z = z + sin(a) * r,
      w = pondAt(X, Z) ?? WL,
      h = H(X, Z);
    if (h < w + 0.5 && h > w - 0.32 && seaDist(X, Z) < -14 && hypot(X, Z) > 46) return [X, Z];
  }
  return null;
}
const turnTo = (a, b, k) => {
  let d = (b - a + PI) % (2 * PI);
  if (d < 0) d += 2 * PI;
  return a + clamp(d - PI, -k, k);
};
/** S: { x, y, z, t, night, hide }. Chim ngủ lúc đêm khuya (trừ Chim Lạc). */
export function stepBirds(dt, S, on) {
  if (made < KEYS.length) {
    const k = KEYS[made++],
      D = SP[k],
      g = bake(GEO[k]()),
      im = new T3.InstancedMesh(g, birdM(D.w0, D.f, D.span), D.n),
      aF = new T3.InstancedBufferAttribute(new Float32Array(D.n * 2), 2);
    g.setAttribute('aF', aF);
    im.castShadow = true;
    im.frustumCulled = false;
    im.visible = false;
    birdsG.add(im);
    flocks.push({ k, D, im, aF, L: Array.from({ length: D.n }, () => ({ a: rnd() * 6.28, r: rr(...D.r), y: rr(...D.y), s: rnd() < 0.5 ? -1 : 1, ph: rnd() * 9, gl: 0, x: 0, z: 0, yy: 0 })), x: 1e5, z: 0, wait: rnd(), in: 0, ry: rnd() * 6 });
    return;
  }
  if (CR.length < 5) {
    const g = crane();
    g.visible = false;
    birdsG.add(g);
    CR.push({ g, x: 1e5, y: 0, z: 0, ry: 0, ph: rnd() * 9, w: 0, up: 0, tx: 0, tz: 0 });
    return;
  }
  const asleep = S.night > 0.75;
  for (const f of flocks) {
    const { D } = f,
      far = hypot(f.x - S.x, f.z - S.z) > (D.flock ? 170 : 78);
    f.wait -= dt;
    if (far || (asleep && f.in <= 0)) {
      f.in = 0;
      f.im.visible = false;
      if (f.wait > 0 || asleep) continue;
      f.wait = 0.8 + rnd();
      const a = rnd() * 6.283,
        r = D.flock ? 130 : rr(18, 48);
      let x = S.x + cos(a) * r,
        z = S.z + sin(a) * r;
      if (f.k == 'hoang' && GIANTS.length) {
        const q = GIANTS.reduce((m, p) => (hypot(p.x - x, p.z - z) < hypot(m.x - x, m.z - z) ? p : m));
        if (hypot(q.x - S.x, q.z - S.z) < 70) (x = q.x), (z = q.z);
      }
      if (!D.at(x, z)) continue;
      f.x = x;
      f.z = z;
      f.ry = atan2(S.x - x, S.z - z) + rr(-0.5, 0.5); // đàn sếu bay ngang qua trên đầu
      f.gy = H(x, z);
    }
    f.in = clamp(f.in + (asleep ? -dt : dt) * 0.5, 0, 1);
    f.im.visible = f.in > 0;
    if (D.flock) {
      f.x += sin(f.ry) * D.v * dt;
      f.z += cos(f.ry) * D.v * dt;
    }
    const A = f.im.instanceMatrix.array;
    f.L.forEach((b, i) => {
      let x, y, z, ry, bank;
      if (D.flock) {
        const k = i ? Math.ceil(i / 2) : 0,
          s = i % 2 ? 1 : -1;
        x = f.x - sin(f.ry) * k * 2.6 + cos(f.ry) * s * k * 2.2;
        z = f.z - cos(f.ry) * k * 2.6 - sin(f.ry) * s * k * 2.2;
        f.gy = lerp(f.gy, max(WL, H(f.x, f.z)), min(1, dt * 0.06));
        y = f.gy + 25 + sin(S.t * 0.5 + i) * 0.7;
        ry = f.ry;
        bank = 0;
      } else {
        b.a += (b.s * D.v * dt) / b.r;
        x = f.x + cos(b.a) * b.r;
        z = f.z + sin(b.a) * b.r;
        const g = max(WL, H(x, z));
        b.g = b.g == null || f.in < 0.05 ? g : lerp(b.g, g, min(1, dt * 0.7));
        y = max(b.g + b.y + sin(S.t * 0.35 + b.ph) * 3, g + 3.5);
        ry = atan2(-sin(b.a) * b.s, cos(b.a) * b.s);
        bank = b.s * 0.42;
      }
      // lúc vỗ lúc lượn
      const w = sin(S.t * 0.42 + b.ph * 3) > D.glide * 2 - 1 ? 1 : 0.06;
      b.gl = lerp(b.gl, w, min(1, dt * 2.5));
      f.aF.setXY(i, b.gl, b.ph);
      E.set(0, ry, bank);
      S0.setScalar(D.s * sm(0, 1, f.in));
      MX.compose(P0.set(x, y, z), Q.setFromEuler(E), S0).toArray(A, i * 16);
    });
    f.im.instanceMatrix.needsUpdate = true;
    f.aF.needsUpdate = true;
  }
  stepCranes(dt, S, asleep, on);
}
let cw = 0;
function stepCranes(dt, S, asleep, on) {
  cw -= dt;
  const c0 = CR[0];
  if (hypot(c0.x - S.x, c0.z - S.z) > 80 && cw < 0) {
    cw = 1.5;
    const q = shore(S.x, S.z);
    for (const c of CR) c.g.visible = false;
    if (q)
      CR.forEach((c, i) => {
        c.x = q[0] + cos(i * 1.3) * (i ? 2.2 : 0);
        c.z = q[1] + sin(i * 1.3) * (i ? 2.2 : 0);
        c.ry = rnd() * 6;
        c.up = 0;
        c.g.visible = true;
        c.w = rr(1, 4);
      });
  }
  for (const c of CR) {
    if (!c.g.visible) continue;
    const d = hypot(c.x - S.x, c.z - S.z),
      w = pondAt(c.x, c.z) ?? WL,
      n = c.g.userData.neck;
    if (!c.up && d < 4.6 && S.v > 2.6) {
      c.up = 1;
      c.ry = atan2(c.x - S.x, c.z - S.z) + rr(-0.6, 0.6);
      if (on && on.fly) on.fly(c.x, c.z);
    }
    if (c.up) {
      // giật mình: nhảy lùi ra xa vài mét, dang chân chạy
      c.up += dt;
      c.x += sin(c.ry) * 4.4 * dt;
      c.z += cos(c.ry) * 4.4 * dt;
      c.ph += dt * 12;
      if (c.up > 2.4) c.up = 0;
    } else {
      c.w -= dt;
      if (c.w < 0) {
        c.w = rr(3, 8);
        c.m = rnd() < 0.5 ? 'mo' : 'di';
        c.ry2 = c.ry + rr(-1, 1);
      }
      if (c.m == 'di') {
        const nx = c.x + sin(c.ry) * 0.35 * dt,
          nz = c.z + cos(c.ry) * 0.35 * dt,
          h = H(nx, nz) - w;
        c.ry = turnTo(c.ry, c.ry2, dt * 0.5);
        if (h > -0.4 && h < 0.8) (c.x = nx), (c.z = nz);
        else c.ry2 = c.ry + 2;
      }
    }
    const hop = c.up ? abs(sin(c.ph)) * 0.5 : 0;
    c.g.position.set(c.x, max(H(c.x, c.z), w - 0.4) + hop, c.z);
    c.g.rotation.y = c.ry;
    n.rotation.x = lerp(n.rotation.x, c.up ? 0.5 : c.m == 'mo' ? 1.9 + sin(S.t * 3 + c.ph) * 0.14 : sin(S.t * 0.7 + c.ph) * 0.12, min(1, dt * 3));
  }
}

/* ---------- Chim Lạc ---------- */
const lacV = `float bx=max(0.,abs(position.x)-.45);float bl=bx/4.8;float fo=aFu.z*step(position.z,2.);transformed.y+=aFu.x*(sin(aFu.y)*bx*.5+sin(aFu.y-.9)*bx*bl*.55)+bx*bl*.16;transformed.x-=sign(position.x)*aFu.x*abs(sin(aFu.y))*bx*.12;transformed.x-=sign(position.x)*bx*.78*fo;transformed.z-=bx*.6*fo;transformed.y+=bx*(.03-.1*bl)*fo+step(.01,bx)*.06*fo;float lt=max(0.,-position.z-1.2);transformed.y+=sin(uT*1.4-lt*.7)*lt*.07;transformed.x+=sin(uT*1.1-lt*.6)*lt*.05;`;
/** Hình Chim Lạc: mỏ dài, mào, đuôi dải, hoa văn trống đồng trên cánh. Đậu dưới đất thì cánh khép (fold). */
export function lacBird() {
  const F = { value: new T3.Vector3(0.5, 0, 0) }, // độ vỗ, pha, khép cánh
    B1 = '#2f8f86',
    B2 = '#1f6a6e',
    GO = '#e8b84a',
    G2 = '#c88a2a',
    L = [
      part(blob([[[0, 0, 0], [0.62, 0.56, 1.25], B1], [[0, -0.2, 0.2], [0.52, 0.42, 0.95], '#f0dca8'], [[0, 0.3, 1.15], [0.3, 0.34, 0.5], B1], [[0, 0.1, -1.1], [0.32, 0.26, 0.6], B2]], { k: 0.35, res: 42 }), null),
      part(limbTube([[0, 0.35, 1.2], [0, 0.95, 1.75], [0, 1.25, 2.15], [0, 1.35, 2.5]], 0.3, 0.2, 18, 12), B1),
      part(blob([[[0, 1.4, 2.65], [0.25, 0.24, 0.34], B1], [[0, 1.3, 2.75], [0.2, 0.15, 0.28], '#f0dca8']], { k: 0.12, res: 26 }), null),
      part(limbTube([[0, 1.38, 2.9], [0, 1.36, 3.5], [0, 1.22, 4.1]], 0.13, 0.02, 14, 9), GO, u, u, u, CLS.gloss),
      ...eye(0.2, 1.47, 2.78, 0.06, '#f6d860'),
    ];
  // mào dài uốn ra sau, vòng cổ, yên vải
  for (let i = 0; i < 5; i++) L.push(part(limbTube([[0, 1.58, 2.6 - i * 0.05], [0, 1.95 + i * 0.09, 2.3 - i * 0.16], [(i - 2) * 0.05, 2.05 + i * 0.12, 1.75 - i * 0.2], [(i - 2) * 0.08, 1.95 + i * 0.16, 1.3 - i * 0.24]], 0.055, 0.02, 14, 6), i % 2 ? GO : '#e2603a'), part(sph(0.075, 10, 8), GO, [(i - 2) * 0.08, 1.95 + i * 0.16, 1.28 - i * 0.24]));
  L.push(part(torus(0.31, 0.05, 8, 26), GO, [0, 0.6, 1.42], [0.75, 0, 0], u, CLS.gloss), part(warp(sph(0.6, 22, 12), (v) => { v.y = max(v.y, 0.02); }), '#c8402e', [0, 0.12, -0.1], u, [1.06, 0.84, 0.72], CLS.cloth), part(torus(0.5, 0.04, 7, 30), GO, [0, 0.42, -0.1], [PI / 2, 0, 0], [0.82, 0.62, 1]));
  for (const s of [-1, 1]) {
    wing(L, s, { span: 4.8, ch: 1.7, c: B1, c2: B2, tip: 9, sec: 13, w: 0.42, y: 0.22, z: 0.25 });
    // hoa văn vòng tròn và răng cưa như mặt trống
    for (let i = 0; i < 5; i++) {
      const x = s * (1 + i * 0.62),
        r = 0.2 - i * 0.02;
      L.push(part(torus(r, 0.026, 5, 20), GO, [x, 0.36 - i * 0.02, 0.5 - i * i * 0.035], [PI / 2, 0, 0], u, CLS.gloss), part(torus(r * 0.5, 0.022, 5, 14), GO, [x, 0.37 - i * 0.02, 0.5 - i * i * 0.035], [PI / 2, 0, 0], u, CLS.gloss));
    }
    for (let i = 0; i < 11; i++) {
      const g = leafBlade(1.05 - i * 0.02, 0.28, 0.05, 4);
      g.rotateY(PI + s * 0.08);
      L.push(part(g, i % 2 ? GO : '#f0dca8', [s * (0.62 + i * 0.27), 0.27, 0.32 - i * 0.02], u, u, CLS.plain));
    }
    // chân gập
    L.push(part(limbTube([[s * 0.25, -0.35, -0.2], [s * 0.28, -0.78, -0.05], [s * 0.27, -1.18, 0.05]], 0.08, 0.05, 10, 7), G2));
    for (const a of [-0.5, 0, 0.5]) L.push(part(limbTube([[s * 0.27, -1.18, 0.05], [s * 0.27 + sin(a) * 0.28, -1.24, 0.05 + cos(a) * 0.34]], 0.045, 0.02, 5, 5), G2));
  }
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.15,
      l = 3.4 - abs(i - 3) * 0.5,
      g = leafBlade(l, 0.42, 0.08, 10);
    g.rotateY(PI + a);
    L.push(part(g, i % 2 ? B2 : '#e2603a', [(i - 3) * 0.06, 0.1 - abs(i - 3) * 0.01, -1.35], u, u, CLS.plain), part(torus(0.15, 0.03, 5, 16), GO, [(i - 3) * 0.06 - sin(a) * (l - 0.35), 0.08, -1.35 - cos(a) * (l - 0.35)], [PI / 2, 0, 0], u, CLS.gloss));
  }
  const m = mk(L, std({ vertexColors: true, roughness: 0.6, side: T3.DoubleSide, envMapIntensity: 0.7 }, { ...detail, u: { aFu: F }, vh: detail.vh + 'uniform vec3 aFu;', v: detail.v + lacV, emis: 'totalEmissiveRadiance+=vColor.rgb*.07;' }));
  m.frustumCulled = false;
  const g = new T3.Group();
  g.add(m);
  g.userData.F = F.value;
  return g;
}
