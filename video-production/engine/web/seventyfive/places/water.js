// Brown rain water that stands in a street: waves, rings of drops, and a mirror of the sky. at(t, rain 0..1); position.y is its height.
import * as THREE from 'three';
import { NOISE, uni, col } from '/cine/beings-kit.js';

export function flood(w, d, { color = '#8a6a42', seed = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.10, metalness: 0.0, transparent: true, opacity: 0.93, envMapIntensity: 1.5 }), u = uni({ uT: 0, uR: 1, uS: seed }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ; uniform float uT, uR, uS; ${NOISE} float hgt(vec2 p) { return vn(p*1.3 + vec2(uT*0.35, uT*0.12))*0.50 + vn(p*3.1 - vec2(uT*0.5, uT*0.3))*0.22 + vn(p*7.0 + uT*0.7)*0.07; }
      vec2 rings(vec2 p) { vec2 g = vec2(0.0); for (int i = 0; i < 3; i++) { vec2 q = p*(1.6 + float(i)*0.7) + float(i)*3.7, c = floor(q); float r = h21(c + uS), k = fract(uT*(0.8 + 0.5*r) + r*7.0); vec2 o = vec2(h21(c + 2.0), h21(c + 5.0))*0.5 + 0.25, e = fract(q) - o; float l = length(e), w = exp(-pow((l - k*0.36)/0.035, 2.0))*(1.0 - k); g += e/max(l, 0.01)*w*sin((l - k*0.36)*70.0); } return g; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.85 + 0.35*vn(vQ*0.7 + uT*0.05);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 e = vec2(0.03, 0.0); float a = hgt(vQ), far = clamp(6.0/length(vViewPosition), 0.15, 1.0); vec2 gr = vec2(hgt(vQ + e.xy) - a, hgt(vQ + e.yx) - a)/0.03*0.16*far + rings(vQ)*uR*0.35*far; normal = normalize(normal - (viewMatrix*vec4(gr.x, 0.0, gr.y, 0.0)).xyz); }'); }; m.customProgramCacheKey = () => 'sf-flood';
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.receiveShadow = true; o.renderOrder = 2; o.at = (t, k = 1) => { u.uT.value = t; u.uR.value = k; }; o.c = col; return o;
}
