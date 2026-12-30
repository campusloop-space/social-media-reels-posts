// The lights of a film: one sun or moon with soft shadows, one fill from the other side, sky light, four lamps, and
// small light sets for faces. It also teaches three's own materials three things: soft shadows whose edge widens with
// distance, lamps that cost nothing where they do not reach, and fog that glows on the side of the sun or moon.
import * as THREE from 'three';
import { clamp, lerp } from '/lib.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MAP = 2048, DEPTH = 130, AWAY = 70;
export const fogX = new Float32Array(8); // direction of the disc and strength, glow colour and tightness; shared by all materials

const SOFT = `
  // 6 looks for something in the way, then 10 looks spread by its distance. Turned by a fixed pattern per pixel.
  float turn = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), found = 0.0, sum = 0.0; mat2 R = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec2 texel = 1.0/shadowMapSize;
  for (int i = 0; i < 6; i++) { float f = float(i) + 0.5, a = f*2.39996; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + R*vec2(cos(a), sin(a))*sqrt(f/6.0)*14.0*texel)); if (z < shadowCoord.z) { sum += z; found += 1.0; } }
  float wide = found > 0.0 ? clamp((shadowCoord.z - sum/found)*shadowRadius, 1.3, 26.0) : 0.0;
  if (found > 5.5 && wide < 9.0) shadow = 0.0; // deep inside a shadow: the edge cannot reach here
  else if (found > 0.0) { float z = shadowCoord.z + shadowBias*wide*0.35; shadow = 0.0;
    for (int i = 0; i < 10; i++) { float f = float(i) + 0.5, a = f*2.39996; shadow += texture2DCompare(shadowMap, shadowCoord.xy + R*vec2(cos(a), sin(a))*sqrt(f/10.0)*wide*texel, z)/10.0; }
    }
  vec2 rim = smoothstep(0.0, 0.06, min(shadowCoord.xy, 1.0 - shadowCoord.xy)); shadow = mix(1.0, shadow, rim.x*rim.y);
`;
const POINTS = `
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct ) && !( defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0 )
  for (int i = 0; i < NUM_POINT_LIGHTS; i++) { PointLight lamp = pointLights[i]; if (lamp.color == vec3(0.0)) break; vec3 way = lamp.position - geometryPosition; if (lamp.distance > 0.0 && dot(way, way) > lamp.distance*lamp.distance) continue; getPointLightInfo(lamp, geometryPosition, directLight); if (!directLight.visible) continue; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
#elif ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )`;

const SUN_FROM = '( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', SUN_TO = '( directLight.visible && receiveShadow && FACES_LIGHT ) ? getShadow( directionalShadowMap[ i ]';
const FACES = '#ifdef STANDARD\n#define FACES_LIGHT ( dot( geometryNormal, directLight.direction ) > 0.0 )\n#else\n#define FACES_LIGHT true\n#endif\nIncidentLight directLight;'; // leaves and skin are also lit from behind, so only plain materials may skip

let taught = false;
function swap(name, from, to) { const c = THREE.ShaderChunk, old = c[name]; c[name] = old.replace(from, () => to); if (c[name] === old) throw new Error('film-light: three changed its shader ' + name); }
export function teachShaders() {
  if (taught) return; taught = true;
  swap('shadowmap_pars_fragment', /(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/, '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n' + SOFT + '\n');
  swap('lights_fragment_begin', '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', POINTS);
  swap('lights_fragment_begin', SUN_FROM, SUN_TO); swap('lights_fragment_begin', 'IncidentLight directLight;', FACES);
  swap('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogWay;');
  swap('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vFogWay = (vec4(mvPosition.xyz, 0.0)*viewMatrix).xyz;');
  swap('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vFogWay; uniform vec4 fogX[2];');
  swap('fog_fragment', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', 'vec3 fogC = fogColor + fogX[1].rgb*fogX[0].w*pow(max(dot(normalize(vFogWay), fogX[0].xyz), 0.0), max(fogX[1].w, 1.0)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, fogFactor);');
  Object.values(THREE.ShaderLib).concat({ uniforms: THREE.UniformsLib.fog }).forEach((s) => { if (s.uniforms.fogColor) s.uniforms.fogX = { value: fogX }; });
}

export class Lights {
  constructor(scene) {
    teachShaders(); this.sun = new THREE.DirectionalLight('#fff', 1); this.fill = new THREE.DirectionalLight('#fff', 1); this.hemi = new THREE.HemisphereLight('#fff', '#000', 1);
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(MAP, MAP); s.shadow.camera.near = 1; s.shadow.camera.far = 1 + DEPTH; scene.add(s, s.target, this.fill, this.fill.target, this.hemi);
    // Ten real lights stay in the scene (a changing number would rebuild every shader); each picture fills the first ones, so shaders can stop at the first dark one.
    this.real = Array.from({ length: 10 }, () => { const l = new THREE.PointLight('#000', 0, 12); scene.add(l); return l; });
    const point = () => ({ position: V(), color: new THREE.Color('#fff'), intensity: 0, distance: 12 }); this.lamps = [0, 1, 2, 3].map(point); this.sets = [0, 1].map(() => ({ key: point(), rim: point(), face: point() })); this.asked = []; this.P = null;
  }
  reset() { this.lamps.forEach((l) => { l.intensity = 0; }); this.sets.forEach((q) => Object.values(q).forEach((l) => { l.intensity = 0; })); this.asked = []; this.at = V(); this.size = 6; this.soft = 1; }
  sky(P) { this.P = P; this.sun.color.copy(P.light); this.sun.intensity = P.power; this.hemi.color.copy(P.hemiSky); this.hemi.groundColor.copy(P.hemiGround); this.hemi.intensity = P.hemiPower; this.fill.color.copy(P.hemiSky).lerp(P.key, 0.25 + 0.35 * P.day); this.fill.intensity = lerp(0.55, 0.8, P.day); }
  lamp(i, p, k = 0, color = '#ffd9a0', reach = 12) { const l = this.lamps[i]; if (p) l.position.copy(p); l.intensity = k; l.color.set(color); l.distance = reach; }
  // The map covers `size` metres around the point and moves in steps of its own pixels, so shadow edges never crawl.
  aim() {
    const d = this.P.lightDir, s = this.sun, x = V(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), step = 2 * this.size / MAP, p = this.at.clone(); for (const a of [x, y]) { const k = p.dot(a); p.addScaledVector(a, Math.round(k / step) * step - k); }
    s.target.position.copy(p); s.position.copy(p).addScaledVector(d, AWAY); const c = s.shadow.camera, q = this.size; if (c.right !== q) { c.left = c.bottom = -q; c.right = c.top = q; c.updateProjectionMatrix(); }
    s.shadow.radius = DEPTH * 0.04 * this.soft / step; s.shadow.bias = -0.00012 * Math.max(1, q / 8); s.shadow.normalBias = 0.022 * Math.max(0.6, q / 6);
    const h = Math.hypot(d.x, d.z) || 1, a = 0.45, fx = -(d.x * Math.cos(a) - d.z * Math.sin(a)) / h, fz = -(d.x * Math.sin(a) + d.z * Math.cos(a)) / h; this.fill.target.position.copy(p); this.fill.position.copy(p).add(V(fx, 0.55, fz).multiplyScalar(10));
  }
  ask(p, o) { if (this.asked.length < this.sets.length) this.asked.push({ p: p.clone ? p.clone() : V(...p), o }); }
  // Called when the camera of the shot is known: key at three quarters, rim from behind on the side of the sun or moon, soft light near the lens.
  faces(camera) {
    this.asked.forEach(({ p, o }, i) => {
      const q = this.sets[i], P = this.P, k = (o.k ?? 1) * lerp(1, 0.42, P.day), c = camera.position.clone().sub(p); c.y = 0; if (c.lengthSq() < 1e-6) c.z = 1; c.normalize(); const s = V(-c.z, 0, c.x).negate(), side = o.side ?? (s.dot(P.lightDir) > 0 ? -1 : 1);
      const put = (l, n, f, a, y, e, color) => { l.position.copy(p).addScaledVector(c, f).addScaledVector(s, a); l.position.y += y; l.distance = o.reach ?? 3.4; l.intensity = e * k * n * (f * f + a * a + y * y); l.color.set(color); };
      put(q.key, o.key ?? 1, 0.95, 0.85 * side, 0.5, 1.3, o.color ?? P.key); put(q.rim, o.rim ?? 1, -0.8, -0.75 * side, 0.55, 3.2, o.rimColor ?? P.rim); put(q.face, o.face ?? 1, 1.3, -0.25 * side, -0.05, 0.42, o.color ?? P.key);
    });
  }
  // Hands the lights in use to the real ones, in order.
  settle() { const on = [...this.lamps, ...this.sets.flatMap((q) => Object.values(q))].filter((l) => l.intensity > 0); this.real.forEach((r, i) => { const l = on[i]; r.intensity = l ? l.intensity : 0; if (l) { r.position.copy(l.position); r.color.copy(l.color); r.distance = l.distance; } }); }
  glow(fog) { const P = this.P, d = P.discDir; fogX.set([d.x, d.y, d.z, clamp(fog.glow ?? 1, 0, 3), P.glow.r * 0.42, P.glow.g * 0.42, P.glow.b * 0.42, 5]); }
}
