import * as T from 'three'
import {add,V,random,texture,smooth} from './model'
import {strikes,volleyPeriod} from './cues'

function lightning(seed,x,lean){
 const rand=random(seed)
 const map=texture((ctx,n)=>{
  ctx.scale(n/1600,n/900)
  ctx.lineCap='round'
  function channel(x,y,length,dx,width,depth){
   const path=new Path2D()
   path.moveTo(x,y)
   let drift=0
   for(let k=0;k<length;k+=5){
    drift=.72*drift+(rand()-.5)*6
    x+=dx+drift+(rand()-.5)*8;y+=2+rand()*6
    path.lineTo(x,y)
    if(depth&&rand()<.084)channel(x,y,(length-k)*(.2+.5*rand()),dx+(rand()-.5)*11,width*.48,depth-1)
   }
   for(let [w,color] of [[8,'#7aaaff18'],[3,'#b3d2ff63'],[1,'#ffffff']]){
    ctx.strokeStyle=color;ctx.lineWidth=width*w;ctx.stroke(path)
   }
  }
  channel(x*1600,-5,585,lean,1.9,2)
 },1280)
 map.anisotropy=1;map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 return {map,x}
}
export function weather(scene,u){
 const bolts=[lightning(148,.34,-.34),lightning(77,.845,.51),lightning(50,.56,-1.4)]
 Object.assign(u,{bolt:{value:bolts[0].map},flash:{value:0},strike:{value:0},gun:{value:new T.Vector4()}})
 const rand=random(173)
 const geo=new T.BufferGeometry(),a=[]
 for(let i=0;i<3800;i++){
  const x=rand()*18-9,z=rand()*15-7.5,y=rand()*10
  a.push(x,y,z,x,y,z)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
 const rain=add(scene,new T.LineSegments(geo,new T.ShaderMaterial({
 uniforms:u,transparent:true,depthWrite:false,vertexShader:`
 uniform float time,flash;varying float opacity;
 void main(){
 float j=fract(floor(float(gl_VertexID)*.5)*.618034);
 float tail=mod(float(gl_VertexID),2.);
 float age=mod(position.y+time*(8.+j*5.)-tail*(.08+j*.22),10.);
 vec3 p=vec3(position.x+age*.33,8.-age,position.z+age*.06);
 opacity=(.09+.19*j)*(1.-.88*tail)*smoothstep(-.33,.52,p.y)*(1.-smoothstep(5.8,8.,p.y))*(1.+flash);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 opacity*=smoothstep(2.,9.,-mv.z);
 gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(.74,.86,1.,opacity);}`
 })))
 rain.frustumCulled=false;rain.renderOrder=6
 return (t,low,storm)=>{
  rain.visible=storm;geo.setDrawRange(0,low?3000:a.length/3)
  const strike=strikes.findLast(s=>s.time<=t),age=t-(strike?.time??0)
  const bolt=bolts[strike?.bolt??0]
  u.bolt.value=bolt.map;u.strike.value=bolt.x
  return u.flash.value=storm&&strike?Math.exp(-age*6.5)*smooth(0,.036,age)+.42*Math.exp(-(((age-.21)/.074)**2)):0
 }
}

export function artillery(boat,u){
 const guns=boat.userData.guns
 const lamp=add(boat,new T.PointLight(0xff7625,0,2.8))
 const rand=random(814)
 const geometry=new T.BufferGeometry()
 const particles=[]
 guns.forEach(({p,dir,delay})=>{
  for(let i=88;i>=0;i--){
   const type=i<7?0:i<56?1:2
   particles.push([p.x,p.y,p.z,dir.x,dir.y,dir.z,delay,type,rand(),rand(),rand()])
  }
 })
 const buf=new T.InterleavedBuffer(new Float32Array(particles.flat()),11)
 for(const [name,size,offset] of [['position',3,0],['axis',3,3],['delay',1,6],['kind',1,7],['salt',3,8]])
 geometry.setAttribute(name,new T.InterleavedBufferAttribute(buf,size,offset))
 const shots=add(boat,new T.Points(geometry,new T.ShaderMaterial({
 uniforms:u,transparent:true,depthWrite:false,
 vertexShader:`
 attribute float kind,delay;attribute vec3 salt,axis;
 uniform float time,scale;
 varying vec4 paint;varying float style;varying vec2 seed;
 void main(){
 float t=mod(time-delay,${volleyPeriod.toFixed(1)});style=kind;seed=salt.xy;
 float life=kind<.5?.23:kind<1.5?.48:1.47;
 if(t>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float f=t/life,fade=1.-f;
 vec3 p=position;
 float size;
 vec3 offset=salt-.5;
 if(kind<.5){
 p+=axis*(.08+salt.x*(.19+.55*f))+offset*.228;
 paint=vec4(1.,.41+.41*salt.z,.09,fade);size=(.33+.44*salt.y)*(.57+sin(f*3.)*.54);
 }else if(kind<1.5){
 p+=axis*t*(2.+salt.x*5.)+offset*t*2.65;p.y+=t*.54-3.92*t*t;
 paint=vec4(1.,.42+salt.y*.48,.12,fade);size=.014+.027*salt.y;
 }else{
 p+=axis*(.12+(1.-exp(-4.*t))*(.27+.96*salt.x))+offset*(.12+.94*f);
 p.y+=t*(.25+salt.y*.49);p.x+=t*t*.52;
 paint=vec4(mix(vec3(1.,.54,.19),vec3(.54,.57,.61),smoothstep(.025,.32,t)),.27*fade*fade);
 size=(.19+salt.x*.36)+f*.75;
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_PointSize=clamp(scale*size/-mv.z,1.,230.);
 gl_Position=projectionMatrix*mv;
 }`,fragmentShader:`
 uniform sampler2D noiseTex;
 varying vec4 paint;varying float style;varying vec2 seed;
 void main(){
 vec2 uv=gl_PointCoord-.5;float r=length(uv)*2.;
 float n=texture2D(noiseTex,uv*.014+seed).r*.64+texture2D(noiseTex,uv*.05+seed).g*.36;
 float a=1.-smoothstep(.04,1.,r);
 vec3 c=paint.rgb;
 if(style<.5){
 c+=vec3(.3,.62,.93)*(1.-smoothstep(.03,.62,r));
 a=(1.-smoothstep(.1,.83,r+.44*(n-.5)))*1.15;
 c+=vec3(.1,.4,.2)*n;
 }else if(style>1.5)a*=n*1.4;
 gl_FragColor=vec4(c,a*paint.a);
 }`
 })))
 shots.frustumCulled=false;shots.renderOrder=5
 return (t,on)=>{
  shots.visible=on
  let best=volleyPeriod,active
  for(const g of guns){
   const age=(t-g.delay+volleyPeriod)%volleyPeriod
   if(age<best){best=age;active=g}
  }
  lamp.intensity=on?5.8*(1-smooth(.015,.235,best)):0
  lamp.position.copy(active.p).addScaledVector(active.dir,.24)
  const p=boat.localToWorld(lamp.position.clone())
  u.gun.value.set(p.x,p.y,p.z,lamp.intensity)
 }
}
