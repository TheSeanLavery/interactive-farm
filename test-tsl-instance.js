import * as tsl from 'three/tsl';
console.log("Matrix related:", Object.keys(tsl).filter(k => k.toLowerCase().includes('matrix')));
console.log("Instance related:", Object.keys(tsl).filter(k => k.toLowerCase().includes('instance')));
console.log("Model related:", Object.keys(tsl).filter(k => k.toLowerCase().includes('model')));
