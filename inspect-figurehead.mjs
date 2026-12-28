import {chromium} from 'playwright'
import {createServer} from 'vite'
const vite=await createServer({server:{host:'127.0.0.1',port:5188}})
await vite.listen()
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 page.on('console',m=>console.log(m.text().slice(0,240)))
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(vite.resolvedUrls.local[0]+'checks/orientation.html')
 await page.waitForFunction(()=>window.done)
 await page.screenshot({path:'checks/orientation.jpg',quality:91})
}finally{await browser.close();await vite.close()}
