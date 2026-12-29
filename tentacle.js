import * as T from 'three'
import {V,mesh,instances,random,texture,smooth as S} from './model'

const {sin,cos,PI}=Math
const rings=200,sides=56
const clip=[new T.Plane(V(0,1,0),.34)]

// A single continuous profile from the muscular attachment up over the lip
// and back down into the recessed chamber. Colour darkens inside the cavity.
function suckerGeometry(){
 const profile=[
  [1.16,-.37,0x572921],[1.08,-.12,0x87443a],[.91,.06,0xa85246],
  [.81,.22,0xb75e4e],[.81,.33,0xa55443],[.92,.46,0xc77e66],
  [.975,.55,0xd59377],[.95,.65,0xe3aa89],[.86,.715,0xf2c5a3],
  [.75,.73,0xffddba],[.68,.685,0xe2a587],[.655,.62,0xc17c63],
  [.57,.54,0xde9774],[.48,.50,0xb86b54],[.405,.46,0x8b473c],
  [.36,.38,0x592726],[.33,.32,0x361821],[.25,.285,0x220e16],[.14,.26,0x180913]
 ]
 const pos=[],colors=[],indices=[],uv=[],n=48
 profile.forEach(([r,z,tint],row)=>{
  const color=new T.Color(tint)
  for(let j=0;j<n;j++){
   const a=j*2*PI/n,flute=cos(16*a)
   const ridge=(row>=10&&row<=15)?flute:row>=7&&row<10?.3*flute:0
   const radius=r*(1+.019*sin(5*a)+.012*cos(3*a)+.014*ridge)
   const height=z+r*(.026*sin(3*a)+.014*cos(7*a))+.022*ridge
   pos.push(radius*cos(a),radius*sin(a),height)
   uv.push(.5+.37*radius*cos(a),.5+.37*radius*sin(a))
   const shade=.85+.185*ridge+.045*cos(8*a)
   colors.push(color.r*shade,color.g*shade,color.b*shade)
   if(row){
    const p=(row-1)*n+j,q=(row-1)*n+(j+1)%n
    indices.push(p,q,p+n,p+n,q,q+n)
   }
  }
 })
 const center=pos.length/3
 pos.push(0,0,.25);colors.push(.006,.002,.004);uv.push(.5,.5)
 for(let j=0;j<n;j++)indices.push(center-n+j,center-n+(j+1)%n,center)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}

// Periodic pigment fields stay attached to the skin as the arm curls.
function skinMap(){
 const rng=random(802)
 return texture((ctx,n)=>{
  const field=new Float32Array(n*n)
  for(const [cells,weight] of [[6,.26],[14,.24],[32,.21],[76,.16],[175,.13]]){
   const values=Float32Array.from({length:cells*cells},rng)
   for(let y=0;y<n;y++){
    const v=y*cells/n,j=Math.floor(v),fy=S(0,1,v-j)
    const a=j*cells,b=((j+1)%cells)*cells
    for(let x=0;x<n;x++){
     const u=x*cells/n,i=Math.floor(u),k=(i+1)%cells,fx=S(0,1,u-i)
     field[y*n+x]+=weight*((1-fy)*(values[a+i]*(1-fx)+values[a+k]*fx)+fy*(values[b+i]*(1-fx)+values[b+k]*fx))
    }
   }
  }
  const image=ctx.createImageData(n,n)
  for(let i=0;i<field.length;i++){
   const v=field[i],spots=S(.57,.66,v),speckle=rng()*18
   const light=15+v*237+spots*50+speckle
   image.data.set([light,light*.86+spots*19,light*.89+spots*11,255],i*4)
  }
  ctx.putImageData(image,0,0)
  for(let i=0;i<8500;i++){
   const r=.36+1.8*rng()**3
   ctx.fillStyle=rng()<.69?'#2717215c':'#ffe3c494'
   ctx.beginPath();ctx.arc(r+rng()*(n-2*r),r+rng()*(n-2*r),r,0,PI*2);ctx.fill()
  }
 })
}
const pigment=skinMap(),cupGeometry=suckerGeometry()
const radius=(u,small)=>(small ? .365 : .544)*(1-u**1.48)*(1-.42*u)+.006

export function armSurface(scene,small,rest){
 const tube=new T.PlaneGeometry(1,1,sides,rings)
 const {position,uv}=tube.attributes
 position.setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(position.count*3),3)
 tube.setAttribute('color',colors)
 const skin=new T.MeshStandardMaterial({map:pigment,bumpMap:pigment,bumpScale:.016,
  roughness:.32,vertexColors:true,clippingPlanes:clip})
 const body=mesh(scene,tube,skin)
 body.frustumCulled=false
 const dorsal=new T.Color(0x702f33),belly=new T.Color(0xc8745b)
 const tone=new T.Color(),rand=random(small?130:982)
 const radial=new Float32Array(position.count*2)
 const stations=[],lengths=new Float32Array(rings+1)
 let distance=0,next=small ? .28 : .43,row=0
 for(let i=0;i<=rings;i++){
  const u=i/rings,r=radius(u,small)
  if(i)distance+=rest[i].distanceTo(rest[i-1])
  lengths[i]=distance
  // Place rows by distance along the resting arm rather than by spline index.
  if(distance>=next&&u<.973){
   const side=row%2?1:-1
   // Leave room on the compressed inside of the smaller arm's elbow.
   const bend=small ? S(.08,.22,u)*(1-S(.34,.49,u)) : 0
   stations.push({i,distance,angle:side*(.38+.032*sin(row*1.4)),size:.308+.034*rand()-.064*bend,tint:.72+rand()*.28})
   next=distance+.388*r+.009
   row++
  }
 }
 for(let i=0;i<=rings;i++){
  const u=i/rings,r=radius(u,small)
  const local=stations.filter(s=>Math.abs(s.distance-lengths[i])<.62*r)
  for(let j=0;j<=sides;j++){
   const k=i*(sides+1)+j,a=PI-2*PI*j/sides
   const ventral=1-S(.56,1.12,Math.abs(a))
   const fold=sin(130*u+3*sin(4*a+7*u)+2*cos(21*u))
   const ripple=sin(11*a+u*27)*cos(97*u+2*sin(3*a))
   const papilla=Math.max(0,ripple)**3*(1-ventral)
   let pad=0
   for(const s of local){
    const d=Math.hypot(a-s.angle,(lengths[i]-s.distance)/r)
    pad=Math.max(pad,1-S(.12,.58,d))
   }
   const R=r*(1+.012*fold+.017*sin(5*a+19*u)+.014*ripple+.038*papilla+.19*pad*(1-pad))*(i===rings?0:1)
   radial[2*k]=R*sin(a)*(1+.06*ventral)
   radial[2*k+1]=R*cos(a)*(1-.045*ventral)
   tone.copy(dorsal).lerp(belly,ventral*.79)
   tone.multiplyScalar(.86+.08*fold+.26*papilla+.075*sin(a*8+u*49)-.3*pad)
   colors.setXYZ(k,tone.r,tone.g,tone.b)
   uv.setXY(k,j/sides,lengths[i]/(small?1.24:1.95))
  }
 }
 const cups=instances(scene,cupGeometry,new T.MeshStandardMaterial({
  vertexColors:true,roughness:.45,bumpMap:pigment,bumpScale:.00072,clippingPlanes:clip
 }),stations.length)
 for(const [i,s] of stations.entries())cups.setColorAt(i,tone.setScalar(s.tint))
 cups.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const tangent=V(),right=V(),out=V(),across=V(),face=V(),axis=V(),base=V()
 const matrix=new T.Matrix4(),scale=V()
 return function update(points,curl){
  body.visible=cups.visible=!!points
  if(!points)return
  let index=0
  for(let i=0;i<=rings;i++){
   const u=i/rings,v=points[i],r=radius(u,small)
   tangent.subVectors(points[Math.min(rings,i+1)],points[Math.max(0,i-1)]).normalize()
   right.set(tangent.y,-tangent.x,0).normalize()
   out.crossVectors(right,tangent).normalize()
   const twist=small ? -.22-.83*S(.23,.82,u) : -.97*curl-.14*sin(11*u)
   across.copy(right).multiplyScalar(cos(twist)).addScaledVector(out,-sin(twist))
   face.copy(out).multiplyScalar(cos(twist)).addScaledVector(right,sin(twist))
   for(let j=0;j<=sides;j++){
    const k=i*(sides+1)+j,x=radial[2*k],z=radial[2*k+1]
    position.setXYZ(k,v.x+x*across.x+z*face.x,v.y+x*across.y+z*face.y,v.z+x*across.z+z*face.z)
   }
   if(stations[index]?.i===i){
    const {angle,size}=stations[index]
    const width=r*size
    axis.copy(face).multiplyScalar(cos(angle)).addScaledVector(across,sin(angle))
    base.copy(v).addScaledVector(axis,r*.995)
    right.crossVectors(tangent,axis).normalize()
    matrix.makeBasis(right,tangent,axis).scale(scale.set(width,width*1.035,width*.93)).setPosition(base)
    cups.setMatrixAt(index++,matrix)
   }
  }
  cups.instanceMatrix.needsUpdate=position.needsUpdate=true
  tube.computeVertexNormals()
  // Weld normals across the texture seam.
  const normals=tube.attributes.normal
  for(let i=0;i<=rings;i++){
   const k=i*(sides+1)
   right.fromBufferAttribute(normals,k).add(out.fromBufferAttribute(normals,k+sides)).normalize()
   normals.setXYZ(k,right.x,right.y,right.z)
   normals.setXYZ(k+sides,right.x,right.y,right.z)
  }
 }
}
export const armSegments=rings
