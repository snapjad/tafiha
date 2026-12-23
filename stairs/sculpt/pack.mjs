// Packs the finished models tightly (meshopt), in place: node sculpt/pack.mjs
import { NodeIO } from '@gltf-transform/core'; import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import { readdir, stat } from 'node:fs/promises';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const dir = new URL('../../assets/stairs/', import.meta.url); let was = 0, now = 0;
for (const f of (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.glb')).map((f) => f.replaceAll('\\', '/'))) {
  const file = new URL(f, dir), path = decodeURIComponent(file.pathname).replace(/^\/(\w:)/, '$1'); was += (await stat(file)).size; const doc = await io.read(path);
  if (!doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) {
    for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
      const ix = p.getIndices(), [map, n] = MeshoptEncoder.reorderMesh(new Uint32Array(ix.getArray()), true, true), big = n > 65535;
      const idx = new Uint32Array(ix.getArray()).map((i) => map[i]); ix.setArray(big ? idx : new Uint16Array(idx));
      for (const a of p.listAttributes()) { const src = a.getArray(), k = a.getElementSize(), out = new src.constructor(n * k); for (let i = 0; i < map.length; i++) if (map[i] !== 0xffffffff) for (let c = 0; c < k; c++) out[map[i] * k + c] = src[i * k + c]; a.setArray(out); }
    }
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); await io.write(path, doc);
  }
  now += (await stat(file)).size;
}
console.log(`${(was / 1e6).toFixed(1)} MB -> ${(now / 1e6).toFixed(1)} MB`);
