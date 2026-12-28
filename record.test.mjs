import assert from 'node:assert/strict'
import {record} from './record.js'
let freed=false,finish
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},fillText(){}}),captureStream:()=>({getTracks:()=>[{stop(){freed=true}}]})})}
globalThis.MediaRecorder=class{
 static isTypeSupported(m){return m.startsWith('video/webm')}
 constructor(stream,opts){this.mimeType=opts.mimeType}
 start(){this.state='recording'}
 stop(){this.state='inactive';finish=()=>{this.ondataavailable({data:new Blob(['mock'])});this.onstop()}}
}
let result
const r=record({},1080,30,true,false,(url,ext)=>result={url,ext})
r.frame('mock');r.begin();r.stop()
assert.equal(result,undefined);finish()
assert.equal(result.ext,'webm');assert(freed)
URL.revokeObjectURL(result.url)
globalThis.MediaRecorder=undefined
assert.throws(()=>record({},720,60,false,true,()=>{}))
console.log('Mock recorder lifecycle passed')
