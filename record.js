let previous
export function record(source,h,fps,text,manual,done){
 let canvas=document.createElement('canvas'),w=canvas.width=h*16/9;canvas.height=h
 if(!canvas.captureStream||!globalThis.MediaRecorder?.isTypeSupported)throw Error('浏览器不支持录制，可继续预览')
 let type=['video/mp4','video/webm;codecs=vp9','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
 if(!type)throw Error('没有支持的录制格式')
 let ctx=canvas.getContext('2d'),stream=canvas.captureStream(fps),chunks=[],rec,start,failed=false
 const release=()=>stream.getTracks().forEach(t=>t.stop())
 try{rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:16000000})}catch(e){release();throw e}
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
 ;['加勒比海盗','黑帆之下',line].forEach((s,i)=>{ctx.font=w*[.044,.024,.013][i]+'px SimSun,serif';ctx.fillText(s,w*.06,h*[.41,.48,.59][i])})}
 },
 stop(){this.stopping=true;if(rec.state==='inactive')release();else rec.stop()}}
}
globalThis.window?.addEventListener('pagehide',()=>{if(previous)URL.revokeObjectURL(previous)})
