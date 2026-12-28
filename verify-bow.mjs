import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const vite=await createServer({server:{host:'127.0.0.1',port:5194}})
await vite.listen()
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 await page.goto(vite.resolvedUrls.local[0])
 await page.waitForFunction(()=>!!window.testScene)
 const levels=await page.evaluate(async()=>{
  const lod=await testScene.bowReady
  if(!lod.isLOD)throw Error('LOD missing or fallback active')
  return lod.levels.map(({object})=>{
   let n=0
   object.traverse(o=>{if(o.isMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3})
   return n
  })
 })
 console.log('Figurehead triangles',levels)
 assert(levels[0]<=62000&&levels[0]>levels[1]&&levels[1]>levels[2])
 await page.keyboard.press('h')
 const shots=[
  ['installed',17,0,0,0,0,0,2],
  ['bow',17,1,-1.61,.22,6.45,0,0],
  ['reverse',4,1,-1.81,.3,-6.5,2,0],
  ['front',14,1,-6.52,.2,.3,1,0],
  ['top',1,1,-1,5.82,1.44,2,0],
  ['structure',2,1,-2.2,.42,9.95,0,1],
  ['mid',17,1,-6,1.63,13,0,1],
  ['bow-day',2,1,-1.5,.24,6.48,2,0]
 ]
 for(let [name,t,free,x,y,z,day,expected] of shots){
  let active=await page.evaluate(async({t,free,x,y,z,day})=>{
   const {controls,opts,bowReady,detail,draw,seek}=testScene
   const lod=await bowReady
   opts.free=!!free;opts.storm=!free;opts.day=day
   seek(t)
   if(free){
    detail(1)
    controls.object.position.copy(controls.target).add({x,y,z})
    controls.update()
   }
   draw()
   return lod.levels.findIndex(l=>l.object.visible)
  },{t,free,x,y,z,day})
  assert.equal(active,expected)
  await page.waitForTimeout(200)
  await page.screenshot({path:'checks/'+name+'.jpg',quality:95})
 }
}finally{await browser.close();await vite.close()}
