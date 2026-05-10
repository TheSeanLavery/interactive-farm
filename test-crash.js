import { Window } from 'happy-dom';
const window = new Window();
global.document = window.document;
global.window = window;

import * as THREE from 'three';
import { StorageTexture, WebGPURenderer, MeshBasicNodeMaterial } from 'three/webgpu';
import { Fn, textureStore, storageTexture, vec4, compute, instanceIndex, modelWorldMatrix, vec2, vec3 } from 'three/tsl';

async function run() {
    const renderer = new WebGPURenderer();
    try {
        await renderer.init();
        
        const windTex = new StorageTexture(256, 256);
        const windTexNode = storageTexture(windTex);
        const computeWind = Fn(() => {
            textureStore(windTexNode, instanceIndex, vec4(1)).toWriteOnly();
        })().compute(256*256);
        
        const material = new MeshBasicNodeMaterial();
        const worldPosBasis = modelWorldMatrix[3];
        const worldX = worldPosBasis.x;
        const worldZ = worldPosBasis.z;
        const sampleUV = vec2(worldX, worldZ);
        material.positionNode = vec3(sampleUV, 1);

        const geo = new THREE.PlaneGeometry();
        const mesh = new THREE.InstancedMesh(geo, material, 10);
        const scene = new THREE.Scene();
        scene.add(mesh);
        const cam = new THREE.PerspectiveCamera();

        await renderer.compute(computeWind);
        await renderer.renderAsync(scene, cam);
        console.log("SUCCESS");
    } catch(e) {
        console.error(e.stack);
    }
}
run();
