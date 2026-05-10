import * as THREE from 'three';
import { MeshBasicNodeMaterial, StorageInstancedBufferAttribute } from 'three/webgpu';
import { 
    mx_noise_vec3, time, vec3, positionLocal, storage, instanceIndex, uniform
} from 'three/tsl';

export class WheatField {
    public mesh: THREE.InstancedMesh;
    private instanceCount: number;

    // Expose uniforms for GUI integration
    public uniforms = {
        timeSpeed: uniform(1.5),
        noiseScale: uniform(30.0),
        bendMultiplier: uniform(3.0),
        baselineWindX: uniform(0.2),
        baselineWindZ: uniform(0.0)
    };

    constructor(instanceCount: number = 100000) {
        this.instanceCount = instanceCount;
        this.mesh = this.createInstancedWheat();
    }

    private createInstancedWheat(): THREE.InstancedMesh {
        // A very simple low-poly representation of a wheat stalk.
        // Needs height segments so it can be bent by the wind vertex shader later.
        const width = 0.5;
        const height = 8;
        const widthSegments = 1; 
        const heightSegments = 5; 

        // Use a flat plane instead of a cylinder
        const geometry = new THREE.PlaneGeometry(
            width, height, widthSegments, heightSegments
        );

        // Shift geometry up so the origin is at the base
        geometry.translate(0, height / 2, 0);

        // Calculate the bend: 
        // We know geometry height is 8.0, so y goes from 0.0 to 8.0.
        // We normalize it 0-1, and square it so the base stays completely stiff
        // and only the top visually bends wildly.
        const normalizedHeight = positionLocal.y.div(8.0);
        const bendStrength = normalizedHeight.mul(normalizedHeight);

        // --- WIND PHYSICS ---
        // Evaluated entirely natively on the GPU during the vertex step at infinite resolution.
        
        const positionsX = new Float32Array(this.instanceCount);
        const positionsZ = new Float32Array(this.instanceCount);
        
        // We use Storage Buffers directly, bypassing all geometry-attribute binding complexities
        const posXAttr = new StorageInstancedBufferAttribute(positionsX, 1);
        const posZAttr = new StorageInstancedBufferAttribute(positionsZ, 1);

        // Bind the storage buffers into the WebGPU TSL node system
        const storageXNode = storage(posXAttr, 'float', this.instanceCount);
        const storageZNode = storage(posZAttr, 'float', this.instanceCount);

        // Explicitly read the exact X and Z value for this specific grass instance
        const worldX = storageXNode.element(instanceIndex);
        const worldZ = storageZNode.element(instanceIndex);

        // Evaluate native noise in the vertex shader directly on the physical coordinates!
        // We scale the world coordinates so the waves are small and frequent
        const t = time.mul(this.uniforms.timeSpeed);
        const scale = this.uniforms.noiseScale.div(300.0);
        const noiseSample = mx_noise_vec3(vec3(worldX.mul(scale), worldZ.mul(scale), t));
        
        // Add a slight baseline wind so it generally blows forward
        const windSpeedX = noiseSample.x.mul(0.8).add(this.uniforms.baselineWindX); 
        const windSpeedZ = noiseSample.y.mul(0.6).add(this.uniforms.baselineWindZ);

        // Offset the vertex position horizontally based on the wind speed and height
        const displacedPos = positionLocal.add(
            vec3(
                windSpeedX.mul(bendStrength).mul(this.uniforms.bendMultiplier), 
                0.0, 
                windSpeedZ.mul(bendStrength).mul(this.uniforms.bendMultiplier)
            )
        );

        // --- 2. MATERIAL WITH VERTEX DISPLACEMENT ---
        const material = new MeshBasicNodeMaterial({
            color: 0xffffff, 
            map: this.generateWheatTexture(),
            side: THREE.DoubleSide,
            transparent: false, 
            alphaTest: 0.5      
        });
        material.positionNode = displacedPos;

        // Create the instanced mesh
        const instancedMesh = new THREE.InstancedMesh(geometry, material, this.instanceCount);

        instancedMesh.castShadow = true;
        instancedMesh.receiveShadow = true;

        this.distributeWheat(instancedMesh, positionsX, positionsZ);

        return instancedMesh;
    }

    private distributeWheat(mesh: THREE.InstancedMesh, positionsX: Float32Array, positionsZ: Float32Array) {
        const dummy = new THREE.Object3D();
        const fieldSize = 300; // 300x300 units area

        for (let i = 0; i < this.instanceCount; i++) {
            // Random position across the plane
            const x = (Math.random() - 0.5) * fieldSize;
            const z = (Math.random() - 0.5) * fieldSize;

            // Random large height variation
            const scaleY = 0.4 + Math.random() * 1.8;
            
            // Random initial rotation (yaw)
            const rotationY = Math.random() * Math.PI * 2;
            
            // Random slight tilt
            const tilt1 = (Math.random() - 0.5) * 0.2;
            const tilt2 = (Math.random() - 0.5) * 0.2;

            dummy.position.set(x, 0, z);
            dummy.scale.set(1, scaleY, 1);
            dummy.rotation.set(tilt1, rotationY, tilt2);
            dummy.updateMatrix();

            mesh.setMatrixAt(i, dummy.matrix);
            
            // Optional: randomize color slightly for each instance
            // const color = new THREE.Color().setHSL(0.12 + Math.random()*0.02, 0.7, 0.5 + Math.random()*0.2);
            // mesh.setColorAt(i, color);

            positionsX[i] = x;
            positionsZ[i] = z;
        }

        mesh.instanceMatrix.needsUpdate = true;
    }

    private generateWheatTexture(): THREE.CanvasTexture {
        // We generate a procedural fiber texture on the CPU entirely using the Canvas API
        // This saves enormous fragmented shader overhead when rendering millions of times.
        const canvas = document.createElement('canvas');
        canvas.width = 128; 
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) return new THREE.CanvasTexture(canvas);

        const HEAD_START = canvas.height * 0.25;
        const STALK_START = canvas.height * 0.55;

        // 1. STALK (Bottom 45%) - Solid golden base
        ctx.fillStyle = '#e8c371';
        ctx.fillRect(0, STALK_START, canvas.width, canvas.height - STALK_START);

        for (let i = 0; i < 300; i++) {
            const x = Math.random() * canvas.width;
            const y = STALK_START + Math.random() * (canvas.height - STALK_START);
            const length = 10 + Math.random() * 50;
            const width = 1 + Math.random() * 3;

            const chance = Math.random();
            if (chance > 0.8) ctx.fillStyle = 'rgba(180, 130, 40, 0.4)';
            else if (chance > 0.4) ctx.fillStyle = 'rgba(255, 230, 160, 0.5)';
            else ctx.fillStyle = 'rgba(170, 190, 80, 0.2)';
            ctx.fillRect(x, y, width, length);
        }

        // 2. WHEAT HEAD / KERNELS (Middle 30%)
        ctx.fillStyle = '#cc9e47'; // slightly darker base for the head
        ctx.fillRect(0, HEAD_START, canvas.width, STALK_START - HEAD_START);

        ctx.lineWidth = 2;
        // Draw overlapping V scales to simulate kernels wrapped around the cylinder
        for (let y = STALK_START; y > HEAD_START; y -= 12) {
            for (let xOff = -16; xOff < canvas.width; xOff += 32) {
                ctx.beginPath();
                ctx.fillStyle = '#e8c371';
                ctx.strokeStyle = '#a87c33';
                // Draw oval shaped kernel
                ctx.ellipse(xOff + 16 + (Math.random() * 4), y + (Math.random() * 4), 10, 16, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }

        // 3. AWNS / BEARD (Top 25%) - Thin transparent lines extending upward
        // The background here is completely transparent, allowing sky to show through
        ctx.lineWidth = 2;
        for (let i = 0; i < 80; i++) {
            const startX = Math.random() * canvas.width;
            const startY = HEAD_START + Math.random() * 40; // root deep inside the kernels
            const endX = startX + (Math.random() - 0.5) * 60;
            const endY = Math.random() * HEAD_START * 0.5; // reaches up into the transparency
            
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            // Boosted alpha so the hard alphaTest cutout doesn't erase them
            ctx.strokeStyle = `rgba(232, 195, 113, ${0.7 + Math.random() * 0.3})`;
            ctx.quadraticCurveTo(startX, endY + 30, endX, endY);
            ctx.stroke();
        }

        // --- BAKE FAKE LIGHTING (AMBIENT OCCLUSION) ---
        const gradient = ctx.createLinearGradient(0, STALK_START, 0, canvas.height);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');        // Top: fully lit
        gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0)');      // Middle: fully lit
        gradient.addColorStop(0.8, 'rgba(15, 10, 5, 0.4)');  // Lower: slightly shaded
        gradient.addColorStop(1, 'rgba(15, 10, 5, 0.85)');   // Base: very dark

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const texture = new THREE.CanvasTexture(canvas);
        // Use ClampToEdge so the dark bottom doesn't bleed into the top transparent edge
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        // Keep smooth linear mapping to keep the texture cheap on memory and bandwidth
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;

        return texture;
    }

    public update(time: number) {
        // Will hold CPU-based animation logic temporarily,
        // or trigger compute shaders when implemented.
    }
}
