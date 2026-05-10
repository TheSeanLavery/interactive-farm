import { Window } from 'happy-dom';
const window = new Window();
global.document = window.document;
global.window = window;

import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { Fn, mx_noise_vec3, vec3, vec2 } from 'three/tsl';

async function run() {
    const renderer = new WebGPURenderer();
    try {
        await renderer.init();
        const computeWind = Fn(() => {
            const val = mx_noise_vec3( vec2(1, 2) );
        })().compute(1);
        await renderer.compute(computeWind);
        console.log("SUCCESS vec2");
    } catch(e) { console.error("ERR1", e.message); }
    try {
        const computeWind2 = Fn(() => {
            const val = mx_noise_vec3( vec3(1, 2, 3) );
        })().compute(1);
        await renderer.compute(computeWind2);
        console.log("SUCCESS vec3");
    } catch(e) { console.error("ERR2", e.message); }
}
run();
