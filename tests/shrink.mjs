// Shrinks a model for the web without touching its pictures: drops movements the game doesn't use, merges triangles
// too small to see, and packs the numbers tightly. Needs: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
// node tests/shrink.mjs in.glb out.glb [largest shape change, as a share of the model's size] [movements to keep, comma separated]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, reorder, quantize, resample, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
const [, , from, to, error = '0.0004', keep] = process.argv;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(from), root = doc.getRoot();
if (keep) root.listAnimations().forEach(a => { if (!keep.split(',').includes(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); } });
const tris = () => root.listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + p.getIndices().getCount() / 3, 0), 0);
const before = tris();
await doc.transform(dedup({ propertyTypes: ['Accessor', 'Texture'] }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: +error }), resample(), prune({ keepLeaves: true }),
  reorder({ encoder: MeshoptEncoder, target: 'size' }),
  quantize({ quantizePosition: 14, quantizeTexcoord: 13, quantizeNormal: 8, quantizeWeight: 8, pattern: /^(POSITION|NORMAL|TEXCOORD_0|WEIGHTS_0|JOINTS_0)$/ }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(to, doc);
console.log(to, 'triangles', before, 'to', tris());
