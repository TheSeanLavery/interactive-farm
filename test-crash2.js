import { Window } from 'happy-dom';
const window = new Window();
global.document = window.document;
global.window = window;

import * as THREE from 'three';
import { StorageTexture, WebGPURenderer, MeshBasicNodeMaterial } from 'three/webgpu';
import { modelWorldMatrix, vec3 } from 'three/tsl';

async function run() {
    const renderer = new WebGPURenderer();
    try {
        await renderer.init();
        const material = new MeshBasicNodeMaterial();
        material.positionNode = modelWorldMatrix[3].xyz;

        const geo = new THREE.PlaneGeometry();
        const mesh = new THREE.InstancedMesh(geo, material, 10);
        
        // PATCH:
        // geo.setAttribute('instanceMatrix', mesh.instanceMatrix);

        const scene = new THREE.Scene();
        scene.add(mesh);
        const cam = new THREE.PerspectiveCamera();

        await renderer.renderAsync(scene, cam);
        console.log("SUCCESS");
    } catch(e) {
        console.error("FAIL", e.stack);
    }
}
run();
