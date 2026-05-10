import './style.css';
import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GUI from 'lil-gui';

import { Environment } from './Environment';
import { WheatField } from './WheatField';
import { WeatherService } from './WeatherService';

async function init() {
    // Basic setup
    const canvas = document.querySelector<HTMLCanvasElement>('#app') || document.createElement('canvas');
    if (!canvas.parentElement) {
        document.body.appendChild(canvas);
        canvas.id = 'app';
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.FogExp2(0x87CEEB, 0.006);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    // Position camera just above the wheat
    camera.position.set(0, 10, 30);

    // Using the new WebGPURenderer
    const renderer = new WebGPURenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    // @ts-ignore - The types sometimes lag behind on WebGPURenderer but the method exists
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(renderer.domElement);
    
    // Remove default vite canvas if we append our own (or we selected #app)
    if (renderer.domElement !== canvas) {
        if(canvas.parentElement) canvas.parentElement.removeChild(canvas);
        renderer.domElement.id = 'app';
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 5, 0);

    // Initialize environment and wheat field
    const env = new Environment(scene);
    scene.add(env.lights);
    scene.add(env.ground);

    const field = new WheatField(200000); // 200,000 stalks for the first real test
    scene.add(field.mesh);

    // Expose for Playwright Testing
    (window as any).__THREE_RENDERER__ = renderer;
    (window as any).__THREE_SCENE__ = scene;
    (window as any).__THREE_CAMERA__ = camera;

    // GUI Editor for Wind Parameters
    const gui = new GUI({ title: 'Wind Settings' });
    gui.hide(); // Hidden by default, toggled with 'E'
    
    // Create a proxy object to handle the TSL uniform updating gracefully
    const windParams = {
        timeSpeed: field.uniforms.timeSpeed.value,
        noiseScale: field.uniforms.noiseScale.value,
        bendMultiplier: field.uniforms.bendMultiplier.value,
        baselineWindX: field.uniforms.baselineWindX.value,
        baselineWindZ: field.uniforms.baselineWindZ.value
    };

    gui.add(windParams, 'timeSpeed', 0, 10).name('Speed').onChange((v: number) => field.uniforms.timeSpeed.value = v);
    gui.add(windParams, 'noiseScale', 1, 200).name('Noise Scale').onChange((v: number) => field.uniforms.noiseScale.value = v);
    gui.add(windParams, 'bendMultiplier', 0, 10).name('Bend Str').onChange((v: number) => field.uniforms.bendMultiplier.value = v);
    gui.add(windParams, 'baselineWindX', -2, 2).name('Base Wind X').onChange((v: number) => field.uniforms.baselineWindX.value = v);
    gui.add(windParams, 'baselineWindZ', -2, 2).name('Base Wind Z').onChange((v: number) => field.uniforms.baselineWindZ.value = v);

    // Fetch live weather data async
    WeatherService.getCurrentWeather().then(weather => {
        if (weather) {
            console.log("Got live weather data:", weather);
            // Convert wind speed (km/h) to scene units (approximate scaling)
            const windStrength = weather.windSpeed * 0.05; 
            
            // Convert meteorological wind direction (degrees) to radians
            const rad = weather.windDirection * (Math.PI / 180);
            
            // Apply wind vector
            field.uniforms.baselineWindX.value = Math.sin(rad) * windStrength;
            field.uniforms.baselineWindZ.value = Math.cos(rad) * windStrength;
            
            // More wind = faster waving
            field.uniforms.timeSpeed.value = 1.0 + (windStrength * 0.5);
            
            // Update visual time of day and clouds
            env.updateWeather(weather.isDay, weather.cloudCover);
            
            // Sync GUI variables
            windParams.baselineWindX = field.uniforms.baselineWindX.value;
            windParams.baselineWindZ = field.uniforms.baselineWindZ.value;
            windParams.timeSpeed = field.uniforms.timeSpeed.value;
            gui.controllersRecursive().forEach(c => c.updateDisplay());

            // Update DOM UI
            const uiContainer = document.getElementById('weather-ui');
            const locEl = document.getElementById('w-location');
            const tempEl = document.getElementById('w-temp');
            const detailsEl = document.getElementById('w-details');

            if (uiContainer && locEl && tempEl && detailsEl) {
                locEl.textContent = weather.locationName;
                tempEl.textContent = `${Math.round(weather.temperature)}°C`;
                
                // Convert condition or just show wind
                let condition = weather.isDay ? "Day" : "Night";
                if (weather.cloudCover > 60) condition = "Cloudy";
                else if (weather.cloudCover > 20) condition = "Partly Cloudy";
                else condition = "Clear " + condition;

                detailsEl.textContent = `${condition} • Wind: ${weather.windSpeed} km/h`;
                
                uiContainer.classList.remove('hidden');
            }
        }
    });

    // Toggle editor with 'E'
    window.addEventListener('keydown', (e) => {
        if (e.key.toLowerCase() === 'e') {
            if (gui._hidden) {
                gui.show();
            } else {
                gui.hide();
            }
        }
    });

    // Resize handler
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const timer = new THREE.Timer();
    timer.connect(document);

    // Call init to resolve WebGPU context properly
    await renderer.init();

    function animate() {
        requestAnimationFrame(animate);

        timer.update();
        const delta = timer.getDelta();
        const elapsedTime = timer.getElapsed();

        controls.update();
        field.update(elapsedTime);

        // WebGPURenderer is now initialized
        renderer.render(scene, camera);
    }

    animate();
}

// Ensure browser supports WebGPU and we catch any init errors natively
init().catch(err => {
    console.error('Failed to initialize WebGPU renderer', err);
    document.body.innerHTML = `<h1 style="color:red; text-align:center; margin-top: 20vh;">WebGPU Error: ${err.message}. Make sure your browser supports WebGPU and it is enabled.</h1>`;
});
