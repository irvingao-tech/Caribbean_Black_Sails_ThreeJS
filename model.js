import {mountFigurehead} from './mount'
import oakURL from './.web/oak.webp'
import canvasURL from './.web/canvas.webp'
import flagURL from './.web/flag.webp'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const V=(...a)=>new T.Vector3(...a), pi=Math.PI,{sin,cos,pow}=Math
export const smooth=(a,b,x)=>{let v=Math.min(1,Math.max(0,(x-a)/(b-a)));return v*v*(3-2*v)}
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const rand=random(1715)
export function texture(draw,n=512){
 let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n)
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export const grain=texture((c,n)=>{
 let d=c.createImageData(n,n)
 for(let i=0;i<n*n;i++){let x=i%n,y=i>>9,k=142+rand()*110+22*sin(y*.71+sin(x*.045+y*.04));d.data.set([k,k,k,255],i*4)}
 c.putImageData(d,0,0)
 for(let i=0;i<4000;i++){c.fillStyle=rand()<.6?'#0003':'#fff3';c.fillRect(rand()*n,rand()*n,rand()*60,rand()*2)}
})
export const mat=(color,extra={})=>new T.MeshPhongMaterial({color,map:grain,bumpMap:grain,bumpScale:.012,specular:0x555965,shininess:24,side:T.DoubleSide,...extra})
function surface(file) {
 let m=new T.TextureLoader().load(file,()=>window.dispatchEvent(new Event('resize')))
 m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=8
 return m
}
const oak=surface(oakURL),linen=surface(canvasURL)
function pbr(color,map,metalness,roughness,bumpScale){
 let m=new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale,roughness,metalness,side:T.DoubleSide,roughnessMap:grain})
 return m
}
const wood=pbr(0x9f9289,oak,.13,.85,.029),ebony=pbr(0x827875,oak,.22,.72,.03),
 gold=pbr(0xc4a278,grain,.67,.43,.018),brass=pbr(0x866849,grain,.61,.51,.022),
 steel=pbr(0x454345,grain,.46,.75,.042),black=mat(0x060404,{specular:0x020202}),rope=mat(0x45372c,{specular:0x252322})
const boards=[0xc3baba,0xaba7a5,0x979496,0xb8b2af].map(c=>pbr(c,oak,.16,.72,.039))
export function add(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
export const group=(g,...p)=>add(g,new T.Group(),...p),mesh=(g,geo,m,...p)=>add(g,new T.Mesh(geo,m),...p)
const box=(g,m,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
const up=V(0,1,0)
export function rod(g,m,a,b,r,R=r,n=8){
 let u=V(...a),v=V(...b),o=mesh(g,new T.CylinderGeometry(R,r,u.distanceTo(v),n),m,...u.clone().lerp(v,.5))
 o.quaternion.setFromUnitVectors(up,v.sub(u).normalize());return o
}
const ring=(g,m,x,y,z,r,t)=>{let o=mesh(g,new T.TorusGeometry(r,t,7,40),m,x,y,z);o.rotation.x=pi/2;return o}
export function batch(g){
 g.updateWorldMatrix(true,true)
 let inv=g.matrixWorld.clone().invert(),sets=new Map()
 g.traverse(o=>{if(o.isMesh){if(!sets.has(o.material))sets.set(o.material,[]);let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry;sets.get(o.material).push(geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)))}})
 g.clear();for(let [m,a] of sets)mesh(g,mergeGeometries(a),m)
}
export function instances(g,geo,m,count){let o=add(g,new T.InstancedMesh(geo,m,count));o.frustumCulled=false;return o}
export function pedestal(scene){
 let g=group(scene)
 mesh(g,new T.CylinderGeometry(6,5.97,.48,192),mat(0x302c2c),0,-.61)
 for(let y of [-.37,-.43,-.78,-.86])ring(g,y===-.86?steel:brass,0,y,0,6,y===-.86?.055:.019)
 let studs=instances(scene,new T.SphereGeometry(.026,8,6),brass,72)
 for(let i=0;i<360;i++){
 let a=i*pi/180,p=group(g,6*sin(a),-.59,6*cos(a));p.rotation.y=a
 box(p,brass,0,.115,0,.008,i%5?.035:.075,.016)
 if(i%5===0)studs.setMatrixAt(i/5,new T.Matrix4().makeTranslation(...p.position))
 if(i%30===0){for(let j=0;j<8;j++){let r=j%2?.13:.22;let b=mesh(p,new T.ConeGeometry(.039,r,4),gold,0,0,.032);b.geometry.translate(0,r/2,0);b.rotation.z=j*pi/4}ring(p,gold,0,0,.03,.078,.009).rotation.x=0}
 }
 batch(g)
}
export function ship(scene){
 let boat=group(scene),g=group(boat),lamps=[],lines=[],sails=[],windows=[]
 const width=x=>.925*Math.sqrt(Math.max(.0002,1-pow(Math.abs((x-.42)/3.78),3))),deck=x=>1.05+.29*pow(x/3,2)+.22*smooth(1,3,x)
 const side=(x,f,s)=>[x,-.73+(deck(x)+.73)*f,s*width(x)*(.13+.87*Math.sin(pow(f,.83)*2.02))]
 function tube(points,r,m){mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*2,r,6,false),m)}
 let xs=Array.from({length:49},(_,i)=>-3.36+i*6.56/48)
 for(let s of [-1,1]){
 for(let j=0;j<19;j++){
 let pos=[],uv=[],ix=[]
 xs.forEach((x,i)=>{for(let f of [j/19,(j+1)/19]){pos.push(...side(x,f,s));uv.push(i/10,f*2.375)}
 let a=i*2;if(i)ix.push(a-2,a-1,a,a,a-1,a+1)})
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals()
 mesh(g,geo,boards[j%4])
 tube(xs.map(x=>side(x,(j+1)/19,s)),j%5===3?.027:.004,j===18?gold:ebony)
 }
 for(let i=1;i<49;i+=3)tube(Array.from({length:11},(_,k)=>side(xs[i],k/10,s)),.024,steel)
 for(let h of [.04,.19,.24])tube(xs.map(x=>[x,deck(x)+h,s*width(x)*.91]),.022,h>.2?brass:wood)
 xs.forEach(x=>rod(g,ebony,side(x,1,s),[x,deck(x)+.25,s*width(x)*.91],.021))
 }
 xs.slice(1).forEach((x,i)=>{let b=box(g,wood,x-.068,deck(x)-.045,0,.14,.09,1.83*width(x))
 let uv=b.geometry.attributes.uv,pos=b.geometry.attributes.position
 for(let j=0;j<uv.count;j++)uv.setXY(j,(x+pos.getX(j))*.57,pos.getZ(j)*.93)
 b.rotation.z=Math.atan((deck(x)-deck(xs[i]))/.137)})
 rod(g,wood,[-3.36,1.38,0],[-2.82,-.65,0],.12);rod(g,wood,[-2.82,-.65,0],[3.17,-.6,0],.11)
 box(g,wood,3.14,.66,0,.15,1.55,1.35)
 boat.name="BlackPearl";boat.userData.guns=[]
 let ports=instances(boat,new T.BoxGeometry(.34,.226,.025),black,20)
 for(let s of [-1,1])for(let i=0;i<10;i++){
 let x=-2.37+i*.52,y=deck(x)-.365,z=s*width(x)*1.007
 let p=group(g,x,y,z);p.rotation.order='YXZ';p.rotation.y=(s<0?pi:0)-s*Math.atan((width(x+.05)-width(x-.05))*10);p.rotation.z=s*Math.atan((deck(x+.05)-deck(x-.05))*10)
 p.updateMatrix();boat.userData.guns.push({p:V(0,0,.218).applyMatrix4(p.matrix),dir:V(0,0,1).applyQuaternion(p.quaternion),delay:.24+i*.22+(s>0?0:2.5)})
 ports.setMatrixAt(i+(s>0?10:0),p.matrix)
 for(let a of [-1,1]){
 box(p,wood,.18*a,0,0,.033,.295,.061)
 box(p,brass,.161*a,0,.026,.01,.245,.013)
 box(p,brass,0,.121*a,.023,.34,.013,.015)
 rod(p,rope,[.148*a,.195,.174],[.16*a,.345,-.047],.006)
 }
 let lid=group(p,0,.142,.01);lid.rotation.x=-.47
 box(lid,ebony,0,0,.101,.37,.039,.227)
 for(let a of [-1,1]){
 box(lid,steel,a*.112,.02,.091,.029,.014,.19)
 rod(lid,brass,[a*.069,.027,0],[a*.15,.027,0],.018)
 for(let h of [.044,.14])rod(lid,brass,[a*.112,.025,h],[a*.112,.035,h],.009)
 }
 rod(p,steel,[0,0,0],[0,0,.192],.077,.051,18)
 for(let [h,r] of [[.024,.082],[.067,.074],[.175,.061],[.195,.066]])rod(p,h===.195?brass:steel,[0,0,h],[0,0,h+.012],r,r,16)
 rod(p,black,[0,0,.204],[0,0,.211],.046)
 }
 for(let j=0;j<2;j++){
 let y=1.36+j*.47,w=.8-j*.071
 box(g,ebony,2.74+j*.16,y,0,1.12-j*.27,.51,w*2)
 for(let h of [-.2,.19,.25])box(g,h===.19?gold:wood,2.74+j*.16,y+h,0,1.24-j*.27,.045,w*2+.15)
 for(let s of [-1,1,0])for(let i=0;i<(s?3-j:5);i++){
 let p=group(g,s?2.4+j*.25+i*.34:3.36,y,s?s*w:(i-2)*.254);p.rotation.y=s===0?pi/2:s<0?pi:0
 let m=mat(0x27180a,{emissive:0xf57c24,emissiveMap:grain});windows.push(m)
 box(p,m,0,-.042,.016,.168,.21,.045)
 rod(p,m,[0,.06,0],[0,.06,.041],.084,.084,20)
 for(let x of [-.103,0,.103])box(p,x?brass:steel,x,-.012,.05,x?.03:.012,.31,.02)
 for(let dy of [-.115,-.044,.026,.086])box(p,steel,0,dy,.05,.18,.011,.018)
 mesh(p,new T.TorusGeometry(.102,.016,6,18,pi),gold,0,.057,.05)
 }
 }
 const halo=texture(c=>{let d=c.createRadialGradient(256,256,0,256,256,256);d.addColorStop(0,'#ffdc8a');d.addColorStop(.26,'#ff852947');d.addColorStop(1,'#ff600000');c.fillStyle=d;c.fillRect(0,0,512,512)})
 // Finials, turned balusters and curved knees supporting the stern galleries
 for(let s of [-1,1]){
 for(let i=0;i<7;i++){
 let x=2.13+i*.168
 tube([[x,1.09,s*.87],[x-.04,1.01,s*.91],[x-.09,.85,s*.88],[x-.06,.69,s*.74]],.033,wood)
 for(let y of [1.13,1.59,2.08])oval(x,y,s*(y>2?.8:.88),.023,.032,.026,gold)
 }
 for(let i=0;i<5;i++){
 let x=2.41+i*.215,h=2.27+.17*i/4
 rod(g,ebony,[x,2.14,.72*s],[x,h,.72*s],.039,.027)
 oval(x,h,s*.72,.052,.049,.052,brass)
 }
 tube([[2.14,2.1,.74*s],[2.4,2.26,.74*s],[2.86,2.32,.74*s],[3.27,2.46,.74*s]],.023,brass)
 }
 for(let z of [-.69,0,.69]){
 let y=2.73+(z?0:.18)
 rod(g,brass,[3.24,1.95,z],[3.24,y,z],.022);rod(g,gold,[3.24,y,z],[3.44,y,z],.022)
 let p=group(boat,3.44,y,z),m=mat(0xff9624,{emissive:0xffaf43})
 rod(p,m,[0,-.27,0],[0,-.07,0],.068,.094)
 rod(p,brass,[0,-.07,0],[0,0,0],.12,.02);for(let h of [-.264,-.159,-.083])ring(p,steel,0,h,0,.075-.145*(h+.264)*-1,.009)
 rod(p,steel,[0,-.31,0],[0,-.27,0],.025,.1)
 for(let a=0;a<6;a++)rod(p,steel,[.07*sin(a*1.047),-.27,.07*cos(a*1.047)],[.096*sin(a*1.047),-.07,.096*cos(a*1.047)],.009)
 let sprite=add(p,new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),0,-.17);sprite.scale.setScalar(1.03)
 lamps.push({p,m,sprite,light:add(p,new T.PointLight(0xff862e,1,1.68),.16,-.19,z*.19)})
 }
 // wheel, anchors, bowsprit and bronze seabird
 ring(g,gold,2,1.79,0,.225,.025).rotation.y=pi/2
 rod(g,wood,[2,1.25,0],[2,1.8,0],.046)
 for(let i=0;i<8;i++)rod(g,brass,[2,1.79,0],[2,1.79+.29*sin(i*pi/4),.29*cos(i*pi/4)],.017)
 rod(g,wood,[-2.52,1.21,0],[-5.04,2.15,0],.115,.032)
 for(let i=0;i<12;i++)rod(g,i%2?steel:brass,[-2.8-i*.18,1.315+i*.067,0],[-2.84-i*.18,1.33+i*.067,0],.119-i*.006)
 // Jibboom heel, martingale, bowsprit shrouds and two furled headsails.
 const spar=x=>1.21+(-x-2.52)*.373
 rod(g,wood,[-4.12,spar(-4.12)+.051,0],[-5.433,2.37,0],.045,.021,14)
 for(let x of [-5.36,-5.12,-4.68,-4.03,-3.51]){
  const h=spar(x)+.035
  for(let k=0;k<4;k++)rod(g,k===0?brass:rope,[x+.014*k,h-k*.005,0],[x+.014*k+.011,h-k*.005-.004,0],x< -5?.052:.099)
 }
 rod(g,steel,[-4.953,2.187,0],[-4.795,1.684,0],.029,.017)
 rod(g,gold,[-4.8,1.702,0],[-4.79,1.674,0],.026)
 line([-5.41,2.362,0],[-4.79,1.675,0],.032,.008)
 for(const [a,b,drop] of [[-5.399,-4.961,.139],[-4.914,-4.13,.148]]){
  const x0=(a+b)*.5
  rod(g,wood,[x0,spar(x0)-.064,-.33],[x0,spar(x0)-.064,.33],.018)
  for(let s of [-1,1]){
   let cloth=new T.PlaneGeometry(1,1,36,10),pos=cloth.attributes.position
   for(let i=0;i<pos.count;i++){
    let u=i%37/36,v=Math.floor(i/37)/10,x=a+u*(b-a)
    let wave=sin(pi*u)**.6*(.65+.27*Math.abs(sin(3*pi*u)))
    pos.setXYZ(i,x,spar(x)-.018-v*(.026+drop*wave)+.014*sin(26*u+3*v),s*(.022+.069*sin(pi*v)*wave+.015*sin(u*39+v)))
   }
   pos.needsUpdate=true;cloth.computeVertexNormals();mesh(g,cloth,pbr(0x76767d,linen,.08,.78,.025))
   line([x0,spar(x0)-.064,.33*s],[a,spar(a),0],.035,.006)
   line([x0,spar(x0)-.064,.33*s],[b,spar(b),0],.026,.006)
  }
  for(let u of [.07,.33,.66,.94]){
   let x=a+(b-a)*u
   tube([[x,spar(x)+.057,.022],[x,spar(x)-.067,.078],[x,spar(x)-drop*.76-.037,0],[x,spar(x)-.061,-.078],[x,spar(x)+.057,-.022]],.006,rope)
  }
 }
 // Loft a closed timber stem from below the waterline into the hull and the
 // back of the carving. Each station gives the leading edge, height and beam.
 const stem=new T.CatmullRomCurve3([
  [-3.05,-.36,.028],[-3.19,-.1,.061],[-3.328,.095,.082],
  [-3.49,.243,.093],[-3.61,.441,.105],[-3.763,.632,.125],
  [-3.961,.79,.147],[-4.078,.94,.162],[-4.106,1.078,.169],
  [-4.011,1.145,.158],[-3.778,1.168,.128],[-3.454,1.207,.086],[-3.17,1.285,.038]
 ].map(a=>V(...a)))
 const stemSection=(v,f,sign)=>{
  const {x,y,z}=stem.getPoint(v)
  const breadth=.015+z*.12+.017*f+.117*smooth(-3.36,-2.95,x+(-2.92-x)*f)
  return [x+(-2.92-x)*f,y,breadth*sign]
 }
 const ringCount=48,profileCount=32,positions=[],uvs=[],indices=[]
 for(let i=0;i<=ringCount;i++){
  let v=i/ringCount
  for(let j=0;j<profileCount;j++){
   let f=(j<16?j:31-j)/15
   let point=stemSection(v,f,j<16?1:-1)
   positions.push(...point);uvs.push((point[0]+4.2)*.72,point[1]*1.12)
   if(i){
    let a=i*profileCount+j,b=i*profileCount+(j+1)%profileCount
    indices.push(a-profileCount,b-profileCount,a,b-profileCount,b,a)
   }
  }
 }
 for(let j=1;j<profileCount-1;j++){
  const end=ringCount*profileCount
  indices.push(0,j+1,j,end,end+j,end+j+1)
 }
 const timber=new T.BufferGeometry()
 timber.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 timber.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 timber.setIndex(indices);timber.computeVertexNormals();mesh(g,timber,boards[1])
 for(let sign of [-1,1]){
  // Sweep the cheek rails down into the cutwater, then back to the wales.
  let cheek=[[-3.04,-.22,.078],[-3.237,.113,.082],[-3.433,.382,.075],[-3.615,.619,.062],[-3.808,.837,.059],[-4.014,1.118,.052]]
  for(let h of [0,.069]){
   const strip=cheek.map(([x,y,z])=>[x+h,y+.035,z*sign])
   tube(strip,h?.014:.028,ebony)
   tube(strip.map(([x,y,z])=>[x+.006,y+.007,z+.014*sign]),.005,brass)
  }
  const bracket=[[-3.03,.558,.399],[-3.255,.561,.23],[-3.486,.578,.089],[-3.654,.7,.061],[-3.794,.89,.058]]
  tube(bracket.map(([x,y,z])=>[x,y,sign*z]),.034,wood)
  tube(bracket.map(([x,y,z])=>[x,y+.023,sign*(z+.017)]),.009,brass)
 }
 // Carved bronze winged figurehead
 function oval(x,y,z,w,h,d,m=brass){
 let o=mesh(g,new T.SphereGeometry(1,14,10),m,x,y,z);o.scale.set(w,h,d);return o
 }
 boat.userData.figureheadReady=mountFigurehead(boat).catch(async error=>{
   console.error('Could not load Tripo figurehead',error)
   const {sculptFigurehead}=await import('./figurehead')
   const fallback=group(boat)
   const bead=(x,y,z,w,h,d,m)=>{const b=mesh(fallback,new T.SphereGeometry(1,14,10),m,x,y,z);b.scale.set(w,h,d);return b}
   const curve=(points,r,m)=>mesh(fallback,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),points.length*2,r,6,false),m)
   sculptFigurehead(fallback,{texture,random,mesh,oval:bead,rod,tube:curve,pbr})
   batch(fallback)
   return fallback
 })
 for(let s of [-1,1]){
   // The head rails return to a common stem head under the bowsprit.
 const rail=(j,t)=>{
  const h=j*.132
  return new T.CatmullRomCurve3([
   [-3.986,1.035-h*.39,.021*s],[-3.649,1.019-h*.69,.054*s],
   [-3.414,1.016-h*.83,.131*s],[-3.193,1.058-h,.373*s],
   [-2.975,1.185-h,.593*s],[-2.731,1.519-h*.69,.694*s]
  ].map(p=>V(...p))).getPoint(t).toArray()
 }
 for(let j=0;j<3;j++){
  const path=Array.from({length:27},(_,i)=>rail(j,i/26))
  tube(path,j===0?.039:.03,ebony)
  tube(path.map(([x,y,z])=>[x,y+.019,z+.023*s]),.007,brass)
 }
 for(let i=0;i<8;i++){
  let f=.245+i*.093
  let top=rail(0,f),base=rail(2,f-.036)
  rod(g,wood,base,top,.021,.017)
  rod(g,brass,top,[top[0],top[1]+.036,top[2]],.024,.016)
  if(i<5)rod(g,ebony,base,[base[0]+.11,base[1]-.151,s*.027],.021,.027)
 }
 let p=group(g,-2.65,1.06,.71*s);p.rotation.z=.34
 rod(p,steel,[0,.28,0],[0,-.33,0],.038);rod(p,brass,[-.2,.14,0],[.2,.14,0],.027)
 mesh(p,new T.TorusGeometry(.055,.018,6,18),steel,0,.28)
 mesh(p,new T.TorusGeometry(.239,.03,6,18,pi),steel,0,-.09).rotation.z=pi
 }
 function line(a,b,d=.04,r=.009){
 let path=new T.QuadraticBezierCurve3(V(...a),V(...a).lerp(V(...b),.5).add(V(0,-d,0)),V(...b))
 if(d<.03){rod(g,rope,a,b,r);return}
 let geo=new T.TubeGeometry(path,12,r,4);mesh(boat,geo,rope);lines.push({geo,base:geo.attributes.position.array.slice(),d})
 }
 // Only sample the painted flag from the supplied concept. UVs follow the hoist.
 const flagMap=surface(flagURL)
 flagMap.wrapS=flagMap.wrapT=T.ClampToEdgeWrapping
 function cloth(x,y,w,h,k,flag=false){
 let geo=new T.PlaneGeometry(1,1,48,32),m=flag?mat(0xe9e7e0,{map:flagMap,specular:0x141418}):mat([0x262833,0x292b34,0x222329][k],{shininess:13,specular:0x575965})
 let mask=texture((c,n)=>{
 c.fillStyle='white';c.fillRect(0,0,n,n)
 for(let i=0;i<30;i++){c.fillStyle='#999';c.fillRect(i*18,0,1.5,n)}
 for(let i=0;i<130;i++){let u=rand()*n,v=rand();c.fillStyle='black'
 if(flag)continue
 else {
 // Ragged strips and torn clusters, following the cloth grain
 let length=Math.sin(u*pi/512)**.4*rand()**3*(55+98*Math.sin(u*.029+x)**2)+5
 let w=rand()**2*20+1
 c.beginPath();c.moveTo(u-w,517);c.lineTo(u-2,512-length*.76);c.lineTo(u,512-length);c.lineTo(u+3,512-length*.42);c.lineTo(u+w*.57,517);c.fill()
 if(i%23===0){
 let y=rand()*224+131
 for(let j=0;j<19;j++){let dx=rand()*24-12;c.fillRect(u+dx,y+Math.abs(dx)*2+rand()*18,rand()*6,rand()*35)}
 }
 }}
 if(flag){
 c.fillStyle='black';c.fillRect(0,0,n,n);c.fillStyle='white'
 c.scale(n/185,n/83)
 c.beginPath()
 for(let [x,y] of [[0,1],[24,8],[46,11],[78,11],[112,17],[151,21],[126,23],[174,32],[127,28],[156,43],[118,36],[173,65],[137,54],[162,67],[129,57],[151,75],[104,67],[143,81],[86,74],[62,73],[3,78]])c.lineTo(x,y)
 c.fill()
 for(let i=0;i<26;i++){c.fillStyle='black';c.fillRect(95+rand()*56,rand()*81,75,.4+rand()*1.8)}
 }
 })
 if(!flag){
 m=pbr([0x8f94a0,0xa2a6b2,0x888e98][k],linen,.07,.86,.049)
 m.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 outgoingLight+=vec3(.48,.56,.68)*sheen*(.19+diffuseColor.r*2.);
 #include <opaque_fragment>`)
 }
 }
 m.alphaMap=mask;m.alphaTest=.58;m.alphaToCoverage=true
 let o=mesh(boat,geo,m,x,y,0);o.frustumCulled=false
 sails.push({geo,w,h,k,flag,x})
 }
 let last
 ;[[-1.91,4.81,2.43],[.22,5.54,2.78],[2.02,4.72,1.84]].forEach(([x,y,w],j)=>{
 rod(g,wood,[x,.85,0],[x,y,0],.095,.028,12)
 if(last)line(last,[x,y-.1,0],.22)
 else for(let a of [0,.54,1.08])line([-5.02+a,2.14-a*.372,0],[x,y-.13-a,0],.09)
 last=[x,y-.1,0]
 if(j===2){line(last,[3.22,1.99,0]);rod(g,wood,[x,y,0],[x,y+.89,0],.034,.018);cloth(x,y+.88,1.92,.86,0,true)}
 let cy=y-1.67
 for(let l=0;l<13;l++){
 let h=1.51+(y-1.6)*l/13
 rod(g,l%3?rope:brass,[x,h,0],[x,h+.049,0],.1-.0046*l)
 }
 for(let h of [cy-.04,cy+.14,y-.99])ring(g,ebony,x,h,0,h===y-.99?.095:.286,.026)
 for(let s of [-1,1]){
 for(let i=-2;i<=2;i++){
 let xx=x+i*.155,z=width(xx)*.91*s
 let y0=deck(xx)+.22
 rod(g,steel,[xx,y0,z],[xx-.06,deck(xx)-.186,z*1.1],.016)
 oval(xx,y0,z,.049,.061,.047,wood)
 oval(xx,y0+.117,z*.95,.041,.052,.037,brass)
 }
 line([x,y-.02,0],[x+s*.26,cy,0],.021)
 }
 rod(g,wood,[x,cy-.16,0],[x,cy,0],.118,.29,20)
 for(let a=0;a<12;a++)rod(g,brass,[x+.27*sin(a*pi/6),cy,.27*cos(a*pi/6)],[x+.27*sin(a*pi/6),cy+.17,.27*cos(a*pi/6)],.012)
 ring(g,brass,x,cy+.17,0,.27,.018)
 for(let s of [-1,1]){
 let end=(v,f)=>V(x,cy,0).lerp(V(x+v,deck(x+v)+.2,width(x+v)*.91*s),f).toArray()
 for(let i=-2;i<=2;i++)line([x,cy,0],end(i*.155,1),.01,.013)
 for(let i=4;i<21;i++)line(end(-.31,i/21),end(.31,i/21),0,.008)
 line([x,y-.16,0],end(.31,1),.055)
 }
 let bottom=j===2?2.05:1.61
 for(let k=0;k<3;k++){
 let top=[cy-.12,y-1.01,y-.23][k],h=top-[bottom,cy+.04,y-.82][k],W=w*[1,.77,.54][k]
 let end=s=>[x+s*W*.37,top+s*W*.122,s*W*.386]
 rod(g,wood,end(-1),end(1),.04)
 for(let l=-8;l<=8;l++){
 let a=l*.12
 rod(g,l%3?rope:brass,end(a-.01),end(a+.01),.048)
 if(Math.abs(l)===7)line(end(a),[x,k===2?y:top+.59,0],.07,.006)
 }
 if(k===0)for(let s of [-1,1]){
 let xx=x+.47
 line(end(s),[xx,deck(xx)+.23,width(xx)*.91*s],.19,.008)
 line(end(s),[x,cy+.18,0],.16,.007)
 }
 for(let s of [-1,1]){
 let corner=[x+s*W*.345,top-h+s*W*.114,s*W*.36]
 line(end(s),[x,k===2?y:top+.58,0])
 line(end(s),corner,.035)
 oval(...corner,.025,.038,.023,rope)
 if(k===0){
 let xx=x+s*.41
 line(corner,[xx,deck(xx)+.211,s*width(xx)*.92],.054)
 }else{
 let ww=w*(k===1?1:.77)
 line(corner,[x+s*ww*.37,(k===1?cy-.12:y-1.01)+s*ww*.122,s*ww*.386],.039)
 }
 }
 cloth(x,top,W,h,k)
 }
 })
 // aft balcony, transom nameplate and stays
 // Capstan, cargo hatches, mooring coils, belaying pins and stern stairs
 for(let x of [-2.43,-.74,1.22]){
 let d=deck(x),p=group(g,x,d,0)
 if(x< -2){
 rod(p,wood,[0,0,0],[0,.259,0],.142,.087,16)
 for(let i=0;i<5;i++)ring(p,rope,0,.078+i*.024,0,.138-i*.005,.014)
 rod(p,brass,[0,.24,0],[0,.307,0],.152,.152,16)
 for(let i=0;i<6;i++)rod(p,wood,[0,.27,0],[.36*sin(i*pi/3),.27,.36*cos(i*pi/3)],.018)
 }else{
 box(p,black,0,.039,0,.61,.082,.61)
 for(let i=-6;i<=6;i++){box(p,wood,.048*i,.089,0,.022,.023,.594);box(p,wood,0,.095,.048*i,.594,.022,.022)}
 }
 for(let s of [-1,1]){
 for(let j=0;j<6;j++)ring(p,rope,0,.027,s*.495,.051+j*.016,.01)
 rod(p,wood,[-.134,0,.649*s],[-.134,.24,.649*s],.026)
 }
 }
 for(let s of [-1,1]){
 for(let j=0;j<9;j++){
 let x=1.45+.097*j,y=1.321+.1*j
 box(g,wood,x,y,s*.541,.145,.034,.302)
 rod(g,brass,[x,y,s*.698],[x,y+.195,s*.698],.014)
 }
 rod(g,ebony,[1.45,1.52,s*.698],[2.24,2.32,s*.698],.027)
 for(let i=0;i<28;i++){
 let x=-2.71+i*.174,z=width(x)*s*.92,y=deck(x)
 rod(g,brass,[x,y+.17,z],[x,y+.281,z],.014,.022)
 }
 }
 for(let h of [1.057,1.538,2.032]){
 box(g,ebony,3.398,h,0,.36,.053,1.72)
 for(let i=-9;i<=9;i++){
 let z=i*.09
 rod(g,brass,[3.472,h,z],[3.472,h+.129,z],.017,.012)
 rod(g,wood,[3.472,h+.025,z],[3.472,h+.082,z],.028,.016)
 }
 box(g,brass,3.474,h+.141,0,.061,.028,1.74)
 }
 const plate=texture(c=>{c.fillStyle='#171313';c.fillRect(0,0,512,512);c.fillStyle='#eed4a0';c.font='bold 53px Georgia';c.scale(1,4);c.textAlign='center';c.fillText('BLACK PEARL',256,84)})
 mesh(g,new T.PlaneGeometry(1.24,.21),mat(0xffffff,{map:plate,bumpMap:null}),3.231,.91,0).rotation.y=pi/2
 for(let h of [.43,.77,1.04,1.58,2.1]){
 box(g,brass,3.26,h,0,.14,.036,1.56)
 for(let i=-6;i<=6;i++)box(g,gold,3.33,h,i*.12,.035,.05,.033)
 }
 for(let s of [-1,1]){
 for(let i=0;i<11;i++)rod(g,brass,[2.14+i*.121,2.045,s*.76],[2.14+i*.121,2.29,s*.76],.014)
 rod(g,gold,[2.14,2.29,s*.76],[3.35,2.29,s*.76],.023)
 for(let i=0;i<20;i++){
 let x=-2.56+i*.26
 for(let f of [.42,.51,.69,.94])oval(...side(x,f,s),.018,.018,.018,brass)
 }
 for(let i=0;i<4;i++)line([-4.87+i*.26,2.09-i*.097,0],[-2.39,deck(-2.39)+.2,.91*width(-2.39)*s],.076)
 }
 batch(g)
 boat.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
 return (t,pose,wind,lit)=>{
 boat.position.x=-.59;boat.position.y=pose[0];boat.rotation.set(pose[1],0,pose[2])
 windows.forEach((m,i)=>m.emissiveIntensity=i===4?1.65:1.52*smooth(i%4*.13,.58+i%4*.13,lit))
 lamps.forEach(({p,m,sprite,light},i)=>{
 p.rotation.x=-pose[1]*.8+.16*sin(3*t-i*.36)+pose[3]
 let l=smooth(.15*i,.5+.15*i,lit)*(.94+.06*sin(t*19+i))
 m.emissiveIntensity=l*1.34;m.color.setScalar(.06*l);sprite.material.opacity=l*.68;light.intensity=l*.72
 })
 for(let {geo,base,d} of lines){
 let p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.array[i*3+1]=base[i*3+1]-sin(pi*Math.floor(i/5)/12)*d*(1-wind+.07*sin(3*t))
 p.needsUpdate=true
 }
 for(let {geo,w,h,k,flag,x} of sails){
 let p=geo.attributes.position,f=wind*(.8+.2*sin(t*3-x-k))
 for(let i=0;i<p.count;i++){
 let u=i%49/48,v=Math.floor(i/49)/32,a=(u-.5)*w,b=sin(pi*v),c=sin(pi*u),q=sin(t*6-u*6+v*2+k)
 if(flag)p.setXYZ(i,u*w*(.9+.16*f),-v*h-u*(.47-.52*f)+.081*u*q+.035*sin(u*16+t*4)*u,.28*u*q*f)
 else{
 let billow=b*(.17+.24*f)*h*(.62+.38*c)+v*c*.09*f+(.033*sin(u*42+q+2*v+x)+.014*sin(u*104+v*3)+.014*sin(u*31-v*6))*(b+.48*v)*c
 p.setXYZ(i,a*.69-billow*1.34,-v*h+.245*v*c+.038*v*c*q*f+.228*a-.088*v*sin(19*u+x)*c,a*.72+billow*.56)
 }
 }
 p.needsUpdate=true;geo.computeVertexNormals()
 }
 }
}
