import * as T from 'three'

// Small periodic patch for the wind waves. The real part of the inverse
// transform gives height, the imaginary part gives horizontal convergence.
export function windSpectrum(size=128,span=6.4){
 const count=size*size,mask=size-1,step=span/size
 const real=new Float32Array(count),imag=new Float32Array(count)
 const pixels=new Uint8ClampedArray(4*count)
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,size)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 const reverse=new Uint16Array(size)
 const cos=new Float32Array(size),sin=new Float32Array(size)
 for(let i=0;i<size;i++){
  reverse[i]=(reverse[i>>1]>>1)|((i&1)*(size>>1))
  cos[i]=Math.cos(2*Math.PI*i/size)
  sin[i]=Math.sin(2*Math.PI*i/size)
 }
 function inverse(start,stride){
  for(let j=0;j<size;j++){
   if(j>=reverse[j])continue
   const a=start+j*stride,b=start+reverse[j]*stride
   const r=real[a],s=imag[a]
   real[a]=real[b];imag[a]=imag[b];real[b]=r;imag[b]=s
  }
  for(let half=1;half<size;half*=2){
   const jump=size/(2*half)
   for(let j=0;j<size;j+=2*half)for(let i=0;i<half;i++){
    const a=start+(j+i)*stride,b=a+half*stride
    const c=cos[i*jump],s=sin[i*jump]
    const r=c*real[b]-s*imag[b],v=s*real[b]+c*imag[b]
    real[b]=real[a]-r;imag[b]=imag[a]-v
    real[a]+=r;imag[a]+=v
   }
  }
 }

 // Seed once so that scrubbing to a time reconstructs the same ripples.
 let seed=1715
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)+.5)/4294967296
 const bins=[]
 let variance=0
 for(let y=-size/2;y<size/2;y++)for(let x=0;x<size/2;x++){
  const k=2*Math.PI*Math.hypot(x,y)/span
  if(k<7||k>size*2.6/span)continue
  const alignment=Math.cos(Math.atan2(y,x)-.24)
  const power=Math.exp(-((12/k)**2))*(.13+alignment**4)/k**4
  const amplitude=Math.sqrt(-2*Math.log(random())*power)
  variance+=amplitude*amplitude*.5
  bins.push({a:(y&mask)*size+x,b:(-y&mask)*size+(-x&mask),k,
   amplitude,phase:random()*2*Math.PI,omega:Math.sqrt(5.8*k)*(random()<.12?-1:1)})
 }
 const norm=.012/Math.sqrt(variance)
 let last
 function update(t){
  if(t===last)return
  last=t
  real.fill(0);imag.fill(0)
  for(const {a,b,k,amplitude,phase,omega} of bins){
   const angle=phase-omega*t,amp=amplitude*norm*.5
   const r=amp*Math.cos(angle),v=amp*Math.sin(angle)
   // Pack two conjugate-symmetric fields, H and |k| H, in one complex IFFT.
   real[a]+=r-k*v;imag[a]+=v+k*r
   real[b]+=r+k*v;imag[b]+=k*r-v
  }
  for(let i=0;i<size;i++)inverse(i*size,1)
  for(let i=0;i<size;i++)inverse(i,size)
  for(let i=0;i<count;i++){
   const x=i&mask,row=i-x
   pixels[4*i]=128+(real[row+((x+1)&mask)]-real[row+((x-1)&mask)])*96/step
   pixels[4*i+1]=128+(real[(i+size)&(count-1)]-real[(i-size)&(count-1)])*96/step
   pixels[4*i+2]=128+imag[i]*154
   pixels[4*i+3]=128+real[i]*2700
  }
  map.needsUpdate=true
 }
 return {map,update,span}
}
