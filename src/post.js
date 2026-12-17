// Hậu kỳ: bóng khe (AO), quầng sáng (bloom), chỉnh màu phim, khử răng cưa. QUALITY là các mức đồ hoạ.
import * as T3 from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { N8AOPass } from 'n8ao';

export const QUALITY = [
  { n: 'Rất cao', pr: 1.5, ao: 1, bloom: 1, aa: 1, grass: 1, shadow: 3072, fur: 1, mirror: 1 },
  { n: 'Cao', pr: 1, ao: 1, bloom: 1, aa: 1, grass: 0.8, shadow: 2048, fur: 1, mirror: 1 },
  { n: 'Vừa', pr: 1, ao: 0, bloom: 1, aa: 1, grass: 0.5, shadow: 2048, fur: 1, mirror: 0 },
  { n: 'Nhẹ', pr: 0.8, ao: 0, bloom: 0, aa: 1, grass: 0.28, shadow: 1024, fur: 0, mirror: 0 },
  { n: 'Rất nhẹ', pr: 0.6, ao: 0, bloom: 0, aa: 0, grass: 0.14, shadow: 1024, fur: 0, mirror: 0 },
];
const Grade = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, night: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float exposure,night,t;varying vec2 v;
  vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(b*x,0.,1.);}
  void main(){vec3 c=max(texture2D(tDiffuse,v).rgb,0.)*exposure;c=aces(c*2.05);float l=dot(c,vec3(.21,.72,.07));c=mix(vec3(l),c,1.02);
  c+=mix(vec3(.004,.008,.022),vec3(.016,.006,-.008),smoothstep(0.,.7,l))*(1.-night*.4);vec2 q=v-.5;c*=1.-dot(q,q)*.5;
  c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(v*913.7+t,vec2(12.98,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`,
};
export function makePost(gl, scene, cam) {
  const comp = new EffectComposer(gl),
    plain = new RenderPass(scene, cam),
    ao = new N8AOPass(scene, cam, 4, 4),
    bloom = new UnrealBloomPass(new T3.Vector2(4, 4), 0.28, 0.65, 1.05),
    grade = new ShaderPass(Grade),
    aa = new SMAAPass(4, 4);
  Object.assign(ao.configuration, {
    aoRadius: 1.1,
    distanceFalloff: 1,
    intensity: 1.7,
    halfRes: true,
    gammaCorrection: false,
    aoSamples: 12,
    denoiseSamples: 6,
    denoiseRadius: 10,
    color: new T3.Color('#1a1020'),
  });
  [plain, ao, bloom, grade, aa].forEach((p) => comp.addPass(p));
  return {
    grade,
    render: () => comp.render(),
    set(q) {
      plain.enabled = !q.ao;
      ao.enabled = !!q.ao;
      bloom.enabled = !!q.bloom;
      aa.enabled = !!q.aa;
    },
    size(w, h, pr) {
      comp.setPixelRatio(pr);
      comp.setSize(w, h);
    },
  };
}
