import * as T from 'three'
import {V,pi,sin,cos,random,texture,mat,mesh,add,instances,smooth as S} from './model'
const waves=[[2.6,.17,3.47,.38],[1.73,.108,4.7,-.71],[.86,.059,6.2,1.13],[.42,.028,8,-.35]].map(([l,a,v,d])=>new T.Vector4(2*pi*cos(d)/l,2*pi*sin(d)/l,a,-v))
function level(x,z,t){
 let y=0
 for(let w of waves)y+=w.z*sin(w.x*x+w.y*z+w.w*t)
 return y
}
const pulse=(t,o,d)=>Math.exp(-(((t-o)/d)**2))
const path=Array.from({length:1802},(_,i)=>{
 let y=0,r=0,p=0
 for(let j=-7;j<=7;j++){
 let t=(i+j-4)/60,a=level(-2.7,0,t),b=level(2.7,0,t)
 y+=(a+b+level(0,0,t))/45;r+=(level(0,-.87,t)-level(0,.87,t))/90;p+=(b-a)/90
 }
 return [y+.05,Math.max(-.14,Math.min(.14,r*.78+.155*pulse(i/60,19.93,.26)-.09*pulse(i/60,20.54,.42))),p-.08*pulse(i/60,23.4,.64),.38*pulse(i/60,20.22,.39)]
})
export const pose=t=>path[Math.floor(t*60)].map((a,i)=>T.MathUtils.lerp(a,path[Math.floor(t*60)+1][i],t*60%1))
export function ocean(scene,uniforms){
 let rng=random(191)
 let noise=texture((c,n)=>{
 let d=c.createImageData(n,n)
 for(let i=0;i<n*n;i++)d.data.set([rng()*255,rng()*255,rng()*255,255],4*i)
 c.putImageData(d,0,0)
 })
 noise.minFilter=T.LinearFilter
 Object.assign(uniforms,{waves:{value:waves},noiseTex:{value:noise},tip:{value:new T.Vector2()},quality:{value:1}})
 let water=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 uniform float time;uniform vec4 waves[4];varying vec3 world;varying float crest;varying vec2 coord;
 float bell(float x){return exp(-x*x);}
 void main(){
 vec2 a=position.xz;coord=a;vec2 drift=vec2(0.);float y=0.;crest=0.;
 for(int i=0;i<4;i++){
 vec4 w=waves[i];float f=dot(a,w.xy)+w.w*time;
 drift+=normalize(w.xy)*cos(f)*w.z*.55;y+=sin(f)*w.z;crest+=sin(f);
 }
 float d=distance(a,vec2(4.54,-1.02));
 float shock=time-19.28;
 y+=.23*sin(10.*d-17.*shock)*bell((d-shock*1.8)*1.9)*bell(shock*.68)-.38*bell(d*1.6)*bell(shock*6.);
 y+=.41*bell(distance(a,vec2(3.68,3.18))*1.8)*bell((time-10.)*2.)+.55*bell(distance(a,vec2(4.76,.72))*1.7)*bell((time-12.)*2.);
 float edge=1.-smoothstep(5.42,6.,length(a));
 world=vec3(a.x+drift.x*edge,mix(-.32,y,edge)+position.y,a.y+drift.y*edge);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,fragmentShader:`
 varying vec3 world;varying float crest;varying vec2 coord;uniform float time,day,season,quality,flash;uniform vec4 gun;uniform vec2 tip;uniform sampler2D noiseTex;
 float n(vec2 uv){return texture2D(noiseTex,uv/512.).r;}
 float bell(float x){return exp(-x*x);}
 void main(){
 vec2 a=world.xz;vec2 uv=coord-vec2(time*.39,0.);
 float grain=n(uv*68.);float f=n(uv*4.)*.42+n(uv*11.)*.29+n(uv*24.)*.19+grain*.1;
 vec3 P=world;P.y+=.032*f+.004*grain;
 vec3 N=normalize(cross(dFdx(P),dFdy(P)));if(N.y<0.)N=-N;
 vec3 V=normalize(cameraPosition-world),R=reflect(-V,N);
 float fres=pow(1.-max(0.,dot(V,N)),3.);
 float shade=smoothstep(.35,1.48,length(vec2(a.x*.36,a.y)));
 float moon=pow(max(0.,dot(R,normalize(vec3(.28,.59,-1.)))),18.);
 vec3 sea=mix(vec3(.006,.038,.061),vec3(.018,.34,.255)+vec3(0.,-.025,.035)*season,smoothstep(-.14,.44,world.y+f*.13));
 sea*=vec3(.49,.74,.55)+day*.6;
 sea+=vec3(.54,.63,.68)*(fres*.64+.44*moon+.13*R.y+.055)*(.72+.48*n(R.xz*(quality>.5?6.:3.)));
 sea+=vec3(.9,.81,.72)*pow(max(0.,dot(R,normalize(vec3(.4,.59,-1.)))),95.);
 sea*=.22+.78*shade;
 float wake=bell((abs(a.y)-.98-.16*max(a.x,0.))*6.)*smoothstep(-3.4,-2.,a.x);
 float bow=bell((length((a-vec2(-3.87,0.))*vec2(.76,1.))-.67)*4.);
 float d=distance(a,vec2(4.76,.72)),s=distance(a,vec2(3.2,2.8));
 float rings=bell((d-.62)*4.)*smoothstep(11.,12.,time)*(1.-smoothstep(19.,21.,time))+bell((s-.45)*6.)*smoothstep(9.,10.7,time)*(1.-smoothstep(21.,23.,time));
 rings+=bell((distance(a,vec2(4.54,-1.02))-(time-19.28)*1.8)*6.)*bell((time-19.28)*.65);
 rings+=bell((distance(a,tip)-.27)*7.)*smoothstep(10.,11.,time)*(1.-smoothstep(22.,23.,time));
 float splash=max(max(wake,bow),rings);
 float foam=smoothstep(.71,1.045,f+.114*crest+.7*splash+.125*grain+.077*(n(uv*143.)-.5));
 foam+=.29*smoothstep(.43,.83,f+.099*crest)*splash;
 foam=clamp(foam,0.,1.)*(.76+.24*grain);
 float shadow=bell((a.y-(time-6.)*2.95)*.96)*bell(a.x*.24);
 sea*=1.-.84*shadow;
 sea+=vec3(.02,.45,.82)*shadow*smoothstep(1.,3.,crest);
 sea=mix(sea,vec3(.85,.94,1.)*(.49+f*.46),foam*.96);
 sea+=vec3(.1,.67,1.)*smoothstep(29.,30.,time)*bell((length(a)-5.56)*15.)*pow(abs(cos(atan(a.x,a.y)*33.)),18.)*smoothstep(3.,5.,a.y);
 sea*=1.+flash*vec3(.48,.61,.91);
 sea+=vec3(.32,.091,.008)*gun.w*exp(-2.9*distance(world,gun.xyz))*(.4+f+fres);
 gl_FragColor=vec4(sea*(1.-.54*smoothstep(5.75,6.,length(a))),1.);
 }`})
 function disk(n){
 let geo=new T.PlaneGeometry(2,2,n,n),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),z=p.getY(i)
 p.setXYZ(i,6*x*Math.sqrt(1-z*z/2),0,6*z*Math.sqrt(1-x*x/2))
 }
 return geo
 }
 const grids=[disk(116),disk(220)],surface=mesh(scene,grids[1],water)
 mesh(scene,new T.CylinderGeometry(6,6,.09,360,1,true),mat(0x09232a),0,-.365)
 let arms=[arm(scene,false),arm(scene,true)]
 let geo=new T.BufferGeometry(),data=new T.BufferAttribute(new Float32Array(12800*3),3)
 geo.setAttribute('position',data)
 let spray=add(scene,new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
 varying float alpha;varying float haze;uniform float scale;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);float j=fract(float(gl_VertexID)*.618);gl_PointSize=clamp(scale*(.005+.019*j)/(-p.z),1.,6.);alpha=.22+.58*j;haze=step(.926,j)*(1.-step(.74,position.y));
 if(haze>.5){gl_PointSize=clamp(scale*(.058+.105*fract(j*22.))/(-p.z),2.,60.);alpha=.32;}gl_Position=projectionMatrix*p;}`,fragmentShader:`
 varying float alpha;varying float haze;uniform sampler2D noiseTex;void main(){
 float k=1.-smoothstep(.025,.5,length(gl_PointCoord-.5));
 if(haze>.5)k*=.3+1.4*textureLod(noiseTex,gl_PointCoord*.024,0.).r;
 gl_FragColor=vec4(.87,.94,1.,alpha*k);}` })))
 spray.frustumCulled=false;spray.renderOrder=4
 return (t,seed,low,dist)=>{
 surface.geometry=grids[low?0:1];uniforms.quality.value=low?0:1
 let tips=arms.map(a=>a(t));uniforms.tip.value.set(tips[1].x,tips[1].z)
 let rand=random(seed),count=low||dist>46?3000:7400
 geo.setDrawRange(0,count)
 for(let i=0;i<count;i++){
 let a=rand()*pi*2,l=(rand()+t*(.8+rand()))%1,b=rand(),r=(.33+l*.97)*b,x,z,y=0,h=1,kind=i%10
 if(kind<4){x=-4.14+r*cos(a)+l*.81;z=(i%2?1:-1)*(.49+r);h=.65+.52*sin(t*3)**2}
 else if(kind<6){x=b*5-2.5;z=(i%2?1:-1)*(.89+l*.36);h=.29}
 else if(kind<9){
 let big=kind!==6
 x=(big?4.76:3.68)+(r+.35)*cos(a);z=(big?.72:3.18)+(r+.35)*sin(a)
 h=big?(1.54+1.16*pulse(t,12,.57))*S(11,12,t)*S(20,19,t):.61*S(10,11,t)*S(23,22,t)
 if(big&&t>19){x=4.54+r*1.36*cos(a);z=-1.02+r*sin(a);h=2.35*pulse(t,19.73,.46)}
 }else{
 let tip=tips[0],strand=i%7
 x=tip.x+l*b*.12+.016*sin(a)+strand*.122
 z=tip.z+.02*cos(a)
 y=tip.y-.05+strand*.084-5.2*l*l
 if(strand!==0||b>.36)y=-1
 if(strand>1&&strand<6&&b<.16&&t>14.5&&t<18.75){
 x=4.11+strand*.119+.043*sin(a)*l;z=.8+.045*l*cos(a)
 y=3.77-(strand-2)*.048-5.3*l*l
 }
 if(y<.09)y=-1
 }
 if(kind!==9)y=h>0?level(x,z,t)*.82+4*l*(1-l)*h*rand()**2:-1
 data.setXYZ(i,x,y<-.29||x*x+z*z>34?-10:y,z)
 }
 data.needsUpdate=true
 }
}
function arm(scene,small){
 let tube=new T.PlaneGeometry(1,1,32,92),p=tube.attributes.position
 let skin=mat(0x4d2929,{bumpScale:.092,shininess:64,specular:0x968e88})
 skin.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1)),f.x),f.y);
 }`).replace('#include <map_fragment>',`#include <map_fragment>
 vec2 uv=vMapUv*9.;
 float cells=noise2(uv)*.53+noise2(uv*3.)*.27+noise2(uv*7.)*.2;
 diffuseColor.rgb*=.3+1.47*cells;
 diffuseColor.rgb+=vec3(.16,.072,.052)*smoothstep(.57,.82,cells);
 `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(cells),dFdy(cells))*.018,faceDirection);
 `)
 }
 skin.map=skin.map.clone();skin.map.repeat.set(2,6);skin.bumpMap=skin.map
 let body=mesh(scene,tube,skin);body.frustumCulled=false
 let cups=instances(scene,new T.TorusGeometry(.723,.31,8,16),mat(0xb99483,{shininess:38,specular:0x95887a}),64),holes=instances(scene,new T.CylinderGeometry(.63,.37,.62,14).rotateX(pi/2),mat(0x482221),64)
 const clip=[new T.Plane(V(0,1,0),.34)]
 for(let o of [body,cups,holes])o.material.clippingPlanes=clip
 let dummy=new T.Object3D(),Z=V(0,0,1)
 return t=>{
 let life=small?S(10,11,t)*S(23,22,t):S(11,12,t)*S(20,19.5,t)
 body.visible=cups.visible=holes.visible=life>0
 if(!life)return V(0,-5,0)
 let q=sin(t*2),curl=S(13,16.8,t),hit=S(18.2,19.45,t)
 let pts=small?[[3.63,-.66,2.86],[3.7,.3,3.18],[3.49,.62,3.32],[2.86,.31+.09*q,3.69],[2.13,.42,3.94],[1.56,.29,4.09],[1.29+.18*q,.07+.12*q,4.19],[1.05+.12*q,.13+.07*q,4.24]]:
 [[4.76,-.81,.72],[4.88,1.05,.76],[5.26,2.39,.82],[5.31,3.58,.8],[4.68,4.14,.73],[4.04,4.11,.64],[3.68,3.84,.6],[3.55+.066*q,3.56-.37*curl,.56],[3.78,3.38-.38*curl,.52],[3.76+.24*curl,3.54-.44*curl+.079*q,.54]]
 let curve=new T.CatmullRomCurve3(pts.map(a=>V(...a))),centers=curve.getPoints(92)
 centers.forEach((v,i)=>{
 let u=i/92,f=small?S(10+u*.96,11.1+u*1.42,t)*S(23-u,22-u,t):S(11.4+u*.43,13.94+u*.62,t)
 if(!small){v.x+=.51*(1-curl)*u;v.y+=1.16*u*(1-curl)}
 v.y-=((small?1.89:5.25)*(1-f))
 if(!small){v.z-=hit*u*2;v.y-=5.21*S(18.21+u*.46,19.6-u*.28,t);v.x+=u*.117*sin(t*2-u*6)}
 else v.z+=u*.39*sin(t*2)
 })
 let count=0
 centers.forEach((v,i)=>{
 let u=i/92,d=centers[Math.min(92,i+1)].clone().sub(centers[Math.max(0,i-1)]).normalize()
 let b=V().crossVectors(d,Z).normalize(),c=V().crossVectors(b,d).normalize(),r=(small?.374:.548)*((1-u**1.48)*(1.-.42*u))+.013
 for(let j=0;j<=32;j++){
 let a=j*pi/16,R=r*(1+.025*sin(i*2+j*pi/8)+.031*sin(i*3-j*pi/2)+.038*sin(j*pi/2+i*.76))
 p.setXYZ(i*33+j,...v.clone().addScaledVector(b,R*sin(a)).addScaledVector(c,R*cos(a)))
 }
 if(i%3===0)for(let s of [-1,1]){
 let a=s*.367-(small?.49+u*.62:.97*curl+.14*sin(11*u)),N=b.clone().multiplyScalar(sin(a)).addScaledVector(c,cos(a))
 dummy.position.copy(v).addScaledVector(N,r);dummy.quaternion.setFromUnitVectors(Z,N);dummy.scale.set(.30*r,.33*r,.30*r)
 dummy.updateMatrix();holes.setMatrixAt(count,dummy.matrix);dummy.position.addScaledVector(N,.091*r);dummy.updateMatrix();cups.setMatrixAt(count++,dummy.matrix)
 }
 })
 cups.count=holes.count=count;cups.instanceMatrix.needsUpdate=holes.instanceMatrix.needsUpdate=p.needsUpdate=true;tube.computeVertexNormals()
 return centers[92]
 }
}
