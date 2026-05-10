import { StorageTexture } from 'three/webgpu';
import * as THREE from 'three';
console.log("From webgpu:", !!StorageTexture);
console.log("From core:", !!THREE.StorageTexture);
