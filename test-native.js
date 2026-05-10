import { Window } from 'happy-dom';
const window = new Window();
global.document = window.document;
global.window = window;

import * as THREE from 'three';
import { WebGPURenderer, MeshBasicNodeMaterial } from 'three/webgpu';
import { mx_noise_vec3, vec3, positionWorld, time } from 'three/tsl';

async function run() {
    const renderer = new WebGPURenderer();
    try {
        await renderer.init();
        
        const material = new MeshBasicNodeMaterial();
        const worldX = positionWorld.x;
        const worldZ = positionWorld.z;
        const t = time.mul(0.8);
        const noiseSample = mx_noise_vec3(vec3(worldX.mul(4.0/300.0), worldZ.mul(4.0/300.0), t));
        
        material.positionNode = noiseSample;

        const geo = new THREE.PlaneGeometry();
        const mesh = new THREE.InstancedMesh(geo, material, 10);
        const scene = new THREE.Scene();
        scene.add(mesh);
        const cam = new THREE.PerspectiveCamera();

        await renderer.renderAsync(scene, cam);
        console.log("SUCCESS NATIVE NOISE");
    } catch(e) {
        console.error(e.stack);
    }
}
run();
