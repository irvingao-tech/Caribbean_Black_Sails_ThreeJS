import {language,tr} from './language.js'
let previous
export function record(source,h,fps,text,manual,done,audio){
 let canvas=document.createElement('canvas'),w=canvas.width=h*16/9;canvas.height=h
 if(!canvas.captureStream||!globalThis.MediaRecorder?.isTypeSupported)throw Error('noRecorder')
 const formats=['video/mp4',audio?'video/webm;codecs=vp9,opus':'video/webm;codecs=vp9','video/webm']
 let type=formats.find(x=>MediaRecorder.isTypeSupported(x))
 if(!type)throw Error('noFormat')
 let ctx=canvas.getContext('2d'),stream=canvas.captureStream(fps),chunks=[],rec,start,failed=false
 let mix
 const release=()=>{
  mix?.disconnect()
  stream.getTracks().forEach(t=>t.stop())
 }
 try{
  if(audio){mix=audio();stream.addTrack(mix.track)}
  rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:16000000})
 }catch(e){release();throw e}
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 rec.onerror=()=>failed=true
 rec.onstop=()=>{
 release()
 if(previous)URL.revokeObjectURL(previous)
 let mime=rec.mimeType||type
 previous=failed||!chunks.length?null:URL.createObjectURL(new Blob(chunks,{type:mime}))
 done(previous,mime.includes('mp4')?'mp4':'webm')
 }
 return {manual,begin(){start=performance.now();rec.start()},elapsed(){return ((performance.now()-start)/1000).toFixed(1)},
 frame(line){
 ctx.drawImage(source,0,0,w,h)
 if(text&&line){ctx.fillStyle='#f7e4bd';ctx.shadowBlur=8;ctx.shadowColor='black'
 const sizes=language()==='en'?[.026,.019,.013]:[.044,.024,.013]
 ;[tr('title'),tr('subtitle'),line].forEach((s,i)=>{ctx.font=w*sizes[i]+'px Georgia,SimSun,serif';ctx.fillText(s,w*.06,h*[.41,.48,.59][i],w*.31)})}
 },
 stop(){this.stopping=true;if(rec.state==='inactive')release();else rec.stop()}}
}
globalThis.window?.addEventListener('pagehide',()=>{if(previous)URL.revokeObjectURL(previous)})
