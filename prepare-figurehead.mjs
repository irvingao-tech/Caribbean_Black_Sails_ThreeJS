import {NodeIO,Document} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {copyToDocument,prune,dedup,unpartition,simplify,dequantize} from '@gltf-transform/functions'
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const out=new Document()
const scene=out.createScene('Figurehead')
for(const [name,max,error] of [['Close',60000,.001],['Medium',21500,.006],['Distant',7200,.022]]){
 const doc=await io.read('concept/figurehead-original.glb')
 const root=doc.getRoot()
 const triangles=()=>root.listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+(p.getIndices()||p.getAttribute('POSITION')).getCount()/3,0)
 const initial=triangles()
 if(name==='Close')console.log({initial,materials:root.listMaterials().map(m=>[m.getName(),m.getMetallicFactor(),m.getRoughnessFactor(),!!m.getNormalTexture(),!!m.getMetallicRoughnessTexture()]),textures:root.listTextures().map(t=>t.getSize()),extensions:root.listExtensionsUsed().map(e=>e.extensionName)})
 for(const e of root.listExtensionsUsed())if(e.extensionName==='EXT_meshopt_compression')e.dispose()
 await doc.transform(dequantize())
 if(initial>max)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:max/initial,error}))
 console.log(name,triangles())
 const group=out.createNode(name)
 const children=root.listScenes()[0].listChildren()
 const map=copyToDocument(out,doc,children)
 for(const node of children)group.addChild(map.get(node))
 scene.addChild(group)
}
await out.transform(unpartition(),dedup(),prune())
console.log('shared textures',out.getRoot().listTextures().length)
await io.write('public/figurehead.glb',out)
