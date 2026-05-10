import * as THREE from 'three';
import { StorageTexture, WebGPURenderer } from 'three/webgpu';
import { Fn, textureStore, storageTexture, vec4, compute, instanceIndex } from 'three/tsl';

const tex = new StorageTexture(256, 256);
const texNode = storageTexture(tex);
const myCompute = Fn(() => {
    textureStore(texNode, instanceIndex, vec4(1)).toWriteOnly();
})().compute(256*256);

console.log("Compute node constructed");
