// Công trình và cảnh lạ ở vùng đất mới: hồ dung nham, thác nước, suối nước nóng, hải đăng, cầu tàu, tháp cổ, trống đồng,
// tượng đá, bộ xương khổng lồ, cửa các hầm mỏ. Mỗi chỗ chỉ dựng hình khi người chơi tới gần lần đầu (PLACES[].make),
// nên không làm chậm lúc tải. Chỗ đứng trên cao (sàn cầu tàu) ở DECKS, rương báu ở LOOT.
import { T3, PI, sin, cos, hypot, min, max, floor, abs, sqrt, atan2, clamp, lerp, sm, rng, V, C, CLS, part, bake, box, sph, cyl, cone, torus, rock, limbTube, leafBlade, warp, fbm3, blob } from './kit.js';
import { mk, vm, glow } from './materials.js';
import { H, WL, poolWater, lakeWater } from './terrain.js';
import { VOL, LAVA, FALLS, POOLS, MINES, SPOTS } from './lands.js';
import { plaque } from './village.js';
import { mineMouth } from './mines.js';
import { puffs, lavaM, fallM, uAmb } from './fx.js';
import { wreck, WRECKC, sunken, CITYC } from './seafloor.js';

const ST = CLS.stone,
  WD = CLS.wood,
  u = undefined;
export const placesG = new T3.Group();

/* ---------- dung nham, thác ---------- */
/** Dải dung nham (hoặc nước) chảy theo đường P, phủ lên mặt đất. */
function ribbon(P, w, lift, y = H) {
  const cv = new T3.CatmullRomCurve3(P.map((q) => V(q[0], 0, q[1]))),
    n = Math.ceil(cv.getLength()),
    m = 10,
    p = [],
    uv = [],
    e = [],
    I = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      c = cv.getPointAt(t),
      d = cv.getTangentAt(t),
      ww = w * (0.85 + 0.3 * fbm3(i * 0.12, 3, 1, 2) + 0.5 * sm(0.86, 0.97, t)) * min(1, 0.4 + t * 6);
    for (let j = 0; j <= m; j++) {
      const q = (j / m) * 2 - 1,
        x = c.x - d.z * q * ww,
        z = c.z + d.x * q * ww,
        end = sm(0.97, 1, t);
      p.push(x, y(x, z) + lift * (1 - Math.pow(abs(q), 3)) - 0.25 * Math.pow(abs(q), 4) - 0.3 * end, z);
      uv.push(q * ww, i);
      e.push(Math.pow(abs(q), 5) * 0.8 + end);
      if (i < n && j < m) {
        const k = i * (m + 1) + j;
        I.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
      }
    }
  }
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
  g.setAttribute('aE', new T3.Float32BufferAttribute(e, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/* ---------- hình các công trình (toạ độ cục bộ, mặt trước hướng +z) ---------- */
/** Rương báu; trả về nhóm có userData.lid để mở nắp. */
export function chestMesh(gold) {
  const g = new T3.Group(),
    w = gold ? '#7a2e22' : '#7c4a28',
    m = gold ? '#f6bd3a' : '#9a7a3a',
    b = [part(box(1.05, 0.48, 0.66, 0.04), w, [0, 0.24, 0], u, u, WD)],
    l = [part(new T3.CylinderGeometry(0.33, 0.33, 1.05, 22, 1, false, 0, PI).rotateZ(PI / 2), gold ? '#8f3a2a' : '#96592f', [0, 0, 0.33], u, [1, 0.8, 1], WD)];
  for (const x of [-0.4, 0, 0.4]) {
    b.push(part(box(0.08, 0.5, 0.69, 0.01), m, [x, 0.24, 0]));
    l.push(part(torus(0.33, 0.025, 6, 16, PI), m, [x, 0, 0.33], [0, PI / 2, 0], [1, 0.82, 1]));
  }
  l.push(part(box(0.16, 0.18, 0.05, 0.01), '#f6bd3a', [0, -0.02, 0.69]));
  const lid = mk(l);
  lid.position.set(0, 0.48, -0.33);
  g.add(mk(b), lid);
  g.userData.lid = lid;
  return g;
}
function lighthouse(g) {
  const L = [],
    G = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.283;
    L.push(part(rock(0.75, i % 5, 2), ['#8f8b86', '#a29d95', '#7d7a76'][i % 3], [cos(a) * 2.9, -0.1, sin(a) * 2.9], [i, i * 2, 0], [1, 0.8, 1], ST));
  }
  for (let i = 0; i < 7; i++) {
    const y = i * 1.85,
      r0 = lerp(2.15, 1.28, i / 7),
      r1 = lerp(2.15, 1.28, (i + 1) / 7);
    L.push(part(cyl(r1, r0, 1.85, 40), i % 2 ? '#c8412f' : '#f4efe4', [0, y + 0.92, 0], u, u, ST));
  }
  L.push(part(cyl(1.75, 1.5, 0.28, 32), '#e8e2d4', [0, 13.05, 0], u, u, ST), part(cyl(0.95, 0.95, 0.5, 24), '#f4efe4', [0, 13.4, 0], u, u, ST));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283;
    L.push(part(cyl(0.022, 0.022, 0.85, 6), '#3a4048', [cos(a) * 1.66, 13.6, sin(a) * 1.66]));
  }
  L.push(part(torus(1.66, 0.03, 8, 40), '#3a4048', [0, 14.02, 0], [PI / 2, 0, 0]));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283;
    L.push(part(cyl(0.035, 0.035, 1.5, 6), '#3a4048', [cos(a) * 0.82, 14.4, sin(a) * 0.82]));
  }
  L.push(part(cone(1.12, 0.95, 28), '#c8412f', [0, 15.6, 0], u, u, CLS.gloss), part(sph(0.16, 14, 10), '#f6bd3a', [0, 16.15, 0]), part(cyl(0.02, 0.02, 1, 5), '#3a4048', [0, 16.7, 0]));
  // cửa, cửa sổ, bậc
  L.push(part(box(1.0, 1.9, 0.2, 0.05), '#6e4527', [0, 1, 2.02], [-0.06, 0, 0], u, WD), part(box(1.3, 0.18, 0.34, 0.04), '#e8e2d4', [0, 2.05, 2.06], u, u, ST), part(sph(0.05, 8, 6), '#f6bd3a', [0.32, 1, 2.16]));
  for (let i = 0; i < 3; i++) L.push(part(box(1.5 - i * 0.12, 0.16, 0.42), '#b8b2a6', [0, 0.06 + (2 - i) * 0.14 - 0.14, 2.35 + i * 0.36], u, u, ST));
  for (const [a, y] of [[0.3, 5.2], [2.4, 7.2], [-1.7, 9], [0.5, 10.8]]) {
    const r = lerp(2.15, 1.28, y / 13);
    G.push(part(box(0.5, 0.75, 0.12, 0.03), '#ffd88a', [sin(a) * r, y, cos(a) * r], [0, a, 0]));
    L.push(part(box(0.68, 0.1, 0.22, 0.02), '#e8e2d4', [sin(a) * (r + 0.02), y - 0.44, cos(a) * (r + 0.02)], [0, a, 0], u, ST));
  }
  G.push(part(sph(0.42, 20, 14), '#fff1c0', [0, 14.4, 0]));
  g.add(mk(L), mk(G, glow, false));
  const beamM = new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T3.AdditiveBlending,
      side: T3.DoubleSide,
      uniforms: { uN: { value: 0 } },
      vertexShader: 'varying vec3 vN,vV;varying float vY;void main(){vY=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform float uN;varying vec3 vN,vV;varying float vY;void main(){float e=abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))));gl_FragColor=vec4(vec3(1.,.88,.6)*e*e*vY*vY*.5*uN,1.);}',
    }),
    b = new T3.Group();
  for (const s of [1, -1]) {
    const c = new T3.Mesh(new T3.CylinderGeometry(0.3, 6.5, 70, 24, 1, true).translate(0, -35, 0).rotateX(s * (PI / 2 - 0.05)), beamM);
    b.add(c);
  }
  b.position.y = 14.4;
  g.add(b);
  return (dt, t, night) => {
    b.rotation.y = t * 0.45;
    b.visible = night > 0.05;
    beamM.uniforms.uN.value = night;
  };
}
/** Cầu tàu: chạy dọc trục z từ 0 (bờ) tới -n, đầu ngoài rộng ra; by(x, z) là độ cao đáy so với mặt sàn. */
function pier(g, n, by) {
  const L = [],
    pk = ['#a98358', '#9a7549', '#b58f62'];
  for (let i = 0; i < n / 0.42; i++) L.push(part(box(2.7, 0.08, 0.38, 0.015), pk[i % 3], [0, -0.04, -i * 0.42 - 0.2], [0, (i % 5) * 0.006 - 0.012, 0], u, WD));
  for (let i = 0; i < 12; i++) L.push(part(box(8, 0.08, 0.38, 0.015), pk[(i + 1) % 3], [0, -0.04, -n - i * 0.42 - 0.2], u, u, WD));
  for (const s of [-1.1, 1.1]) L.push(part(box(0.16, 0.2, n + 0.3, 0.02), '#7c5a3a', [s, -0.18, -n / 2], u, u, WD));
  const post = (x, z, up = 0.75) => {
    const b = by(x, z) - 0.5;
    L.push(part(cyl(0.12, 0.14, up - b, 10), '#6e4f33', [x, (up + b) / 2, z], u, u, WD), part(torus(0.13, 0.025, 6, 12), '#d8c9a4', [x, up - 0.2, z], [PI / 2, 0, 0], u, CLS.straw));
  };
  for (let z = -2; z > -n; z -= 4.2) for (const s of [-1.35, 1.35]) post(s, z);
  for (const [x, z] of [[-3.8, -n - 0.4], [3.8, -n - 0.4], [-3.8, -n - 4.7], [3.8, -n - 4.7], [0, -n - 4.9]]) post(x, z);
  for (const s of [-1.35, 1.35])
    for (let z = -2; z > -n + 4; z -= 4.2) L.push(part(limbTube([[s, 0.58, z], [s, 0.34, z - 2.1], [s, 0.58, z - 4.2]], 0.022, 0.022, 8, 5), '#c9b58a', u, u, u, CLS.straw));
  // thùng cá, lưới, phao, đèn
  L.push(part(cyl(0.36, 0.32, 0.8, 16), '#96683e', [-3.2, 0.4, -n - 1], u, u, WD), part(torus(0.36, 0.02, 6, 20), '#5a5e62', [-3.2, 0.62, -n - 1], [PI / 2, 0, 0]), part(torus(0.35, 0.02, 6, 20), '#5a5e62', [-3.2, 0.2, -n - 1], [PI / 2, 0, 0]));
  L.push(part(box(0.9, 0.4, 0.6, 0.03), '#b08350', [-2.2, 0.2, -n - 0.8], [0, 0.2, 0], u, WD));
  for (let i = 0; i < 8; i++) L.push(part(sph(0.12, 10, 8), i % 2 ? '#8fb4c4' : '#b8c9cf', [-2.5 + (i % 4) * 0.2, 0.42, -n - 0.95 + floor(i / 4) * 0.24], [0, i, 0], [1.8, 0.6, 0.7]));
  for (let i = 0; i < 4; i++) L.push(part(torus(0.28, 0.075, 10, 22), i % 2 ? '#e8e2d4' : '#d8563c', [3.2, 0.1 + i * 0.13, -n - 1.2], [PI / 2, 0, i]));
  for (const x of [-3.8, 3.8]) L.push(part(cyl(0.05, 0.06, 2.2, 8), '#6e4f33', [x, 1.7, -n - 4.7], u, u, WD), part(box(0.5, 0.05, 0.05), '#6e4f33', [x - Math.sign(x) * 0.2, 2.75, -n - 4.7], u, u, WD));
  const G = [];
  for (const x of [-3.4, 3.4]) G.push(part(sph(0.2, 16, 12), x > 0 ? '#ff9a4a' : '#ffc45a', [x, 2.42, -n - 4.7], u, [1, 1.2, 1]));
  g.add(mk(L), mk(G, glow, false));
}
/** Tháp gạch đỏ nhiều tầng thu nhỏ dần. */
function tower(L, x, z, s, r) {
  const bk = ['#a5492f', '#b35a3a', '#98412b'],
    p = (a, b) => [x + a * s, b * s, z];
  let y = 0;
  const box2 = (w, h, c, yy, d = w) => L.push(part(box(w * s, h * s, d * s, 0.05 * s), c, [x, (yy + h / 2) * s, z], u, u, ST));
  box2(6.4, 0.7, '#8d8880', 0);
  box2(5.8, 0.4, '#a09a90', 0.7);
  y = 1.1;
  let w = 4.8;
  for (let k = 0; k < 4; k++) {
    const h = [4.2, 2.1, 1.5, 1.1][k];
    box2(w, h, bk[k % 3], y);
    // trụ ốp và cửa giả mỗi mặt
    for (let f = 0; f < 4; f++) {
      const a = (f * PI) / 2,
        c = cos(a),
        q = sin(a);
      for (const e of [-0.42, -0.15, 0.15, 0.42])
        L.push(part(box(0.34 * s, h * 0.94 * s, 0.22 * s, 0.03 * s), bk[(k + 1) % 3], [x + (c * e * w + q * (w / 2 + 0.08)) * s, (y + h / 2) * s, z + (-q * e * w + c * (w / 2 + 0.08)) * s], [0, a, 0], u, ST));
      L.push(part(box(w * 0.22 * s, h * 0.62 * s, 0.3 * s, 0.04 * s), '#d2a27a', [x + q * (w / 2 + 0.12) * s, (y + h * 0.36) * s, z + c * (w / 2 + 0.12) * s], [0, a, 0], u, ST));
      L.push(part(cone(w * 0.16 * s, h * 0.34 * s, 4), bk[k % 3], [x + q * (w / 2 + 0.12) * s, (y + h * 0.82) * s, z + c * (w / 2 + 0.12) * s], [0, a + PI / 4, 0], u, ST));
    }
    y += h;
    box2(w + 0.5, 0.22, '#c07a52', y);
    box2(w + 0.2, 0.2, bk[0], y + 0.22);
    y += 0.42;
    // tháp nhỏ ở bốn góc tầng
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.push(part(cone(0.34 * s, 1.1 * s, 4), bk[1], [x + a * (w / 2 - 0.2) * s, (y + 0.5) * s, z + b * (w / 2 - 0.2) * s], [0, PI / 4, 0], u, ST));
    w *= 0.74;
  }
  L.push(part(warp(sph(0.8 * s, 24, 16), (v) => (v.y = v.y * 1.5)), '#b35a3a', [x, (y + 0.7) * s, z], u, u, ST), part(cone(0.2 * s, 1.2 * s, 10), '#d2a27a', [x, (y + 2.2) * s, z], u, u, ST));
  // cửa tối phía trước
  L.push(part(box(1.1 * s, 2.5 * s, 0.4 * s, 0.1 * s), '#1d1412', [x, 2.35 * s, z + 2.5 * s]), part(box(1.7 * s, 0.35 * s, 0.7 * s, 0.05 * s), '#d2a27a', [x, 3.75 * s, z + 2.55 * s], u, u, ST));
  for (const e of [-0.72, 0.72]) L.push(part(cyl(0.16 * s, 0.2 * s, 2.6 * s, 8), '#c9a98a', p(e, 2.4).map((v, i) => (i == 2 ? z + 2.72 * s : v)), u, u, ST));
  // cỏ, rêu bám
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28,
      yy = [1.1, 5.8, 8.3, 10.2][floor(r() * 4)];
    L.push(part(leafBlade(0.5 * s, 0.1 * s, 0.4, 3), i % 2 ? '#7fa04a' : '#5f8a3a', [x + sin(a) * 2.2 * s * (1 - yy * 0.06), yy * s, z + cos(a) * 2.2 * s * (1 - yy * 0.06)], [-0.5, a, 0, 'YXZ'], u, CLS.leaf));
  }
}
/** Trống đồng lớn trên bệ đá, quanh là vòng cột đá. Mặt trống vẽ bằng canvas. */
function drumTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#6f7f4a';
  x.fillRect(0, 0, 512, 512);
  x.translate(256, 256);
  x.strokeStyle = x.fillStyle = '#d8c27a';
  for (const r of [60, 78, 84, 120, 126, 168, 174, 214, 220, 244]) {
    x.lineWidth = r % 4 ? 2 : 3;
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.stroke();
  }
  x.beginPath(); // ngôi sao giữa mặt trống
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 6.283,
      r = i % 2 ? 16 : 56;
    x.lineTo(cos(a) * r, sin(a) * r);
  }
  x.fill();
  for (let i = 0; i < 60; i++) {
    x.save();
    x.rotate((i / 60) * 6.283);
    x.fillRect(64, -2, 10, 4);
    x.beginPath();
    x.arc(230, 0, 5, 0, 7);
    x.stroke();
    x.restore();
  }
  // vòng chim bay
  for (let i = 0; i < 14; i++) {
    x.save();
    x.rotate((i / 14) * 6.283);
    x.translate(147, 0);
    x.rotate(PI / 2);
    x.beginPath();
    x.moveTo(-30, -2);
    x.lineTo(-12, -6);
    x.quadraticCurveTo(0, -20, 14, -14);
    x.quadraticCurveTo(6, -6, 12, -2);
    x.lineTo(34, 4);
    x.lineTo(12, 6);
    x.quadraticCurveTo(-2, 14, -14, 8);
    x.closePath();
    x.fill();
    x.restore();
  }
  for (let i = 0; i < 24; i++) {
    x.save();
    x.rotate((i / 24) * 6.283);
    x.translate(194, 0);
    x.beginPath();
    x.moveTo(-14, -14);
    x.lineTo(14, 0);
    x.lineTo(-14, 14);
    x.closePath();
    x.stroke();
    x.restore();
  }
  const t = new T3.CanvasTexture(c);
  t.colorSpace = T3.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function drumShrine(g, gy) {
  const L = [],
    r = rng(8),
    br = ['#6f7f4a', '#8a8a4e', '#5d6c40'];
  for (let k = 0; k < 3; k++) L.push(part(cyl(4.6 - k * 1.1, 4.9 - k * 1.1, 0.42, 40), ['#8d8f88', '#9da098', '#adb0a6'][k], [0, 0.1 + k * 0.4, 0], u, u, ST));
  // thân trống: phình trên, thắt giữa, loe dưới
  const pr = [[1.1, 0], [1.02, 0.1], [0.78, 0.42], [0.74, 0.72], [1.02, 0.92], [1.2, 1.12], [1.22, 1.3], [1.16, 1.38]];
  L.push(part(new T3.LatheGeometry(pr.map(([a, b]) => new T3.Vector2(a, b)), 48), br[0], [0, 1.1, 0], u, u, CLS.gloss));
  for (const [q, y] of [[0.79, 0.45], [1.03, 0.95], [1.23, 1.25], [1.08, 0.04]]) L.push(part(torus(q, 0.025, 6, 48), br[1], [0, 1.1 + y, 0], [PI / 2, 0, 0], u, CLS.gloss));
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.4;
    L.push(part(torus(0.18, 0.04, 8, 16), br[2], [cos(a) * 0.98, 1.1 + 0.82, sin(a) * 0.98], [0, -a, 0], u, CLS.gloss));
  }
  const face = new T3.Mesh(new T3.CircleGeometry(1.17, 48).rotateX(-PI / 2), new T3.MeshStandardMaterial({ map: drumTex(), metalness: 0.55, roughness: 0.42 }));
  face.position.y = 1.1 + 1.385;
  face.receiveShadow = true;
  // vòng cột đá có khắc, cột nghiêng cột gãy
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + 0.35,
      h = i % 4 == 3 ? 1.3 : 3.4 + r() * 1.4,
      x = cos(a) * 7.4,
      z = sin(a) * 7.4,
      y = gy(x, z);
    L.push(part(warp(box(0.95, h, 0.7, 0.1), (v) => ((v.x += fbm3(v.x, v.y, i, 2) * 0.2 - 0.1), (v.z += fbm3(v.z, v.y, i + 4, 2) * 0.2 - 0.1))), ['#8d8f88', '#7f827b', '#9a9d94'][i % 3], [x, y + h / 2 - 0.2, z], [(r() - 0.5) * 0.16, -a, (r() - 0.5) * 0.16], u, ST));
    for (let k = 0; k < 3; k++) L.push(part(torus(0.16, 0.03, 6, 14), '#5f7f5a', [x - cos(a) * 0.4, y + h * 0.3 + k * 0.6, z - sin(a) * 0.4], [0, -a + PI / 2, 0], u, ST));
    L.push(part(sph(0.4, 10, 6), '#6f9a4a', [x, y + h - 0.25, z], u, [1.3, 0.3, 1], CLS.leaf));
  }
  g.add(mk(L), face);
}
/** Tượng đá khổng lồ mỉm cười, phủ rêu, chìm nửa thân dưới đất. */
function idol(s, seed) {
  const L = [],
    r = rng(seed),
    sc = (a) => a.map((v) => v * s),
    S = ['#8b8f84', '#7c8076', '#9a9e92'];
  L.push(
    part(warp(box(2.5, 4.4, 2.3, 0.75), (v) => { const n = fbm3(v.x * 0.9 + seed, v.y * 0.9, v.z * 0.9, 3) - 0.45; v.x *= 1 + n * 0.22 - max(0, v.y) * 0.05; v.z *= 1 + n * 0.22; }), S[0], sc([0, 1.6, 0]), u, [s, s, s], ST),
    part(box(2.3, 0.42, 0.5, 0.15), S[1], sc([0, 2.75, 1.05]), u, [s, s, s], ST), // gờ mày
    part(warp(box(0.5, 1.25, 0.62, 0.16), (v) => (v.x *= 1 + max(0, -v.y) * 0.6)), S[2], sc([0, 2.12, 1.22]), u, [s, s, s], ST),
    part(limbTube([[-0.62, 1.32, 1.12], [-0.3, 1.12, 1.24], [0.3, 1.12, 1.24], [0.62, 1.32, 1.12]], 0.1, 0.1, 12, 8), '#565a50', u, u, [s, s, s], ST),
    part(limbTube([[-0.5, 1.02, 1.14], [0, 0.9, 1.2], [0.5, 1.02, 1.14]], 0.13, 0.13, 12, 8), S[2], u, u, [s, s, s], ST),
  );
  for (const e of [-1, 1]) L.push(part(sph(0.3, 16, 10), '#4c5048', sc([e * 0.62, 2.35, 1.06]), u, [s * 1.2, s * 0.55, s * 0.4], ST), part(box(0.36, 1.5, 0.7, 0.12), S[1], sc([e * 1.28, 2.0, 0]), u, [s, s, s], ST));
  for (let i = 0; i < 40; i++) {
    const a = r() * 6.28,
      q = r();
    L.push(part(sph(0.22, 9, 6), ['#6f9a4a', '#5c8640', '#86ad58'][i % 3], sc([cos(a) * 1.05 * q, 3.75 - q * 0.12, sin(a) * 0.95 * q]), u, [s * 1.4, s * 0.5, s * 1.3], CLS.leaf));
  }
  return L;
}
/** Bộ xương thú khổng lồ nằm nửa chìm trong cát, dài khoảng 17 m. */
function bones(y) {
  const L = [],
    B2 = ['#e9dfc8', '#dccfb2', '#f2ebd9'],
    P = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23,
      z = 6.5 - t * 15,
      x = sin(t * 3.4) * 1.6,
      h = 2.1 * Math.pow(max(0, sin(PI * min(1, t * 1.5 + 0.12))), 0.7) * (t < 0.6 ? 1 : 1 - sm(0.6, 1, t) * 0.8) + 0.12;
    P.push([x, y(x, z) + h, z]);
    const s = 0.36 * (1 - t * 0.7);
    L.push(part(sph(s, 12, 9), B2[i % 3], P[i], u, [1, 0.9, 0.8], ST), part(box(0.1, s * 2.2, 0.16, 0.03), B2[(i + 1) % 3], [P[i][0], P[i][1] + s * 1.1, z], [-0.4, 0, 0], u, ST));
    if (i > 3 && i < 15) {
      const w = 2.1 * sin((PI * (i - 2)) / 14) + 0.4;
      for (const e of [-1, 1]) L.push(part(limbTube([[P[i][0] + e * 0.2, P[i][1], z], [P[i][0] + e * w, P[i][1] - 0.3, z + 0.1], [P[i][0] + e * w * 1.05, P[i][1] * 0.4 + y(x, z) * 0.6, z + 0.25], [P[i][0] + e * w * 0.55, y(x, z) - 0.2, z + 0.4]], 0.13, 0.05, 12, 7), B2[i % 3], u, u, u, ST));
    }
  }
  // đầu lâu có sừng, hàm răng
  const hx = P[0][0],
    hz = 8.6,
    hy = y(hx, hz) + 0.9;
  L.push(
    part(blob([[[0, 0.1, -0.7], [0.85, 0.75, 0.9], B2[0]], [[0, -0.1, 0.7], [0.55, 0.45, 1.2], B2[0]], [[0, -0.12, 1.6], [0.42, 0.36, 0.6], B2[2]]], { k: 0.3, res: 34 }), null, [hx, hy, hz], [0.1, 0.2, 0.08], u, ST),
    part(box(0.9, 0.2, 2.2, 0.08), B2[1], [hx + 0.15, y(hx, hz) + 0.12, hz + 0.75], [0, 0.35, 0.1], u, ST),
  );
  for (const e of [-1, 1]) {
    L.push(part(sph(0.26, 14, 10), '#3a2c22', [hx + e * 0.62, hy + 0.22, hz - 0.25], u, [0.6, 1, 1]), part(limbTube([[hx + e * 0.5, hy + 0.6, hz - 0.9], [hx + e * 0.9, hy + 1.3, hz - 1.3], [hx + e * 1.15, hy + 2.3, hz - 0.8]], 0.2, 0.03, 12, 8), B2[1], u, u, u, ST));
    for (let i = 0; i < 7; i++) L.push(part(cone(0.07, 0.3, 6), '#fffaf0', [hx + e * (0.46 - i * 0.012), hy - 0.5, hz + 0.2 + i * 0.26], [PI, 0, 0]));
  }
  return L;
}
/** Xương cá voi dạt bờ: hàm dài và hàng xương sườn. */
function whaleBones(y) {
  const L = [],
    c = ['#efe8d8', '#e2d8c2'];
  for (let i = 0; i < 13; i++) {
    const z = 4 - i * 0.85,
      s = 0.3 * (1 - i * 0.05);
    L.push(part(sph(s, 10, 8), c[i % 2], [0, y(0, z) + 0.35 + 0.5 * max(0, 1 - i / 8), z], u, u, ST));
    if (i < 8) for (const e of [-1, 1]) L.push(part(limbTube([[0, y(0, z) + 0.8, z], [e * 1.5, y(0, z) + 2.1 - i * 0.12, z - 0.2], [e * 1.9, y(0, z) + 1, z - 0.5], [e * 1.7, y(0, z) - 0.3, z - 0.6]], 0.12, 0.06, 12, 7), c[i % 2], u, u, u, ST));
  }
  for (const e of [-1, 1]) L.push(part(limbTube([[e * 0.5, y(0, 5) + 0.4, 4.4], [e * 1.3, y(0, 6) + 0.5, 6.2], [e * 0.2, y(0, 9) + 0.2, 9]], 0.24, 0.1, 14, 8), c[0], u, u, u, ST));
  return L;
}
/** Trại thám hiểm ở vùng băng: lều, cờ, thùng gỗ, xe trượt. */
function camp() {
  const L = [],
    G = [];
  L.push(part(warp(new T3.SphereGeometry(1.7, 28, 14, 0, 7, 0, PI / 2), (v) => (v.y *= 0.95)), '#e0763c', [0, 0, 0], u, u, CLS.cloth), part(torus(1.7, 0.05, 6, 30), '#c25a28', [0, 0.04, 0], [PI / 2, 0, 0]));
  for (let i = 0; i < 3; i++) L.push(part(torus(1.71, 0.03, 6, 28, PI), '#f4e6c8', [0, 0, 0], [0, (i * PI) / 3, 0], [1, 0.95, 1]));
  L.push(part(sph(0.62, 16, 10), '#3a2a24', [0, 0.45, 1.36], u, [0.85, 1, 0.35]));
  L.push(part(cyl(0.035, 0.04, 3.2, 8), '#8a6a44', [2.6, 1.5, -0.6], u, u, WD), part(warp(box(1.3, 0.8, 0.03, 0.01), (v) => (v.z += sin(v.x * 4) * 0.08)), '#d8412f', [3.28, 2.6, -0.6], u, u, CLS.cloth), part(cyl(0.16, 0.16, 0.02, 12), '#f6bd3a', [3.25, 2.6, -0.52], [PI / 2, 0, 0]));
  for (const [x, z, a] of [[-2.4, 0.6, 0.3], [-2.5, -0.5, -0.2]]) L.push(part(box(0.8, 0.6, 0.7, 0.04), '#a5794a', [x, 0.3, z], [0, a, 0], u, WD), part(box(0.84, 0.08, 0.74, 0.02), '#7c5a3a', [x, 0.45, z], [0, a, 0], u, WD));
  for (const s of [-0.35, 0.35]) L.push(part(limbTube([[2 + s, 0.08, 3.4], [2 + s, 0.08, 1.8], [2 + s, 0.35, 1.2]], 0.045, 0.045, 10, 6), '#7c5a3a', u, u, u, WD));
  for (let i = 0; i < 5; i++) L.push(part(box(0.9, 0.05, 0.16, 0.01), '#a5794a', [2, 0.28, 1.8 + i * 0.32], u, u, WD));
  G.push(part(sph(0.13, 14, 10), '#ffcf70', [-1.2, 1.15, 1.7]));
  L.push(part(cyl(0.03, 0.03, 1.1, 6), '#5a4a3a', [-1.2, 0.5, 1.7], u, u, WD));
  return [L, G];
}

/* ---------- danh sách các chỗ ---------- */
/** Sàn đứng được ngoài trời: { x, z, hw, hd, y } hoặc hình tròn { x, z, r, y }. */
export const DECKS = [];
const PIER = SPOTS.cautau,
  DY = WL + 1.0;
{
  // cầu tàu chạy ra biển theo hướng +x: trục z cục bộ của hình là -x ngoài đời
  const n = PIER.n;
  DECKS.push({ x: PIER.x + n / 2, z: PIER.z, hw: n / 2 + 0.2, hd: 1.4, y: DY }, { x: PIER.x + n + 2.5, z: PIER.z, hw: 2.6, hd: 4, y: DY });
}
/** Độ cao mặt sàn ngoài trời ở (x, z), hoặc null. */
export function deckAt(x, z) {
  let y = null;
  for (const d of DECKS) if (d.r ? hypot(x - d.x, z - d.z) < d.r : abs(x - d.x) < d.hw && abs(z - d.z) < d.hd) y = max(y ?? -99, d.y);
  return y;
}
/** Rương báu ngoài trời, mỗi rương mở một lần (G.loot). wet: nằm dưới đáy biển. */
export const LOOT = [
  { id: 'thap', ...SPOTS.ruongthap, n: 'Rương trong tháp cổ', coin: 200, res: { hong: 2, tvang: 1 } },
  { id: 'trong', ...SPOTS.ruongtrong, n: 'Rương thờ trống đồng', coin: 250, res: { lam: 2, tbac: 2 } },
  { id: 'tuong', ...SPOTS.ruongtuong, n: 'Rương của tượng đá', coin: 250, res: { luc: 3 } },
  { id: 'xuong', ...SPOTS.ruongxuong, n: 'Túi da cạnh bộ xương', coin: 120, res: { kvang: 5 } },
  { id: 'bang', ...SPOTS.ruongbang, n: 'Thùng đồ trại băng', coin: 120, res: { tsat: 3, than: 10 } },
  { id: 'daodua', ...SPOTS.ruongdua, n: 'Rương hải tặc', coin: 300, res: { tvang: 2 } },
  { id: 'tau', x: SPOTS.tau.x + 4.6, z: SPOTS.tau.z - 4.4, a: 2.2, n: 'Rương trong tàu đắm', coin: 350, res: { hong: 2, tbac: 2 }, gold: 1, wet: 1 },
  { id: 'thanh', x: SPOTS.thanh.x, z: SPOTS.thanh.z - 2.2, up: 1.95, n: 'Rương của thành cổ', coin: 500, res: { kim: 1, ngoc: 3 }, gold: 1, wet: 1 },
  { id: 'vuc', x: 655, z: -66, a: 0.6, n: 'Rương đáy Vực Thẳm', coin: 600, res: { kim: 2, hac: 4 }, gold: 1, wet: 1 },
];
export const DRUM = SPOTS.trong;

const PLACES = [];
/** Thêm một cảnh: dựng bằng make(g) khi người chơi tới gần R mét. Gọi trước buildPlaces. */
export const addPlace = (x, z, R, make, o = {}) => PLACES.push({ x, z, R, make, g: null, on: false, ...o });
const add = addPlace;
export const gyOf = (p, a = 0) => {
  const c = cos(a),
    s = sin(a),
    y0 = H(p.x, p.z);
  return (X, Z) => H(p.x + X * c + Z * s, p.z - X * s + Z * c) - y0;
};

export function buildPlaces(scene, col) {
  scene.add(placesG);
  /* núi lửa: hồ dung nham trong miệng, các dòng chảy xuống sườn, khói và tàn lửa */
  add(VOL.x, VOL.z, 480, (g) => {
    const lake = new T3.CircleGeometry(VOL.rim + 3, 56).rotateX(-PI / 2),
      n = lake.attributes.position.count,
      p = lake.attributes.position,
      uv = lake.attributes.uv;
    for (let i = 0; i < n; i++) uv.setXY(i, p.getX(i) * 0.5, p.getZ(i) * 0.5);
    lake.setAttribute('aE', new T3.Float32BufferAttribute(new Float32Array(n), 1));
    const m = new T3.Mesh(lake, lavaM);
    m.position.set(VOL.x, VOL.lava, VOL.z);
    g.add(m);
    for (const P of LAVA) g.add(new T3.Mesh(ribbon(P, 3.1, 0.42), lavaM));
    const smoke = puffs({ n: 46, r: 13, v: [2.2, 5.5, 1], life: 26, s0: 9, s1: 46, c0: '#6a5a58', c1: '#a9a3a4', a: 0.42, sw: 9, seed: 5 }),
      ember = puffs({ n: 90, r: 18, v: [0.8, 6, 0.5], life: 6, s0: 0.5, s1: 0.16, c0: '#ff8a2a', c1: '#ff4a10', a: 1, add: 1, sw: 4, seed: 9 });
    smoke.position.set(VOL.x, VOL.lava + 3, VOL.z);
    ember.position.set(VOL.x, VOL.lava + 1, VOL.z);
    g.add(smoke, ember);
  }, { world: 1 });
  /* thác nước */
  add(FALLS.x, FALLS.z, 260, (g) => {
    const n = 26,
      m = 12,
      p = [],
      uv = [],
      I = [],
      z0 = FALLS.z - 15,
      top = H(FALLS.x, z0) + 0.2;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const t = i / n,
          q = j / m,
          x = FALLS.x + (q - 0.5) * FALLS.w * (0.8 + 0.35 * t),
          f = max(0, t - 0.16) / 0.84,
          z = z0 + t * 3.5 + f * 12.5,
          y = max(top - 0.4 * t - f * f * (top - WL - 0.1), min(top, H(x, z) + 0.3), WL + 0.05);
        p.push(x, y, z + sin(q * 9) * 0.15);
        uv.push(q, t);
        if (i < n && j < m) {
          const k = i * (m + 1) + j;
          I.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2);
        }
      }
    const ge = new T3.BufferGeometry();
    ge.setAttribute('position', new T3.Float32BufferAttribute(p, 3));
    ge.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
    ge.setIndex(I);
    ge.computeVertexNormals();
    const w = new T3.Mesh(ge, fallM);
    w.renderOrder = 3;
    g.add(w);
    const L = [];
    for (const e of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const x = FALLS.x + e * (4.9 + (i % 2) * 1.1),
          z = z0 + i * 3.6 - 1;
        L.push(part(rock(1.7 + (i % 3) * 0.4, i, 3), ['#6f746c', '#7d8279', '#5f645d'][i % 3], [x, H(x, z) + 0.4, z], [i, i * 2, 0], [1, 1.1, 1], ST), part(sph(1, 12, 8), '#5f8f45', [x, H(x, z) + 1.75, z], u, [1.2, 0.35, 1.1], CLS.leaf));
      }
    g.add(mk(L));
    const mist = puffs({ n: 40, r: 5.5, v: [0.2, 1.5, 1.4], life: 4, s0: 1.4, s1: 5.5, c0: '#eefaff', a: 0.3, sw: 1.5, seed: 4 });
    mist.position.set(FALLS.x, WL + 0.3, FALLS.z + 2);
    g.add(mist);
  }, { world: 1, snd: 'fall' });
  /* hồ, suối có mặt nước riêng */
  for (const P of POOLS)
    add(P.x, P.z, P.hot ? 170 : 420, (g) => {
      const w = poolWater(P);
      g.add(w);
      if (P.hot) {
        const L = [],
          st = puffs({ n: 16, r: P.r * 0.8, v: [0.25, 0.9, 0.1], life: 6, s0: 1, s1: 3.6, c0: '#f4fbff', a: 0.28, sw: 0.8, seed: P.r * 10 });
        st.position.set(P.x, P.ws + 0.1, P.z);
        g.add(st);
        for (let i = 0; i < P.r * 4; i++) {
          const a = (i / (P.r * 4)) * 6.283 + sin(i) * 0.1,
            q = P.r + 0.35 + sin(i * 2.7) * 0.35,
            x = P.x + cos(a) * q,
            z = P.z + sin(a) * q;
          L.push(part(rock(0.42 + (i % 3) * 0.14, i % 6, 2), ['#8d8076', '#6f6a66', '#a3917c'][i % 3], [x, max(H(x, z), P.ws - 0.2) + 0.05, z], [i, i * 2, 0], [1.2, 0.8, 1], ST));
        }
        g.add(mk(L));
      }
    }, { world: 1 });
  /* hải đăng */
  add(SPOTS.haidang.x, SPOTS.haidang.z, 520, (g) => lighthouse(g), { a: SPOTS.haidang.a, cols: [[0, 0, 2.5]] });
  /* cầu tàu */
  add(PIER.x, PIER.z, 240, (g) => {
    pier(g, PIER.n, (X, Z) => H(PIER.x - Z, PIER.z + X) - DY);
  }, { a: -PI / 2, y: DY, cols: [[-3.2, -PIER.n - 1, 0.4], [-2.2, -PIER.n - 0.8, 0.5], [3.2, -PIER.n - 1.2, 0.35]] });
  /* tháp cổ trong sa mạc */
  add(SPOTS.thap.x, SPOTS.thap.z, 300, (g) => {
    const L = [],
      r = rng(31);
    tower(L, 0, -2, 1, r);
    tower(L, -9.5, 1, 0.66, r);
    tower(L, 9.5, 1, 0.6, r);
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28,
        q = 5 + r() * 9,
        x = cos(a) * q,
        z = sin(a) * q + 3;
      L.push(part(box(0.5 + r() * 0.5, 0.3 + r() * 0.3, 0.35 + r() * 0.3, 0.04), ['#a5492f', '#b35a3a', '#c07a52'][i % 3], [x, 0.1, z], [r(), r() * 6, r()], u, ST));
    }
    for (let i = 0; i < 12; i++) L.push(part(box(2.4, 0.12, 1.1, 0.04), i % 2 ? '#b8a48a' : '#a8947a', [sin(i * 9) * 0.15, 0.03, 2.8 + i * 1.18], [0, sin(i * 5) * 0.05, 0], u, ST));
    for (const e of [-1, 1]) L.push(part(cyl(0.34, 0.42, 1.2, 10), '#a09a90', [e * 2.2, 0.6, 4.6], u, u, ST), ...idol(0.36, 5 + e).map((q) => ((q.p = [q.p[0] + e * 2.2, q.p[1] + 1.1, q.p[2] + 4.6]), q)));
    g.add(mk(L));
  }, { a: SPOTS.thap.a, cols: [[0, -2, 3], [0, -4, 2.6], [-9.5, 1, 2.1], [9.5, 1, 2], [-2.2, 4.6, 0.7], [2.2, 4.6, 0.7]] });
  /* trống đồng trên đỉnh Đảo Hải Âu */
  add(DRUM.x, DRUM.z, 260, (g) => drumShrine(g, gyOf(DRUM)), {
    cols: [[0, 0, 1.4], ...[...Array(9)].map((_, i) => [cos((i / 9) * 6.283 + 0.35) * 7.4, sin((i / 9) * 6.283 + 0.35) * 7.4, 0.6])],
    deck: [[4.7, 0.31], [3.6, 0.71], [2.5, 1.11]],
  });
  /* tượng đá ở Đảo Sương Mù */
  {
    const S = SPOTS.tuong,
      gy = gyOf(S),
      at = [[0, 0, 1.5, 0], [-7.5, 3.5, 1.05, 0.5], [7, 4.5, 1.15, -0.45], [-4.5, 11, 0.8, 0.9], [9, 12.5, 0.75, -1.1], [-11.5, 12, 0.95, 0.8]];
    add(S.x, S.z, 260, (g) => {
      for (const [x, z, s, a] of at) {
        const m = mk(idol(s, x + 20));
        m.position.set(x, gy(x, z) - 0.3 * s, z);
        m.rotation.y = a;
        m.rotation.z = sin(x * 3) * 0.07;
        g.add(m);
      }
      const f = puffs({ n: 60, r: 46, v: [0.7, 0.05, 0.3], life: 22, s0: 9, s1: 17, c0: '#dfe9ee', a: 0.2, sw: 3, seed: 12 });
      f.position.y = 2;
      g.add(f);
    }, { cols: at.map(([x, z, s]) => [x, z, 1.5 * s]) });
  }
  /* bộ xương trong sa mạc đỏ, xương cá voi trên Đảo Hải Cẩu */
  add(SPOTS.xuong.x, SPOTS.xuong.z, 200, (g) => g.add(mk(bones(gyOf(SPOTS.xuong)))), { cols: [[0, 8.8, 1.3], [0.4, 5, 0.6], [1.3, 2, 0.7], [1.6, -1, 0.7], [1, -4, 0.5]] });
  add(SPOTS.cavoi.x, SPOTS.cavoi.z, 160, (g) => g.add(mk(whaleBones(gyOf(SPOTS.cavoi)))), { cols: [[0, 3, 0.4], [0, 1, 0.4], [0, -2, 0.4]] });
  /* trại thám hiểm vùng băng */
  add(SPOTS.trai.x, SPOTS.trai.z, 160, (g) => {
    const [L, G] = camp();
    g.add(mk(L), mk(G, glow, false));
  }, { a: SPOTS.trai.a, cols: [[0, 0, 1.75], [-2.4, 0, 0.75], [2, 2.4, 0.6]] });
  /* cửa các hầm mỏ */
  for (const M of MINES) add(M.x, M.z, 240, (g) => mineMouth(g, M, gyOf(M, M.a)), { a: M.a, cols: M.cols });
  /* rương báu */
  add(SPOTS.tau.x, SPOTS.tau.z, 150, (g) => wreck(g), { a: SPOTS.tau.a, cols: WRECKC, wet: 1 });
  add(SPOTS.thanh.x, SPOTS.thanh.z, 150, (g) => sunken(g, gyOf(SPOTS.thanh)), { cols: CITYC, wet: 1 });
  for (const q of LOOT) {
    if (q.up) q.y = H(SPOTS.thanh.x, SPOTS.thanh.z) + q.up;
    add(q.x, q.z, 130, (g) => {
      const c = chestMesh(q.gold);
      g.add(c);
      q.o = c;
      return (dt) => {
        const k = q.open ? -1.9 : 0,
          l = c.userData.lid;
        l.rotation.x += (k - l.rotation.x) * (1 - Math.exp(-dt * 5));
      };
    }, { a: q.a || 0, cols: [[0, 0, 0.55]], yy: q.y });
  }
  // vật cản ghi ngay từ đầu, không đợi dựng hình
  for (const p of PLACES) {
    const a = p.a || 0;
    for (const [X, Z, r] of p.cols || []) col.push([p.x + X * cos(a) + Z * sin(a), p.z - X * sin(a) + Z * cos(a), r, p.wet]);
    for (const [r, y] of p.deck || []) DECKS.push({ x: p.x, z: p.z, r, y: H(p.x, p.z) + y });
  }
}
/** Gọi mỗi khung hình: hiện, ẩn, dựng dần (mỗi lần một chỗ) và chạy chuyển động. */
export function updatePlaces(dt, t, night, px, pz, all) {
  uAmb.value = lerp(1, 0.3, night);
  lavaM.uniforms.uT.value = t;
  fallM.uniforms.uT.value = t;
  fallM.uniforms.uAmb.value = lerp(1, 0.3, night);
  let made = 0;
  for (const p of PLACES) {
    const d = hypot(px - p.x, pz - p.z),
      on = d < p.R;
    if (on && !p.g && (all || !made)) {
      made = 1;
      p.g = new T3.Group();
      p.f = p.make(p.g);
      if (typeof p.f != 'function') p.f = null;
      if (!p.world) {
        p.g.position.set(p.x, p.y ?? p.yy ?? H(p.x, p.z), p.z);
        p.g.rotation.y = p.a || 0;
      }
      placesG.add(p.g);
    }
    if (!p.g) continue;
    if (p.g.visible != on) p.g.visible = on;
    if (on && p.f) p.f(dt, t, night, px, pz);
  }
}
