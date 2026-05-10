import * as tsl from 'three/tsl';
console.log(Object.keys(tsl).filter(k => k.includes("invocation") || k.includes("Index")));
