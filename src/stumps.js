// Đào gốc cây: mỗi nhát cuốc đất tơi ra thành ụ quanh gốc, gốc nhô dần lên lộ rễ; nhát cuối cả gốc
// bật khỏi đất, lật nghiêng để lộ bộ rễ bám đất, nằm một lúc rồi chìm. Ụ đất xẹp dần sau đó.
import { T3, sin, cos, abs, PI, min, max, hypot, lerp, sm, V, C, CLS, part, bake, limbTube, rock } from './kit.js';
import { vm } from './materials.js';
import { H } from './terrain.js';
import { stumpCopy, pits, grassRedo } from './flora.js';

const BARK = { broad: '#69402d', maple: '#4f3024', willow: '#4b3a2d', birch: '#8d7f6c', pine: '#6b4a33', spine: '#5f4634', palm: '#8a6a48', bamboo: '#9a8350' },
  FIBER = { palm: 1, bamboo: 1 }, // rễ chùm: nhiều sợi nhỏ, không có rễ cái
  DIRT = ['#4a2817', '#6b3a1f', '#7a4526'],
  ROOTS = new Map();

/** Bộ rễ theo toạ độ gốc của cây: rễ ngang xoè ra rồi cắm xuống, rễ cái ở giữa, đất còn bám ở kẽ rễ. */
function rootGeo(sp) {
  if (ROOTS.has(sp)) return ROOTS.get(sp);
  const c = BARK[sp] || BARK.broad,
    L = [],
    tube = (pts, r0, r1, seg, rad) => L.push(part(limbTube(pts, r0, r1, seg, rad), c, undefined, undefined, undefined, CLS.bark)),
    at = (a, r, y) => [cos(a) * r, y, sin(a) * r];
  if (FIBER[sp])
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        r = 0.3 + 0.35 * ((i * 37) % 10) * 0.1;
      tube([at(a, 0.1 + (i % 3) * 0.05, 0.06), at(a + 0.1, r * 0.75, -0.14), at(a + 0.3, r, -0.42 - (i % 4) * 0.08)], 0.04, 0.01, 6, 5);
    }
  else {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.35 * sin(i * 7),
        r = 0.78 + 0.22 * sin(i * 5 + 1);
      tube([at(a, 0.1, 0.1), at(a, 0.42 * r, -0.08), at(a + 0.15, 0.74 * r, -0.32), at(a + 0.32, 0.88 * r, -0.7)], 0.13, 0.022, 9, 7);
      // rễ con tách ra hai bên
      for (const s of [-1, 1]) tube([at(a + 0.05, 0.5 * r, -0.14), at(a + s * 0.4, 0.72 * r, -0.26), at(a + s * 0.62, 0.86 * r, -0.5)], 0.04, 0.01, 6, 5);
    }
    for (let i = 0; i < 3; i++) tube([at(i * 2.1, 0.04, 0.05), at(i * 2.1, 0.12, -0.4), at(i * 2.1 + 0.5, 0.28, -0.92)], 0.15, 0.028, 8, 7);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.12 + 0.05 * (i % 5);
    L.push(part(rock(0.15 + 0.03 * (i % 4), i, 1), DIRT[i % 3], at(a, r * 1.3, -0.14 - 0.07 * (i % 5)), [i, i * 2, 0], undefined, CLS.soil));
  }
  const g = bake(L);
  ROOTS.set(sp, g);
  return g;
}

/** Ụ đất tơi quanh (x, z), bám theo mặt đất: giữa trũng sẫm, vành cao lổn nhổn, mép ngoài chìm vào cỏ. k: đã đào mấy phần. */
function pitGeo(x, z, sc, k) {
  const A = 30,
    B = 10,
    R = sc * lerp(0.65, 0.98, k),
    h = lerp(0.07, 0.2, k),
    y0 = H(x, z),
    P = [],
    K = [],
    I = [],
    c = C('#3e2012'),
    c0 = c.clone(),
    c1 = C('#7a4526').clone();
  for (let j = 0; j <= B; j++)
    for (let i = 0; i <= A; i++) {
      const a = ((i % A) / A) * 2 * PI,
        n = 0.5 + 0.5 * sin(a * 5 + x * 3) * sin(a * 3 + z * 2 + j * 0.9),
        u = j / B,
        r = R * u * (1 + 0.1 * sin(a * 4 + z)),
        up = sm(0.35, 0.66, u) * (1 - sm(0.7, 1, u)),
        dx = cos(a) * r,
        dz = sin(a) * r;
      P.push(dx, H(x + dx, z + dz) - y0 + 0.045 + h * up * (0.65 + 0.6 * n) - 0.12 * sm(0.82, 1, u), dz);
      c.copy(c0).lerp(c1, sm(0.3, 0.75, u) * (0.55 + 0.45 * n));
      K.push(c.r, c.g, c.b);
      if (j < B && i < A) {
        const q = j * (A + 1) + i;
        I.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1);
      }
    }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T3.Float32BufferAttribute(K, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) if (!(hypot(N.getX(i), N.getY(i), N.getZ(i)) > 0.5)) N.setXYZ(i, 0, 1, 0); // tâm ụ: tam giác dẹt
  const b = bake([part(g, null, undefined, undefined, undefined, CLS.soil)]);
  g.dispose();
  return b;
}

const out = [], // gốc đã bật khỏi đất
  left = []; // ụ đất còn lại

/** Bản sao một gốc cây để đào. hit(k): đã đào k phần (0 tới 1); pop(a): bật gốc về hướng a; free(): bỏ dở, trả lại như cũ. */
export function digger(id, scene) {
  const c = stumpCopy(id);
  if (!c) return null;
  const { root, p } = c,
    ball = new T3.Mesh(rootGeo(p.k), vm),
    pit = new T3.Mesh(undefined, vm),
    hole = [p.x, p.z, 0];
  ball.scale.setScalar(p.sc);
  ball.rotation.y = p.ry;
  ball.castShadow = ball.receiveShadow = pit.receiveShadow = true;
  root.add(ball);
  pit.position.set(p.x, H(p.x, p.z), p.z);
  scene.add(root, pit);
  pits.push(hole);
  const D = {
    root,
    p,
    y0: p.y,
    hit(k) {
      pit.geometry.dispose();
      pit.geometry = pitGeo(p.x, p.z, p.sc, k);
      hole[2] = p.sc * lerp(0.65, 0.98, k) * 0.95;
      grassRedo();
      D.y0 = p.y + 0.2 * k * p.sc; // gốc nhô dần khỏi đất
      root.position.y = D.y0;
    },
    pop(a) {
      out.push({ D, a, ax: V(cos(a), 0, -sin(a)), q0: root.quaternion.clone(), t: 0, vy: 3.3, y: D.y0, th: 0, land: 0, dust: 0 });
      left.push({ pit, hole, t: 0, y0: pit.position.y });
    },
    free(keep) {
      root.removeFromParent();
      c.release();
      if (keep) return;
      drop(pit, hole);
    },
  };
  return D;
}
function drop(pit, hole) {
  pit.removeFromParent();
  pit.geometry.dispose();
  pits.splice(pits.indexOf(hole), 1);
  grassRedo();
}
const dq = new T3.Quaternion(),
  LIE = 1.95; // góc lật khi nằm yên
/** puff(x, y, z, n): bụi đất; taken(x, z): chỗ đó vừa có luống, nhà... thì ụ đất xẹp ngay. */
export function stepStumps(dt, puff, taken) {
  for (let i = out.length - 1; i >= 0; i--) {
    const f = out[i],
      { root, p } = f.D,
      P = root.position;
    f.t += dt;
    if (!f.land) {
      // bật lên, vừa bay vừa lật ra xa người đào
      f.vy -= 9.8 * dt;
      f.y += f.vy * dt;
      P.x += sin(f.a) * 1.5 * dt;
      P.z += cos(f.a) * 1.5 * dt;
      f.th = min(LIE, f.th + (f.vy > 1.5 ? 1.6 : 3.4) * dt);
      const gy = H(P.x, P.z) + 0.5 * p.sc * sm(0, 1.2, f.th);
      if (f.y < gy && f.vy < 0) {
        f.y = gy;
        puff(P.x, gy - 0.3, P.z, f.vy < -1.5 ? 12 : 4);
        if (f.vy < -1.5) f.vy *= -0.28;
        else {
          f.land = 1;
          f.t = 0;
        }
      }
      P.y = f.y;
    } else {
      f.th = lerp(f.th, LIE, 1 - Math.exp(-dt * 7));
      const u = max(0, min(1, (f.t - 1.8) / 3));
      P.y = f.y - 1.7 * p.sc * u * u;
      f.dust -= dt;
      if (u > 0 && u < 0.85 && f.dust < 0) {
        f.dust = 0.35;
        puff(P.x, H(P.x, P.z) + 0.05, P.z, 3);
      }
      if (u >= 1) {
        f.D.free(1);
        out.splice(i, 1);
        continue;
      }
    }
    root.quaternion.copy(f.q0).premultiply(dq.setFromAxisAngle(f.ax, f.th));
  }
  for (let i = left.length - 1; i >= 0; i--) {
    const f = left[i];
    f.t += dt;
    if (f.t < 45.5 && taken(f.hole[0], f.hole[1], f.hole[2])) f.t = 45.5;
    // ụ đất ở lại một lúc rồi xẹp xuống, cỏ mọc kín lại
    const u = max(0, min(1, (f.t - 40) / 6));
    f.pit.position.y = f.y0 - 0.32 * u;
    if (u >= 1) {
      drop(f.pit, f.hole);
      left.splice(i, 1);
    }
  }
}
/** Dọn hết (mở bản lưu khác). */
export function clearStumps() {
  for (const f of out) f.D.free(1);
  for (const f of left) drop(f.pit, f.hole);
  out.length = left.length = 0;
}
export const stumpsOut = () => out.length;
