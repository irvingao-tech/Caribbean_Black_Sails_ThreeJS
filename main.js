import {createIcons,Play,Pause,Eye,Orbit,Maximize,Video,SlidersHorizontal,RotateCcw,Repeat,Captions} from 'lucide'
import {controls,opts,renderer,evaluateScene,resize,reset,detail,bowReady} from './scene'
import {record} from './record'
const $=id=>document.getElementById(id),panel=$('panel')
const icons=()=>createIcons({icons:{Play,Pause,Eye,Orbit,Maximize,Video,SlidersHorizontal,RotateCcw,Repeat,Captions}})
let t=0,playing=false,loop=false,displayLoop=true,cc=true,last=performance.now(),rec=null,mode='',idle=true,returned=false
for(let i=0;i<8;i++)$('rose').insertAdjacentHTML('beforeend','<path transform="rotate('+i*45+') scale('+(i%2?.58:1)+')" d="M0 -32L5 0H-5Z M0 -32V0L5 0Z" fill="#e7c38a" fill-rule="evenodd"/>')
function fit(){
 if(rec)return
 let w=Math.round(Math.min(opts.low?1088:2304,$('frame').clientWidth*devicePixelRatio))
 resize(w,Math.round(w*9/16))
}
window.addEventListener('resize',fit);fit()
function toggle(id,on){$(id).classList.toggle('active',on)}
function playback(on){
 playing=on;last=performance.now();$('play').innerHTML='<i data-lucide="'+(on?'pause':'play')+'"></i>';icons()
 if(on){idle=false;if(t>=30)t=0}
 opts.dirty=true
}
function seek(v){if(rec)return;playback(false);idle=false;t=v}
$('seek').oninput=e=>seek(+e.target.value)
for(let [v,name] of [[4,'暗影'],[8,'风停'],[10,'破水'],[14,'回卷'],[17,'全景'],[19.5,'拍击'],[22,'风起'],[26,'归航']]){
 let b=document.createElement('button');b.className='mark';b.title=name+' · '+v+'s';b.style.left=v/30*100+'%';b.onclick=()=>seek(v);$('seek').parentElement.append(b)
}
$('begin').onclick=$('play').onclick=()=>{if(!rec)playback(!playing)}
$('restart').onclick=()=>{if(!rec){t=0;playback(true)}}
$('cc').onclick=()=>{toggle('cc',cc=!cc);opts.dirty=true};toggle('cc',true)
function syncLoop(){toggle('loop',opts.free?displayLoop:loop);$('loop').title=opts.free?'自由展示循环':'故事淡黑循环'}
$('loop').onclick=()=>{if(opts.free)displayLoop=!displayLoop;else loop=!loop;syncLoop();opts.dirty=true}
$('hide').onclick=$('show').onclick=()=>{$('ui').hidden=!$('ui').hidden;$('show').hidden=!$('ui').hidden}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT'&&e.code!=='Space')return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.code==='KeyR'&&!rec){if(opts.free)reset();else follow()}
 if(e.code==='KeyH')$('hide').click()
 if(e.code==='Escape'&&!rec)close()
}
function close(){mode='';panel.hidden=true}
function select(text,key,labels,value=0){
 return '<label>'+text+'<select id="'+key+'">'+labels.split('|').map((x,i)=>'<option '+(i===value?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
}
function follow(){opts.manual=false;opts.dirty=true;$('follow').hidden=true}
$('follow').onclick=follow
controls.addEventListener('start',()=>{$('follow').hidden=opts.free})
function free(on){
 follow();opts.free=on;opts.auto=false;opts.dirty=true
 syncLoop();returned=false
 if(on){reset();playback(true)}
 $('orbit').innerHTML='<i data-lucide="orbit"></i>'+(on?'返回故事':'自由展示');icons();toggle('orbit',on)
}
controls.addEventListener('change',()=>opts.dirty=true)
$('orbit').onclick=()=>{if(rec)return;free(!opts.free);close();if(opts.free)open('settings')}
function open(m){
 if(rec)return
 if(mode===m)return close()
 mode=m;panel.hidden=false
 let cap=m==='capture'
 panel.innerHTML='<strong>'+(cap?'录制故事':opts.free?'自由展示':'放映设置')+'</strong><button style="float:right;padding:0 .4em" id="x">×</button>'+(cap?
 select('输出尺寸','size','1080p|720p')+select('帧率','fps','30 fps|60 fps')+select('文案','text','关闭|开启')+select('结束方式','end','单遍|手动停止')+'<div><button id="start">开始录制</button></div><output id="status">仅录制画面，无声，无界面</output>':
 select('暴雨与闪电','storm','开启|关闭',+!opts.storm)+select('循环炮击','fire','开启|关闭',+!opts.fire)+select('画质','quality','高|低',+opts.low)+select('播放速度','speed','0.5×|1×|1.5×|2×',[.5,1,1.5,2].indexOf(opts.speed))+(opts.free?
 select('观察位置','detail','全景|船首像|炮舷|艉楼|甲板|触腕')+select('时段','day','月夜|清晨|白昼|黄昏',opts.day)+select('季节','season','秋|春|夏|冬',opts.season)+'<div><button id="spin">自动旋转</button><button id="reset">复位</button></div><output>黑珍珠号 · The Black Pearl<br>拖动环绕 · 滚轮缩放<br>默认循环播放 · 空格暂停</output>':'<output>拖动环绕 · 滚轮缩放 · R 恢复故事镜头</output>')+'<output>空格 播放 / 暂停　 H 隐藏界面</output>')
 $('x').onclick=()=>{if(!rec)close()}
 if(cap){$('start').onclick=start;return}
 for(let k of ['storm','fire'])$(k).onchange=e=>{opts[k]=!e.target.selectedIndex;opts.dirty=true}
 $('quality').onchange=e=>{opts.low=!!e.target.selectedIndex;fit()}
 $('speed').onchange=e=>opts.speed=parseFloat(e.target.value)
 if(opts.free){
 $('detail').onchange=e=>{opts.auto=false;toggle('spin',false);detail(e.target.selectedIndex);close()}
 for(let k of ['day','season'])$(k).onchange=e=>{opts[k]=e.target.selectedIndex;opts.dirty=true}
 toggle('spin',opts.auto);$('spin').onclick=()=>toggle('spin',opts.auto=!opts.auto);$('reset').onclick=()=>{opts.auto=false;toggle('spin',false);reset()}
 }
}
for(let m of ['capture','settings'])$(m).onclick=()=>open(m)
$('view').addEventListener('pointerdown',()=>{if(!rec)close()})
function words(t){return t<7?'那一晚，风停了。':t>=9&&t<14?'海面下，却有东西在靠近。':t>=26?'风回来了。它也回来了。':''}
function draw(){
 evaluateScene(t,1715)
 $('words').textContent=words(t);$('caption').hidden=!cc||!words(t)||opts.free;$('begin').hidden=!idle
 $('seek').value=t;$('seek').style.setProperty('--at',t/30*100+'%');$('time').textContent='00:'+String(Math.floor(t)).padStart(2,'0')
 $('fade').style.opacity=loop&&!opts.free&&!rec&&playing?Math.max(0,(t-29.5)*2,returned?1-t*2:0):0
 opts.dirty=false
}
function start(){
 try{
 let h=$('size').selectedIndex?720:1080,fps=parseInt($('fps').value),text=$('text').selectedIndex,manual=$('end').selectedIndex
 free(false);t=0;playback(false);resize(h*16/9,h);draw()
 rec=record(renderer.domElement,h,fps,text,manual,(url,ext)=>{
 rec=null;playback(false);fit();$('start').disabled=false;$('start').onclick=start;$('start').textContent='开始录制'
 $('status').innerHTML=url?'<a href="'+url+'" download="The-Black-Pearl.'+ext+'">下载 '+ext.toUpperCase()+'</a>':'录制失败，预览仍可用'
 })
 rec.frame(words(0));rec.begin();playback(true)
 $('start').textContent='停止录制';$('start').onclick=stop
 }catch(e){rec?.stop();rec=null;fit();$('status').textContent=e.message}
}
function stop(){playback(false);$('start').disabled=true;$('status').textContent='正在整理文件…';rec.stop()}
function tick(now){
 let dt=Math.max(0,(now-last)/1000);last=now
 if(playing){
 t+=dt*(rec?1:opts.speed)
 if(t>=30){if(rec?rec.manual:opts.free?displayLoop:loop){t%=30;returned=true}else{t=30;playback(false)}}
 }
 if(opts.free&&opts.auto){controls.autoRotate=true;controls.autoRotateSpeed=1.4*opts.speed;controls.update(dt);controls.autoRotate=false}
 if(playing||opts.dirty){
 draw()
 if(rec&&!rec.stopping){rec.frame(words(t));$('status').textContent='录制中 · '+rec.elapsed()+' s';if(t===30)stop()}
 }
 requestAnimationFrame(tick)
}
playback(false);requestAnimationFrame(tick)
if(import.meta.env.DEV)window.testScene={bowReady,seek,draw,opts,controls,resize,renderer,evaluateScene,detail}
