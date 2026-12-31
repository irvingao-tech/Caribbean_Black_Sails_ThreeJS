import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {soundCues} from './sound.js'
import {strikes} from './cues.js'
import {breakers,impact} from './waves.js'
import {windSpectrum} from './spectrum.js'

const field=windSpectrum()
field.update(8)
const before=field.map.image.data.slice()
field.update(19.5)
assert.notDeepEqual(before,field.map.image.data)
field.update(8)
assert.deepEqual(before,field.map.image.data)
assert(breakers.length>0&&breakers.every(b=>Math.abs(impact(b.time)-b.strength)<1e-6))

const vite=await createServer({server:{host:'127.0.0.1',port:5187}})
await vite.listen()
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage({viewport:{width:960,height:540}})
 const failures=[]
 page.on('pageerror',e=>failures.push(e.message))
 page.on('console',m=>{if(m.type()==='error')failures.push(m.text())})
 // Meter the project's own output only. No microphone or desktop capture.
 await page.addInitScript(()=>{
  window.musicStarts=0
  const start=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function(...args){
   window.musicStarts++
   window.track=this
   return start.apply(this,args)
  }
  const create=AudioContext.prototype.createDynamicsCompressor
  AudioContext.prototype.createDynamicsCompressor=function(){
   const compressor=create.call(this),meter=this.createAnalyser()
   compressor.connect(meter)
   const samples=new Float32Array(meter.fftSize)
   window.peak=()=>{
    meter.getFloatTimeDomainData(samples)
    return Math.max(...samples.map(Math.abs))
   }
   return compressor
  }
 })
 await page.goto(vite.resolvedUrls.local[0])
 await page.waitForFunction(()=>window.testScene)
 const guns=await page.evaluate(async()=>{
  const {guns}=await import('/scene.js')
  return guns.map(({delay,p})=>({delay,p:{x:p.x,z:p.z}}))
 })
 const cues=soundCues(guns)
 assert.equal(cues.filter(c=>c.name==='cannon').length,120)
 const thunder=cues.filter(c=>['thunder','distant'].includes(c.name))
 assert.equal(thunder.length,strikes.length)
 thunder.forEach(({time},i)=>assert.equal(time,strikes[i].time+strikes[i].delay))
 assert.deepEqual(cues.filter(c=>c.lead).map(c=>c.time),breakers.map(b=>b.time))
 const audible=()=>page.waitForFunction(()=>window.peak?.()>.005)
 const silent=()=>page.waitForFunction(()=>window.peak()<.0001)
 await page.waitForFunction(()=>+document.querySelector('#seek').value>.5)
 assert(await page.locator('#loop').evaluate(el=>el.classList.contains('active')))
 console.log('Autoplay before user gesture, sound prompt visible:',await page.isVisible('#begin'))
 if(await page.isVisible('#begin'))await page.click('#begin')
 await audible()
 await page.keyboard.press('m')
 await silent()
 await page.keyboard.press('m')
 await audible()
 await page.click('#settings')
 await page.selectOption('#fire',{index:1})
 await page.selectOption('#storm',{index:1})
 await audible()
 await page.selectOption('#music',{index:0})
 await silent()
 await page.selectOption('#fire',{index:0})
 await audible()
 await page.selectOption('#fire',{index:1})
 await silent()
 await page.selectOption('#storm',{index:0})
 await audible()
 await page.selectOption('#fire',{index:0})
 await page.selectOption('#music',{index:3})
 await page.selectOption('#speed',{index:3})
 await page.click('#x')
 await page.click('[title="全景 · 17s"]')
 await silent()
 await page.click('#play')
 await audible()
 await page.waitForFunction(()=>window.track?.currentTime>=17&&!window.track.paused)
 const starts=await page.evaluate(()=>window.musicStarts)
 assert(starts>0)
 await page.waitForFunction(()=>+document.querySelector('#seek').value<3)
 await audible()
 assert.equal(await page.evaluate(()=>window.musicStarts),starts)
 await page.click('#play')
 await silent()
 if(process.env.SOUND_CHECK_OUTPUT){
  await page.click('#capture')
  await page.selectOption('#size',{index:1})
  await page.click('#start')
  await page.waitForFunction(()=>+document.querySelector('#seek').value>6.8)
  await page.click('#start')
  const download=page.waitForEvent('download')
  await page.click('#status a')
  const file=await download
  console.log(file.suggestedFilename())
  await file.saveAs(process.env.SOUND_CHECK_OUTPUT)
 }
 assert.deepEqual(failures,[])
 console.log('Spectrum, waves, thunder, music, autoplay, mute, seek, speed and loop passed')
}finally{
 await browser?.close()
 await vite.close()
}
