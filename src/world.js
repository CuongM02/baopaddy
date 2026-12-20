// Thế giới tĩnh: địa hình, ao, trời, núi, cây, nhà, cỏ. Toạ độ: +x phải, +z về phía máy quay ban đầu.
import { Reflector } from 'three/addons/objects/Reflector.js';
import {
  T3,
  PI,
  sin,
  cos,
  hypot,
  min,
  max,
  floor,
  abs,
  atan2,
  sqrt,
  clamp,
  lerp,
  sm,
  R,
  rr,
  V,
  C,
  M4,
  Q,
  E,
  fbm3,
  noise3,
  sph,
  cyl,
  cone,
  cap,
  box,
  torus,
  rock,
  limbTube,
  leafBlade,
  warp,
  part,
  bake,
  grp,
  CLS,
} from './kit.js';
import { U, NOISE, inj, std, vm, glow, winM, mk, MASKS } from './materials.js';
import { lantern } from './crops.js';
import { H, dirt, T, tk, POND, PR, FIRE, HOUSE, SHOP, BARN, terrainMeshes, lakeWater, SC } from './terrain.js';
export { H, dirt, T, tk, POND, PR, FIRE, HOUSE, SHOP, BARN };

export const touch = matchMedia('(pointer:coarse)').matches;
export const scene = new T3.Scene(),
  cam = new T3.PerspectiveCamera(48, 1, 0.1, 1700);
scene.fog = new T3.Fog(0xffffff, 45, 250);
cam.layers.enable(1); // lớp 1: cỏ, không vẽ vào mặt nước phản chiếu
export const hemi = new T3.HemisphereLight(0xffffff, 0x888866, 1),
  sun = new T3.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.035;
sun.shadow.radius = 2.2;
scene.add(hemi, sun, sun.target);

export const col = [];
const solid = (x, z, r) => col.push([x, z, r]); // vật cản hình tròn [x, z, bán kính]
export const lampPos = []; // chỗ có đèn để gắn ánh sáng ban đêm
/** Hai cánh cửa nhà sàn (có bản lề, mở được). Sàn hiên cao DECK mét. */
export const houseDoor = [];
/** Mái, tường, cửa sổ nhà sàn: ẩn đi khi người chơi ở trong nhà. */
export let houseShell;
export const DECK = 1.28;

for (const m of terrainMeshes) scene.add(m);
scene.add(lakeWater);

// ---------- ao: phản chiếu thật + gợn sóng ----------
export const water = new Reflector(new T3.CircleGeometry(PR + 0.95, 64), {
  textureWidth: touch ? 384 : 768,
  textureHeight: touch ? 384 : 768,
  clipBias: 0.002,
  multisample: 0,
  shader: {
    name: 'Ao',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uT: { value: 0 },
      uSD: { value: V() },
      uSC: { value: C(0) },
      uSky: { value: C(0) },
      uAmb: { value: 1 },
      uMir: { value: 1 },
      uSnow: { value: 0 },
    },
    vertexShader:
      'uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;varying vec2 vP;void main(){vUv=textureMatrix*vec4(position,1.);vP=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uAmb,uMir,uSnow;uniform vec3 uSD,uSC,uSky;varying vec4 vUv;varying vec3 vW;varying vec2 vP;${NOISE}
    float hh(vec2 p){return ns(p*1.4+uT*.25)*.5+ns(p*3.1-uT*vec2(.35,.2))*.28+ns(p*7.+uT*vec2(-.3,.5))*.12;}
    void main(){vec2 p=vW.xz;float e=.03,h=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e;vec3 N=normalize(vec3(-g.x*.11,1.,-g.y*.11)),v=normalize(cameraPosition-vW);
    float r=length(vP),sh=smoothstep(3.2,5.5,r+ns(p*1.3)*.5);vec4 q=vUv;q.xy+=N.xz*q.w*.22;vec3 rf=uMir>.5?texture2DProj(tDiffuse,q).rgb:uSky*.9;
    float fr=.06+.94*pow(1.-max(dot(v,N),0.),4.);vec3 body=mix(vec3(.018,.075,.07),vec3(.13,.16,.085),sh)*uAmb;vec3 c=mix(body,rf,clamp(fr*1.15+.1,0.,1.));
    c+=uSC*pow(max(dot(reflect(-v,N),uSD),0.),260.)*3.;c+=vec3(.5,.55,.5)*uAmb*smoothstep(.1,.0,abs(r-5.25+h*.35-.12))*.16;c=mix(c,vec3(.62,.74,.82)*uAmb*(.7+h*.4),uSnow*.75);gl_FragColor=vec4(c,1.);}`,
  },
});
water.rotation.x = -PI / 2;
water.position.set(POND[0], -0.27, POND[1]);
scene.add(water);
{
  const real = water.onBeforeRender;
  let fr = 0;
  water.onBeforeRender = function (...a) {
    if (water.material.uniforms.uMir.value > 0.5 && ++fr % 2) {
      const s = sun.shadow.autoUpdate;
      real.apply(water, a);
      sun.shadow.autoUpdate = s;
    }
  };
  const L = [],
    pad = (s) =>
      warp(new T3.CircleGeometry(s, 30, 0.25, 5.8), (v) => {
        const d = hypot(v.x, v.y) / s;
        v.z = d ** 4 * 0.035 * s + sin(atan2(v.y, v.x) * 9) * 0.008 * d;
      });
  const petal = leafBlade(0.3, 0.17, -0.55, 6);
  for (let i = 0; i < 17; i++) {
    const a = rr(0, 7),
      r = rr(1.7, 4.4),
      x = cos(a) * r,
      z = sin(a) * r,
      s = rr(0.28, 0.62);
    L.push(part(pad(s), i % 2 ? '#4f8f4a' : '#6bab55', [x, 0.02 + i * 0.0015, z], [-PI / 2, 0, rr(0, 6)], undefined, CLS.leaf));
    if (i % 4 === 0) {
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 8; k++)
          L.push(
            part(
              petal,
              ['#f3b4c8', '#ee94b2', '#f8d6e0'][j],
              [x, 0.05 + j * 0.015, z],
              [-0.15 - j * 0.42, k * 0.785 + j * 0.4, 0, 'YXZ'],
              [1 - j * 0.16, 1, 1 - j * 0.16],
            ),
          );
      L.push(part(sph(0.05, 12, 8), '#f0b93a', [x, 0.11, z]));
    }
  }
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * 6.28 * 2,
      s = i % 3 ? rr(0.1, 0.24) : rr(0.3, 0.55),
      q = PR + 0.6 + rr(-0.35, 0.4);
    L.push(
      part(
        rock(s, i, s > 0.28 ? 3 : 2),
        ['#9a958c', '#b4aea2', '#837f7a'][i % 3],
        [cos(a) * q, 0.08 + s * 0.1, sin(a) * q],
        [0, rr(0, 6), 0],
        [1.2, 0.8, 1],
      ),
    );
  }
  const reed = leafBlade(1.25, 0.045, 0.5, 8);
  for (let i = 0; i < 70; i++) {
    const a = rr(2.2, 5.6),
      q = PR + rr(-0.15, 0.65),
      h = rr(0.9, 1.75),
      x = cos(a) * q,
      z = sin(a) * q;
    L.push(
      part(reed, i % 2 ? '#7f9a45' : '#99a94f', [x, -0.1, z], [-1.25 - rr(0, 0.2), rr(0, 6), 0, 'YXZ'], [1, 1, h], CLS.leaf),
    );
    if (i % 3 === 0)
      L.push(
        part(
          limbTube(
            [
              [x, -0.1, z],
              [x + 0.03, h * 0.5, z],
              [x + rr(-0.12, 0.12), h, z + rr(-0.1, 0.1)],
            ],
            0.012,
            0.007,
            6,
            5,
          ),
          '#8b9a45',
        ),
        part(cap(0.035, 0.17), '#5d3219', [x + 0.02, h * 0.98, z], undefined, undefined, 3),
      );
  }
  const b = mk(L);
  b.position.set(POND[0], -0.26, POND[1]);
  scene.add(b);
}

// ---------- trời, mây, núi đá vôi ----------
// núi ở rất xa: không dùng sương mù thường mà tự pha về màu chân trời
const HZ = { value: null };
const farM = std(
  { vertexColors: true },
  {
    ...MASKS.detail,
    u: { uHz: HZ },
    vh: MASKS.detail.vh + 'varying float vHy;',
    v: MASKS.detail.v + 'vHy=position.y;',
    fh: MASKS.FN + 'uniform vec3 uHz;varying float vHy;',
    color: MASKS.detail.color + 'diffuseColor.rgb=mix(diffuseColor.rgb,uHz*.75,.5);',
    fog: 'gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mix(1.,.3,smoothstep(25.,230.,vHy)));', // chân núi tan vào chân trời
  },
);
export const skyU = {
  a: { value: C(0) },
  b: { value: C(0) },
  s: { value: V(0, 1, 0) },
  sc: { value: C(0) },
  n: { value: 0 },
  t: U.t,
};
const skyMat = new T3.ShaderMaterial({
  side: T3.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: skyU,
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${NOISE}uniform vec3 a,b,s,sc;uniform float n,t;varying vec3 d;float fb(vec2 p){float r=0.,k=.5;for(int i=0;i<5;i++){r+=k*ns(p);p=p*2.07+3.1;k*=.5;}return r;}
  void main(){vec3 v=normalize(d);float h=clamp(v.y,0.,1.);vec3 c=mix(b,a,pow(smoothstep(0.,.62,h),.7));float k=max(dot(v,s),0.);c+=sc*(pow(k,6.)*.16+pow(k,40.)*.3+pow(k,400.)*1.2);
  vec2 u=v.xz/(v.y+.15)*26.,i=floor(u);float q=h2(i);c+=n*smoothstep(.12,.0,length(fract(u)-.5))*step(.95,q)*smoothstep(.05,.3,h)*(.6+.4*sin(t*2.+q*90.));
  vec2 p=v.xz/(v.y+.22)*1.5+t*.006;float f=fb(p),m=smoothstep(.5,.78,f)*smoothstep(.03,.22,h),lit=clamp((f-fb(p+s.xz*.16))*3.+.55,0.,1.);vec3 cl=mix(mix(a,b,.55)*.72,b*.45+sc*.75+.12*(1.-n),lit);c=mix(c,cl,m*.88);
  c=mix(c,sc*5.+vec3(.4)*n,smoothstep(.9991,.9995,k)*(1.-m*.8));gl_FragColor=vec4(c,1.);}`,
});
export const sky = new T3.Mesh(new T3.SphereGeometry(1000, 40, 24), skyMat);
HZ.value = skyU.b.value;
scene.add(sky);
/** Núi ngoài chân trời: dời theo người chơi một phần, đi đâu cũng thấy ở xa, không lại gần được. */
let hills = null;
export const moveHills = (x, z, show = true) => {
  hills.position.set(x * 0.8, 0, z * 0.8);
  hills.visible = show;
};
const envScene = new T3.Scene(),
  envG = new T3.Mesh(new T3.CircleGeometry(900, 24).rotateX(-PI / 2), new T3.MeshBasicMaterial());
envG.position.y = -6;
envScene.add(new T3.Mesh(sky.geometry, skyMat), envG);
let pm, envRT; /** Chụp lại bầu trời làm ánh sáng môi trường. */
export function refreshEnv(gl) {
  pm ||= new T3.PMREMGenerator(gl);
  envG.material.color.copy(U.ga.value).multiplyScalar(0.12 + 0.5 * (1 - skyU.n.value));
  const o = envRT;
  envRT = pm.fromScene(envScene, 0.03, 0.1, 1200);
  scene.environment = envRT.texture;
  o && o.dispose();
}
{
  const L = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * 6.28 + rr(-0.08, 0.08),
      r = rr(330, 420) * SC,
      h = rr(70, 150) * 1.3,
      w = rr(28, 50) * 1.3,
      g = new T3.CylinderGeometry(w * 0.05, w, h, 34, 26),
      seed = i * 7.3;
    warp(g, (v) => {
      const t = clamp(v.y / h + 0.5, 0, 1),
        an = atan2(v.z, v.x),
        dome = sqrt(max(0, 1 - Math.pow(t, 3.2))),
        base = w * (0.55 + 0.45 * (1 - t)) * dome,
        k = base * (0.72 + 0.62 * fbm3(cos(an) * 1.6 + seed, v.y * 0.085, sin(an) * 1.6, 4));
      if (hypot(v.x, v.z) > 0.01) {
        v.x = cos(an) * k;
        v.z = sin(an) * k;
      }
      v.y += fbm3(v.x * 0.2 + seed, 1, v.z * 0.2, 2) * 3;
    });
    const n = g.attributes.normal,
      p = g.attributes.position,
      K = new Float32Array(p.count * 3),
      A = C('#8f948c'),
      B = C('#4f6b45'),
      c = C(0);
    for (let j = 0; j < p.count; j++) {
      const gr = sm(0.12, 0.5, n.getY(j) + (noise3(p.getX(j) * 0.5 + seed, p.getY(j) * 0.4, p.getZ(j) * 0.5) - 0.5) * 0.9);
      c.lerpColors(A, B, gr).multiplyScalar(0.75 + 0.45 * noise3(p.getX(j) * 0.7, p.getY(j) * 1.6, p.getZ(j) * 0.7 + seed));
      K.set([c.r, c.g, c.b], j * 3);
    }
    g.setAttribute('color', new T3.BufferAttribute(K, 3));
    // núi xa đứng ngoài bản đồ; phía đông là biển nên núi bên đó lùi sang dãy thứ hai phía tây
    const ea = cos(a) > 0.15,
      far = ea ? 1.95 : 1.7;
    L.push(part(g, null, [(ea ? -1 : 1) * cos(a) * r * far, h * 0.62 - 40, sin(a) * r * far], [0, 0, 0], [3.4, 1.5, 3.4], CLS.plain));
  }
  scene.add((hills = mk(L, farM, false)));
  hills.frustumCulled = false;
}

// ---------- nhà cửa ----------
const wood = ['#a5683a', '#b5763f', '#96592f', '#ad7040'],
  thatch = ['#c9984f', '#c08e49', '#cfa25a', '#b98642'],
  straw = new T3.ConeGeometry(0.011, 0.34, 3);
function roof(L, w, d, y, h, over = 0.6) {
  const rows = 8,
    a = atan2(h, d / 2 + over),
    len = hypot(h, d / 2 + over),
    n = floor(w / 0.36);
  for (const s of [1, -1])
    for (let i = 0; i < rows; i++)
      for (let k = 0; k < n; k++) {
        const t = (i + 0.5) / rows,
          x = -w / 2 + ((k + 0.5) * w) / n,
          yy = y + h * (1 - t) + rr(0, 0.045) + (0.04 * (rows - i)) / rows,
          zz = s * t * (d / 2 + over);
        L.push(
          part(
            box(w / n + 0.05, 0.15, len / rows + 0.3, 0.06),
            thatch[floor(R() * 4)],
            [x, yy, zz],
            [s * a, rr(-0.05, 0.05), rr(-0.04, 0.04)],
          ),
        );
        const e = len / rows / 2 + 0.16;
        for (let q = 0; q < 6; q++)
          L.push(
            part(
              straw,
              thatch[floor(R() * 4)],
              [x + rr(-0.2, 0.2), yy - sin(a) * e + rr(-0.05, 0.05), zz + s * cos(a) * e],
              [s * (a + PI / 2 + rr(-0.2, 0.25)), 0, rr(-0.2, 0.2)],
            ),
          );
      }
  L.push(part(cap(0.19, w + 0.2, 6, 14), '#b98441', [0, y + h + 0.09, 0], [0, 0, PI / 2]));
  for (let i = 0; i < 7; i++)
    L.push(part(torus(0.2, 0.018, 6, 18), '#7c4a28', [-w / 2 + (i * w) / 6, y + h + 0.09, 0], [0, PI / 2, 0]));
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1])
    for (const s of [1, -1])
      L.push(part(box(0.13, 0.16, len + 0.9), '#7c4a28', [x, y + h / 2 + 0.16, s * (d / 4 + over / 2 - 0.15)], [s * a, 0, 0]));
}
function gable(L, w, d, y, h) {
  for (const x of [-w / 2, w / 2]) {
    const k = floor(d / 0.26);
    for (let i = 0; i < k; i++) {
      const z = -d / 2 + ((i + 0.5) * d) / k,
        hh = h * (1 - abs(z) / (d / 2));
      if (hh > 0.12) L.push(part(box(0.1, hh, d / k - 0.015), wood[i % 4], [x, y + hh / 2, z]));
    }
    L.push(part(box(0.06, h * 0.9, 0.06), '#5e3820', [x * 1.015, y + h * 0.45, 0]));
  }
}
const walls = (L, w, d, y, h) => {
  for (const [n, ax] of [
    [w, 0],
    [d, 1],
  ])
    for (const s of [1, -1]) {
      const k = floor(n / 0.27);
      for (let i = 0; i < k; i++) {
        const u = -n / 2 + ((i + 0.5) * n) / k,
          e = rr(-0.012, 0.012);
        L.push(
          ax
            ? part(box(0.13, h, n / k - 0.012, 0.018), wood[floor(R() * 4)], [(s * w) / 2 + e, y + h / 2, u])
            : part(box(n / k - 0.012, h, 0.13, 0.018), wood[floor(R() * 4)], [u, y + h / 2, (s * d) / 2 + e]),
        );
      }
    }
  L.push(part(box(w - 0.1, h, d - 0.1), '#3b2415', [0, y + h / 2, 0]));
};
const post = (x, y, z, h, r = 0.13) =>
  part(
    limbTube(
      [
        [0, 0, 0],
        [rr(-0.02, 0.02), h * 0.5, rr(-0.02, 0.02)],
        [0, h, 0],
      ],
      r * 1.15,
      r,
      8,
      12,
    ),
    '#7c4a28',
    [x, y, z],
  );
const basket = (x, y, z, s = 1) => [
  part(
    new T3.LatheGeometry(
      [
        [0.01, 0],
        [0.24, 0],
        [0.33, 0.2],
        [0.36, 0.22],
        [0.33, 0.21],
        [0.22, 0.05],
        [0.01, 0.05],
      ].map((q) => new T3.Vector2(...q)),
      28,
    ),
    '#c9964c',
    [x, y, z],
    undefined,
    [s, s, s],
  ),
  part(torus(0.345, 0.022, 8, 30), '#a97539', [x, y + 0.215 * s, z], [PI / 2, 0, 0], [s, s, s]),
];
const jar = (x, z, s, c) =>
  part(
    new T3.LatheGeometry(
      [
        [0.01, 0],
        [0.16, 0],
        [0.27, 0.16],
        [0.3, 0.32],
        [0.24, 0.5],
        [0.16, 0.56],
        [0.19, 0.6],
        [0.14, 0.6],
        [0.12, 0.54],
      ].map((q) => new T3.Vector2(...q)),
      32,
    ),
    c,
    [x, 0, z],
    undefined,
    [s, s, s],
    CLS.leaf,
  );
const stack = (L, x, z, n, l, ry = 0) => {
  for (let j = 0, i = 0; i < n; j++)
    for (let k = 0; k < 6 - (j % 2) && i < n; k++, i++) {
      const X = x + (k + (j % 2) * 0.5) * 0.2,
        Y = 0.1 + j * 0.17;
      L.push(
        part(cyl(0.092, 0.098, l, 12), '#69402d', [X, Y, z + rr(-0.04, 0.04)], [PI / 2, 0, 0]),
        part(cyl(0.08, 0.08, l + 0.012, 12), '#e0b075', [X, Y, z], [PI / 2, 0, 0]),
      );
    }
};
{
  const L = [],
    G = [],
    w = 6.4,
    d = 4.4,
    y = 1.15;
  for (const x of [-3, -1, 1, 3])
    for (const z of [-2, 0, 2, 3.3])
      L.push(post(x, 0, z, y + 0.1), part(rock(0.3, x + z, 2), '#9a958c', [x, 0.04, z], undefined, [1, 0.6, 1]));
  L.push(part(box(w + 0.5, 0.16, d + 2.6), '#8a5530', [0, y, 0.65]));
  for (let i = 0; i < 22; i++)
    L.push(part(box(0.3, 0.05, d + 2.6, 0.012), wood[i % 4], [-3.26 + i * 0.311, y + 0.1 + rr(-0.006, 0.006), 0.65]));
  const s0 = L.length;
  walls(L, w, d, y + 0.1, 2.1);
  gable(L, w, d, y + 2.2, 2.3);
  roof(L, w + 1.3, d, y + 2, 2.6, 1.5);
  const S = L.splice(s0); // vỏ nhà
  for (const x of [-3.2, -1, 1, 3.2]) L.push(post(x, y, 3.2, 2.15, 0.09));
  L.push(part(box(6.8, 0.14, 0.14), '#7c4a28', [0, y + 2.1, 3.2]));
  for (const [a, b] of [
    [-3.2, -1],
    [1, 3.2],
  ]) {
    for (const q of [0.45, 0.85]) L.push(part(box(b - a, 0.085, 0.085), '#8a5530', [(a + b) / 2, y + q, 3.2]));
    for (let i = 1; i < 9; i++)
      L.push(
        part(
          new T3.LatheGeometry(
            [
              [0.028, 0],
              [0.028, 0.1],
              [0.045, 0.18],
              [0.022, 0.26],
              [0.03, 0.4],
            ].map((q) => new T3.Vector2(...q)),
            12,
          ),
          '#b5763f',
          [a + ((b - a) * i) / 9, y + 0.45, 3.2],
        ),
      );
  }
  for (let i = 0; i < 5; i++) L.push(part(box(1.9, 0.1, 0.42), wood[i % 4], [0, y - 0.05 - i * 0.24, 3.75 + i * 0.3]));
  for (const x of [-0.9, 0.9]) L.push(part(box(0.1, 0.16, 1.95), '#7c4a28', [x, 0.52, 4.35], [0.67, 0, 0]));
  const s1 = L.length;
  L.push(part(box(1.3, 1.8, 0.1), '#5e3820', [0, y + 0.97, d / 2 + 0.07]));
  // cánh cửa: mỗi cánh một nhóm quay quanh bản lề ở mép ngoài (x = ±0.6)
  for (const s of [-1, 1]) {
    const D = [],
      hx = s * 0.6;
    for (let i = 0; i < 3; i++) D.push(part(box(0.175, 1.66, 0.07, 0.012), '#8f3a22', [s * (0.11 + i * 0.185) - hx, 0, 0], undefined, undefined, CLS.wood));
    for (const q of [0.45, 1.45]) D.push(part(box(0.54, 0.09, 0.05), '#6d4024', [s * 0.29 - hx, q - 0.95, 0.05]));
    D.push(part(torus(0.045, 0.01, 8, 18), '#f6bd3a', [s * 0.08 - hx, -0.03, 0.07]), part(sph(0.022), '#f6bd3a', [s * 0.08 - hx, 0.02, 0.06]));
    const h = new T3.Group();
    h.position.set(HOUSE[0] + hx, y + 0.95, HOUSE[1] + d / 2 + 0.13);
    h.add(mk(D));
    houseDoor.push(h);
  }
  for (const x of [-2, 2]) {
    for (const [a, b, p, q] of [
      [1.35, 0.1, 0, 0.54],
      [1.35, 0.1, 0, -0.54],
      [0.1, 1.1, -0.62, 0],
      [0.1, 1.1, 0.62, 0],
      [0.05, 1, 0, 0],
      [1.2, 0.05, 0, 0.12],
    ])
      L.push(part(box(a, b, 0.12), '#5e3820', [x + p, y + 1.25 + q, d / 2 + 0.11]));
    for (const s of [1, -1])
      for (let i = 0; i < 4; i++)
        L.push(part(box(0.1, 1.1, 0.045, 0.01), '#8a5530', [x + s * (0.74 + i * 0.11), y + 1.25, d / 2 + 0.12]));
    L.push(part(box(1.35, 0.2, 0.27), '#8a5530', [x, y + 0.58, d / 2 + 0.24]));
    const pt = leafBlade(0.1, 0.07, 0.02, 3);
    for (let i = 0; i < 13; i++) {
      const X = x - 0.56 + i * 0.094,
        Z = d / 2 + 0.22 + rr(-0.06, 0.06),
        Y = y + 0.82 + rr(0, 0.1);
      for (let k = 0; k < 5; k++)
        L.push(part(pt, ['#f0b63c', '#e0602f', '#d9537a', '#f3e6cc'][i % 4], [X, Y, Z], [-0.4, k * 1.257, 0, 'YXZ']));
      L.push(
        part(sph(0.018, 8, 6), '#7a4a1a', [X, Y + 0.01, Z]),
        part(leafBlade(0.2, 0.06, 0.1, 4), '#5f9e3d', [X, y + 0.68, Z], [-0.9, i * 2.1, 0, 'YXZ']),
      );
    }
  }
  for (const x of [-2.1, 2.1]) {
    G.push(...lantern(x, y + 1.62, 3.35, 1.25));
    L.push(part(cyl(0.006, 0.006, 0.25, 4), '#5e3820', [x, y + 1.98, 3.35]));
  }
  for (let i = 0; i < 22; i++) {
    const X = 3.46,
      Y = y + 1.75 - (i % 5) * 0.17,
      Z = -1.3 + i * 0.12;
    L.push(
      part(
        cap(0.045, 0.14, 5, 12),
        i % 2 ? '#e3a633' : '#d08a22',
        [X, Y, Z],
        [rr(-0.25, 0.25), 0, rr(-0.15, 0.15)],
        undefined,
        4,
      ),
      part(leafBlade(0.16, 0.06, 0.02, 3), '#d6a659', [X, Y + 0.1, Z], [-1.5, i, 0, 'YXZ']),
    );
  }
  S.push(...L.splice(s1)); // khung cửa, cửa sổ, hoa, ngô treo vách
  stack(L, -2.75, 0.9, 27, 0.7);
  L.push(
    jar(1.5, 2.6, 1, '#6f3d22'),
    jar(2.15, 2.75, 0.8, '#8a5a34'),
    jar(2.5, 2.2, 1.15, '#54301d'),
    ...basket(0.2, 0, 1.6, 1.1),
    ...basket(2.6, y + 0.12, 2.75, 0.9),
  );
  for (let i = 0; i < 8; i++)
    L.push(
      part(
        sph(0.085, 14, 10),
        '#d8661f',
        [2.6 + cos(i * 2.4) * 0.15 * (i > 0), y + 0.3 + (i === 0) * 0.07, 2.75 + sin(i * 2.4) * 0.15 * (i > 0)],
        undefined,
        [1, 0.88, 1],
        7,
      ),
    );
  const W = [-2, 2].map((x) => part(new T3.BoxGeometry(1.15, 1, 0.05), '#fff', [x, y + 1.25, d / 2 + 0.085]));
  const g = grp(mk(L));
  houseShell = grp(mk(S), mk(G, glow), mk(W, winM, false));
  g.position.set(HOUSE[0], 0, HOUSE[1]);
  houseShell.position.copy(g.position);
  scene.add(g, houseShell, ...houseDoor);
  lampPos.push([HOUSE[0], 2.6, HOUSE[1] + 3.6]);
  // va chạm của nhà sàn (thân nhà, hiên, bậc thang) tính riêng trong main.js: stiltCol()
}
{
  const L = [],
    w = 5,
    d = 3.6;
  for (const x of [-2.4, 0, 2.4]) for (const z of [-1.7, 1.7]) L.push(post(x, 0, z, 2.5));
  for (let i = 0; i < 18; i++)
    L.push(part(box(0.26, 2.1 + rr(-0.06, 0.06), 0.08, 0.014), wood[i % 4], [-2.35 + i * 0.277, 1.06, -1.66]));
  for (const x of [-2.45, 2.45])
    for (let i = 0; i < 12; i++)
      L.push(part(box(0.08, 1.3 + rr(-0.05, 0.05), 0.26, 0.014), wood[(i * 3) % 4], [x, 0.65, -1.55 + i * 0.285]));
  L.push(part(box(w + 0.2, 0.14, 0.14), '#7c4a28', [0, 2.42, 1.7]));
  gable(L, w, d, 2.4, 1.6);
  roof(L, w + 1, d, 2.35, 1.8, 0.9);
  for (const [x, y, z, r] of [
    [-1.5, 0.45, -0.8, 0.1],
    [-0.4, 0.45, -0.9, -0.1],
    [-1, 1.2, -0.85, 0.2],
  ]) {
    L.push(
      part(
        warp(new T3.CylinderGeometry(0.45, 0.45, 0.95, 40, 8), (v) => {
          const k = 1 + 0.035 * sin(atan2(v.z, v.x) * 17 + v.y * 9);
          v.x *= k;
          v.z *= k;
        }),
        '#d9b04a',
        [x, y, z],
        [0, r, PI / 2],
      ),
    );
    for (const q of [-0.25, 0.25]) L.push(part(torus(0.458, 0.014, 6, 36), '#8a5530', [x + q, y, z], [0, PI / 2 + r, 0]));
    for (let i = 0; i < 30; i++) {
      const a = rr(0, 6.28);
      L.push(
        part(
          straw,
          '#e7b84c',
          [x + rr(-0.45, 0.45), y + cos(a) * 0.46, z + sin(a) * 0.46],
          [rr(-1, 1), rr(-1, 1), rr(1, 2)],
          [0.8, 0.8, 0.8],
        ),
      );
    }
  }
  for (const [a, b, z] of [
    [1.6, 0.09, 0.8],
    [1.6, 0.09, 1.4],
  ])
    L.push(part(box(a, 0.4, b), '#8a5530', [1.3, 0.28, z]));
  L.push(
    part(box(1.5, 0.08, 0.6), '#7c4a28', [1.3, 0.12, 1.1]),
    part(box(0.09, 0.4, 0.6), '#8a5530', [0.53, 0.28, 1.1]),
    part(box(0.09, 0.4, 0.6), '#8a5530', [2.07, 0.28, 1.1]),
  );
  for (let i = 0; i < 90; i++)
    L.push(
      part(
        straw,
        i % 2 ? '#d9b04a' : '#e7b84c',
        [1.3 + rr(-0.68, 0.68), 0.36 + rr(0, 0.1), 1.1 + rr(-0.22, 0.22)],
        [rr(-1.6, 1.6), 0, rr(-1.6, 1.6)],
      ),
    );
  for (let i = 0; i < 3; i++)
    L.push(
      part(
        limbTube(
          [
            [-2.1 + i * 0.25, 0, -1.4],
            [-2.1 + i * 0.25, 1.4, -1.55],
          ],
          0.022,
          0.018,
          4,
          8,
        ),
        '#b5763f',
      ),
    );
  const g = mk(L);
  g.position.set(BARN[0], 0, BARN[1]);
  scene.add(g);
  for (const x of [-2.2, -0.8, 0.8, 2.2]) solid(BARN[0] + x, BARN[1] - 1, 1.2);
}
{
  const L = [],
    G = [];
  for (const x of [-1.3, 1.3]) L.push(post(x, 0, 0.5, 2.5, 0.06), post(x, 0, -0.6, 2.9, 0.06));
  const aw = warp(new T3.BoxGeometry(0.4, 0.02, 1.95, 3, 1, 12), (v) => {
      v.y -= 0.12 * (1 - (v.z / 0.97) ** 2);
    }),
    fl = warp(new T3.BoxGeometry(0.4, 0.3, 0.015, 12, 6, 1), (v) => {
      if (v.y < 0) v.y -= 0.06 * cos((v.x / 0.2) * PI * 0.5);
    });
  for (let i = 0; i < 8; i++) {
    const c = i % 2 ? '#fff0d0' : '#e2502e';
    L.push(part(aw, c, [-1.4 + i * 0.4, 2.72, 0], [0.24, 0, 0]), part(fl, c, [-1.4 + i * 0.4, 2.33, 0.95]));
  }
  L.push(part(box(2.9, 0.1, 1.05), '#b5763f', [0, 0.95, 0.35]));
  for (let i = 0; i < 11; i++) L.push(part(box(0.25, 0.9, 0.06, 0.012), wood[i % 4], [-1.3 + i * 0.26, 0.48, 0.8]));
  const ba = [
    ['#e0741a', -0.95, 0.12],
    ['#f6ead4', 0, 0.11],
    ['#d9b04a', 0.95, 0.09],
  ];
  for (const [c, x, r] of ba) {
    L.push(...basket(x, 1, 0.35, 1.05));
    for (let i = 0; i < 14; i++) {
      const d = i < 1 ? 0 : i < 6 ? 0.13 : 0.24,
        a = i * 1.257 + (i > 5 ? 0.3 : 0);
      L.push(
        part(
          sph(r, 18, 12),
          c,
          [x + cos(a) * d, 1.26 - d * 0.25, 0.35 + sin(a) * d],
          [0, 0, 0],
          [1, 0.82, 1],
          c === '#f6ead4' ? 0 : 7,
        ),
      );
    }
  }
  L.push(
    part(box(0.9, 0.34, 0.04), '#5e3820', [0, 0.52, 0.86]),
    part(cyl(0.008, 0.008, 0.5, 5), '#5e3820', [-1.3, 2.25, 0.75]),
    part(cyl(0.008, 0.008, 0.5, 5), '#5e3820', [1.3, 2.25, 0.75]),
  );
  G.push(...lantern(-1.3, 1.85, 0.75), ...lantern(1.3, 1.85, 0.75));
  const g = grp(mk(L), mk(G, glow));
  g.position.set(SHOP[0], 0, SHOP[1]);
  scene.add(g);
  lampPos.push([SHOP[0], 2, SHOP[1] + 1.2]);
  for (const x of [-1, 0, 1]) solid(SHOP[0] + x, SHOP[1], 0.95);
}
// ---------- lửa trại ----------
export const flame = new T3.Group(),
  embers = { value: 0 };
{
  const L = [];
  for (let i = 0; i < 13; i++)
    L.push(
      part(
        rock(rr(0.16, 0.24), i + 40),
        i % 2 ? '#8d8880' : '#a59f94',
        [cos(i * 0.483) * 0.74, 0.08, sin(i * 0.483) * 0.74],
        [0, i, 0],
      ),
    );
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047;
    L.push(
      part(
        limbTube(
          [
            [cos(a) * 0.55, 0.06, sin(a) * 0.55],
            [cos(a) * 0.2, 0.3, sin(a) * 0.2],
            [cos(a) * -0.06, 0.52, sin(a) * -0.06],
          ],
          0.085,
          0.06,
          8,
          10,
        ),
        '#3d261a',
        undefined,
        undefined,
        undefined,
        5,
      ),
    );
  }
  for (let i = 0; i < 24; i++) L.push(part(rock(rr(0.02, 0.05), i, 1), '#2a211c', [rr(-0.4, 0.4), 0.04, rr(-0.4, 0.4)]));
  const seat = warp(new T3.CylinderGeometry(0.27, 0.28, 1.5, 32, 8), (v) => {
    const a = atan2(v.z, v.x),
      k = 1 + 0.04 * sin(a * 6 + v.y) + 0.025 * sin(a * 13);
    v.x *= k;
    v.z *= k;
  });
  for (const a of [0.4, 2.2, 4.1])
    L.push(
      part(seat, '#69402d', [cos(a) * 2.1, 0.27, sin(a) * 2.1], [PI / 2, 0, a]),
      part(cyl(0.245, 0.245, 1.515, 28), '#e0b075', [cos(a) * 2.1, 0.27, sin(a) * 2.1], [PI / 2, 0, a]),
    );
  const g = mk(L);
  g.position.set(FIRE[0], 0, FIRE[1]);
  scene.add(g);
  const fm = new T3.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T3.DoubleSide,
    blending: T3.AdditiveBlending,
    uniforms: { uT: U.t },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${NOISE}uniform float uT;varying vec2 v;void main(){vec2 p=v;float n=ns(vec2(p.x*3.5,p.y*2.6-uT*2.3))*.6+ns(vec2(p.x*8.,p.y*6.-uT*4.2))*.4;float x=abs(p.x-.5+(n-.5)*.34*p.y)*2.;float s=1.-smoothstep(.0,.62*(1.-p.y*.82)*smoothstep(-.12,.16,p.y),x);s*=1.-smoothstep(.55,1.,p.y+n*.28);s*=smoothstep(.0,.06,p.y);vec3 c=mix(vec3(1.6,.22,.02),vec3(3.4,1.7,.35),smoothstep(.25,.95,s));gl_FragColor=vec4(c*s,s);}`,
  });
  for (let i = 0; i < 3; i++) {
    const m = new T3.Mesh(new T3.PlaneGeometry(1, 1.5).translate(0, 0.75, 0), fm);
    m.rotation.y = (i * PI) / 3;
    flame.add(m);
  }
  flame.position.set(FIRE[0], 0.12, FIRE[1]);
  scene.add(flame);
  solid(...FIRE, 0.95);
  for (const a of [2.2, 4.1]) solid(FIRE[0] + cos(a) * 2.1, FIRE[1] + sin(a) * 2.1, 0.6);
}

// ---------- hoa và sỏi quanh vườn ----------
{
  const F = [],
    pt = leafBlade(0.1, 0.06, 0.03, 4),
    st = leafBlade(0.26, 0.035, 0.12, 4),
    ns1 = (x, z) => sin(x * 0.5 + z * 0.3) * cos(z * 0.6 - x * 0.2);
  for (let k = 0; k < 210; k++) {
    const a = rr(0, 6.28),
      r = rr(7, 25),
      x = cos(a) * r,
      z = sin(a) * r;
    if (dirt(x, z) > 0.1 || hypot(x - POND[0], z - POND[1]) < PR + 1) continue;
    const hh = rr(0.35, 0.62),
      c = ['#f3ead2', '#d9547c', '#e9b53a', '#9a72cf'][floor(ns1(x * 0.6, z * 0.6) * 2 + 2) % 4],
      lx = rr(-0.08, 0.08),
      y = H(x, z);
    F.push(
      part(
        limbTube(
          [
            [x, y, z],
            [x + lx * 0.4, y + hh * 0.6, z],
            [x + lx, y + hh, z],
          ],
          0.007,
          0.005,
          5,
          4,
        ),
        '#5f9e3d',
      ),
      part(st, '#5f9e3d', [x, y + hh * 0.2, z], [-0.7, k, 0, 'YXZ']),
    );
    for (let j = 0; j < 8; j++) F.push(part(pt, c, [x + lx, y + hh, z], [-0.25, j * 0.785, 0, 'YXZ']));
    F.push(part(sph(0.024, 10, 6), '#c9861f', [x + lx, y + hh + 0.012, z], undefined, [1, 0.6, 1]));
  }
  for (let k = 0; k < 900; k++) {
    const x = rr(-34, 34),
      z = rr(-34, 34);
    if (dirt(x, z) < 0.35 || hypot(x - FIRE[0], z - FIRE[1]) < 1) continue;
    F.push(part(rock(rr(0.02, 0.085), k % 9, 1), ['#9a958c', '#b4aea2', '#837f7a'][k % 3], [x, H(x, z) + 0.03, z], [0, k, 0]));
  }
  const fm = mk(F, vm, false);
  fm.layers.set(1);
  scene.add(fm);
}
