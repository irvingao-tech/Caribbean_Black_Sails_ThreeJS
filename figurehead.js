import * as T from 'three'

export function sculptFigurehead(g,{texture,random,mesh,oval,rod,tube,pbr}){
 const {cos,sin,PI,exp}=Math
 const V=(...args)=>new T.Vector3(...args)
 const rng=random(493)
 const grain=texture((ctx,n)=>{
  ctx.fillStyle='#ddd7cb';ctx.fillRect(0,0,n,n)
  for(let k of [8,16,32,64,128,512]){
   const layer=document.createElement('canvas')
   layer.width=layer.height=k
   const cx=layer.getContext('2d'),data=cx.createImageData(k,k)
   for(let i=0;i<k*k;i++){
    const h=rng(),v=80+170*h
    data.data.set([v,v+(1-h)*34,v+(1-h)*22,255],i*4)
   }
   cx.putImageData(data,0,0);ctx.globalAlpha=k===512?.23:.14;ctx.drawImage(layer,0,0,n,n)
  }
 })
 const cast=pbr(0x947258,grain,.54,.64,.003)
 const robe=pbr(0x554438,grain,.51,.64,.006)
 const edge=pbr(0xb29063,grain,.66,.48,.003)
 const deep=pbr(0x302824,grain,.43,.68,.002)
 const hair=pbr(0x554132,grain,.59,.55,.003)
 const bell=x=>exp(-x*x)
 function patch(m,w,h,point){
  const geo=new T.PlaneGeometry(1,1,w,h),attr=geo.attributes.position
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)attr.setXYZ(j*(w+1)+i,...point(i/w,j/h))
  geo.computeVertexNormals()
  mesh(g,geo,m)
 }
 // Sculpt elliptical sections along a spline. The first radius is in the profile plane.
 function sweep(m,sections,n=12,steps=16){
  const center=new T.CatmullRomCurve3(sections.map(([x,y,z])=>V(x,y,z)))
  const radius=new T.CatmullRomCurve3(sections.map(([,,,r,d])=>V(r,d??r,0)))
  const frames=center.computeFrenetFrames(steps,false)
  const path=center.getPoints(steps)
  const normals=path.map((_,i)=>{
   const tangent=center.getTangent(i/steps)
   let normal=V(-tangent.y,tangent.x,0)
   if(normal.lengthSq()<.00001)normal=frames.normals[i]
   normal.normalize()
   return [normal,V().crossVectors(normal,tangent).normalize()]
  })
  patch(m,n,steps,(u,v)=>{
   let i=Math.round(v*steps),r=radius.getPoint(v)
   return path[i].clone().addScaledVector(normals[i][0],cos(u*2*PI)*r.x).addScaledVector(normals[i][1],sin(u*2*PI)*r.y)
  })
 }
 // Anatomical profile, raised cheekbones, brow, recessed eye sockets and nasal bridge.
 const profile=new T.CatmullRomCurve3([
  [-3.891,1.213,.004,.009],[-3.873,1.224,.039,.043],[-3.853,1.253,.069,.066],
  [-3.847,1.288,.079,.082],[-3.842,1.327,.091,.091],[-3.84,1.367,.099,.095],
  [-3.835,1.409,.097,.092],[-3.827,1.448,.073,.075],[-3.819,1.471,.002,.003]
 ].map(([x,y,r])=>V(x,y,r)))
 patch(cast,80,60,(u,v)=>{
  const {x,y,z:r}=profile.getPoint(v),a=u*2*PI,z=sin(a)*r*.95
  const F=(yy,zz,dy,dz)=>bell((y-yy)/dy)*bell((Math.abs(z)-zz)/dz)
  let relief=.025*F(1.309,0,.015,.017)+.015*F(1.334,0,.034,.013)
   +.012*F(1.305,.014,.009,.009)-.012*F(1.342,.039,.014,.026)
   +.008*F(1.365,.038,.012,.041)+.011*F(1.315,.052,.021,.032)
   +.01*F(1.268,0,.023,.034)+.007*F(1.235,0,.013,.023)
  return [x-r*cos(a)-Math.max(0,cos(a))*relief,y,z]
 })
 sweep(cast,[[-3.834,1.305,0,.061],[-3.816,1.234,0,.055],[-3.762,1.187,0,.061],[-3.712,1.154,0,.095,.14]])
 for(let s of [-1,1]){
  oval(-3.942,1.301,s*.014,.005,.003,.005,deep)
  oval(-3.916,1.343,s*.039,.008,.007,.016,deep)
  tube([[-3.932,1.34,s*.021],[-3.925,1.349,s*.04],[-3.906,1.348,s*.057]],.0035,cast)
  tube([[-3.932,1.341,s*.021],[-3.922,1.337,s*.04],[-3.907,1.346,s*.059]],.0026,edge)
  tube([[-3.942,1.359,s*.018],[-3.936,1.367,s*.042],[-3.911,1.362,s*.067]],.004,hair)
  tube([[-3.935,1.276,0],[-3.937,1.277,s*.007],[-3.923,1.271,s*.025]],.004,cast)
  tube([[-3.937,1.272,0],[-3.932,1.27,s*.013],[-3.923,1.271,s*.024]],.0016,deep)
  oval(-3.826,1.314,s*.087,.018,.029,.009,cast)
  oval(-3.83,1.318,s*.094,.011,.017,.004,robe)
  oval(-3.831,1.286,s*.096,.008,.011,.007,edge)
 }
 oval(-3.932,1.265,0,.006,.005,.019,cast)
 // Flowing locks with tapered ends, a circlet and a central jewel.
 oval(-3.802,1.39,0,.11,.098,.11,hair)
 for(let s of [-1,1]){
  for(let i=0;i<10;i++){
   let u=i/9,zz=s*(.104+.019*sin(i*2.8)),yy=1.339+.108*u
   const strand=[[-3.93+.106*u,1.414+.065*u,.016*s,.013],
   [-3.889+.071*u,1.408+.068*u,.077*s,.023],
   [-3.812+.07*u,yy+.041,zz,.021],
   [-3.711+.05*u,yy+.015*sin(i),zz*.98,.022],
   [-3.655+.05*u,yy-.062+.018*cos(i),zz*1.18,.017],
   [-3.578+.093*u,yy-.05+.031*sin(i),zz,.01],
   [-3.535+.097*u,yy-.091,zz*.88,.001]]
   sweep(i%3===0?robe:hair,strand,7,20)
   tube(strand.slice(0,-1).map(([x,y,z,r])=>[x,y+r*.68,z+s*r*.6]),.0024,i%3?cast:edge)
  }
  tube([[-3.938,1.394,0],[-3.922,1.403,s*.061],[-3.869,1.421,s*.106],[-3.78,1.449,s*.087]],.005,edge)
 }
 oval(-3.943,1.397,0,.006,.012,.01,edge)
 // Continuous drapery with twisted flutes and an uneven hem.
 const body=new T.CatmullRomCurve3([[-3.724,1.188,.059],[-3.71,1.143,.12],[-3.664,1.067,.125],[-3.596,.978,.091],[-3.519,.883,.139],[-3.436,.771,.155],[-3.375,.645,.167],[-3.314,.506,.146],[-3.282,.353,.092]].map(p=>V(...p)))
 function dress(u,v){
  const {x,y,z:r}=body.getPoint(v),a=2*PI*u
  const phase=11*a+v*9+1.8*sin(v*9+a*2)+.94*sin(a*3)
  const folds=(.55*cos(phase)+.19*sin(phase*2)+.26*sin(6*a+v*13))
  const R=r+(v*.039+.014)*folds+.021*v*sin(a*3-v*8)
  return [x-R*cos(a)+v*v*.06*sin(a*4+v*7),y-R*.48*cos(a)+v**4*.079*sin(a*5)+.013*v*folds,R*sin(a)*(v<.3?1.23-.76*v:1)]
 }
 patch(robe,120,74,dress)
 for(let i=0;i<2;i++){
  const points=Array.from({length:73},(_,j)=>dress(j/72,.316+i*.034))
  tube(points,.007,edge)
 }
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){
   let y=1.179-i*.031
   tube([[-3.748+i*.015,y,s*.111],[-3.801+i*.031,y-.071,s*.081],[-3.794+i*.038,y-.113,0]],.009-i*.0006,i===0?edge:robe)
  }
  oval(-3.749,1.168,s*.131,.026,.032,.014,edge)
  oval(-3.755,1.172,s*.143,.014,.018,.009,deep)
  // Layered primaries, secondaries and coverts. Each feather has a central ridge.
  for(let row=0;row<3;row++){
   const count=14+row*3
   for(let j=0;j<count;j++){
    const f=j/(count-1),len=1-row*.244
    const start=V(-3.692+.131*f,1.242-.107*f,s*(.092+.041*row))
    let end=V(-2.951-.21*f,1.545-.493*f+.019*cos(12*f),s*(.943-.438*f))
    end=start.clone().lerp(end,len);end.y+=row*.031;end.z+=s*row*.042
    let width=(.048-.009*row)*(1+.12*sin(j))
    function vane(u,v){
     const p=start.clone().lerp(end,v),d=2*u-1
     const radius=width*(.08+sin(PI*v)**.56)*(1-.35*v)
     p.y+=sin(v*PI)*(.131-.13*f)+d*radius
     p.z+=s*(.047*sin(v*PI)+radius*(.61-Math.abs(d)*.59)+.011*d)
     p.x+=.028*sin(v*PI*2)+radius*d*.33+.017*sin(j*2.45)*v*v
     p.y+=.008*cos(j*3.6)*v*v
     return p
    }
    patch((j+row)%4?robe:hair,6,12,vane)
    tube(Array.from({length:7},(_,k)=>vane(.5,k/6).toArray()),.0024,row===2?edge:cast)
   }
  }
  sweep(robe,[[-3.696,1.178,s*.104,.057],[-3.599,1.315,s*.229,.058],[-3.456,1.411,s*.416,.05],[-3.22,1.468,s*.681,.035],[-2.957,1.55,s*.94,.004]])
 }
 // Raised arm, opposite arm trailing along the gown and articulated fingers.
 sweep(cast,[[-3.696,1.156,-.106,.056],[-3.785,1.175,-.135,.051],[-3.896,1.206,-.151,.039],[-3.993,1.242,-.161,.033],[-4.046,1.28,-.167,.036],[-4.156,1.36,-.172,.021],[-4.192,1.386,-.171,.021,.03],[-4.227,1.409,-.17,.012,.031]],16,32)
 sweep(cast,[[-3.69,1.15,.114,.054],[-3.613,1.074,.153,.047],[-3.54,1.03,.238,.032],[-3.489,1.033,.296,.035],[-3.397,1.012,.403,.02],[-3.351,.994,.436,.016,.031]],16,30)
 for(let i=0;i<4;i++){
  let z=-.195+i*.015,k=.012*sin(i)
  sweep(cast,[[-4.208,1.399,z,.009],[-4.24,1.414,z,.008],[-4.258-k,1.433,z,.006],[-4.257-k,1.45,z,.003]],7,8)
  sweep(cast,[[-3.37,1.003,.411+i*.014,.009],[-3.332,.982,.421+i*.015,.007],[-3.301+k,.969,.425+i*.016,.004]],7,8)
 }
 tube([[-4.187,1.387,-.152],[-4.204,1.409,-.137],[-4.227,1.429,-.139]],.008,cast)
 tube([[-3.381,1.003,.399],[-3.361,.983,.391],[-3.343,.965,.4]],.009,cast)
 for(let s of [-1,1]){
  for(let j=0;j<4;j++){
   const path=[]
   for(let i=0;i<24;i++){
    let v=.35+i*.026
    path.push(dress(s*(.068+j*.065+.028*sin(v*7+j)-.11*v),v))
   }
   tube(path,j===0?.004:.006,j===0?cast:robe)
  }
 }
 for(let i=0;i<3;i++)rod(g,i===1?deep:edge,[-4.142+i*.009,1.351-i*.006,-.17],[-4.135+i*.009,1.346-i*.006,-.17],.026+i*.001)
 // Bird balanced on the palm
 sweep(edge,[[-4.292,1.518,-.17,.023],[-4.264,1.495,-.17,.03],[-4.218,1.476,-.17,.037],[-4.159,1.478,-.17,.018],[-4.091,1.498,-.17,.006,.034]])
 oval(-4.286,1.52,-.17,.032,.031,.029,cast)
 rod(g,edge,[-4.307,1.517,-.17],[-4.352,1.511,-.17],.014,.001)
 for(let s of [-1,1]){
  oval(-4.298,1.527,-.17+s*.026,.005,.006,.004,deep)
  tube([[-4.216,1.461,-.17+s*.014],[-4.21,1.433,-.17+s*.015],[-4.224,1.414,-.17+s*.016]],.005,edge)
  for(let i=0;i<9;i++){
   let f=i/8
   sweep(i%2?cast:edge,[[-4.24+f*.057,1.487,-.17+s*.022,.011],[-4.199+.058*f,1.54-.039*f,-.17+s*.074,.014],[-4.161+.075*f,1.624-.106*f,-.17+s*.143,.001]],6,8)
  }
 }
}
