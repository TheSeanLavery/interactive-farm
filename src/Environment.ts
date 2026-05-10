import * as THREE from 'three';

export class Environment {
    public lights: THREE.Group;
    public ground: THREE.Mesh;
    private ambientLight!: THREE.AmbientLight;
    private directionalLight!: THREE.DirectionalLight;
    private scene: THREE.Scene;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.lights = new THREE.Group();
        this.setupLighting();
        
        this.ground = this.createGround();
    }

    private setupLighting() {
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
        this.lights.add(this.ambientLight);

        this.directionalLight = new THREE.DirectionalLight(0xfffae3, 1.2);
        this.directionalLight.position.set(50, 100, 30);
        this.directionalLight.castShadow = true;
        
        // Optimize shadow map for a large area
        this.directionalLight.shadow.mapSize.width = 2048;
        this.directionalLight.shadow.mapSize.height = 2048;
        this.directionalLight.shadow.camera.near = 0.5;
        this.directionalLight.shadow.camera.far = 500;
        
        const d = 150;
        this.directionalLight.shadow.camera.left = -d;
        this.directionalLight.shadow.camera.right = d;
        this.directionalLight.shadow.camera.top = d;
        this.directionalLight.shadow.camera.bottom = -d;

        this.lights.add(this.directionalLight);
    }

    private createGround(): THREE.Mesh {
        // Large plane for the field
        const geometry = new THREE.PlaneGeometry(500, 500);
        
        // Simple dark soil / grass material
        const material = new THREE.MeshBasicMaterial({ 
            color: 0x2A3B22
        });
        
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.receiveShadow = true;

        return mesh;
    }

    public updateWeather(isDay: boolean, cloudCover: number) {
        // Cloud cover ranges from 0 to 100
        const cloudFactor = cloudCover / 100.0;
        
        if (isDay) {
            // Daytime colors
            const skyColor = new THREE.Color(0x87CEEB).lerp(new THREE.Color(0x708090), cloudFactor);
            this.scene.background = skyColor;
            this.scene.fog = new THREE.FogExp2(skyColor, 0.006 + (cloudFactor * 0.004));
            
            // Daytime lighting
            this.ambientLight.intensity = 0.4 + (cloudFactor * 0.3); // more ambient light if cloudy
            this.directionalLight.intensity = 1.2 - (cloudFactor * 0.8); // less direct light if cloudy
            this.directionalLight.color.setHex(0xfffae3).lerp(new THREE.Color(0xdddddd), cloudFactor);
        } else {
            // Nighttime colors
            const nightColor = new THREE.Color(0x050510).lerp(new THREE.Color(0x111115), cloudFactor);
            this.scene.background = nightColor;
            this.scene.fog = new THREE.FogExp2(nightColor, 0.008 + (cloudFactor * 0.004));
            
            // Nighttime lighting
            this.ambientLight.intensity = 0.1 + (cloudFactor * 0.1); 
            this.directionalLight.intensity = 0.2 - (cloudFactor * 0.1); // moonlight
            this.directionalLight.color.setHex(0x88bbff);
        }
    }
}
