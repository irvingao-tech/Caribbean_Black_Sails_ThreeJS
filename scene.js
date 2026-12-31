import {bowPivot} from './mount'
import skyURL from './.web/storm.webp'
import {weather,artillery} from './effects'
import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {ship,pedestal,V,add,sin,cos,smooth as S} from './model'
import {ocean,pose} from './ocean'
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(15,16/9,.1,120),scene=new T.Scene()
export const controls=new OrbitControls(camera,renderer.domElement)
controls.enabled=true;controls.minDistance=1.8;controls.maxDistance=60;controls.maxPolarAngle=1.58;controls.enablePan=false
const sky=new T.TextureLoader().load(skyURL,()=>opts.dirty=true)
const u={sky:{value:sky},time:{value:0},day:{value:0},season:{value:0},scale:{value:1},light:{value:1},tint:{value:V(1,1,1)}}
let bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:`
 varying vec2 v;uniform sampler2D sky,noiseTex,bolt;uniform float flash,strike;uniform float time,day,light,season,quality;uniform vec3 tint;
 void main(){
 vec2 uv=v*.92+vec2(.07-.0018*time,.01);
 vec2 p=(v-vec2(.444,.825))*vec2(1.77778,1.);
 float d=length(p);
 float fog=texture2D(sky,uv*.85+vec2(.12-time*.003,.1)).r;
 vec3 c=texture2D(sky,uv+vec2(fog*.01,.005*sin(time*.3+v.x*8.))).rgb;
 c=mix(c,vec3(dot(c,vec3(.33))),.39);
 c=c*(1.15+day*.48)*tint+(.022+day*.16)*tint;
 c+=vec3(.72,.82,.94)*light*(.46*exp(-d*6.)+.38*exp(-d*17.));
 float craters=texture2D(noiseTex,p*.25).r*.13+texture2D(noiseTex,p*1.6).g*.09;
 c=mix(c,vec3(1.11,1.09,1.03)*tint-craters,(1.-smoothstep(.049,.051,d))*min(light,1.));
 c+=quality*fog*.21*smoothstep(.59,.86,v.x)*(1.+season*.19);
 c*=.24+.76*smoothstep(.15,.54,v.x);
 c=mix(vec3(.024,.034,.045),c,smoothstep(.055,.29,v.y));
 c+=vec3(.07,.068,.064)*exp(-pow(abs(v.y-.132)*17.,2.))*smoothstep(.16,.55,v.x);
 if(flash>.001){vec4 arc=texture2D(bolt,v);
 float glow=exp(-length((v-vec2(strike,.73))*vec2(4.,1.8)));
 c+=flash*vec3(.64,.76,1.)*(glow*(.42+c.r)+arc.a*2.6*smoothstep(.26,.59,v.y));}
 gl_FragColor=vec4(c,1.);
 }`}))
bg.renderOrder=-100;bg.frustumCulled=false;scene.add(bg)
let fill=add(scene,new T.HemisphereLight(0xdceaff,0x9f8972,1.46))
const rim=add(scene,new T.DirectionalLight(0xe2eeff,4.6),-3,5,-6),key=add(scene,new T.DirectionalLight(0xffecd1,1.72),-5,6,4)
renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
scene.environment=pmrem.fromScene(room,.045).texture;scene.environmentIntensity=.27;room.dispose();pmrem.dispose()
key.castShadow=true
key.shadow.mapSize.set(1536,1536)
Object.assign(key.shadow.camera,{left:-5.6,right:5.6,top:6.4,bottom:-3,near:.2,far:21})
key.shadow.normalBias=.009;key.shadow.bias=-.00012
key.position.set(-6,8,2.7)
rim.position.set(-4,3,-6)
pedestal(scene)
const updateShip=ship(scene),updateWater=ocean(scene,u)
const boat=scene.getObjectByName("BlackPearl")
const storm=weather(scene,u),fire=artillery(boat,u)
export const guns=boat.userData.guns
export const opts={manual:false,storm:true,fire:true,free:false,auto:false,speed:1,day:0,season:0,low:false,dirty:true}
export const bowReady=scene.getObjectByName("BlackPearl").userData.figureheadReady.then(model=>{opts.dirty=true;return model})
controls.addEventListener('start',()=>{if(!opts.free)opts.manual=true})
export function resize(w,h){renderer.setSize(w,h,false);u.scale.value=h/2/Math.tan(camera.fov*Math.PI/360);opts.dirty=true}
let trackBow=false
export function detail(i){
 trackBow=i===1
 if(!i)return reset()
 const [x,y,z,dx,dy,dz]=[
 [],[-4.608,.894,0,-1.61,.22,6.45],[-.68,.99,.74,-3.6,1.5,10.2],[2.4,1.63,0,6.63,1.64,7.42],[-.48,1.3,0,3.95,8.07,5.46],[3.88,2.04,1.32,-5.52,2,21.55]
 ][i]
 camera.clearViewOffset();controls.target.set(x,y,z);camera.position.set(x+dx,y+dy,z+dz);controls.update()
}
export function reset(){
 trackBow=false
 // Elevated bow-quarter view. Keep the full plinth in frame during an orbit.
 camera.clearViewOffset()
 controls.target.set(0,2,0)
 camera.position.set(-32.9,20.2,35.4)
 controls.update()
}
export function evaluateScene(t,seed=1715){
 let {free,low}=opts,d=free?opts.day:0,s=free?opts.season:0
 key.castShadow=!low
 let lit=1-S(4.4,8,t)+S(14,16.6,t),wind=(.83+.17*S(0,3,t)-.85*S(7.8,8.8,t)+.85*S(21.5,23,t))*[1,.8,.63,1.2][s]
 let light=.76+.24*S(0,3,t)-.51*S(5,9,t)+.64*S(13,17,t)-.67*S(18,22,t)+.54*S(26,30,t)
 u.time.value=t;u.light.value=light;u.day.value=[0,.54,1,.27][d];u.season.value=s
 u.tint.value.set(...[[1,1,1],[1.3,1,.83],[.91,1,1.08],[1.62,.83,.54]][d])
 fill.intensity=.81+u.day.value*1.53;rim.intensity=4.83*light;key.color.setRGB(...u.tint.value);key.intensity=1.81+u.day.value*1.8
 let flash=storm(t,low,opts.storm)
 fill.intensity+=flash*.87;rim.intensity+=flash*6.7;key.intensity+=flash*1.65
 if(!free&&!opts.manual){
 controls.target.set(0,2.02,0)
 let push=S(0,6,t)*(1-S(12,17,t))+.7*S(19,24,t)*(1-S(25,30,t))
 let a=.386+.074*push,e=.069+.013*S(0,16,t),r=42.6-push*1.32
 let shake=.088*sin((t-19.4)*35)*Math.exp(-(((t-19.48)*10)**2))
 camera.position.set(-r*sin(a)*cos(e),2.02+r*sin(e)+shake,r*cos(a)*cos(e));camera.lookAt(0,2.02,0)
 camera.setViewOffset(1600,900,-192,0,1600,900)
 }
 updateShip(t,pose(t),wind,lit);fire(t,opts.fire);
 if(free&&trackBow){
  const center=scene.getObjectByName("BlackPearl").localToWorld(bowPivot.clone())
  camera.position.add(center.clone().sub(controls.target));controls.target.copy(center);camera.lookAt(center)
 }
 updateWater(t,seed,low,camera.position.length())
 renderer.render(scene,camera)
}
