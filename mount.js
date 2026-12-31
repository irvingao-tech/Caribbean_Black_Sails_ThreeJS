import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import previewURL from './.web/bow.glb'

// The pivot is local to the hull. Keep the same transform across all detail levels.
export const bowPivot=new T.Vector3(-3.982,.914,0)
export async function mountFigurehead(boat){
 let preview
 try{
  preview=await loadBow(previewURL,true)
  boat.add(preview)
  performance.mark('bow-preview')
  window.dispatchEvent(new Event('resize'))
 }catch(error){console.warn('Figurehead preview unavailable',error)}
 let full
 try{
  full=await loadBow(import.meta.env.BASE_URL+'figurehead.glb',false)
 }catch(error){
  if(!preview)throw error
  console.warn('Keeping figurehead preview',error)
  return preview
 }
 boat.add(full)
 performance.mark('bow-full')
 if(preview){
  boat.remove(preview)
  preview.traverse(o=>{
   if(!o.isMesh)return
   o.geometry.dispose()
   for(const value of Object.values(o.material))if(value?.isTexture)value.dispose()
   o.material.dispose()
  })
 }
 return full
}

async function loadBow(url,preview){
 const {scene}=await new GLTFLoader().loadAsync(url)
 const lod=new T.LOD()
 lod.name='FigureheadLOD'
 lod.position.copy(bowPivot)
 const bounds=new T.Box3()
 if(preview){
  const {min,max}=scene.getObjectByName('Distant').userData.bounds
  bounds.min.fromArray(min);bounds.max.fromArray(max)
 }else bounds.setFromObject(scene.getObjectByName('Close'),true)
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 const scale=1.21/size.y
 const levels=preview?[['Distant',0]]:[['Close',0],['Medium',10],['Distant',23]]
 for(const [name,range] of levels){
  const pivot=new T.Group(),model=scene.getObjectByName(name)
  pivot.add(model)
  model.position.sub(center)
  pivot.scale.setScalar(scale)
  pivot.scale.x*=-1
  pivot.rotation.order="ZYX"
  pivot.rotation.y=Math.PI/2
  pivot.rotation.z=-.154
  pivot.visible=range===0
  pivot.traverse(o=>{
   if(!o.isMesh)return
   // Fan the forward-facing wing clear of the curved rail near its root.
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const spread=T.MathUtils.smoothstep(p.getX(i),0,.068)*T.MathUtils.smoothstep(p.getY(i),.38,.49)*T.MathUtils.smoothstep(p.getZ(i),-.21,.11)
    p.setX(i,p.getX(i)+.058*spread)
   }
   p.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()
   o.castShadow=true
   o.receiveShadow=true
   if(o.material.map)o.material.map.anisotropy=4
  })
  lod.addLevel(pivot,range,.08)
 }
 return lod
}
