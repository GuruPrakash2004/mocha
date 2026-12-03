import * as THREE from 'three'

/** One shared clock so every shader animates in lock-step (and honours reduced motion). */
export const GT = { value: 0 }

const GLSL = /* glsl */ `
varying vec2 vLq;
uniform float uTime, uEsp, uChoc, uMilk, uArt, uSwirl, uRip;
uniform sampler2D uArtTex;
float gRough;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
vec2 rot(vec2 p,float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c)*p; }

vec3 liquidColor(vec2 p){
  float r = length(p);
  float t = uTime*0.15;
#if LIQ_MODE == 0
  vec2 q = rot(p, uSwirl*(1.2-r)*2.0 + t);
  float w1 = fbm(q*3.0 + vec2(t,0.0));
  float w2 = fbm(rot(p,-r*3.0 - t*1.3)*4.0 + 3.7);
  // espresso + crema
  float cn = fbm(p*7.0 + 2.0);
  float tiger = smoothstep(0.55,0.8,fbm(p*22.0));
  vec3 crema = mix(vec3(0.16,0.065,0.022), vec3(0.42,0.22,0.085), cn);
  crema = mix(crema, vec3(0.07,0.028,0.01), tiger*0.5);
  crema *= 0.65 + 0.7*smoothstep(0.9,0.2,r);
  vec3 col = mix(vec3(0.05,0.022,0.011), crema, smoothstep(0.15,0.9,uEsp));
  gRough = mix(0.14, 0.42, smoothstep(0.3,0.9,uEsp));
  // chocolate takes over from the centre outward, with a swirling front
  float fc = r*0.85 + (w1-0.5)*0.75;
  float mc = (1.0 - smoothstep(uChoc*1.4-0.35, uChoc*1.4, fc)) * smoothstep(0.0,0.08,uChoc);
  vec3 choc = vec3(0.07,0.03,0.015) * (0.75 + 0.6*w2) + vec3(0.03,0.008,0.0)*w1;
  col = mix(col, choc, mc);
  gRough = mix(gRough, 0.13, mc);
  // steamed milk: marbled caramel/cream that settles into an even mocha tone
  float fm = r*0.8 + (w2-0.5)*0.9;
  float mm = (1.0 - smoothstep(uMilk*1.5-0.4, uMilk*1.5, fm)) * smoothstep(0.0,0.06,uMilk);
  float marble = smoothstep(0.35,0.65, fbm(rot(p, r*4.0 + uMilk*6.0 + t)*5.0));
  vec3 milk = mix(vec3(0.20,0.10,0.045), vec3(0.62,0.40,0.22), marble);
  vec3 settled = mix(vec3(0.34,0.19,0.095), vec3(0.50,0.31,0.17), smoothstep(0.2,0.9,fbm(p*3.0)));
  milk = mix(milk, settled, smoothstep(0.55,1.0,uMilk));
  col = mix(col, milk, mm);
  gRough = mix(gRough, 0.34, mm);
  col *= 1.0 - 0.45*smoothstep(0.84,1.0,r);            // meniscus darkening at the wall
  vec3 art = texture2D(uArtTex, p*0.5+0.5).rgb;
  col = mix(col, art, uArt);
  gRough = mix(gRough, 0.38, uArt);
  col *= 1.0 + 0.10*sin(r*46.0 - uTime*7.0)*exp(-r*4.5)*uRip; // ripples from the pour
  return col;
#elif LIQ_MODE == 1
  // steaming milk in the pitcher: silky white vortex
  float ang = atan(p.y,p.x);
  float sw = sin(ang*3.0 + r*9.0 - uTime*1.6)*0.5+0.5;
  float n = fbm(rot(p, r*5.0 - uTime*0.7)*4.0);
  gRough = 0.38;
  vec3 col = mix(vec3(0.70,0.64,0.55), vec3(0.88,0.84,0.76), n);
  col += 0.05*sw*(1.0-r);
  col *= 1.0 - 0.25*smoothstep(0.85,1.0,r);
  return col;
#else
  // melted chocolate: dark, glossy, slow vortex
  float n = fbm(rot(p, r*4.0 - uTime*0.35)*3.5);
  gRough = 0.11;
  vec3 col = mix(vec3(0.045,0.018,0.008), vec3(0.11,0.05,0.022), n);
  col *= 1.0 - 0.3*smoothstep(0.85,1.0,r);
  return col;
#endif
}
`

/** Liquid surface that keeps full PBR lighting + env reflections; only colour/roughness are procedural. */
export function makeLiquidMaterial(mode, uniforms) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
    ior: 1.33,
  })
  m.defines = { LIQ_MODE: mode }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLq;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLq = position.xy;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = liquidColor(vLq);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = gRough;')
  }
  m.customProgramCacheKey = () => 'mocha-liquid-' + mode
  return m
}

export function liquidUniforms(artTex) {
  return {
    uTime: GT,
    uEsp: { value: 0 },
    uChoc: { value: 0 },
    uMilk: { value: 0 },
    uArt: { value: 0 },
    uSwirl: { value: 0 },
    uRip: { value: 0 },
    uArtTex: { value: artTex || null },
  }
}
