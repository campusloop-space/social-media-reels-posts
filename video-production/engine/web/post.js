// Post chain: scene -> bloom -> grade (ACES, selective desaturation that spares brand violet, vignette, grain, flash).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// One broken pixel (NaN or infinity) from any shader would be spread over the whole picture by the bloom. This pass replaces it with the mean of its healthy neighbours.
const SAFE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse;
    bool bad(vec3 c){ return !(min(c.r, min(c.g, c.b)) > -1e3 && max(c.r, max(c.g, c.b)) < 6e4); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); if (bad(c.rgb)) { vec2 e = 1.0/vec2(textureSize(tDiffuse, 0)); vec3 sum = vec3(0.0); float n = 0.0;
      for (int r = 2; r < 7 && n < 1.0; r += 2) for (int i = 0; i < 8; i++) { float a = float(i)*0.7854; vec3 q = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a))*e*float(r)).rgb; if (!bad(q)) { sum += q; n += 1.0; } }
      c = vec4(sum/max(n, 1.0), 1.0); } gl_FragColor = c; }`,
};
const GRADE = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, sat: { value: 1 }, mono: { value: 0 }, flash: { value: 0 }, dark: { value: 0 }, vig: { value: 0.55 }, time: { value: 0 }, tint: { value: new THREE.Color('#ffffff') }, ab: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float exposure, sat, mono, flash, dark, vig, time, ab; uniform vec3 tint;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time*37.7)*43758.5453); }
    void main(){ vec2 d = vUv - 0.5; vec3 c = texture2D(tDiffuse, vUv).rgb; if (ab > 0.0) { c.r = texture2D(tDiffuse, vUv - d*ab).r; c.b = texture2D(tDiffuse, vUv + d*ab).b; }
      c *= exposure * tint; float l = dot(c, vec3(0.2126,0.7152,0.0722)); float keep = smoothstep(0.10, 0.42, (c.r + c.b)*0.5 - c.g) ; c = mix(vec3(l), c, sat); c = mix(c, vec3(l)*vec3(0.86,0.92,1.12), mono*(1.0-keep));
      c = aces(c); c = pow(c, vec3(1.0/2.2)); c = mix(c, c*c*(3.0-2.0*c), 0.28); float v = dot(d*vec2(1.05,0.82), d*vec2(1.05,0.82)); c *= 1.0 - vig*smoothstep(0.08, 0.5, v)*1.25; c += (h(gl_FragCoord.xy)-0.5)*0.022; c = mix(c, vec3(0.93,0.93,1.0), flash); c *= 1.0 - dark; gl_FragColor = vec4(c, 1.0); }`,
};
export class Post {
  constructor(renderer, scene, camera, w, h, samples) {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); this.c = new EffectComposer(renderer, rt); this.c.addPass(new RenderPass(scene, camera)); this.c.addPass(new ShaderPass(SAFE));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.5, 0.42, 0.95); this.bloom.setSize(w / 2, h / 2); this.c.addPass(this.bloom); this.g = new ShaderPass(GRADE); this.c.addPass(this.g);
  }
  render(t, G = {}) { const u = this.g.uniforms; u.exposure.value = G.exposure ?? 1; u.sat.value = G.sat ?? 1.08; u.mono.value = G.mono ?? 0; u.flash.value = G.flash ?? 0; u.dark.value = G.dark ?? 0; u.vig.value = G.vig ?? 0.55; u.ab.value = G.ab ?? 0; u.time.value = t % 7; u.tint.value.set(G.tint ?? '#ffffff'); this.bloom.strength = (G.bloom ?? 0.6) * 0.72; this.c.render(); }
}
