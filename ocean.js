import * as T from 'three'
import {V,pi,sin,cos,random,texture,mat,mesh,add,smooth as S} from './model'
import {waves,level,impact,pulse} from './waves.js'
import {armSurface,armSegments} from './tentacle.js'
import {windSpectrum} from './spectrum.js'
export {pose} from './waves.js'
export function ocean(scene,uniforms){
 let rng=random(191)
 let noise=texture((c,n)=>{
 let d=c.createImageData(n,n)
 for(let i=0;i<n*n;i++)d.data.set([rng()*255,rng()*255,rng()*255,255],4*i)
 c.putImageData(d,0,0)
 })
 noise.minFilter=T.LinearFilter
 const ripple=windSpectrum()
 Object.assign(uniforms,{ripples:{value:ripple.map},span:{value:ripple.span},impact:{value:0}})
 Object.assign(uniforms,{waves:{value:waves},noiseTex:{value:noise},tip:{value:new T.Vector2()},quality:{value:1}})
 let water=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
 uniform float time,span,impact;uniform sampler2D ripples;
 uniform vec4 waves[${waves.length}];varying vec3 world;varying float crest;varying vec2 coord;
 varying vec3 waveNormal;
 float bell(float x){return exp(-x*x);}
 void main(){
 vec2 a=position.xz;coord=a;vec2 drift=vec2(0.);float y=0.;crest=0.;
 vec2 slope=vec2(0.);mat2 J=mat2(1.);
 for(int i=0;i<${waves.length};i++){
 vec4 w=waves[i];float f=dot(a,w.xy)+w.w*time+float(i)*2.39996;
 vec2 dir=normalize(w.xy);
 float h=sin(f)*w.z,v=cos(f)*w.z;
 drift+=dir*v*.79;y+=h;slope+=v*w.xy;
 J-=outerProduct(dir,w.xy)*h*.79;
 }
 crest=1.-determinant(J);
 waveNormal=normalize(cross(vec3(J[1].x,slope.y,J[1].y),vec3(J[0].x,slope.x,J[0].y)));
 y+=(textureLod(ripples,a/span,0.).a-.502)*.094;
 float along=a.x+4.05;
 y+=impact*.153*bell((abs(a.y)-.36-.35*along)*4.7)*bell((along-.52)*1.18);
 float d=distance(a,vec2(4.54,-1.02));
 float shock=time-19.28;
 y+=.23*sin(10.*d-17.*shock)*bell((d-shock*1.8)*1.9)*bell(shock*.68)-.38*bell(d*1.6)*bell(shock*6.);
 y+=.41*bell(distance(a,vec2(3.68,3.18))*1.8)*bell((time-10.)*2.)+.55*bell(distance(a,vec2(4.76,.72))*1.7)*bell((time-12.)*2.);
 float edge=1.-smoothstep(5.42,6.,length(a));
 world=vec3(a.x+drift.x*edge,mix(-.32,y,edge)+position.y,a.y+drift.y*edge);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,fragmentShader:`
 varying vec3 world,waveNormal;varying float crest;varying vec2 coord;
 uniform float time,day,season,quality,flash,impact,span;
 uniform vec4 gun;uniform vec2 tip;uniform sampler2D noiseTex,ripples,sky;
 float n(vec2 uv){return texture2D(noiseTex,uv/512.).r;}
 float bell(float x){return exp(-x*x);}
 void main(){
 vec2 a=world.xz;
 vec3 chop=texture2D(ripples,coord/span).rgb-.502;
 mat2 turn=mat2(.8,.6,-.6,.8);
 vec2 micro=texture2D(ripples,turn*coord*.61-vec2(.085,.064)*time).rg-.502;
 vec2 flow=coord-vec2(.42,.085)*time;
 vec2 uv=flow+.13*(texture2D(noiseTex,flow*2.8/512.).rg-.5)+.044*chop.xy;
 float grain=n(uv*72.);
 float f=n(uv*4.)*.36+n(uv*11.)*.29+n(uv*27.)*.22+grain*.13;
 vec3 geo=normalize(cross(dFdx(world),dFdy(world)));if(geo.y<0.)geo=-geo;
 float edge=smoothstep(5.34,5.9,length(coord));
 vec3 N=mix(waveNormal,geo,.23+.68*edge);
 N.xz-=chop.xy*.99+micro*turn*(.49+.24*quality);
 N.xz-=(texture2D(noiseTex,(uv+time*.15)*.073).rg-.5)*.096;
 N=normalize(N);
 vec3 V=normalize(cameraPosition-world),R=reflect(-V,N);
 float fres=.025+.975*pow(1.-clamp(dot(V,N),0.,1.),4.5);
 float shade=smoothstep(.35,1.48,length(vec2(a.x*.36,a.y)));
 float spec=max(0.,dot(R,normalize(vec3(.3,.54,-1.))));
 float scatter=smoothstep(-.24,.39,world.y+.31*crest);
 vec3 sea=mix(vec3(.006,.041,.067),vec3(.018,.32,.292)+vec3(0.,-.018,.026)*season,scatter);
 sea*=.75+.52*day;
 vec3 clouds=texture2D(sky,clamp(.5+vec2(.43,-.4)*R.xz,.02,.98)).rgb;
 vec3 reflection=vec3(.24,.31,.4)*(.68+R.y*.36)+clouds*.47;
 sea=mix(sea,reflection*(1.+day*.38),fres*.55);
 sea+=vec3(.39,.55,.68)*pow(spec,16.)*.26+vec3(.96,.92,.83)*pow(spec,240.)*.78;
 sea*=.22+.78*shade;
 float aft=a.x+4.06;
 float side=abs(a.y)+.28*(f-.5);
 float wake=bell((side-.84-.19*max(a.x,0.))*4.)*smoothstep(-3.66,-2.,a.x);
 float bow=bell((side-.36-.36*aft)*4.)*bell((aft-.8)*.83)*(.56+.64*impact);
 float d=distance(a,vec2(4.76,.72)),s=distance(a,vec2(3.2,2.8));
 float rings=bell((d-.62)*4.)*smoothstep(11.,12.,time)*(1.-smoothstep(19.,21.,time))+bell((s-.45)*6.)*smoothstep(9.,10.7,time)*(1.-smoothstep(21.,23.,time));
 rings+=bell((distance(a,vec2(4.54,-1.02))-(time-19.28)*1.8)*6.)*bell((time-19.28)*.65);
 rings+=bell((distance(a,tip)-.27)*7.)*smoothstep(10.,11.,time)*(1.-smoothstep(22.,23.,time));
 float splash=max(max(wake,bow),rings);
 float squeeze=crest+.39*chop.b+.16*scatter;
 float breaking=smoothstep(.24,.52,squeeze+.24*(f-.5));
 float froth=max(splash*.99,breaking);
 float lace=1.-smoothstep(.014,.135,abs(n(uv*14.)-.5));
 float bubble=n((a+vec2(.12,1.)*world.y-vec2(.33,.09)*time)*53.);
 float foam=smoothstep(.59,1.02,f*.61+froth*.59+grain*.16+bubble*.09);
 foam+=.38*lace*smoothstep(.22,.77,froth+.33*(f-.5));
 foam=clamp(foam,0.,1.)*(.59+.2*grain+.21*bubble)*(1.-smoothstep(5.04,5.64,length(coord)));
 float shadow=bell((a.y-(time-6.)*2.95)*.96)*bell(a.x*.24);
 sea*=1.-.84*shadow;
 sea+=vec3(.02,.34,.62)*shadow*smoothstep(.21,.64,crest);
 sea=mix(sea,vec3(.78,.91,1.)*(.46+f*.42+.1*N.y),foam*.96);
 sea+=vec3(.1,.67,1.)*smoothstep(29.,30.,time)*bell((length(a)-5.56)*15.)*pow(abs(cos(atan(a.x,a.y)*33.)),18.)*smoothstep(3.,5.,a.y);
 sea*=1.+flash*vec3(.37,.48,.64);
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
 const grids=[disk(150),disk(320)],surface=mesh(scene,grids[1],water)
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
 ripple.update(t);uniforms.impact.value=impact(t)
 surface.geometry=grids[low?0:1];uniforms.quality.value=low?0:1
 let tips=arms.map(a=>a(t));uniforms.tip.value.set(tips[1].x,tips[1].z)
 let rand=random(seed),count=low||dist>46?3000:7400
 geo.setDrawRange(0,count)
 for(let i=0;i<count;i++){
 let a=rand()*pi*2,l=(rand()+t*(.8+rand()))%1,b=rand(),r=(.33+l*.97)*b,x,z,y=0,h=1,kind=i%10
 const lift=rand()**2
 if(kind<4){
  const force=impact(t-l*.55)
  x=-4.04+.26*cos(a)+l*(.54+.53*b);z=(i%2?1:-1)*(.32+.22*b+l*(.31+.72*b))
  h=.12+force*(.56+.41*b)
 }
 else if(kind<6){x=b*5-2.5;z=(i%2?1:-1)*(.81+l*.36);h=.19}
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
 if(kind!==9)y=h>0?level(x,z,t)*.82+4*l*(1-l)*h*lift:-1
 data.setXYZ(i,x,y<-.29||x*x+z*z>34?-10:y,z)
 }
 data.needsUpdate=true
 }
}
function arm(scene,small){
 function spine(q,curl){
  const pts=small?[[3.68,-.73,2.90],[3.66,.085,3.14],[3.46,.45,3.34],[3.12,.55,3.55],[2.56,.36+.065*q,3.8],[2.13,.42,3.94],[1.56,.29,4.09],[1.29+.12*q,.12+.075*q,4.19],[1.05+.12*q,.13+.07*q,4.24]]:
 [[4.76,-.81,.72],[4.88,1.05,.76],[5.26,2.39,.82],[5.31,3.58,.8],[4.68,4.14,.73],[4.04,4.11,.64],[3.68,3.84,.6],[3.55+.066*q,3.56-.37*curl,.56],[3.78,3.38-.38*curl,.52],[3.76+.24*curl,3.54-.44*curl+.079*q,.54]]
  return new T.CatmullRomCurve3(pts.map(a=>V(...a))).getPoints(armSegments)
 }
 const surface=armSurface(scene,small,spine(0,1))
 return t=>{
 let life=small?S(10,11,t)*S(23,22,t):S(11,12,t)*S(20,19.5,t)
 if(!life){surface(null);return V(0,-5,0)}
 let q=sin(t*2),curl=S(13,16.8,t),hit=S(18.2,19.45,t)
 const centers=spine(q,curl)
 centers.forEach((v,i)=>{
 let u=i/armSegments,f=small?S(10+u*.96,11.1+u*1.42,t)*S(23-u,22-u,t):S(11.4+u*.43,13.94+u*.62,t)
 if(!small){v.x+=.51*(1-curl)*u;v.y+=1.16*u*(1-curl)}
 v.y-=((small?1.89:5.25)*(1-f))
 if(!small){v.z-=hit*u*2;v.y-=5.21*S(18.21+u*.46,19.6-u*.28,t);v.x+=u*.117*sin(t*2-u*6)}
 else v.z+=u*.39*sin(t*2)
 })
 surface(centers,curl)
 return centers[armSegments]
 }
}
