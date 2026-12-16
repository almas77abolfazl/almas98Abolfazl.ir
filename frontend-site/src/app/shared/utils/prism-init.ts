import * as PrismModule from 'prismjs';

const Prism = (PrismModule as any).default || PrismModule;

Object.assign(globalThis, { Prism });

export { Prism };
