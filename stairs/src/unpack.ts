// The models are packed with meshopt. The usual unpacker is WebAssembly, which the app's security policy (CSP) blocks,
// so this is the plain JavaScript one from the same package.
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// @ts-expect-error no types for this file
import { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder_reference.js';
export const unpack = (l: GLTFLoader) => { l.setMeshoptDecoder({ ...MeshoptDecoder, supported: true }); };
