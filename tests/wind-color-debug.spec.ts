import { test, expect } from '@playwright/test';

test('Grass instances render with visually varied colors', async ({ page }) => {
    // Navigate to the WebGPU interactive farm
    await page.goto('http://localhost:5555/');

    // Wait for the renderer to be exposed
    await page.waitForFunction(() => !!(window as any).__THREE_RENDERER__);

    // Let the simulation settle for a second
    await page.waitForTimeout(1000);

    const varianceData = await page.evaluate(async () => {
        // We use ANY to bypass TS errors in the browser context since THREE is not injected in the global type definition
        const win = window as any;
        const renderer = win.__THREE_RENDERER__;
        const scene = win.__THREE_SCENE__;
        
        // Hide the ground so we only see grass colors against black
        let ground = null;
        scene.children.forEach((child: any) => {
            if (child.name === 'Ground') ground = child;
        });
        if (ground) (ground as any).visible = false;

        // Ensure we wait for WebGPU queue
        await new Promise(resolve => setTimeout(resolve, 500));

        // Create an orthographic camera looking straight down to capture the field
        const THREE = win.THREE || renderer.__THREE__ || Object.getPrototypeOf(scene).constructor.__module__ || window;
        // In this project context, THREE is not globally exposed natively. 
        // We can just manipulate the existing camera to look straight down.
        const camera = win.__THREE_CAMERA__;
        camera.position.set(0, 200, 0);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();

        // Let the engine render one frame with the new camera
        await renderer.renderAsync(scene, camera);
        
        // Read the main canvas back to Javascript
        const canvas = renderer.domElement;
        const offscreen = document.createElement('canvas');
        offscreen.width = canvas.width;
        offscreen.height = canvas.height;
        const ctx = offscreen.getContext('2d')!;
        ctx.drawImage(canvas, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // Calculate variance on the Red channel (WindSpeedX)
        const rChannel: number[] = [];
        for (let i = 0; i < data.length; i += 4) {
            // Only sample pixels that actually have grass (alpha > 0 or red > 0)
            // Since our grass color is vec4(windSpeedX, 0.0, windSpeedZ, 1.0)
            if (data[i] > 0 || data[i+2] > 0) {
                rChannel.push(data[i]);
            }
        }

        if (rChannel.length === 0) {
            return { error: 'No grass pixels found' };
        }

        let minVal = Infinity;
        let maxVal = -Infinity;
        for (let i = 0; i < rChannel.length; i++) {
            if (rChannel[i] < minVal) minVal = rChannel[i];
            if (rChannel[i] > maxVal) maxVal = rChannel[i];
        }
        
        if (ground) (ground as any).visible = true;

        return {
            min: minVal,
            max: maxVal,
            diff: maxVal - minVal,
            sampleSize: rChannel.length
        };
    });

    if (varianceData.error) {
        throw new Error(varianceData.error);
    }

    console.log(`Grass Color Variance: Min=${varianceData.min}, Max=${varianceData.max}, Diff=${varianceData.diff}, Pixels=${varianceData.sampleSize}`);
    
    // We assert that the visual colors painted onto the grass are highly varied!
    expect(varianceData.diff).toBeGreaterThan(0);
});
