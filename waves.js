import * as T from 'three'
const {sin,cos,PI:pi}=Math
const S=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
// Directional swells and crossing wind waves. Shorter waves travel more slowly.
export const waves=[
 [5.31,.128,.31],[3.46,.092,-.32],[2.41,.067,.79],[1.92,.055,.08],
 [1.32,.041,-.93],[.97,.029,.46],[.68,.021,-.18],[.47,.012,1.38]
].map(([length,height,angle])=>{
 const k=2*pi/length
 return new T.Vector4(k*cos(angle),k*sin(angle),height,-Math.sqrt(5.8*k))
})
export function level(x,z,t){
 let y=0
 for(let i=0;i<waves.length;i++){
  const w=waves[i]
  y+=w.z*sin(w.x*x+w.y*z+w.w*t+i*2.39996)
 }
 return y
}
export const pulse=(t,o,d)=>Math.exp(-(((t-o)/d)**2))
const path=Array.from({length:1802},(_,i)=>{
 let y=0,r=0,p=0
 for(let j=-7;j<=7;j++){
 let t=(i+j-6)/60,a=level(-3.29,0,t),b=level(2.11,0,t)
 y+=(a+b+level(-.59,0,t))/45;r+=(level(-.59,-.87,t)-level(-.59,.87,t))/90;p+=(b-a)/90
 }
 return [y+.05,Math.max(-.14,Math.min(.14,r*.78+.155*pulse(i/60,19.93,.26)-.09*pulse(i/60,20.54,.42))),p-.08*pulse(i/60,23.4,.64),.38*pulse(i/60,20.22,.39)]
})
export const pose=t=>path[Math.floor(t*60)].map((a,i)=>T.MathUtils.lerp(a,path[Math.floor(t*60)+1][i],t*60%1))
// Measure water rising against the bow, relative to the ship's heave and pitch.
// The same timeline drives the impact sound, bow wave and spray on every replay.
const bow=path.map(([heave,,pitch],i)=>{
 const t=i/60
 const height=(level(-3.96,.32,t)+level(-3.96,-.32,t))*.5
 return height-heave+3.37*sin(pitch)
})
const energy=bow.map((height,i)=>S(-.1,.33,height+.55*(height-bow[Math.max(0,i-10)])))
export function impact(t){
 const i=Math.max(0,Math.min(1800,t*60))
 return T.MathUtils.lerp(energy[Math.floor(i)],energy[Math.floor(i)+1],i%1)
}
export const breakers=[]
for(let i=36;i<1794;i++){
 const strength=energy[i]
 if(strength<.36||strength<energy[i-1]||strength<=energy[i+1])continue
 const last=breakers.at(-1)
 if(last&&i/60-last.time<1.45){
  if(last.strength>=strength)continue
  breakers.pop()
 }
 breakers.push({time:i/60,strength})
}
