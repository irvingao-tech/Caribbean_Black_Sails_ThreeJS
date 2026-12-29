import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// The pivot is local to the hull. Keep the same transform across all detail levels.
export const bowPivot=new T.Vector3(-3.982,.914,0)
export async function mountFigurehead(boat){
 const {scene}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'figurehead.glb')
 const lod=new T.LOD()
 lod.name='FigureheadLOD'
 lod.position.copy(bowPivot)
 const close=scene.getObjectByName('Close')
 const bounds=new T.Box3().setFromObject(close,true)
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 const scale=1.21/size.y
 for(const [name,range] of [['Close',0],['Medium',10],['Distant',23]]){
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
 boat.add(lod)
 return lod
}
