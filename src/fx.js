// Hiệu ứng tính trong shader, dùng chung cho nhiều chỗ: khói, hơi nước, tàn lửa, bong bóng (puffs), dung nham (lavaM), thác nước (fallM).
// places.js cập nhật thời gian và độ sáng (uAmb) mỗi khung hình.
import { T3, C, rng } from './kit.js';
import { U } from './materials.js';

/* ---------- khói, hơi nước, tia lửa, bong bóng: tính hết trong shader ---------- */
export const uAmb = { value: 1 };
/** o: n hạt, r bán kính chỗ phun, v [x, y, z] vận tốc, life giây, s0→s1 cỡ, c0→c1 màu, a độ đậm, add cộng sáng, sw lắc ngang, bub hình bong bóng. */
export function puffs(o) {
  const g = new T3.InstancedBufferGeometry(),
    q = new T3.PlaneGeometry(1, 1),
    r = rng(o.seed || 3),
    S = new Float32Array(o.n * 4);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  for (let i = 0; i < S.length; i++) S[i] = r();
  g.setAttribute('aS', new T3.InstancedBufferAttribute(S, 4));
  g.instanceCount = o.n;
  const m = new T3.Mesh(
    g,
    new T3.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: o.add ? T3.AdditiveBlending : T3.NormalBlending,
      uniforms: {
        uT: U.t,
        uAmb,
        uR: { value: new T3.Vector3(...(o.box || [o.r, 0, o.r])) },
        uV: { value: new T3.Vector3(...o.v) },
        uL: { value: o.life },
        uS: { value: new T3.Vector2(o.s0, o.s1) },
        uA: { value: o.a ?? 0.5 },
        uC0: { value: C(o.c0) },
        uC1: { value: C(o.c1 || o.c0) },
        uW: { value: o.sw || 0 },
        uG: { value: o.grav || 0 },
      },
      vertexShader: `attribute vec4 aS;uniform float uT,uL,uW,uG;uniform vec3 uR,uV;uniform vec2 uS;varying vec2 vU;varying float vA;varying float vS;
void main(){float a=fract(uT/uL*(.8+aS.w*.4)+aS.w*7.3+aS.x*3.1);float an=aS.x*6.283,q=sqrt(aS.y);vec3 p=vec3(cos(an)*q*uR.x,(aS.z-.5)*uR.y,sin(an)*q*uR.z);
float T=a*uL;p+=uV*T*(.7+aS.z*.6)+vec3(cos(an),0.,sin(an))*uG*.12*T;p.y-=.5*uG*T*T;p.x+=sin(T*1.3+aS.x*20.)*uW*a;p.z+=cos(T*1.1+aS.y*20.)*uW*a;
vec4 mv=modelViewMatrix*vec4(p,1.);float s=mix(uS.x,uS.y,sqrt(a))*(.7+aS.z*.6);float r=aS.x*6.+T*.15;vec2 c=position.xy;c=vec2(c.x*cos(r)-c.y*sin(r),c.x*sin(r)+c.y*cos(r));mv.xy+=c*s;vU=uv;vA=a;vS=aS.w;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 uC0,uC1;uniform float uA,uAmb;varying vec2 vU;varying float vA,vS;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vU*2.-1.;float d=length(q);${
        o.bub
          ? 'float e=smoothstep(1.,.86,d)*(.18+.82*smoothstep(.55,.95,d))+smoothstep(.2,.05,length(q-vec2(-.35,.4)));'
          : 'float n=ns(vU*4.+vS*30.)*.6+ns(vU*9.+vS*50.)*.4;float e=smoothstep(1.,.15,d+(n-.5)*.7);'
      }float al=e*uA*smoothstep(0.,.14,vA)*smoothstep(1.,.45,vA);if(al<.004)discard;vec3 c=mix(uC0,uC1,vA)${o.bub || o.add ? '' : '*(.8+.35*(vU.y-.5))'}*${o.add ? '1.' : 'uAmb'};gl_FragColor=vec4(c,al);}`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 4;
  return m;
}

/* ---------- dung nham ---------- */
export const lavaM = new T3.ShaderMaterial({
  fog: true,
  uniforms: T3.UniformsUtils.merge([T3.UniformsLib.fog, { uT: { value: 0 }, uF: { value: 0.15 } }]),
  vertexShader: `varying vec2 vP;varying float vE;attribute float aE;
#include <fog_pars_vertex>
void main(){vE=aE;vP=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uT,uF;varying vec2 vP;varying float vE;
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.5+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.16+ns(p*9.)*.06;}
void main(){vec2 p=vP;p.y-=uT*uF;vec2 w=vec2(fb(p*.5+uT*.03),fb(p*.5+9.-uT*.025));float a=fb(p*.55+w*2.2),b=abs(ns(p*.9+w*3.)-.5)*2.;
float hot=smoothstep(.62,.2,a)*.9+smoothstep(.16,0.,b)*.8;hot*=.8+.2*sin(uT*.9+a*9.);hot=clamp(hot-vE*.9,0.,1.4);
vec3 c=mix(vec3(.028,.012,.01),vec3(.75,.06,.008),smoothstep(0.,.4,hot));c=mix(c,vec3(2.6,.62,.06),smoothstep(.35,.85,hot));c=mix(c,vec3(3.4,1.9,.5),smoothstep(.9,1.35,hot));gl_FragColor=vec4(c,1.);
#include <fog_fragment>
}`,
});
/* ---------- thác nước ---------- */
export const fallM = new T3.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T3.DoubleSide,
  fog: true,
  uniforms: T3.UniformsUtils.merge([T3.UniformsLib.fog, { uT: { value: 0 }, uAmb: { value: 1 } }]),
  vertexShader: `varying vec2 vP;
#include <fog_pars_vertex>
void main(){vP=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uT,uAmb;varying vec2 vP;
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float q=abs(vP.x*2.-1.);float a=ns(vec2(vP.x*16.,vP.y*5.-uT*2.4)),b=ns(vec2(vP.x*42.,vP.y*9.-uT*3.6)),s=a*.6+b*.4;
vec3 c=mix(vec3(.16,.42,.46),vec3(.95,1.,1.),smoothstep(.3,.72,s+vP.y*.25))*uAmb;float al=smoothstep(1.,.72,q+ (a-.5)*.35)*(.62+.38*s)*smoothstep(0.,.05,vP.y);gl_FragColor=vec4(c,al);
#include <fog_fragment>
}`,
});

