// Vật liệu và shader. Bảng màu bốn mùa nằm ở PAL.
import { T3, C, V, bake, grp, CLS, part } from './kit.js';
import { detailTexture, twigTexture, leafTexture } from './textures.js';

/** Uniform dùng chung cho mọi shader, main.js cập nhật mỗi khung hình. */
export const U = {
  t: { value: 0 },
  ga: { value: C(0) },
  gb: { value: C(0) },
  la: { value: C(0) },
  lb: { value: C(0) },
  lc: { value: C(0) },
  rice: { value: C(0) },
  snow: { value: 0 },
  pl: { value: V() },
  res: { value: new T3.Vector2(1, 1) },
  pd: { value: 8 },
  cur: { value: new T3.Vector2(999, 0) },
  sd: { value: V(0, 1, 0) },
  sc: { value: C(0) },
  det: { value: null },
  far: { value: 0.24 }, // núi xa còn hiện qua sương bao nhiêu (terrain.js)
};
// ga/gb: gốc/ngọn cỏ; la/lb/lc: ba màu tán lá; rice: ruộng bậc thang; fall: lá rơi
export const PAL = [
  { ga: '#4d7a28', gb: '#9fc653', la: '#e58aa8', lb: '#f7c9d6', lc: '#86b552', rice: '#86bd4c', fall: '#f4b3c6' },
  { ga: '#2f6a26', gb: '#83b545', la: '#37803a', lb: '#69a63f', lc: '#296b3d', rice: '#a9c74a', fall: '#8fc04f' },
  { ga: '#7d4d1d', gb: '#dba245', la: '#c04a22', lb: '#e98f25', lc: '#b5502a', rice: '#e8b038', fall: '#d9702a' },
  { ga: '#a9bac6', gb: '#eef4f8', la: '#dde8ef', lb: '#bccdd9', lc: '#f3f8fc', rice: '#dfe9ef', fall: '#ffffff' },
];
export const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const DEC = `uniform float uT,uSnow,uPD,uFar;uniform vec3 uGA,uGB,uLA,uLB,uLC,uRice,uPl,uSD,uSC;uniform vec2 uRes,uCur;uniform sampler2D uM;uniform mediump sampler2DArray uDet;${NOISE}
`;
// Đổi chênh lệch độ cao thành pháp tuyến nổi khối. Tam giác nhỏ hơn một điểm ảnh cho đạo hàm bằng 0:
// khi đó giữ nguyên N, vì normalize(0) ra NaN và bloom sẽ loang NaN thành cả khung hình đen.
const BUMP = `vec3 bumpN(vec3 N,vec2 dh,float fd){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a)*fd;vec3 g=sign(d)*(dh.x*a+dh.y*b),r=abs(d)*N-g;return dot(r,r)>1e-20?normalize(r):N;}
`;
const BACK = `{vec3 sv=(viewMatrix*vec4(uSD,0.)).xyz;float bk=pow(max(dot(-normalize(vViewPosition),sv),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*uSC*(.07+bk*.75)*BK;}
`;
/** Chèn GLSL vào vật liệu có sẵn của three.js. o: {vh,v,fh,color,rough,normal,back,mask} */
export function inj(m, o) {
  const uni = {
    uT: U.t,
    uGA: U.ga,
    uGB: U.gb,
    uLA: U.la,
    uLB: U.lb,
    uLC: U.lc,
    uRice: U.rice,
    uSnow: U.snow,
    uPl: U.pl,
    uRes: U.res,
    uPD: U.pd,
    uCur: U.cur,
    uSD: U.sd,
    uSC: U.sc,
    uDet: U.det,
    uFar: U.far,
    uM: { value: o.mask || null },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, o.u || {});
    s.vertexShader =
      DEC + (o.vh || '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || ''));
    let f = s.fragmentShader;
    const add = (k, c) => {
      if (c) f = f.replace(`#include <${k}>`, `#include <${k}>\n${c}`);
    };
    add('color_fragment', o.color);
    add('roughnessmap_fragment', o.rough);
    add('normal_fragment_begin', o.soft ? 'normal=normalize(vNormal);' : '');
    add('normal_fragment_maps', o.normal);
    add(
      'emissivemap_fragment',
      o.glow
        ? 'totalEmissiveRadiance*=diffuseColor.rgb*(.45+.9*pow(max(dot(normalize(vViewPosition),normal),0.),1.5));'
        : o.back
          ? BACK.replace('BK', o.back.toFixed(2))
          : o.emis || '',
    );
    if (o.fog) f = f.replace('#include <fog_fragment>', `#ifdef USE_FOG\n${o.fog}\n#endif`);
    s.fragmentShader = DEC + (o.fh || '') + '\n' + f.replace('void main() {', BUMP + 'void main() {');
  };
  m.customProgramCacheKey = () => JSON.stringify(o, (k, v) => (k === 'mask' || k === 'u' ? !!v : v));
  return m;
}

U.det.value = detailTexture();
const WN = 'attribute vec2 aU;attribute float aC;varying vec2 vU;flat varying float vC;varying vec3 vWN;';
const FN = 'varying vec2 vU;flat varying float vC;varying vec3 vWN;vec4 dt;';
const detail = {
  vh: WN,
  fh: FN,
  v: `vU=aU*(aC==3.?2.2:aC==2.?.8:1.);vC=aC;
#ifdef USE_INSTANCING
vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
#else
vWN=normalize(mat3(modelMatrix)*objectNormal);
#endif
`, // xuống dòng cuối: nơi khác nối thêm shader vào sau
  color:
    'dt=texture(uDet,vec3(vU,vC));diffuseColor.rgb*=dt.g*2.;float sn=uSnow*smoothstep(.45,.75,vWN.y+(dt.r-.5)*.3)*((vC>.5&&vC<2.5)||vC==4.||vC==5.?1.:0.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.96),sn);',
  rough: 'roughnessFactor=mix(dt.b,.8,sn);',
  normal:
    '{vec2 a=dFdx(vU),b=dFdy(vU);float q=(vC==2.||vC==5.||vC==6.)?.05:vC==3.?.006:vC==8.?0.:.018;normal=bumpN(normal,(vec2(texture(uDet,vec3(vU+a,vC)).r,texture(uDet,vec3(vU+b,vC)).r)-dt.r)*q,faceDirection);}',
};
const std = (p, o) => inj(new T3.MeshStandardMaterial({ envMapIntensity: 0.55, ...p }), o);
export const vm = std({ vertexColors: true }, detail);
export const glow = std({ vertexColors: true, emissive: 0xffa060, emissiveIntensity: 0.25 }, { ...detail, v: detail.v, glow: 1 });
export const winM = new T3.MeshStandardMaterial({
  color: '#cfe3e6',
  roughness: 0.12,
  emissive: 0xff9a3c,
  emissiveIntensity: 0,
  envMapIntensity: 1.2,
});
export const pineMat = std({ vertexColors: true }, detail);

export const mk = (L, m = vm, cs = true) => {
  const o = new T3.Mesh(L.isBufferGeometry ? L : bake(L), m);
  o.castShadow = cs;
  o.receiveShadow = true;
  return o;
};

// ---------- lông: nhiều lớp vỏ xếp chồng, mỗi lớp giữ lại các chấm là sợi lông ----------
export const furLayers = { n: 18 };
const furs = [];
export const setFur = (n) => furs.forEach((g) => (g.instanceCount = n ? furLayers.n : 0));
const furMats = {};
// độ dài, độ dày, mặt để ở uniform uF chứ không viết thẳng vào shader: mọi loại lông chung một chương trình,
// con vật mới hiện ra lần đầu không phải biên dịch lại (mỗi lần mất 0,2-0,35 giây)
function furMat(len, den, face) {
  const k = len + '|' + den + '|' + face;
  return (furMats[k] ||= std(
    { vertexColors: true, roughness: 0.95, envMapIntensity: 0.35 },
    {
      u: { uF: { value: new T3.Vector3(len, den, face) } },
      vh: 'uniform vec3 uF;varying vec3 vB;varying float vL;',
      fh: `uniform vec3 uF;varying vec3 vB;varying float vL;float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}`,
      v: `vL=(float(gl_InstanceID)+1.)/${furLayers.n}.;vB=position;vec3 cb=vec3(0.,-.75,-.55);cb-=objectNormal*dot(cb,objectNormal);float cl=ns(position.xy*9.+position.z*7.);float fc=uF.z>0.?mix(1.,.3,smoothstep(-.02,max(uF.z,.01),position.z)):1.;transformed+=objectNormal*uF.x*vL*(.65+.6*cl)*fc+cb*fc*uF.x*.95*vL*vL+vec3(sin(uT*2.+position.y*6.),0.,cos(uT*1.7+position.x*5.))*uF.x*.08*vL*vL;`,
      color: `vec3 q=vB*uF.y;vec3 c=floor(q);float rnd=h3(c);vec3 o=vec3(h3(c+7.),h3(c+13.),h3(c+29.))*.5+.25;float d=length(fract(q)-o);if(rnd<vL*.92||d>.62*(1.-vL*.72))discard;diffuseColor.rgb*=mix(.62,1.3,vL)*(.85+.36*rnd);`,
    },
  ));
}
export function fur(geo, len = 0.05, den = 70, face = 0) {
  const g = new T3.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.instanceCount = furLayers.n;
  furs.push(g);
  const o = new T3.Mesh(g, furMat(len, den, face));
  o.receiveShadow = true;
  o.frustumCulled = false;
  const skin = mk([part(geo, null, [0, 0, 0], [0, 0, 0], [1, 1, 1], CLS.plain)]);
  return grp(skin, o);
}

// ---------- lá cây ----------
// lá cây che giữa máy quay và nhân vật thì khoét lỗ, gần máy quay thì mờ dần; uPD âm (góc nhìn thứ nhất) thì tắt cả hai
const CLEAR = `if(uPD>0.){vec2 sc=(gl_FragCoord.xy/uRes-vec2(.5,.47))*vec2(uRes.x/uRes.y,1.);float z=1./gl_FragCoord.w;if(z<uPD-.9&&length(sc)<.3*smoothstep(0.,.02,h2(floor(gl_FragCoord.xy))-smoothstep(.2,.3,length(sc))))discard;if(z<2.2&&h2(floor(gl_FragCoord.xy))>z/2.2)discard;}`;
/** Thân, cành của lớp cây gần: như vm, thêm phần mờ dần khi sát máy quay (tách riêng vì discard làm chậm máy yếu). */
export const treeM = std({ vertexColors: true }, { ...detail, color: `${detail.color}if(uPD>0.){float z=1./gl_FragCoord.w;if(z<2.4&&h2(floor(gl_FragCoord.xy))>(z-1.3)/1.1)discard;}` });
export const leafMat = inj(new T3.MeshLambertMaterial({ side: T3.DoubleSide, map: twigTexture(), alphaTest: 0.42 }), {
  soft: 1,
  back: 0.5,
  vh: 'attribute vec2 aK;varying vec2 vK;varying float vP;',
  fh: 'varying vec2 vK;varying float vP;',
  v: 'float w=sin(uT*1.3+instanceMatrix[3].x+position.y*1.1)*.05+sin(uT*3.1+position.x*4.+instanceMatrix[3].z)*.022;transformed.x+=w*position.y*.4;transformed.z+=w*position.y*.25;transformed.y+=sin(uT*2.3+position.x*5.+position.z*4.)*.012;vK=aK;vP=h2(floor(instanceMatrix[3].xz*.37));',
  color: `float lum=diffuseColor.r;float k=vK.x;vec3 lc=vP<.33?mix(uLA,uLB,k*.6):vP<.66?mix(uLB,uLA,k*.5):mix(uLC,uLA,k*.5);diffuseColor.rgb=lc*(.35+lum*.95)*(.42+.72*vK.y);${CLEAR}`,
});
export const litterMat = new T3.MeshLambertMaterial({ side: T3.DoubleSide, map: leafTexture(), alphaTest: 0.4 });
export const MASKS = { WN, FN, detail, CLEAR };
export { std };
