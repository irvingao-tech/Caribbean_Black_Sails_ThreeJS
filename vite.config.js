import {defineConfig} from 'vite'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
import {NodeIO} from '@gltf-transform/core'
import {getBounds,prune} from '@gltf-transform/functions'

// Use the real far mesh and the close mesh's bounds so the upgrade stays aligned.
async function previewBow(){
 const io=new NodeIO(),doc=await io.read('public/figurehead.glb')
 const scene=doc.getRoot().listScenes()[0]
 const bounds=getBounds(scene.listChildren().find(n=>n.getName()==='Close'))
 for(const node of scene.listChildren()){
  if(node.getName()==='Distant')node.setExtras({bounds})
  else scene.removeChild(node)
 }
 await doc.transform(prune())
 for(const texture of doc.getRoot().listTextures()){
  const data=await sharp(texture.getImage()).resize(256).jpeg({quality:88}).toBuffer()
  texture.setImage(data).setMimeType('image/jpeg')
 }
 await io.write('.web/bow.glb',doc)
}

export default defineConfig(async ({isPreview})=>{
 if(!isPreview){
  await mkdir('.web',{recursive:true})
  await Promise.all([
   previewBow(),
   ...['storm','oak','canvas'].map(name=>sharp('public/'+name+'.png')
    .webp({quality:name==='storm'?94:88}).toFile('.web/'+name+'.webp')),
   // Only this rectangle of the concept art is sampled by the flag.
   sharp('public/reference.png').extract({left:1234,top:21,width:185,height:83})
    .webp({lossless:true}).toFile('.web/flag.webp')
  ])
 }
 return {assetsInclude:['**/*.glb']}
})
