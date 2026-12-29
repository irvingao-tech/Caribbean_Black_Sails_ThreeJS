import {chromium} from 'playwright'
import {createServer} from 'vite'
const vite=await createServer({server:{host:'127.0.0.1',port:5186}})
await vite.listen()
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:1440,height:810}})
page.on('pageerror',e=>console.log(e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,2000))})
await page.goto(process.env.URL||'http://127.0.0.1:5186/')
await page.waitForTimeout(2500)
if(!(await page.title()).includes('黑珍珠号'))throw Error('Wrong page')
async function shot(n){await page.waitForTimeout(520);await page.screenshot({path:'checks/'+n+'.jpg',quality:93})}
await shot(process.env.URL?'production':'home')
if(process.env.URL){
 if(await page.isVisible('#begin'))await page.click('#begin')
 await page.waitForTimeout(660);await page.keyboard.press('Space')
 if(+await page.inputValue('#seek')<=0)throw Error('Playback')
 await page.keyboard.press('Space')
 await page.mouse.move(824,452);await page.mouse.down();await page.mouse.move(1132,509,{steps:6});await page.mouse.up()
 await page.mouse.wheel(0,-265)
 await page.waitForSelector('#follow',{state:'visible'})
 await shot('manual')
 await page.keyboard.press('r');await page.waitForSelector('#follow',{state:'hidden'})
 await page.click('#settings');await page.selectOption('#storm',{index:1});await page.selectOption('#fire',{index:1})
 await page.keyboard.press('Space')
 await page.click('#orbit')
 if(await page.isVisible('#panel'))throw Error('Free view opened the settings panel')
 await page.click('#settings')
 let before=+await page.inputValue('#seek')
 await page.waitForTimeout(740)
 let after=+await page.inputValue('#seek')
 if(after===before)throw Error('Display did not resume')
 await page.selectOption('#day',{index:2});await page.selectOption('#season',{index:2})
 await page.selectOption('#detail',{index:1});await shot('day')
 await page.keyboard.press('Space')
 const frozen=+await page.inputValue('#seek')
 await page.waitForTimeout(450)
 if(+await page.inputValue('#seek')!==frozen)throw Error('Display did not pause')
 await page.locator('#seek').evaluate(el=>{el.value=29.8;el.dispatchEvent(new Event('input'))})
 await page.keyboard.press('Space');await page.waitForTimeout(1200)
 if(+await page.inputValue('#seek')>5)throw Error('Display did not loop')
 console.log({before,after,frozen,loop:await page.inputValue('#seek')})
}else{
for(let v of [17.08,17,0,9,13,8,21,8,25,30]){
 await page.evaluate(v=>{testScene.seek(v);testScene.draw()},v)
 if(v===17.08){
 await page.keyboard.press('h');await shot('pearl');await page.keyboard.press('h')
}
 await shot(v===8&&globalThis.repeat?'back8':v);if(v===8)globalThis.repeat=true
}
await page.click('#orbit');await page.click('#spin')
await page.evaluate(()=>{let {controls,draw}=testScene;controls.object.position.set(14,9,-29);controls.update();draw()})
await shot('rear')
for(let i of [1,2,3,4,5]){
 await page.evaluate(i=>{testScene.seek(17);testScene.detail(i);testScene.draw()},i)
 await shot('detail'+i)
 if(i===1){
 await page.evaluate(()=>{const {controls,draw}=testScene;controls.object.position.copy(controls.target).add({x:-1.35,y:.26,z:2.8});controls.update();draw()})
 await shot('portrait')
 }
}
for(let mode of [0,1,2])console.log(await page.evaluate(mode=>{
 let {resize,evaluateScene,renderer,opts}=testScene;opts.free=mode===2;opts.low=mode===1;if(opts.free)testScene.detail(1);resize(1920,1080)
 let gl=renderer.getContext(),a=new Uint8Array(4),ext=gl.getExtension('WEBGL_debug_renderer_info')
 evaluateScene(16);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);let start=performance.now();for(let i=0;i<60;i++){evaluateScene(16+i/30);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,a)}
 return [gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),60000/(performance.now()-start),renderer.info.render]
},mode))
}
}finally{await browser.close();await vite.close()}

