// Đá bị đập: mỗi nhát thêm hoặc kéo dài vết nứt toả ra từ chỗ cuốc bổ vào; nhát cuối đá vỡ theo đúng
// các vết nứt thành mảnh (mặt vỡ có đá tươi màu nhạt), mảnh văng ra, lăn, rồi chìm dần vào đất.
import { T3, sin, cos, abs, max, min, sqrt, atan2, clamp, sm, V, CLS } from './kit.js';
import { vm } from './materials.js';
import { H } from './terrain.js';
import { soup, clipPlane } from './flora.js';

const UP = V(0, 1, 0),
  DARK = new T3.Color('#1c1916');

/** Mảng đỉnh cho vm: thêm tam giác (mỗi đỉnh [x,y,z]), quay mặt theo pháp tuyến nrm, màu theo từng đỉnh. */
function Buf() {
  const P = [],
    N = [],
    K = [],
    U = [],
    T = [],
    e1 = V(),
    e2 = V(),
    f = V(),
    tu = V(),
    tv = V();
  return {
    tri(a, b, c, na, nb, nc, ca, cb, cc) {
      e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      f.crossVectors(e1, e2);
      if (f.x * (na[0] + nb[0] + nc[0]) + f.y * (na[1] + nb[1] + nc[1]) + f.z * (na[2] + nb[2] + nc[2]) < 0) {
        [b, c] = [c, b];
        [nb, nc] = [nc, nb];
        [cb, cc] = [cc, cb];
      }
      // vân đá chiếu lên đúng mặt phẳng của tam giác, để mặt vỡ dựng đứng không bị kéo thành sọc
      f.normalize();
      tu.crossVectors(abs(f.y) < 0.9 ? UP : V(1, 0, 0), f).normalize();
      tv.crossVectors(f, tu);
      for (const [p, n, k] of [
        [a, na, ca],
        [b, nb, cb],
        [c, nc, cc],
      ]) {
        P.push(p[0], p[1], p[2]);
        N.push(n[0], n[1], n[2]);
        K.push(k.r, k.g, k.b);
        U.push((p[0] * tu.x + p[1] * tu.y + p[2] * tu.z) * 2, (p[0] * tv.x + p[1] * tv.y + p[2] * tv.z) * 2);
        T.push(CLS.stone);
      }
    },
    geo() {
      const g = new T3.BufferGeometry();
      for (const [k, A, s] of [
        ['position', P, 3],
        ['normal', N, 3],
        ['color', K, 3],
        ['aU', U, 2],
        ['aC', T, 1],
      ])
        g.setAttribute(k, new T3.Float32BufferAttribute(A, s));
      return g;
    },
    get n() {
      return P.length / 3;
    },
  };
}
const arr = (v) => [v.x, v.y, v.z];

/** Cắt hình theo mặt phẳng (giữ phía n·p ≥ w) rồi bịt mặt cắt bằng một đa giác đá tươi màu col. */
function slab(g, n, w, col) {
  const pts = [],
    c = clipPlane(g, n.x, n.y, n.z, w, pts);
  if (!c || pts.length < 3) return c;
  const u = V().crossVectors(abs(n.y) < 0.9 ? UP : V(1, 0, 0), n).normalize(),
    v = V().crossVectors(n, u),
    o = V();
  for (const p of pts) o.add(V(...p));
  o.multiplyScalar(1 / pts.length);
  const L = pts
      .map((p) => {
        const d = V(...p).sub(o);
        return [atan2(d.dot(v), d.dot(u)), p];
      })
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1]),
    B = Buf(),
    nn = [-n.x, -n.y, -n.z],
    oc = col.clone().multiplyScalar(0.82); // giữa mặt vỡ hơi sẫm hơn mép
  for (let i = 0; i < L.length; i++) B.tri(arr(o), L[i], L[(i + 1) % L.length], nn, nn, nn, oc, col, col);
  // gộp mặt cắt vào mảnh: thuộc tính nào mảnh có mà mặt cắt không có thì điền 0
  const cap = B.geo(),
    r = new T3.BufferGeometry();
  for (const k in c.attributes) {
    const a = c.attributes[k],
      b = cap.attributes[k],
      out = new Float32Array(a.array.length + B.n * a.itemSize);
    out.set(a.array);
    if (b && b.itemSize == a.itemSize) out.set(b.array, a.array.length);
    r.setAttribute(k, new T3.BufferAttribute(out, a.itemSize));
  }
  return r;
}

/**
 * Bản sao của một hòn đá (hình g, ma trận thế giới m) để khắc vết nứt rồi vỡ.
 * hit(dir, j, need): nhát thứ j theo hướng dir (thế giới, từ người tới đá); shatter(): vỡ thành mảnh bay ra.
 */
export function cracker(g, m) {
  const [s] = soup(g),
    P = s.attributes.position.array,
    Nn = s.attributes.normal.array,
    n = P.length / 3,
    root = new T3.Group(),
    inner = new T3.Group(),
    inv = m.clone().invert(),
    box = new T3.Box3().setFromBufferAttribute(s.attributes.position),
    c = box.getCenter(V()),
    size = box.getSize(V()).length() / 3.4, // gần bằng bán kính hòn đá
    cw = c.clone().applyMatrix4(m),
    rock = new T3.InstancedMesh(g, vm, 1),
    cracks = [],
    // màu trung bình của đá; mặt vỡ và vết dập là đá tươi sáng hơn
    base = (() => {
      const K = s.attributes.color.array,
        t = new T3.Color(0, 0, 0);
      for (let i = 0; i < K.length; i += 3) {
        t.r += K[i];
        t.g += K[i + 1];
        t.b += K[i + 2];
      }
      return t.multiplyScalar(3 / K.length);
    })(),
    fresh = base.clone().multiplyScalar(1.35),
    edge = base.clone().multiplyScalar(1.08);
  let crackMesh = null,
    e = null; // hướng từ tâm tới chỗ bổ, toạ độ của đá
  root.position.copy(cw);
  inner.position.copy(cw).negate();
  root.add(inner);
  for (const o of [rock]) {
    o.setMatrixAt(0, m);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    inner.add(o);
  }
  const R = {
    root,
    cw,
    size: size * m.getMaxScaleOnAxis(),
    hitW: cw.clone(),
    hit(dir, j, need) {
      if (!e) {
        // chỗ bổ: đỉnh nhô ra nhất về phía người đập, ở khoảng giữa thân đá
        // cuốc bổ chếch từ trên xuống: hướng về phía người đập, nghiêng lên một chút
        const d = dir.clone().negate().setY(0.45).transformDirection(inv),
          hy = (box.max.y - box.min.y) / 2;
        let best = -1e9,
          h = c.clone();
        for (let i = 0; i < n; i++) {
          const y = P[i * 3 + 1];
          if (y < c.y - hy * 0.2 || y > c.y + hy * 0.8) continue;
          // đỉnh nằm đúng hướng nhìn từ tâm (không phải hòn con nhô ra bên cạnh), ưu tiên mặt ngoài
          const dx = P[i * 3] - c.x,
            dy = y - c.y,
            dz = P[i * 3 + 2] - c.z,
            l = Math.hypot(dx, dy, dz) || 1,
            q = (dx * d.x + dy * d.y + dz * d.z) / l + (0.15 * l) / size;
          if (q > best) {
            best = q;
            h.set(P[i * 3], y, P[i * 3 + 2]);
          }
        }
        e = h.clone().sub(c).normalize();
        R.hitL = h.clone();
        R.hitW.copy(h).applyMatrix4(m);
        // các vết nứt đều đi qua chỗ bổ: một vết đứng, một vết ngang, một vết chéo
        const u1 = V().crossVectors(abs(e.y) < 0.95 ? UP : V(1, 0, 0), e).normalize(),
          u2 = V().crossVectors(e, u1),
          born = [1, 2, need >= 5 ? 4 : 3],
          th = [(Math.random() - 0.5) * 0.7, 1.55 + (Math.random() - 0.5) * 0.7, (Math.random() < 0.5 ? 1 : -1) * (0.7 + Math.random() * 0.3)];
        th.forEach((t, i) => {
          const nn = u1.clone().multiplyScalar(cos(t)).addScaledVector(u2, sin(t));
          cracks.push({ n: nn, t: V().crossVectors(nn, e).normalize(), b: born[i], ph: Math.random() * 6, F: (8 + Math.random() * 4) / size });
        });
      }
      // dựng lại các dải nứt: chạy theo giao của mặt đá với mặt lượn sóng quanh mặt phẳng nứt
      const B = Buf(),
        A = size * 0.05,
        W0 = size * (0.035 + 0.035 * (j / need)),
        pa = V(),
        pb = V(),
        q = V();
      for (const k of cracks) {
        if (j < k.b) continue;
        const ext = min(2.5, 0.25 + ((j - k.b + 1) * 2.2) / max(1, need - 1)),
          f = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          q.set(P[i * 3] - c.x, P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z);
          const t = q.dot(k.t);
          f[i] = q.dot(k.n) + A * (sin(k.F * t + k.ph) + 0.5 * sin(k.F * 2.7 * t + k.ph * 2) + 0.3 * sin(k.F * 6.1 * t + k.ph * 3));
        }
        for (let i = 0; i < n; i += 3) {
          const X = [];
          for (let a = 0; a < 3; a++) {
            const i0 = i + a,
              i1 = i + ((a + 1) % 3);
            if (f[i0] >= 0 == f[i1] >= 0) continue;
            const t = f[i0] / (f[i0] - f[i1]),
              p = [0, 1, 2].map((x) => P[i0 * 3 + x] + (P[i1 * 3 + x] - P[i0 * 3 + x]) * t),
              nr = V(...[0, 1, 2].map((x) => Nn[i0 * 3 + x] + (Nn[i1 * 3 + x] - Nn[i0 * 3 + x]) * t));
            if (nr.lengthSq() < 1e-12) nr.set(p[0] - c.x, p[1] - c.y, p[2] - c.z);
            nr.normalize();
            const ang = Math.acos(clamp(q.set(p[0] - c.x, p[1] - c.y, p[2] - c.z).normalize().dot(e), -1, 1));
            X.push({ p, nr, w: ang < ext ? W0 * sqrt(1 - ang / ext) : 0 });
          }
          if (X.length != 2 || (!X[0].w && !X[1].w)) continue;
          // một đoạn nứt: khe sẫm chiếm nửa giữa, hai mép nhạt dần về màu đá, nhô khỏi mặt đá một chút để khỏi chìm
          pa.set(...X[1].p).sub(V(...X[0].p));
          const side = V().crossVectors(pa, X[0].nr).normalize(),
            pts = X.map(({ p, nr, w }) => {
              const o = V(...p).addScaledVector(nr, size * 0.012);
              return [-0.5, -0.22, 0.22, 0.5].map((u) => arr(o.clone().addScaledVector(side, u * w))).concat([arr(nr)]);
            }),
            CL = [edge, DARK, DARK, edge],
            [P0, P1] = pts;
          for (let l = 0; l < 3; l++) {
            const r = l + 1;
            B.tri(P0[l], P0[r], P1[r], P0[4], P0[4], P1[4], CL[l], CL[r], CL[r]);
            B.tri(P0[l], P1[r], P1[l], P0[4], P1[4], P1[4], CL[l], CL[r], CL[l]);
          }
        }
      }
      // vết dập trắng ở chỗ cuốc bổ, to dần theo số nhát
      {
        const u1 = V().crossVectors(abs(e.y) < 0.95 ? UP : V(1, 0, 0), e).normalize(),
          u2 = V().crossVectors(e, u1),
          R0 = size * (0.05 + 0.06 * (j / need)),
          o = R.hitL.clone().addScaledVector(e, size * 0.02),
          ne = arr(e),
          ring = Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * 6.283,
              r = R0 * (0.55 + 0.45 * abs(sin(i * 2.7 + cracks[0].ph)));
            return arr(o.clone().addScaledVector(u1, cos(a) * r).addScaledVector(u2, sin(a) * r));
          });
        for (let i = 0; i < 10; i++) B.tri(arr(o), ring[i], ring[(i + 1) % 10], ne, ne, ne, fresh, edge, edge);
      }
      if (crackMesh) {
        inner.remove(crackMesh);
        crackMesh.geometry.dispose();
      }
      crackMesh = new T3.InstancedMesh(B.geo(), vm, 1);
      crackMesh.setMatrixAt(0, m);
      crackMesh.frustumCulled = false;
      crackMesh.receiveShadow = true;
      inner.add(crackMesh);
    },
    /** Vỡ theo các mặt phẳng nứt (và một mặt tách trước sau), trả về số mảnh. */
    shatter() {
      if (!e) R.hit(V(0, 0, 1), 1, 3);
      let parts = [s];
      const planes = cracks.map((k) => [k.n, k.n.dot(c)]);
      planes.push([e.clone(), e.dot(c) - size * 0.12]);
      for (const [nn, w] of planes) {
        const next = [];
        for (const g0 of parts)
          for (const [a, b] of [
            [nn, w],
            [nn.clone().negate(), -w],
          ]) {
            const q = slab(g0, a, b, fresh);
            if (q && q.attributes.position.count >= 12) next.push(q);
          }
        parts = next;
      }
      const sc = m.getMaxScaleOnAxis();
      for (const pg of parts) {
        const bb = new T3.Box3().setFromBufferAttribute(pg.attributes.position),
          pc = bb.getCenter(V()).applyMatrix4(m),
          r = (bb.getSize(V()).length() / 2) * sc,
          out = pc.clone().sub(cw).setY(0),
          o = new T3.Group(),
          im = new T3.InstancedMesh(pg, vm, 1),
          ax = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        if (out.lengthSq() < 1e-6) out.set(Math.random() - 0.5, 0, Math.random() - 0.5);
        out.normalize();
        im.setMatrixAt(0, m);
        im.castShadow = im.receiveShadow = true;
        im.frustumCulled = false;
        im.position.copy(pc).negate();
        o.position.copy(pc);
        o.add(im);
        root.parent.add(o);
        const sp = 0.7 + Math.random() * 1.1;
        shards.push({ o, im, v: out.multiplyScalar(sp).setY(1 + Math.random() * 1.4), ax, w: 2 + Math.random() * 4, r, t: 0, land: 0, y0: 0 });
      }
      return parts.length;
    },
    free() {
      root.removeFromParent();
      if (crackMesh) crackMesh.geometry.dispose();
    },
  };
  return R;
}

/* mảnh đá đang bay, nằm, chìm */
const shards = [],
  dq = new T3.Quaternion();
export function stepShards(dt) {
  for (let i = shards.length - 1; i >= 0; i--) {
    const f = shards[i],
      p = f.o.position;
    f.t += dt;
    if (!f.land) {
      f.v.y -= 9.8 * dt;
      p.addScaledVector(f.v, dt);
      dq.setFromAxisAngle(f.ax, f.w * dt);
      f.o.quaternion.premultiply(dq);
      // chạm đất: nảy nhẹ, chậm dần rồi nằm yên
      const gy = H(p.x, p.z) + f.r * 0.3;
      if (p.y < gy) {
        p.y = gy;
        if (f.v.y < -1.2) {
          f.v.y *= -0.3;
          f.v.x *= 0.55;
          f.v.z *= 0.55;
          f.w *= 0.5;
        } else {
          f.land = 1;
          f.t = 0;
          f.y0 = p.y;
        }
      }
    } else if (f.t > 1.2) {
      const u = min(1, (f.t - 1.2) / 2.6);
      p.y = f.y0 - (f.r * 2 + 0.3) * u * u;
      if (u >= 1) {
        f.o.removeFromParent();
        f.im.geometry.dispose();
        shards.splice(i, 1);
      }
    }
  }
}
export const shardCount = () => shards.length;
