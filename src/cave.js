// Hang pha lê ở sườn Núi Tuyết. Cửa hang là ụ đá ngoài trời (buildMouth); lòng hang nằm sâu dưới đất ở độ cao CY, ngay dưới cửa hang,
// nên vẫn dùng chung toạ độ x, z với bản đồ và bạn chơi cùng trong hang thấy nhau. main.js lo việc ra vào (enterCave, leaveCave), ánh sáng, nút bấm.
// Lòng hang là một khối blob lật mặt vào trong; tường đi lại tính bằng đúng công thức của khối đó (field) nên không cần vật cản riêng.
// Toạ độ trong hang: gốc ở giữa sảnh chính, cửa ra ở z = DZ, y = 0 là nền. Đổi PRIMS thì xem lại chỗ đặt NODES.
import { T3, PI, sin, cos, hypot, abs, min, max, sqrt, C, lerp, sm, part, blob, cyl, sph, cone, box, torus, limbTube, CLS, rng, fbm3, rock, bake } from './kit.js';
import { mk, std, fur, MASKS } from './materials.js';
import { H } from './terrain.js';
import { plaque } from './village.js';
import { deer } from './characters.js';

export const MOUTH = { x: -14, z: -324, a: 0.24 }, // cửa hang ngoài trời, quay mặt về cuối đường mòn lên núi
  CY = -90, // độ cao nền hang
  DZ = 16;
// Lòng hang quay ngược với cửa (hướng CA), nằm dưới thung lũng phía trước: ăn sâu vào núi thì ra ngoài mép bản đồ
export const CA = MOUTH.a + PI,
  CC = { x: MOUTH.x - sin(CA) * DZ, z: MOUTH.z - cos(CA) * DZ }; // gốc toạ độ của hang
const ST = CLS.stone,
  u = undefined;

/* ---------- vật liệu ---------- */
// CLEAR khoét lỗ chỗ vách, pha lê che giữa máy quay và nhân vật (như lá cây ngoài trời). Nền hang không dùng, kẻo thủng dưới chân.
const { detail, CLEAR } = MASKS,
  /** Pha lê, nấm: tự sáng theo màu đỉnh. */
  crystalM = std({ vertexColors: true, roughness: 0.25, flatShading: true }, { color: CLEAR + 'totalEmissiveRadiance+=vColor.rgb*.85;' }),
  // vách đá sát máy quay thì cắt gọn, không mờ lấm tấm như lá
  wallM = std({ vertexColors: true }, { ...detail, color: detail.color + CLEAR.replace('if(z<2.2&&h2(floor(gl_FragCoord.xy))>z/2.2)discard;', 'if(z<1.5)discard;') }),
  wingM = std({ color: '#4a3c4c', roughness: 0.9, side: T3.DoubleSide }, { color: CLEAR }),
  // mặt hồ: xanh trong, vân sáng trôi nhẹ
  waterM = std(
    { color: '#07495c', emissive: '#0c7f96', emissiveIntensity: 0.35, roughness: 0.3, envMapIntensity: 0.08, transparent: true, opacity: 0.8 },
    {
      vh: 'varying vec2 vQ;',
      fh: 'varying vec2 vQ;',
      v: 'vQ=position.xz;',
      color: 'float la=ns(vQ*1.3+vec2(uT*.3,uT*.17)),lb=ns(vQ*1.9-vec2(uT*.21,uT*.26));float lg=smoothstep(.07,0.,abs(la-lb));totalEmissiveRadiance+=vec3(.16,.62,.7)*lg*.5;diffuseColor.a=min(1.,diffuseColor.a+lg*.2);',
    },
  ),
  // cột nắng: đậm ở trên, tan dần xuống đất, mờ ở hai mép
  beamM = new T3.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T3.AdditiveBlending,
    side: T3.DoubleSide,
    vertexShader: 'varying vec3 vN,vV;varying float vY;void main(){vY=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 vN,vV;varying float vY;void main(){float e=abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))));gl_FragColor=vec4(vec3(1.,.9,.66)*e*e*e*(.05+.3*vY*vY),1.);}',
  });

/* ---------- hình lòng hang ---------- */
const K = 2.2; // độ mềm chỗ các khoang nối nhau
const PRIMS = [
  [[0, 1.1, 15], [2.1, 2.7, 4.6]], // lối vào
  [[0.6, 1.2, 9], [2.6, 3.1, 4.6]],
  [[0, 1.6, 0], [8.6, 5.8, 7.6]], // sảnh chính
  [[11, 1.2, -8.5], [7.6, 6.4, 7.2]], // khoang hồ ngầm
  [[-9.5, 1.0, -8], [5.4, 4.4, 5.2]], // khoang pha lê tím
  [[-5, 1.0, -4], [4.2, 3.4, 4]],
  [[6, 1.2, -13], [4, 3.8, 4.6]],
  [[6.5, 1.4, -21], [5.6, 6.2, 5.4]], // khoảng có giếng trời
];
export const LAKE = { x: 13.2, z: -9, r: 4.3 },
  GLADE = { x: 6.5, z: -21.5 }; // khoảng có giếng trời, chỗ sao la ở
/** Khoảng cách có dấu tới vách hang ở độ cao y (âm là trong lòng hang), cùng công thức với blob(). */
export function field(x, y, z) {
  let d = 1e3;
  for (const [c, r] of PRIMS) {
    const X = x - c[0],
      Y = y - c[1],
      Z = z - c[2],
      a = sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2),
      b = sqrt((X / r[0] ** 2) ** 2 + (Y / r[1] ** 2) ** 2 + (Z / r[2] ** 2) ** 2) || 1e-6,
      e = (a * (a - 1)) / b,
      h = max(K - abs(d - e), 0) / K;
    d = min(d, e) - h * h * K * 0.25;
  }
  return d;
}
/** Vật cản trong hang: [x, z, bán kính]. */
const solids = [[LAKE.x, LAKE.z, LAKE.r + 0.1]];
/** Đẩy (x, z) ra khỏi vách và vật cản (toạ độ trong hang). Đi quá cửa là ra ngoài. */
export function caveBump(x, z, r) {
  const off = (a, b, q) => {
    const d = hypot(x - a, z - b);
    if (d >= q + r || d < 0.001) return;
    x = a + ((x - a) / d) * (q + r);
    z = b + ((z - b) / d) * (q + r);
  };
  for (const q of solids) off(...q);
  for (const n of NODES) if (n.solid && n.on) off(n.x, n.z, n.solid);
  if (z > DZ - 1.5) return [max(-1.3, min(1.3, x)), z];
  for (let i = 0; i < 4; i++) {
    const d = field(x, 0.6, z) + 0.45 + r;
    if (d <= 0) break;
    const e = 0.15,
      gx = field(x + e, 0.6, z) - field(x - e, 0.6, z),
      gz = field(x, 0.6, z + e) - field(x, 0.6, z - e),
      l = hypot(gx, gz) || 1;
    x -= (gx / l) * d;
    z -= (gz / l) * d;
  }
  return [x, z];
}

/* ---------- thứ lấy được ---------- */
/** k: 'pha' (pha lê, cuốc chim), 'quang' (quặng), 'nam' (nấm sáng), 'ruong' (rương cổ, một lần). Chỗ là toạ độ trong hang. */
export const NODES = [
  ['pha', -6.6, 2.2], ['pha', -12.6, -9.6], ['pha', -9.6, -11.4], ['pha', -13, -6.8], ['pha', 6.4, 3], ['pha', 15.6, -3.6], ['pha', 3.4, -23.6], ['pha', 10.2, -23],
  ['quang', -5.4, 4], ['quang', 7.2, 0.4], ['quang', -6.6, -10], ['quang', 3.5, -14.6],
  ['nam', 2, 9.4], ['nam', -1.6, 6.2], ['nam', -7.4, -1], ['nam', -10.2, -4.6], ['nam', 8, -4.4], ['nam', 8.5, -13.6], ['nam', 17, -12.6], ['nam', 3.1, -18.4], ['nam', 9.8, -19.4], ['nam', 5.6, -24.8],
  ['ruong', -11.6, -11.6],
].map(([k, x, z], i) => ({ id: i, k, x, z, on: true, solid: { pha: 0.5, quang: 0.6, ruong: 0.5 }[k] || 0, o: null, hit: 0, w: 0 }));
export const SAOLA = { x: GLADE.x, z: GLADE.z, ry: 0.4, tx: GLADE.x, tz: GLADE.z, w: 3, ph: 0, happy: 0, eat: 0, o: null };

const TEAL = ['#1fa3b8', '#48d0dc', '#bdf6fa'],
  VIO = ['#7a4fc4', '#b07ae8', '#eed6ff'],
  ROSE = ['#c44f8a', '#f08ab8', '#ffe0ee'];
/** Màu pha lê theo khoang: tím bên trái, hồng ở giếng trời, còn lại xanh ngọc. */
export const tint = (n) => (n.x < -8 ? VIO : n.z < -18 ? ROSE : TEAL);
/** Cụm pha lê n cây, cao h, màu P (gốc, thân, ngọn). */
export function cluster(n, h, P, r) {
  const L = [],
    AX = new T3.Vector3(),
    Q = new T3.Quaternion(),
    up = new T3.Vector3(0, 1, 0),
    e = new T3.Euler();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + r() * 0.8,
      t = i ? 0.22 + r() * 0.35 : 0.05, // ngả ra ngoài
      l = i ? h * (0.45 + r() * 0.4) : h,
      w = l * (0.1 + r() * 0.035),
      q = i ? w * 1.6 + h * 0.07 : 0;
    AX.set(sin(a) * sin(t), cos(t), cos(a) * sin(t));
    e.setFromQuaternion(Q.setFromUnitVectors(up, AX));
    const at = (k) => [sin(a) * q + AX.x * l * k, AX.y * l * k - 0.06, cos(a) * q + AX.z * l * k],
      rot = [e.x, e.y, e.z];
    L.push(part(new T3.CylinderGeometry(w * 0.92, w * 0.72, l * 0.8, 6, 1), P[i % 2], at(0.4), rot), part(new T3.ConeGeometry(w * 0.92, l * 0.22, 6, 1), P[2], at(0.91), rot));
  }
  return L;
}
export function mushroom(L, G, x, y, z, s, r, c = '#2fc7a4') {
  L.push(part(cyl(0.028 * s, 0.045 * s, 0.26 * s, 8), '#cfe8e0', [x, y + 0.13 * s, z]));
  G.push(
    part(new T3.SphereGeometry(0.13 * s, 14, 8, 0, PI * 2, 0, PI / 2), c, [x, y + 0.23 * s, z], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], [1, 0.8, 1]),
    part(cyl(0.12 * s, 0.1 * s, 0.015 * s, 14), '#b8fff0', [x, y + 0.23 * s, z]),
  );
  for (let i = 0; i < 4; i++) G.push(part(sph(0.018 * s, 6, 5), '#eafff8', [x + cos(i * 1.7) * 0.075 * s, y + (0.315 - (i % 2) * 0.02) * s, z + sin(i * 1.7) * 0.075 * s]));
}
export function nodeMesh(n, r) {
  const L = [],
    G = [];
  if (n.k == 'pha') {
    G.push(...cluster(6, 0.95 + r() * 0.25, tint(n), r));
    for (let i = 0; i < 5; i++) L.push(part(rock(0.2, i, 1), '#5d6874', [cos(i * 1.26) * 0.34, 0.02, sin(i * 1.26) * 0.34], [i, i * 2, 0], [1, 0.6, 1], ST));
  } else if (n.k == 'quang') {
    L.push(part(rock(0.55, n.id, 2), '#59626c', [0, 0.28, 0], [0, n.id, 0], [1.1, 0.95, 1], ST));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        h = 0.12 + (i % 4) * 0.15,
        q = 0.56 - h * 0.25;
      G.push(part(new T3.OctahedronGeometry(0.075 + (i % 3) * 0.02), i % 3 ? '#b8562a' : '#e08a3c', [cos(a) * q, h + 0.12, sin(a) * q], [i, i, 0]));
    }
  } else if (n.k == 'nam') {
    mushroom(L, G, 0, 0, 0, 1.5, r);
    mushroom(L, G, 0.2, 0, 0.1, 1.0, r);
    mushroom(L, G, -0.14, 0, 0.17, 0.75, r);
  } else {
    // rương gỗ nắp vòm, đai đồng, phủ rêu
    L.push(
      part(box(0.95, 0.46, 0.58, 0.03), '#7c4a28', [0, 0.23, 0], u, u, CLS.wood),
      part(new T3.CylinderGeometry(0.29, 0.29, 0.95, 20, 1), '#96592f', [0, 0.46, 0], [0, 0, PI / 2], [0.75, 1, 1], CLS.wood),
    );
    for (const x of [-0.34, 0.34]) L.push(part(box(0.07, 0.48, 0.6, 0.01), '#6f5a2a', [x, 0.24, 0], u, u, ST), part(torus(0.29, 0.022, 6, 16, PI), '#6f5a2a', [x, 0.46, 0], [0, PI / 2, 0], [1, 0.78, 1], ST));
    L.push(part(box(0.13, 0.15, 0.04, 0.01), '#f6bd3a', [0, 0.42, 0.3]));
    for (let i = 0; i < 7; i++) L.push(part(sph(0.09, 8, 6), i % 2 ? '#4f8f4a' : '#5f9e3d', [-0.42 + i * 0.14, 0.64 + sin(i) * 0.04, -0.05 + cos(i * 2) * 0.1], u, [1.3, 0.4, 1.2], CLS.leaf));
  }
  const g = new T3.Group();
  if (L.length) g.add(mk(L));
  if (G.length) g.add(mk(G, crystalM, false));
  return g;
}
/** Sao la: hai sừng dài thẳng hơi cong ra sau, vệt trắng trên mặt. */
function saola() {
  const d = deer(false, '#5d3c2b', 0),
    L = [],
    W = '#f7f1e4';
  for (const s of [1, -1]) {
    L.push(part(limbTube([[s * 0.045, 0.09, -0.02], [s * 0.065, 0.28, -0.1], [s * 0.09, 0.46, -0.2], [s * 0.11, 0.62, -0.32]], 0.024, 0.007, 14, 8), '#2b211b'));
    L.push(
      part(sph(0.03, 10, 8), W, [s * 0.07, 0.085, 0.095], [0, s * 0.5, s * 0.5], [1.5, 0.4, 0.5]),
      part(sph(0.03, 10, 8), W, [s * 0.062, -0.03, 0.16], [0, 0, s * 0.6], [0.5, 1, 1.1]),
      part(sph(0.03, 10, 8), W, [s * 0.085, -0.055, 0.06], u, [0.5, 0.9, 1.2]),
    );
  }
  d.head.add(mk(L));
  // cổ: nối từ vai tới đầu, kéo dài và xoay theo chỗ của đầu
  d.neck = fur(blob([[[0, 0.5, 0], [0.095, 0.62, 0.11], '#5d3c2b']], { k: 0.02, res: 22 }), 0.018, 60);
  d.neck.position.set(0, 1.1, 0.42);
  d.root.add(d.neck);
  return d;
}
/** Dơi nhỏ bay vòng trên cao. */
export function bat() {
  const g = new T3.Group(),
    b = mk([
      part(sph(0.11, 14, 10), '#6b5a68', [0, 0, 0], u, [0.85, 0.9, 1.1]),
      part(sph(0.08, 12, 9), '#7a6878', [0, 0.05, 0.11]),
      ...[1, -1].flatMap((s) => [part(cone(0.035, 0.1, 5), '#5a4a58', [s * 0.045, 0.14, 0.1], [0, 0, -s * 0.25]), part(sph(0.015, 8, 6), '#1a1420', [s * 0.035, 0.065, 0.182])]),
    ], wallM),
    sh = new T3.Shape();
  sh.moveTo(0, 0.05);
  sh.lineTo(0.2, 0.14);
  sh.lineTo(0.44, 0.02);
  sh.quadraticCurveTo(0.36, -0.03, 0.31, -0.12);
  sh.quadraticCurveTo(0.22, -0.04, 0.15, -0.13);
  sh.quadraticCurveTo(0.08, -0.05, 0, -0.08);
  const geo = new T3.ShapeGeometry(sh).rotateX(-PI / 2),
    wing = (s) => {
      const p = new T3.Group();
      p.add(new T3.Mesh(geo, wingM));
      p.scale.x = s;
      p.position.x = s * 0.07;
      return p;
    },
    l = wing(1),
    r = wing(-1);
  g.add(b, l, r);
  return { g, l, r, ph: 0 };
}

/* ---------- dựng lòng hang (một lần, lúc vào lần đầu) ---------- */
/** Toạ độ vân đá riêng từng tam giác theo mặt chính của nó, để vách cong không bị kéo vân. */
export function triUV(g) {
  const p = g.attributes.position.array,
    U = new Float32Array((p.length / 3) * 2);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i],
      ay = p[i + 4] - p[i + 1],
      az = p[i + 5] - p[i + 2],
      bx = p[i + 6] - p[i],
      by = p[i + 7] - p[i + 1],
      bz = p[i + 8] - p[i + 2],
      n = [abs(ay * bz - az * by), abs(az * bx - ax * bz), abs(ax * by - ay * bx)],
      [a, b] = [[2, 1], [0, 2], [0, 1]][n.indexOf(max(...n))];
    for (let j = 0; j < 3; j++) {
      U[(i / 3 + j) * 2] = p[i + j * 3 + a] * 0.55;
      U[(i / 3 + j) * 2 + 1] = p[i + j * 3 + b] * 0.55;
    }
  }
  g.setAttribute('aU', new T3.Float32BufferAttribute(U, 2));
  return g;
}
/** Các mảng đá lồi lõm: đẩy đỉnh theo pháp tuyến một đoạn f(x, y, z). */
export function rough(g, f) {
  const p = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const q = f(p.getX(i), p.getY(i), p.getZ(i));
    p.setXYZ(i, p.getX(i) + n.getX(i) * q, p.getY(i) + n.getY(i) * q, p.getZ(i) + n.getZ(i) * q);
  }
}
export { crystalM, wallM, waterM };
export function buildCave() {
  const r = rng(417),
    g = new T3.Group(),
    L = [], // nền, cây cỏ
    S = [], // vách, nhũ đá: khoét lỗ được
    G = []; // pha lê, nấm
  // vách và trần
  const c1 = C('#4a5866'),
    c2 = C('#2c3947'),
    moss = C('#4d7a4a'),
    pale = C('#7d8b98'),
    shell = blob(
      PRIMS.map(([c, q]) => [c, q, '#4a5866']),
      {
        k: K,
        res: 74,
        post: (c, x, y, z) => {
          const n = fbm3(x * 0.35, y * 0.5, z * 0.35, 3) * 0.5 + 0.5;
          c.copy(c1)
            .lerp(c2, sm(0.35, 0.75, n))
            .lerp(pale, sm(0.62, 0.8, fbm3(x * 0.9, y * 2.6, z * 0.9, 2) * 0.5 + 0.5) * 0.5)
            .lerp(moss, sm(8, 4.5, hypot(x - GLADE.x, z - GLADE.z)) * sm(0.3, 0.6, n) * 0.8);
        },
      },
    );
  rough(shell, (x, y, z) => (fbm3(x * 0.55 + 5, y * 0.55, z * 0.55, 3) * 0.75 + abs(fbm3(x * 1.4, y * 1.4, z * 1.4 + 9, 2)) * 0.35) * sm(DZ + 1, DZ - 5, z));
  // lật mặt vào trong; bỏ phần dưới nền, phần chỗ cửa ra và giếng trời trên khoảng đất có sao la
  const p = shell.attributes.position,
    I = shell.index.array,
    J = [];
  for (let i = 0; i < I.length; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]];
    if (max(...t.map((q) => p.getY(q))) < -0.7 || min(...t.map((q) => p.getZ(q))) > DZ + 0.9 || t.every((q) => p.getY(q) > 4 && hypot(p.getX(q) - GLADE.x, p.getZ(q) - GLADE.z) < 1.9)) continue;
    J.push(t[0], t[2], t[1]);
  }
  shell.setIndex(J);
  shell.computeVertexNormals();
  S.push(part(triUV(shell.toNonIndexed()), null, u, u, u, ST));
  // nền: đá tối, lối mòn sạn sáng, rêu quanh giếng trời, trũng xuống ở hồ
  const N = 0.625,
    fp = [],
    fc = [],
    col = C(0),
    ground = (x, z) => fbm3(x * 0.6, 3, z * 0.6, 2) * 0.05 - 0.02 - sm(LAKE.r + 0.5, LAKE.r - 1.6, hypot(x - LAKE.x, z - LAKE.z)) * 0.9,
    paint = (x, z) => {
      const path = sm(1.5, 0.5, min(abs(x - 0.4 * sin(z * 0.3)) + max(0, 2 - z) * 0.35, hypot(x - 5.5, z + 12) * 0.6)),
        gl = sm(5.6, 2.2, hypot(x - GLADE.x, z - GLADE.z));
      return col
        .set('#3a4652')
        .lerp(C('#2a3440'), fbm3(x * 0.8, 1, z * 0.8, 3) * 0.5 + 0.5)
        .lerp(C('#7d776c'), path * 0.55)
        .lerp(C('#5f8f45'), gl * (0.6 + fbm3(x * 2, 7, z * 2, 2) * 0.5))
        .lerp(C('#1c7f92'), sm(LAKE.r + 0.3, LAKE.r - 1.2, hypot(x - LAKE.x, z - LAKE.z)) * 0.8)
        .lerp(C('#000000'), z > DZ - 2 ? sm(1.6, 2.6, abs(x)) : sm(0.1, 0.95, field(x, 0.4, z))); // phần nền lòi ra ngoài vách thì đen hẳn
    };
  for (let x = -17.5; x < 21; x += N)
    for (let z = -29; z < DZ + 4; z += N) {
      if (field(x + N / 2, 0.4, z + N / 2) > 1.3 && !(z > DZ - 3 && abs(x) < 3)) continue;
      for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
        const X = x + a * N,
          Z = z + b * N,
          q = paint(X, Z);
        fp.push(X, ground(X, Z), Z);
        fc.push(q.r, q.g, q.b);
      }
    }
  const fl = new T3.BufferGeometry();
  fl.setAttribute('position', new T3.Float32BufferAttribute(fp, 3));
  fl.setAttribute('color', new T3.Float32BufferAttribute(fc, 3));
  fl.computeVertexNormals();
  L.push(part(triUV(fl), null, u, u, u, ST));
  // nhũ đá trên trần, măng đá dưới nền
  for (let i = 0; i < 110; i++) {
    const x = -15 + r() * 34,
      z = -26 + r() * 38,
      f = field(x, 1, z),
      a = r(),
      b = r();
    if (f > -1 || hypot(x - GLADE.x, z - GLADE.z) < 3.4) continue;
    const h = 0.5 + a * 1.5 * min(1, -f / 3);
    let y = 1;
    while (y < 9 && field(x, y, z) < -0.1) y += 0.2;
    S.push(part(cone(0.1 + h * 0.13, h, 7, 3), ['#55636f', '#6a7884', '#465360'][i % 3], [x, y - h / 2 + 0.35, z], [PI, b * 6, 0], u, ST));
  }
  for (const [x, z, h] of [[-3.6, 6.2, 1.1], [4.6, 5.2, 1.7], [5.6, 4.6, 0.9], [-5.2, -8.6, 1.3], [-4.2, 5.6, 0.7], [8.4, -16.6, 1.5], [16.9, -14.2, 1.2], [3.2, -8.2, 1.9], [3.9, -7.5, 0.9], [-13.6, -9.8, 1.1], [-1.9, -6.6, 1.2], [11, -2.6, 1.4]]) {
    S.push(part(cone(0.22 + h * 0.16, h, 9, 4), '#5d6b77', [x, h / 2 - 0.08, z], [0, h * 3, 0], u, ST), part(cone(0.16 + h * 0.09, h * 0.4, 8), '#55636f', [x + 0.35, h * 0.2 - 0.06, z + 0.2], u, u, ST));
    solids.push([x, z, 0.24 + h * 0.13]);
  }
  // pha lê lớn gắn vách, trần (không đập được)
  const deco = (x, y, z, rx, rz, n, h, P, q) => {
    const b = bake(cluster(n, h, P, r));
    b.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, 0, rz)), new T3.Vector3(1, 1, 1)));
    G.push(part(b, null));
    if (q) solids.push([x, z, q]);
  };
  deco(-8.2, 0.1, -1.8, 0.1, -0.35, 8, 2.3, TEAL, 0.9);
  deco(5.6, 0, -4.4, -0.1, 0.2, 7, 1.9, TEAL, 0.75);
  deco(-14.2, 0.2, -8.2, 0.1, -0.5, 9, 2.6, VIO, 1);
  deco(-8.2, 0, -13, 0.5, 0, 8, 2.2, VIO, 0.9);
  deco(18, 0.1, -7, 0, 0.5, 9, 2.7, TEAL, 1);
  deco(13.5, 0, -15.2, 0.45, 0, 8, 2.1, TEAL, 0.8);
  deco(1.6, 0.1, -21.2, 0, -0.45, 7, 1.7, ROSE, 0.8);
  deco(0.5, 6.6, -2.5, PI, 0.15, 9, 2.2, TEAL);
  deco(-9.5, 4.9, -8.2, PI, 0, 8, 1.7, VIO);
  deco(12, 7, -8, PI, 0.1, 9, 2.3, TEAL);
  // nấm nhỏ dọc chân vách, đá quanh hồ
  for (let i = 0; i < 300; i++) {
    const x = -15 + r() * 34,
      z = -26 + r() * 40,
      f = field(x, 0.4, z),
      s = 0.35 + r() * 0.5,
      c = r() < 0.25 ? '#7a6fe0' : '#2fc7a4';
    if (f > -0.35 || f < -1.5 || hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.3) continue;
    mushroom(L, G, x, 0, z, s, r, c);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * PI * 2,
      q = LAKE.r + 0.15 + r() * 0.3,
      s = 0.2 + r() * 0.22;
    L.push(part(rock(s, i % 5, 1), ['#4a5763', '#5f6d79', '#3d4954'][i % 3], [LAKE.x + cos(a) * q, 0, LAKE.z + sin(a) * q], [i, i * 2, 0], [1.2, 0.7, 1], ST));
  }
  // khoảng giếng trời: cỏ và hoa nhỏ
  for (let i = 0; i < 170; i++) {
    const a = r() * 6.28,
      q = sqrt(r()) * 4.2,
      x = GLADE.x + cos(a) * q,
      z = GLADE.z + sin(a) * q,
      h = 0.16 + r() * 0.22;
    if (field(x, 0.4, z) > -0.5) continue;
    L.push(part(cone(0.025, h, 4), ['#6bae49', '#7fc45a', '#5f9e3d'][i % 3], [x, h / 2 - 0.02, z], [sin(i) * 0.35, 0, cos(i * 3) * 0.35], u, CLS.leaf));
    if (i % 8 == 0) L.push(part(sph(0.035, 7, 5), i % 16 ? '#ffffff' : '#f6bd3a', [x, 0.27, z]), part(cyl(0.006, 0.006, 0.26, 4), '#5f9e3d', [x, 0.13, z]));
  }
  g.add(mk(L, undefined, false), mk(S, wallM, false), mk(G, crystalM, false));
  const water = new T3.Mesh(new T3.CircleGeometry(LAKE.r + 0.5, 40).rotateX(-PI / 2), waterM);
  water.position.set(LAKE.x, -0.1, LAKE.z);
  g.add(water);
  // cột nắng ở giếng trời, ánh ngày ở cửa hang, nền đen bao quanh che bầu trời và mặt đất phía trên
  for (const [a, b] of [[1.5, 2.6], [0.9, 1.7]]) {
    const m = new T3.Mesh(new T3.CylinderGeometry(a, b, 8.4, 24, 1, true), beamM);
    m.position.set(GLADE.x + 0.2, 4.1, GLADE.z);
    g.add(m);
  }
  const day = new T3.Mesh(new T3.PlaneGeometry(6, 6), new T3.MeshBasicMaterial({ color: '#dcebf5', fog: false })),
    dark = new T3.Mesh(new T3.SphereGeometry(62, 24, 16), new T3.MeshBasicMaterial({ color: '#04070c', side: T3.BackSide, fog: false })),
    hole = new T3.Mesh(new T3.CircleGeometry(2.1, 24).rotateX(PI / 2), new T3.MeshBasicMaterial({ color: '#e8f4ff', fog: false }));
  day.position.set(0, 1.6, DZ + 2.6);
  day.rotation.y = PI;
  dark.position.z = -5;
  hole.position.set(GLADE.x, 8.6, GLADE.z);
  g.add(day, dark, hole);
  // bụi sáng lơ lửng
  const mp = [];
  for (let i = 0; i < 140; i++) mp.push(-14 + r() * 32, 0.4 + r() * 4, -25 + r() * 36);
  const mg = new T3.BufferGeometry();
  mg.setAttribute('position', new T3.Float32BufferAttribute(mp, 3));
  const motes = new T3.Points(mg, new T3.PointsMaterial({ color: '#8ff0ff', size: 0.06, transparent: true, opacity: 0.8, blending: T3.AdditiveBlending, depthWrite: false }));
  g.add(motes);
  for (const n of NODES) {
    n.o = nodeMesh(n, r);
    n.o.position.set(n.x, 0, n.z);
    n.o.rotation.y = n.k == 'ruong' ? 0.8 : r() * 6;
    g.add(n.o);
  }
  SAOLA.o = saola();
  g.add(SAOLA.o.root);
  const bats = [...Array(6)].map((_, i) => {
    const b = bat();
    b.ph = i * 1.9;
    g.add(b.g);
    return b;
  });
  g.position.set(CC.x, CY, CC.z);
  g.rotation.y = CA;
  return {
    g,
    /** px, pz: người chơi (toạ độ trong hang). */
    step(dt, t, px, pz) {
      waterM.emissiveIntensity = 0.32 + sin(t * 0.9) * 0.06;
      water.position.y = -0.1 + sin(t * 1.1) * 0.012;
      motes.position.y = sin(t * 0.25) * 0.4;
      motes.material.opacity = 0.6 + sin(t * 1.7) * 0.2;
      for (const n of NODES) {
        n.w = max(0, n.w - dt * 4);
        n.o.visible = n.on;
        n.o.position.x = n.x + sin(t * 70) * 0.04 * n.w;
        if (n.k == 'nam') n.o.scale.setScalar(1 + sin(t * 1.6 + n.id) * 0.03);
      }
      bats.forEach((b, i) => {
        const a = t * (0.5 + i * 0.05) + b.ph,
          q = 3 + (i % 3) * 1.1,
          k = sin(t * 15 + i) * 0.85;
        b.g.position.set(sin(a) * q * (i % 2 ? 1 : 0.8), 4 + sin(t * 1.4 + i * 2) * 0.5, -0.6 + cos(a) * q);
        b.g.rotation.y = a + PI / 2;
        b.l.rotation.z = k;
        b.r.rotation.z = -k;
      });
      stepSaola(dt, t, px, pz);
    },
  };
}
function stepSaola(dt, t, px, pz) {
  const s = SAOLA,
    d = hypot(px - s.x, pz - s.z),
    dx = s.tx - s.x,
    dz = s.tz - s.z;
  s.happy = max(0, s.happy - dt);
  s.w -= dt;
  let v = 0,
    want = s.ry;
  if (d < 2.6 || s.happy > 0) want = Math.atan2(px - s.x, pz - s.z);
  else if (s.w < 0 && hypot(dx, dz) > 0.15) {
    v = 0.7;
    want = Math.atan2(dx, dz);
    s.x += sin(s.ry) * v * dt;
    s.z += cos(s.ry) * v * dt;
  }
  if (s.w < -5) {
    const a = Math.random() * 6.28,
      q = Math.random() * 2.2;
    s.tx = GLADE.x + cos(a) * q;
    s.tz = GLADE.z + sin(a) * q;
    s.w = 3 + Math.random() * 5;
  }
  const e = want - s.ry;
  s.ry += Math.atan2(sin(e), cos(e)) * (1 - Math.exp(-dt * 3));
  s.ph += dt * v * 7;
  const { root, head, legs, neck } = s.o;
  root.position.set(s.x, 0, s.z);
  root.rotation.y = s.ry;
  legs.forEach((l, i) => (l.rotation.x = sin(s.ph + (i == 0 || i == 3 ? 0 : PI)) * 0.4 * min(1, v * 2)));
  s.eat = lerp(s.eat, d > 4 && !v && sin(t * 0.35) > 0.2 ? 1 : 0, 1 - Math.exp(-dt * 2.5));
  head.rotation.x = s.eat * 0.9 + sin(t * 1.2) * 0.04 - (s.happy > 0 ? 0.25 : 0);
  head.rotation.z = s.happy > 0 ? sin(t * 5) * 0.12 : 0;
  head.position.set(0, 1.42 - s.eat * 0.42, 0.6 + s.eat * 0.22);
  const ny = head.position.y - neck.position.y,
    nz = head.position.z - 0.03 - neck.position.z;
  neck.rotation.x = Math.atan2(nz, ny);
  neck.scale.y = hypot(ny, nz) / 0.95;
}

/* ---------- cửa hang ngoài trời ---------- */
const GUIDE = [[2.2, 41, 4, 0.5], [-1.6, 34.5, 5, 0.6], [1.8, 28, 4, 0.5], [-1.5, 21.5, 5, 0.65], [1.6, 15, 4, 0.55], [-1.8, 9, 5, 0.7]]; // [x, z, số cây, cao] tính từ cửa hang
export function buildMouth(scene, col) {
  const r = rng(91),
    g = new T3.Group(),
    L = [],
    G = [],
    y0 = H(MOUTH.x, MOUTH.z),
    W = (X, Z) => [MOUTH.x + X * cos(MOUTH.a) + Z * sin(MOUTH.a), MOUTH.z - X * sin(MOUTH.a) + Z * cos(MOUTH.a)],
    gy = (X, Z) => H(...W(X, Z)) - y0;
  const snow = C('#f4f8fc'),
    dk = C('#59636d'),
    lt = C('#8d98a3'),
    ro = blob(
      [
        [[-2.1, 1.2, 0], [1.25, 2.3, 1.7], '#6f7a85'],
        [[2.1, 1.2, -0.1], [1.3, 2.2, 1.7], '#6f7a85'],
        [[0, 3.35, -0.5], [2.9, 1.15, 1.8], '#6f7a85'],
        [[-0.4, 1.6, -3.4], [4.2, 3.6, 2.5], '#6f7a85'],
        [[-3.6, 0.5, -1.6], [1.6, 1.6, 1.9], '#6f7a85'],
        [[3.7, 0.4, -1.7], [1.5, 1.5, 1.8], '#6f7a85'],
      ],
      {
        k: 0.5,
        res: 52,
        post: (c, x, y, z, n) => {
          c.copy(lt)
            .lerp(dk, fbm3(x * 0.8, y * 0.9, z * 0.8, 3) * 0.5 + 0.5)
            .lerp(snow, sm(0.45, 0.8, n.y + fbm3(x * 1.3, 2, z * 1.3, 2) * 0.25));
        },
      },
    );
  rough(ro, (x, y, z) => fbm3(x * 0.9, y * 0.9, z * 0.9 + 4, 3) * 0.32);
  ro.computeVertexNormals();
  // ụ đá dùng wallM để khoét lỗ lúc che nhân vật (vừa ra khỏi hang thì máy quay nằm ngay trong ụ đá)
  g.add(mk([part(triUV(ro.toNonIndexed()), null, u, u, u, ST)], wallM));
  // lòng cửa tối, hắt ánh xanh; pha lê và nấm mọc hai bên
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    gr = x.createRadialGradient(64, 92, 4, 64, 70, 70);
  gr.addColorStop(0, '#2a97a8');
  gr.addColorStop(0.45, '#0d3640');
  gr.addColorStop(1, '#04090d');
  x.fillStyle = gr;
  x.fillRect(0, 0, 128, 128);
  const tx = new T3.CanvasTexture(c);
  tx.colorSpace = T3.SRGBColorSpace;
  const dark = new T3.Mesh(new T3.PlaneGeometry(3.4, 3.4), new T3.MeshBasicMaterial({ map: tx }));
  dark.position.set(0, 1.4, -0.62);
  g.add(dark);
  for (const [X, Z, n, h, P] of [[-1.75, 1.75, 6, 0.95, TEAL], [2, 1.65, 7, 1.25, TEAL], [3.3, 0.9, 5, 0.7, VIO]]) {
    const b = bake(cluster(n, h, P, r));
    b.translate(X, gy(X, Z), Z);
    G.push(part(b, null));
  }
  for (const [X, Z, s] of [[-1.15, 1.5, 0.8], [-2.5, 2.1, 1.1], [1.3, 1.45, 0.7], [2.9, 2, 1]]) mushroom(L, G, X, gy(X, Z), Z, s, r);
  // biển gỗ cạnh cửa, biển chỉ đường ở cuối đường mòn; a: hướng mặt biển (so với cửa hang)
  const sign = (X, Z, a, t) => {
    const y = gy(X, Z),
      ca = cos(a),
      sa = sin(a);
    for (const s of [-0.72, 0.72]) L.push(part(cyl(0.06, 0.07, 1.9, 8), '#7c4a28', [X + s * ca, y + 0.6, Z - s * sa], u, u, CLS.wood));
    L.push(part(box(1.95, 0.55, 0.06, 0.02), '#8a5530', [X + sa * 0.06, y + 1.25, Z + ca * 0.06], [0, a, 0], u, CLS.wood));
    const pl = plaque(t, 1.9, 0.5, '#6b4226', '#bdf6fa');
    pl.position.set(X + sa * 0.1, y + 1.25, Z + ca * 0.1);
    pl.rotation.y = a;
    g.add(pl);
  };
  sign(-3.4, 2.9, -0.31, 'HANG PHA LÊ');
  // vệt pha lê nhỏ dẫn từ cuối đường mòn lên cửa hang
  for (const [X, Z, n, h] of GUIDE) {
    const b = bake(cluster(n, h, TEAL, r));
    b.translate(X, gy(X, Z), Z);
    G.push(part(b, null));
  }
  sign(0.5, 48.3, -0.1, 'HANG PHA LÊ ↑'); // ngay đỉnh dốc, đi từ dưới lên đã thấy
  g.add(mk(L), mk(G, crystalM));
  g.position.set(MOUTH.x, y0, MOUTH.z);
  g.rotation.y = MOUTH.a;
  scene.add(g);
  for (const [X, Z, q] of [[-2.3, 0, 1.3], [2.3, 0, 1.3], [0, -2.8, 2.3], [-3.2, -2.8, 2.2], [3, -2.8, 2.2], [-3.7, -1.2, 1.5], [3.8, -1.3, 1.4], [0, -1.6, 1], [-3.4, 2.9, 0.75], [0.5, 48.3, 0.6]]) col.push([...W(X, Z), q]);
  return g;
}

/* ---------- đèn trong hang, và bảng mô tả hang cho main.js (các hầm mỏ ở mines.js trả về cùng các khóa) ---------- */
/** Các cụm pha lê, giếng trời, cửa hang tỏa sáng: [x, y, z, màu] trong hang. Đèn PL theo những chỗ gần người chơi nhất. */
const CAVEL = [
  [-7.4, 1.6, -0.8, 0x3fd8ea],
  [5, 1.5, -3.6, 0x3fd8ea],
  [0.5, 4.8, -2.5, 0x3fd8ea],
  [-12, 1.8, -8.6, 0xa56ff0],
  [-9.4, 3.4, -10, 0xa56ff0],
  [15.6, 1.9, -7.4, 0x3fd8ea],
  [12, 5, -10.5, 0x3fd8ea],
  [12.6, 1.6, -14, 0x3fd8ea],
  [GLADE.x, 3.6, GLADE.z, 0xfff0cc],
  [2.8, 1.4, -20.5, 0xff8fbe],
  [0, 1.9, DZ - 0.8, 0xcfe6f5],
  [0.6, 2.2, 8, 0x3fd8ea],
];
export const HANG = { key: 'hang', name: 'Hang Pha Lê', mouth: MOUTH, CA, CC, LAKE, NODES, field, bump: caveBump, build: buildCave, lamp: CAVEL, fog: 0x070d16, sky: 0x7fa8c4, gnd: 0x2c3a52, coin: 150, gift: {}, furn: 'f_phale' };
