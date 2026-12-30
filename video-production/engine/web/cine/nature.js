// The Indian jungle of the film: ready places and the parts to build more. See README.md in this folder for the contract.
//   const jungle = F.own(await clearing(F)); F.shot(a, b, (t) => { jungle.at(t, { wake: 0.4, wakeFrom: [0, -1] }); ... });
//   spots.<name> = [x, y, z] for people; spots.cams.<name> = {from, look, fov} for F.cam. Options of at(): see nature-place.js.
export { clearing, jungle } from './nature-forest.js';
export { lake, edge } from './nature-shore.js';
export { shelter } from './nature-shelter.js';
export { town, fence } from './nature-far.js';
export { place, start, scatter, frameLeaves } from './nature-place.js';
export { plants, flowers, bamboo, palms, rocks, stone, MAT } from './nature-plants.js';
export { banyan, rootsOver, grove, treeLine, garland, dapple, trees, behind } from './nature-trees.js';
export { forestFloor, groundMesh } from './nature-ground.js';
export { water, lotus, fall } from './nature-water.js';
export { motes, fallingLeaves, moths, sparks, mist, shafts, rain } from './nature-life.js';
export { U as nature, growMat } from './nature-core.js';
export { Geo, solid, many, field, tint } from './nature-geo.js';
export * as textures from './nature-textures.js';
