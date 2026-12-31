// Run after npm run build. Pass the deployed URL to test the same flow on Pages.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'

const url=process.argv[2]
const server=url?null:await preview({preview:{host:'127.0.0.1',port:5199}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const failures=[]
 page.on('pageerror',e=>failures.push(e.message))
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,240))})
 const client=await page.context().newCDPSession(page)
 await client.send('Network.enable')
 await client.send('Network.emulateNetworkConditions',{
  offline:false,latency:60,downloadThroughput:10e6/8,uploadThroughput:2e6/8
 })
 await page.addInitScript(()=>{
  const gl=WebGL2RenderingContext.prototype,draw=gl.drawElements
  gl.drawElements=function(...args){
   performance.mark('first-draw')
   gl.drawElements=draw
   return draw.apply(this,args)
  }
  window.addEventListener('pointerdown',()=>performance.mark('unlock'),{once:true})
  // The background track isn't attached to the DOM.
  const play=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   this.addEventListener('playing',()=>performance.mark('music-playing'),{once:true})
   return play.apply(this,args)
  }
 })
 await page.goto(url||server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>performance.getEntriesByName('first-draw').length)
 if(await page.isVisible('#begin'))await page.click('#begin')
 await page.waitForFunction(()=>['music-playing','bow-full'].every(n=>performance.getEntriesByName(n).length))
 const {marks,files}=await page.evaluate(()=>({
  marks:Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])),
  files:performance.getEntriesByType('resource').map(e=>e.name.split('/').pop())
 }))
 console.log('Cold start (ms)',marks,files)
 assert.deepEqual(failures,[])
 assert(marks['bow-preview']<marks['bow-full'])
 assert.equal(files.filter(name=>name.endsWith('.webp')).length,4)
 assert.equal(files.filter(name=>name.endsWith('.glb')).length,2)
 assert(!files.some(name=>name.endsWith('.png')))
}finally{
 await browser?.close()
 await server?.close()
}
