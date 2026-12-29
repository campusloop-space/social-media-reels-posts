// Props modelled in Sculta (engine/models/*.sculta). `sculta eval --strict --scene --out web/models/x.glb models/x.sculta` rebuilds one.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mat, glow } from './lib.js';

const NAMES = ['podmic', 'handmic', 'guitar', 'cooker', 'armchair', 'samosa'], ready = new Map();
export async function loadModels() {
  const loader = new GLTFLoader();
  await Promise.all(NAMES.map(async (name) => {
    const { scene } = await loader.loadAsync(`/models/${name}.glb`);
    scene.traverse((o) => { // the engine's own materials, so that models get the same rim light as everything else
      if (!o.isMesh) return; const m = o.material, c = '#' + m.color.getHexString(); o.castShadow = o.receiveShadow = true;
      o.material = m.emissive.getHex() ? glow(c, 1.7) : mat(c, { rough: m.roughness, metal: m.metalness, rimS: 0.3 });
    });
    ready.set(name, scene);
  }));
}
export const model = (name, parent, x = 0, y = 0, z = 0, ry = 0, scale = 1) => { const o = ready.get(name).clone(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(scale); if (parent) parent.add(o); return o; };
