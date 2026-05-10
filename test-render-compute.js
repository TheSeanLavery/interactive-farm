import * as THREE from 'three';
import { StorageTexture, WebGPURenderer } from 'three/webgpu';
import { Fn, textureStore, storageTexture, vec4, compute, globalId } from 'three/tsl';

async function run() {
    const renderer = new WebGPURenderer();
    try {
        await renderer.init();
        const tex = new StorageTexture(256, 256);
        const texNode = storageTexture(tex);
        const myCompute = Fn(() => {
            textureStore(texNode, globalId.xy, vec4(1)).toWriteOnly();
        })().compute(256*256);
        
        await renderer.compute(myCompute);
        console.log("SUCCESS");
    } catch(e) {
        console.log("FAILED WITH ERROR:", e.message);
    }
}
run();
