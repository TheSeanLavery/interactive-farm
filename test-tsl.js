import * as tsl from 'three/tsl';
console.log(Object.keys(tsl).filter(k => ["storage", "storageTexture", "compute", "Fn", "textureStore", "simplexNoise3d", "vec3", "AddNode"].some(search => k.includes(search))));
