import * as webgpu from 'three/webgpu';
console.log(Object.keys(webgpu).filter(k => k.includes("Material") || k.includes("Renderer")));
