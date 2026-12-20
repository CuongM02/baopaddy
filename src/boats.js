// Thuyền thúng và thuyền buồm: hình, cách chạy trên sóng (stepBoat), vệt nước sau đuôi (wake),
// cùng các dáng người lúc chèo, lái, lặn, cưỡi Chim Lạc (dùng chung cho mình và bạn bè trong mates.js).
import { T3, PI, sin, cos, hypot, min, max, abs, atan2, clamp, lerp, sm, C, CLS, part, box, sph, cyl, cone, torus, limbTube, warp } from './kit.js';
import { mk, std, glow, MASKS, U } from './materials.js';
import { WL, swell } from './terrain.js';
import { HY } from './hair.js';

const u = undefined,
  WD = CLS.wood,
  SW = CLS.straw,
  { detail } = MASKS;

/** v tốc độ tối đa, acc tăng tốc, turn vòng cua, dr nước phải sâu từ đây, len nửa thân, r bề ngang, sy chỗ ngồi, sz lệch sau, cam lùi máy quay thêm. */
export const BOATS = {
  thung: { v: 4.8, acc: 2.4, turn: 2.2, dr: 0.45, len: 0.8, r: 0.9, sy: 0.3, sz: 0, cam: 1 },
  buom: { v: 12, acc: 1.5, turn: 0.95, dr: 1.0, len: 3.3, r: 1.3, sy: 0.86, sz: -2.05, cam: 6 },
};
const sailM = std({ vertexColors: true, roughness: 0.85, side: T3.DoubleSide }, { ...detail, v: detail.v + 'float sl=sm1(position);transformed.x+=sl*(.5+.12*sin(uT*1.6+position.y*.9));', vh: detail.vh + 'float sm1(vec3 p){return max(0.,sin(clamp(p.z*.32+.5,0.,1.)*3.1416))*sin(clamp((p.y-.6)/4.2,0.,1.)*3.1416);}' });

/** Hình thuyền, mũi hướng +z, y = 0 là mặt nước. */
export function boatMesh(k) {
  const g = new T3.Group(),
    L = [];
  if (k == 'thung') {
    const wall = (r0, r1, y0, y1, c) => part(new T3.LatheGeometry([0, 0.25, 0.5, 0.75, 1].map((t) => new T3.Vector2(lerp(r0, r1, sin(t * 1.5708)), lerp(y0, y1, 1 - cos(t * 1.5708)))), 40), c, u, u, u, SW);
    // thân thúng: vỏ ngoài quét dầu rái, lòng trong đan nan, vành cạp tre
    L.push(wall(0.12, 0.94, -0.28, 0.44, '#8a5a2c'));
    const inn = new T3.LatheGeometry([[0.9, 0.44], [0.86, 0.26], [0.74, 0.15], [0.02, 0.12]].map(([a, b]) => new T3.Vector2(a, b)), 40);
    L.push(part(inn, '#b98642', u, u, u, SW));
    L.push(part(torus(0.93, 0.05, 8, 48), '#c9984f', [0, 0.45, 0], [PI / 2, 0, 0], u, WD), part(torus(0.95, 0.028, 6, 48), '#a5683a', [0, 0.37, 0], [PI / 2, 0, 0], u, WD));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2;
      L.push(part(limbTube([[cos(a) * 0.3, -0.24, sin(a) * 0.3], [cos(a) * 0.72, -0.08, sin(a) * 0.72], [cos(a) * 0.93, 0.18, sin(a) * 0.93], [cos(a) * 0.955, 0.43, sin(a) * 0.955]], 0.018, 0.018, 8, 4), '#c08e49', u, u, u, SW), part(torus(0.055, 0.012, 4, 10), '#e9c987', [cos(a + 0.15) * 0.93, 0.45, sin(a + 0.15) * 0.93], [0, -a - 0.15 + PI / 2, 0]));
    }
    for (const x of [-0.3, 0.3]) L.push(part(limbTube([[x, 0.13, -0.68], [x, 0.17, 0], [x, 0.13, 0.68]], 0.03, 0.03, 8, 5), '#a5683a', u, u, u, WD));
    L.push(part(box(1.5, 0.05, 0.26, 0.02), '#b5763f', [0, 0.27, -0.2], u, u, WD), part(torus(0.12, 0.03, 6, 16), '#e0b075', [0.5, 0.17, 0.4], [PI / 2, 0, 0], u, CLS.cloth), part(torus(0.09, 0.03, 6, 16), '#d2a060', [0.5, 0.21, 0.4], [PI / 2, 0, 0], u, CLS.cloth));
    g.add(mk(L));
    // mái chèo, vung theo tay
    const p = new T3.Group();
    p.add(mk([part(cyl(0.022, 0.026, 1.5, 8), '#a5683a', [0, 0, 0], u, u, WD), part(warp(sph(0.15, 14, 8), (v) => { v.z *= 0.16; v.y *= 1.9; }), '#c98b50', [0, -0.86, 0], u, u, WD), part(cyl(0.03, 0.03, 0.2, 8).rotateZ(PI / 2), '#8a5530', [0, 0.75, 0], u, u, WD)]));
    p.position.set(0.5, 0.95, 0.42);
    g.add(p);
    g.userData.oar = p;
    return g;
  }
  // thuyền buồm: vỏ ván cong, mũi vẽ mắt thuyền, mui tre, hai cánh buồm nâu đỏ có gân tre
  const N = 22,
    R = 9,
    hull = (q, off) => {
      const P = [],
        I = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          w = (1.18 - off) * Math.pow(max(0, sin(PI * (0.07 + 0.88 * Math.pow(t, 0.9)))), 0.62) * (1 - 0.3 * Math.pow(t, 5)),
          top = 0.62 + 0.75 * Math.pow(max(0, t - 0.45) / 0.55, 2.2) + 0.42 * Math.pow(max(0, 0.35 - t) / 0.35, 2),
          bot = -0.5 + off + 0.85 * Math.pow(max(0, t - 0.6) / 0.4, 2) + 0.3 * Math.pow(max(0, 0.22 - t) / 0.22, 2);
        for (let j = 0; j <= R * 2; j++) {
          const a = (j / R - 1) * 1.5708;
          P.push(sin(a) * w * (0.72 + 0.28 * abs(sin(a))), lerp(bot, top, Math.pow(1 - cos(a), 0.85)), (t - 0.5) * 6.6 + Math.pow(max(0, t - 0.8) / 0.2, 2) * 0.35);
        }
      }
      for (let i = 0; i < N; i++)
        for (let j = 0; j < R * 2; j++) {
          const k2 = i * (R * 2 + 1) + j,
            m = k2 + R * 2 + 1;
          q ? I.push(k2, k2 + 1, m, k2 + 1, m + 1, m) : I.push(k2, m, k2 + 1, k2 + 1, m, m + 1);
        }
      const e = new T3.BufferGeometry();
      e.setAttribute('position', new T3.Float32BufferAttribute(P, 3));
      e.setIndex(I);
      e.computeVertexNormals();
      return e;
    };
  L.push(part(hull(1, 0), '#96592f', u, u, u, WD), part(hull(0, 0.07), '#b5763f', u, u, u, WD));
  const half = (z) => 1.14 * Math.pow(max(0, sin(PI * (0.07 + 0.88 * Math.pow(clamp(z / 6.6 + 0.5, 0, 1), 0.9)))), 0.62),
    rim = (z) => {
      const t = clamp(z / 6.6 + 0.5, 0, 1);
      return 0.62 + 0.75 * Math.pow(max(0, t - 0.45) / 0.55, 2.2) + 0.42 * Math.pow(max(0, 0.35 - t) / 0.35, 2);
    };
  for (const s of [-1, 1]) {
    const P = [],
      P2 = [],
      P3 = [];
    for (let i = 0; i <= 18; i++) {
      const z = -3.25 + (i / 18) * 6.45;
      P.push([s * half(z) * 1.01, rim(z) + 0.02, z]);
      P2.push([s * half(z) * 1.0, rim(z) - 0.24, z]);
      P3.push([s * half(z) * 0.985, 0.1 + 0.6 * Math.pow(max(0, z / 3.3), 3), z]);
    }
    L.push(part(limbTube(P, 0.075, 0.07, 26, 6), '#7c4a28', u, u, u, WD), part(limbTube(P2, 0.045, 0.04, 26, 5), '#3f86ad'), part(limbTube(P3, 0.03, 0.03, 26, 5), '#d2522e'));
    // mắt thuyền
    const ez = 2.62,
      ex = s * half(ez) * 1.0;
    L.push(part(sph(0.17, 16, 12), '#ffffff', [ex, 0.72, ez], [0, s * -0.5, 0], [0.35, 0.8, 1.25]), part(sph(0.095, 14, 10), '#1c1c22', [ex + s * 0.045, 0.72, ez + 0.02], [0, s * -0.5, 0], [0.35, 1, 1]), part(sph(0.03, 8, 6), '#ffffff', [ex + s * 0.075, 0.77, ez + 0.05]));
  }
  // sàn, khoang, mui tre cong
  for (let i = 0; i < 19; i++) {
    const z = -2.85 + i * 0.3;
    L.push(part(box(half(z) * 1.75, 0.05, 0.27, 0.012), i % 3 ? '#c98b50' : '#b97a45', [0, 0.4, z], u, u, WD));
  }
  for (let i = 0; i < 12; i++) L.push(part(new T3.TorusGeometry(0.84, 0.035, 5, 18, PI), i % 2 ? '#cfa35c' : '#b98642', [0, 0.52, -0.95 + i * 0.115], u, [1, 1.05, 1], SW));
  L.push(part(new T3.CylinderGeometry(0.83, 0.83, 1.36, 22, 1, true, -PI / 2, PI).rotateX(PI / 2).rotateZ(0), '#c9984f', [0, 0.52, -0.32], u, [1, 1.05, 1], SW));
  // cột buồm, dây, đèn, bánh lái
  L.push(part(cyl(0.06, 0.085, 5.6, 10), '#8a5530', [0, 3.1, 0.78], u, u, WD), part(cyl(0.045, 0.06, 3.6, 8), '#8a5530', [0, 2.45, 2.35], [0.12, 0, 0], u, WD), part(sph(0.08, 10, 8), '#f6bd3a', [0, 5.93, 0.78]));
  for (const [a, b] of [[[0, 5.7, 0.78], [0, 1.55, 3.42]], [[0, 5.7, 0.78], [0.95, 0.75, -1.4]], [[0, 5.7, 0.78], [-0.95, 0.75, -1.4]]]) L.push(part(limbTube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.08, (a[2] + b[2]) / 2], b], 0.012, 0.012, 6, 4), '#e9c987'));
  L.push(part(box(0.06, 1.15, 0.5, 0.02), '#7c4a28', [0, 0.1, -3.42], u, u, WD), part(cyl(0.035, 0.045, 1.05, 8), '#8a5530', [0, 1.24, -2.95], [1.35, 0, 0], u, WD), part(cyl(0.03, 0.035, 1.1, 7), '#8a5530', [0.5, 1.5, -2.9], u, u, WD));
  for (let i = 0; i < 3; i++) L.push(part(torus(0.17 - i * 0.02, 0.035, 6, 18), '#e0b075', [0.35, 0.46 + i * 0.05, 1.5], [PI / 2, 0, 0], u, CLS.cloth));
  L.push(part(cyl(0.24, 0.2, 0.36, 14), '#8a5530', [-0.45, 0.6, 1.45], u, u, WD), part(box(0.46, 0.3, 0.34, 0.03), '#a5683a', [-0.42, 0.57, -1.25], u, u, WD));
  g.add(mk(L), mk([part(sph(0.13, 14, 12), '#ffb54a', [0.5, 1.95, -2.9], u, [1, 1.2, 1])], glow, false));
  // hai cánh buồm: xoay nhẹ theo gió
  const sail = (w, h, y, z, n) => {
    const s = new T3.Group(),
      P = new T3.PlaneGeometry(w, h, 14, 18).rotateY(-PI / 2),
      q = P.attributes.position,
      B = [];
    for (let i = 0; i < q.count; i++) {
      const t = q.getY(i) / h + 0.5,
        e = q.getZ(i) / w + 0.5;
      q.setZ(i, (e - 0.28) * w * lerp(1, 0.62, t * t));
      q.setY(i, t * h + (1 - e) * -0.0 + (e < 0.28 ? 0.1 : -0.05) * h * abs(e - 0.28) * 2);
    }
    P.computeVertexNormals();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        ww = w * lerp(1, 0.62, t * t);
      B.push(part(cyl(0.022, 0.022, ww, 6).rotateX(PI / 2), '#8a5530', [0.03, t * h, ww * 0.22], u, u, WD));
    }
    const m = mk([part(P, n % 2 ? '#b5482c' : '#c8603a', u, u, u, CLS.cloth), ...B], sailM);
    s.add(m);
    s.position.set(0, y, z);
    g.add(s);
    return s;
  };
  g.userData.sails = [sail(3, 3.7, 1.75, 0.74, 5), sail(1.9, 2.5, 1.5, 2.42, 4)];
  return g;
}

/** Chạy thuyền b = { k, x, z, a, v } một bước. (wx, wz) hướng muốn đi (độ dài 0..1), run: giăng hết buồm, solid(x, z, r) đẩy ra khỏi vật cản. */
export function stepBoat(b, dt, wx, wz, run, depAt, solid) {
  const D = BOATS[b.k],
    m = min(1, hypot(wx, wz));
  let df = 0;
  if (m > 0.05) {
    df = ((atan2(wx, wz) - b.a + PI) % (2 * PI)) - PI;
    if (df < -PI) df += 2 * PI;
    const r = D.turn * (0.45 + 0.55 * min(1, abs(b.v) / D.v)) * dt;
    b.a += clamp(df, -r, r);
    b.lean = lerp(b.lean || 0, clamp(df, -1, 1) * min(1, b.v / D.v), min(1, dt * 2));
  } else b.lean = lerp(b.lean || 0, 0, min(1, dt * 2));
  const want = m * D.v * (run ? 1.25 : 0.85) * max(0.12, cos(df));
  b.v += (want - b.v) * (1 - Math.exp(-dt * (want > b.v ? D.acc * 0.5 : 0.75)));
  let nx = b.x + sin(b.a) * b.v * dt + (b.px || 0) * dt,
    nz = b.z + cos(b.a) * b.v * dt + (b.pz || 0) * dt;
  b.px = (b.px || 0) * Math.exp(-dt * 0.8);
  b.pz = (b.pz || 0) * Math.exp(-dt * 0.8);
  // mũi, đuôi, hai mạn đều phải đủ nước; chạm cạn thì dừng và trôi ra chỗ sâu
  const ok = (x, z) => depAt(x, z) > D.dr;
  let gx = 0,
    gz = 0,
    hit = 0;
  for (const [f, s] of [[D.len, 0], [-D.len, 0], [D.len * 0.5, D.r], [D.len * 0.5, -D.r], [-D.len * 0.5, D.r], [-D.len * 0.5, -D.r]]) {
    const ox = sin(b.a) * f + cos(b.a) * s,
      oz = cos(b.a) * f - sin(b.a) * s;
    if (ok(nx + ox, nz + oz)) continue;
    hit++;
    gx -= ox;
    gz -= oz;
  }
  if (hit) {
    const l = hypot(gx, gz) || 1;
    b.v *= Math.exp(-dt * 7);
    nx = b.x + (gx / l) * dt * 1.6;
    nz = b.z + (gz / l) * dt * 1.6;
    if (hit > 4) nx = b.x, nz = b.z;
  }
  const [sx, sz] = solid(nx, nz, D.r);
  if (hypot(sx - nx, sz - nz) > 0.01) b.v *= Math.exp(-dt * 4);
  b.x = sx;
  b.z = sz;
  b.hit = hit;
}
/** Đặt hình thuyền g lên sóng; trả về độ cao mặt nước dưới thuyền. */
export function floatBoat(g, b, t, dt, wl = WL) {
  const D = BOATS[b.k],
    s = sin(b.a),
    c = cos(b.a),
    l = D.len * 0.8,
    f = swell(b.x + s * l, b.z + c * l, t),
    k = swell(b.x - s * l, b.z - c * l, t),
    p = swell(b.x + c * D.r, b.z - s * D.r, t),
    q = swell(b.x - c * D.r, b.z + s * D.r, t),
    y = wl + (f + k + p + q) / 4 + sin(t * 1.3 + b.x) * 0.02;
  g.position.set(b.x, y, b.z);
  g.rotation.set(-atan2(f - k, l * 2) - (b.k == 'buom' ? sm(2, 12, b.v) * 0.05 : 0) + sin(t * 0.9) * 0.012, b.a, atan2(p - q, D.r * 2) * 0.8 - (b.lean || 0) * 0.16 + sin(t * 1.1 + 1) * 0.02, 'YXZ');
  const S = g.userData.sails;
  if (S) for (const [i, o] of S.entries()) o.rotation.y = -0.32 - (b.lean || 0) * 0.35 + sin(t * 0.7 + i) * 0.05;
  return y;
}

/* ---------- vệt bọt sau thuyền ---------- */
const WN = 46;
let wm = null,
  wi = 0,
  wl0 = 0;
export function wakeMesh() {
  const q = new T3.PlaneGeometry(1, 1).rotateX(-PI / 2),
    g = new T3.InstancedBufferGeometry();
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  g.setAttribute('aW', new T3.InstancedBufferAttribute(new Float32Array(WN * 4).fill(-99), 4));
  g.setAttribute('aR', new T3.InstancedBufferAttribute(new Float32Array(WN * 2), 2));
  g.instanceCount = WN;
  wm = new T3.Mesh(
    g,
    new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: U.t, uAmb: { value: 1 } },
      vertexShader: `attribute vec4 aW;attribute vec2 aR;uniform float uT;varying vec2 vU;varying float vA;void main(){float a=(uT-aW.w)/3.6;float s=aR.y*(1.+a*2.6);float c=cos(aR.x),n=sin(aR.x);vec3 p=position*s;p=vec3(p.x*c+p.z*n,0.,p.z*c-p.x*n);vU=uv;vA=a<0.||a>1.?0.:(1.-a)*smoothstep(0.,.06,a);gl_Position=projectionMatrix*viewMatrix*vec4(aW.xyz+p,1.);}`,
      fragmentShader: `uniform float uAmb;varying vec2 vU;varying float vA;float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vU*2.-1.;float d=length(q);float n=ns(vU*6.+vA*2.)*.6+ns(vU*13.)*.4;float a=smoothstep(1.,.35,d+(n-.5)*.9)*vA*smoothstep(.36,.72,n+vA*.3)*.6;if(a<.01)discard;gl_FragColor=vec4(vec3(.85,.93,.93)*uAmb,a);}`,
    }),
  );
  wm.frustumCulled = false;
  wm.renderOrder = 3;
  return wm;
}
export function stepWake(b, t, night) {
  wm.material.uniforms.uAmb.value = lerp(1, 0.3, night);
  const D = b && BOATS[b.k];
  if (!b || abs(b.v) < 1 || t - wl0 < 0.42 / abs(b.v) + 0.04) return;
  wl0 = t;
  const A = wm.geometry.attributes.aW,
    R = wm.geometry.attributes.aR;
  for (const s of b.k == 'buom' ? [-1, 1, 0] : [0]) {
    const f = s ? D.len * 0.55 : -D.len,
      x = b.x + sin(b.a) * f + cos(b.a) * s * D.r * 0.95,
      z = b.z + cos(b.a) * f - sin(b.a) * s * D.r * 0.95;
    A.setXYZW(wi, x, WL + swell(x, z, t) + 0.05, z, t);
    R.setXY(wi, Math.random() * 6, (s ? 0.75 : 1.25) * (0.6 + min(1, b.v / 9) * 0.7) * (b.k == 'buom' ? 1.25 : 0.9));
    wi = (wi + 1) % WN;
  }
  A.needsUpdate = R.needsUpdate = true;
}

/* ---------- dáng người ---------- */
/** Ngồi thuyền: chèo thuyền thúng, đứng lái thuyền buồm. Chỉ đặt tay chân; chỗ ngồi do nơi gọi đặt. */
export function boatPose(hr, k, t, v, oar) {
  if (k == 'thung') {
    const w = t * (1.2 + min(v, 5) * 0.75),
      m = min(1, v / 1.2);
    hr.lL.rotation.set(-1.45, 0, -0.25);
    hr.lR.rotation.set(-1.45, 0, 0.25);
    hr.aL.rotation.set(-1.25 + sin(w) * 0.35 * m, 0, -0.5);
    hr.aR.rotation.set(-1.1 + sin(w) * 0.45 * m, 0, 0.15);
    hr.body.rotation.set(0.08 + sin(w) * 0.1 * m, sin(w) * 0.12 * m, 0);
    if (oar) oar.rotation.set(0.25 + sin(w) * 0.5 * m, 0, 0.35 + cos(w) * 0.16 * m);
  } else {
    hr.lL.rotation.set(0.05, 0, -0.1);
    hr.lR.rotation.set(-0.05, 0, 0.1);
    hr.aL.rotation.set(-0.5, 0, 0.1);
    hr.aR.rotation.set(0.55 + sin(t * 0.8) * 0.08, 0, 0.35);
    hr.body.rotation.set(0.03, 0, sin(t * 1.1) * 0.04);
  }
}
/** Lặn: người nằm ngang, tay quạt, chân đạp. pitch: ngẩng lên dương. */
export function divePose(hr, t, v, pitch = 0) {
  const m = min(1, v / 2.5),
    w = t * (1.6 + m * 1.6),
    s = sin(w);
  hr.root.rotation.order = 'YXZ';
  hr.root.rotation.x = lerp(0.25, 1.32, m) - pitch;
  hr.aL.rotation.set(-2.2 + s * 0.9 * m + sin(t) * 0.15, 0, -0.5 - 0.35 * cos(w));
  hr.aR.rotation.set(-2.2 + s * 0.9 * m + cos(t) * 0.15, 0, 0.5 + 0.35 * cos(w));
  hr.lL.rotation.set(sin(w * 2.4) * (0.2 + 0.35 * m), 0, 0);
  hr.lR.rotation.set(-sin(w * 2.4) * (0.2 + 0.35 * m), 0, 0);
  hr.body.rotation.set(0, 0, s * 0.06);
  hr.head.rotation.set(-0.55 * m, 0, 0);
}
/** Cưỡi Chim Lạc: ngồi dạng chân, hai tay ôm cổ chim. */
export function flyPose(hr, t) {
  hr.lL.rotation.set(-0.5, 0, -1.1);
  hr.lR.rotation.set(-0.5, 0, 1.1);
  hr.aL.rotation.set(-1.15, 0, 0.15);
  hr.aR.rotation.set(-1.15, 0, -0.15);
  hr.body.rotation.set(0.22, 0, sin(t * 1.6) * 0.03);
}
/** Mũ lặn: quả cầu kính và vành đồng, gắn vào đầu. */
export function helmet() {
  const g = new T3.Group(),
    glass = new T3.Mesh(new T3.SphereGeometry(0.78, 32, 22), new T3.MeshStandardMaterial({ color: '#cfeeff', transparent: true, opacity: 0.17, roughness: 0.04, envMapIntensity: 1.6, depthWrite: false }));
  glass.position.y = HY + 0.1;
  glass.renderOrder = 4;
  g.add(glass, mk([part(torus(0.44, 0.075, 10, 34), '#c8793a', [0, -0.1, 0], [PI / 2, 0, 0], u, CLS.gloss), part(torus(0.38, 0.05, 8, 30), '#e0a060', [0, 0, 0], [PI / 2, 0, 0], u, CLS.gloss), part(sph(0.1, 12, 10), '#fff0b0', [0, 0.02, 0.47]), part(cyl(0.12, 0.09, 0.1, 14).rotateX(PI / 2), '#a35a28', [0, 0.02, 0.42], u, u, CLS.gloss)]));
  return g;
}
