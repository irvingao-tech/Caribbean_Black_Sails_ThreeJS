import {createIcons,Play,Pause,Eye,Orbit,Maximize,Video,SlidersHorizontal,RotateCcw,Rotate3d,Repeat,Captions,Volume2,VolumeX} from 'lucide'
import {controls,opts,renderer,evaluateScene,resize,reset,detail,bowReady,guns} from './scene'
import {createSound} from './sound'
import {record} from './record'
import {tr,language,setLanguage,translate} from './language.js'
const $=id=>document.getElementById(id),panel=$('panel')
const icons=()=>createIcons({icons:{Play,Pause,Eye,Orbit,Maximize,Video,SlidersHorizontal,RotateCcw,Rotate3d,Repeat,Captions,Volume2,VolumeX}})
let t=0,musicTime=0,playing=false,loop=true,displayLoop=true,cc=true,last=performance.now(),rec=null,mode='',returned=false
for(let i=0;i<8;i++)$('rose').insertAdjacentHTML('beforeend','<path transform="rotate('+i*45+') scale('+(i%2?.58:1)+')" d="M0 -32L5 0H-5Z M0 -32V0L5 0Z" fill="#e7c38a" fill-rule="evenodd"/>')
function fit(){
 if(rec)return
 let w=Math.round(Math.min(opts.low?1088:2304,$('frame').clientWidth*devicePixelRatio))
 resize(w,Math.round(w*9/16))
}
window.addEventListener('resize',fit);fit()
function toggle(id,on){$(id).classList.toggle('active',on)}
const sound=createSound(guns)
let muted=false,volume=.5,musicVolume=.8,audioReady=false,viewpoint=0,spinDelay=0
function showSound(){
 const off=muted||sound.blocked
 $('begin').hidden=muted||!sound.blocked
 $('sound').innerHTML='<i data-lucide="'+(off?'volume-x':'volume-2')+'"></i>'
 $('sound').title=tr(off?'enable':'mute')+' · M'
 $('sound').setAttribute('aria-label',$('sound').title)
 icons()
}
async function enableSound(forRecording=false){
 try{
  const ready=sound.enable()
  if(sound.blocked)showSound()
  await ready
  if(forRecording)await sound.prepareRecording()
  audioReady=true;showSound()
 }
 catch(error){
  console.warn('音效不可用',error)
  muted=true;audioReady=false;sound.stop();showSound()
  $('sound').title=tr('retry')
 }
}
$('sound').onclick=()=>{
 muted=!muted&&!sound.blocked
 if(muted)sound.stop()
 else enableSound()
 showSound()
}
$('begin').onclick=()=>enableSound()
function unlock(e){
 if(!muted&&sound.blocked&&!e.target.closest?.('#begin,#sound')&&e.code!=='KeyM')enableSound()
}
window.addEventListener('pointerdown',unlock)
window.addEventListener('keydown',unlock)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!rec)sound.stop()})
function playback(on){
 sound.stop()
 if(on&&!muted)enableSound()
 playing=on;last=performance.now();$('play').innerHTML='<i data-lucide="'+(on?'pause':'play')+'"></i>';icons()
 if(on&&t>=30)t=musicTime=0
 opts.dirty=true
}
function seek(v){if(rec)return;playback(false);t=musicTime=v}
$('seek').oninput=e=>seek(+e.target.value)
const marks=[4,8,10,14,17,19.5,22,26]
for(const v of marks){
 let b=document.createElement('button');b.className='mark';b.style.left=v/30*100+'%';b.onclick=()=>seek(v);$('seek').parentElement.append(b)
}
$('play').onclick=()=>{if(!rec)playback(!playing)}
$('restart').onclick=()=>{if(!rec){t=musicTime=0;playback(true)}}
$('cc').onclick=()=>{toggle('cc',cc=!cc);opts.dirty=true};toggle('cc',true)
function syncLoop(){toggle('loop',opts.free?displayLoop:loop);$('loop').title=tr(opts.free?'freeLoop':'storyLoop')}
$('loop').onclick=()=>{if(opts.free)displayLoop=!displayLoop;else loop=!loop;syncLoop();opts.dirty=true}
$('hide').onclick=$('show').onclick=()=>{$('ui').hidden=!$('ui').hidden;$('show').hidden=!$('ui').hidden}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT'&&e.code!=='Space'&&e.code!=='KeyM')return
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.code==='KeyR'&&!rec){if(opts.free)resetView();else follow()}
 if(e.code==='KeyH')$('hide').click()
 if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('sound').click()
 if(e.code==='Escape'&&!rec)close()
}
function close(){mode='';panel.hidden=true}
function select(key,choices,value=0){
 const options=tr(choices).split('|').map((x,i)=>'<option '+(i===value?'selected':'')+'>'+x+'</option>').join('')
 return '<label><span data-msg="'+key+'"></span><select id="'+key+'" data-choices="'+choices+'">'+options+'</select></label>'
}
function follow(){opts.manual=false;opts.dirty=true;$('follow').hidden=true}
$('follow').onclick=follow
controls.addEventListener('start',()=>{$('follow').hidden=opts.free})
function setSpin(on,delay=0){
 opts.auto=on
 spinDelay=delay
 const label=tr(on?'stopSpin':'spin')
 $('spin').hidden=!opts.free
 $('spin').querySelector('span').textContent=label
 $('spin').title=label
 $('spin').setAttribute('aria-label',label)
 for(const button of [$('spin'),$('panelSpin')]){
  if(!button)continue
  button.classList.toggle('active',on)
  button.setAttribute('aria-pressed',String(on))
 }
}
function resetView(){
 setSpin(false);viewpoint=0;reset()
 if($('detail'))$('detail').selectedIndex=0
}
function syncMode(){
 $('orbit').title=tr(opts.free?'story':'free')
 $('orbit').querySelector('span').textContent=$('orbit').title
 toggle('orbit',opts.free)
 syncLoop();setSpin(opts.auto,spinDelay)
}
function free(on){
 follow();opts.free=on;opts.auto=on;spinDelay=on?2.5:0;viewpoint=0;returned=false
 syncMode()
 if(on){reset();if(!playing)playback(true)}
}
controls.addEventListener('change',()=>opts.dirty=true)
$('orbit').onclick=()=>{if(rec)return;close();free(!opts.free)}
$('spin').onclick=()=>setSpin(!opts.auto)
$('view').addEventListener('pointermove',e=>{
 if(opts.auto&&e.buttons)setSpin(false)
})

function applyLanguage(locale){
 setLanguage(locale)
 document.documentElement.lang=language()==='en'?'en':'zh-CN'
 document.title=tr('page')
 translate(document)
 $('language').setAttribute('aria-label',tr('language'))
 for(const button of $('language').querySelectorAll('button')){
  button.setAttribute('aria-pressed',String(button.dataset.lang===language()))
 }
 $('follow').title=tr('follow')+' · R'
 $('seek').setAttribute('aria-label',tr('seek'))
 const names=tr('marks').split('|')
 document.querySelectorAll('.mark').forEach((el,i)=>{el.title=names[i]+' · '+marks[i]+'s'})
 syncMode();showSound();opts.dirty=true
}
for(const button of $('language').querySelectorAll('button')){
 button.onclick=()=>{
  applyLanguage(button.dataset.lang)
  try{localStorage.setItem('pearl.language',language())}catch{}
 }
}
function open(m){
 if(rec)return
 if(mode===m)return close()
 mode=m;panel.hidden=false
 let cap=m==='capture'
 const levels=[0,.25,.5,.8,1]
 const title=cap?'recordingTitle':opts.free?'free':'settings'
 panel.innerHTML='<strong data-msg="'+title+'"></strong><button style="float:right;padding:0 .4em" id="x" data-tip="close">×</button>'+(cap?
  select('size','1080p|720p')+select('fps','30 fps|60 fps')+select('text','disabled')+
  select('audioTrack','enabled',+muted)+select('end','endings')+
  '<div><button id="start" data-msg="start"></button></div><output id="status" data-msg="audioInfo"></output>':
  select('storm','enabled',+!opts.storm)+select('fire','enabled',+!opts.fire)+
  select('music','levels',levels.indexOf(musicVolume))+select('volume','levels',levels.indexOf(volume))+
  select('quality','grades',+opts.low)+select('speed','0.5×|1×|1.5×|2×',[.5,1,1.5,2].indexOf(opts.speed))+
  (opts.free?select('detail','views',viewpoint)+select('day','times',opts.day)+select('season','seasons',opts.season)+
   '<div><button id="panelSpin" data-msg="spin"></button><button id="reset" data-msg="reset"></button></div>':'')+
  '<output data-msg="navigation"></output>'+(!opts.free?'<output data-msg="camera"></output>':'')+
  '<output data-msg="shortcuts"></output>')
 translate(panel)
 $('x').onclick=()=>{if(!rec)close()}
 if(cap){$('start').onclick=start;return}
 $('volume').onchange=e=>{volume=levels[e.target.selectedIndex];if(volume&&muted)$('sound').click()}
 $('music').onchange=e=>{musicVolume=levels[e.target.selectedIndex];if(musicVolume&&muted)$('sound').click()}
 for(let k of ['storm','fire'])$(k).onchange=e=>{opts[k]=!e.target.selectedIndex;opts.dirty=true}
 $('quality').onchange=e=>{opts.low=!!e.target.selectedIndex;fit()}
 $('speed').onchange=e=>opts.speed=parseFloat(e.target.value)
 if(opts.free){
 $('detail').onchange=e=>{setSpin(false);viewpoint=e.target.selectedIndex;detail(viewpoint);close()}
 for(let k of ['day','season'])$(k).onchange=e=>{opts[k]=e.target.selectedIndex;opts.dirty=true}
 setSpin(opts.auto,spinDelay);$('panelSpin').onclick=$('spin').onclick;$('reset').onclick=resetView
 }
}
for(let m of ['capture','settings'])$(m).onclick=()=>open(m)
$('view').addEventListener('pointerdown',()=>{if(!rec)close()})
function words(t){return t<7?tr('intro'):t>=9&&t<14?tr('below'):t>=26?tr('ending'):''}
function draw(){
 evaluateScene(t,1715)
 $('words').textContent=words(t);$('caption').hidden=!cc||!words(t)||opts.free
 $('seek').value=t;$('seek').style.setProperty('--at',t/30*100+'%');$('time').textContent='00:'+String(Math.floor(t)).padStart(2,'0')
 $('fade').style.opacity=loop&&!opts.free&&!rec&&playing?Math.max(0,(t-29.5)*2,returned?1-t*2:0):0
 opts.dirty=false
}
function message(id,key){
 $(id).dataset.msg=key
 $(id).textContent=tr(key)
}
async function start(){
 const button=$('start'),withSound=!$('audioTrack').selectedIndex
 try{
 if(withSound){
  button.disabled=true
  await enableSound(true)
  if(mode!=='capture'||$('start')!==button)return
  button.disabled=false
  if(!audioReady){message('status','noAudio');return}
  muted=false;showSound()
 }
 let h=$('size').selectedIndex?720:1080,fps=parseInt($('fps').value),text=$('text').selectedIndex,manual=$('end').selectedIndex
 free(false);t=musicTime=0;playback(false);resize(h*16/9,h);draw()
 rec=record(renderer.domElement,h,fps,text,manual,(url,ext)=>{
 rec=null;playback(false);fit();$('start').disabled=false;$('start').onclick=start;message('start','start')
 if(!url){message('status','failed');return}
 delete $('status').dataset.msg
 $('status').innerHTML='<a href="'+url+'" download="The-Black-Pearl.'+ext+'"><span data-msg="download">'+tr('download')+'</span> '+ext.toUpperCase()+'</a>'
 },withSound?sound.recording:null)
 rec.frame(words(0));rec.begin();playback(true)
 delete $('status').dataset.msg
 message('start','stop');$('start').onclick=stop
 }catch(e){rec?.stop();rec=null;fit();message('status',e.message)}
}
function stop(){playback(false);$('start').disabled=true;message('status','saving');rec.stop()}
function tick(now){
 let dt=Math.max(0,(now-last)/1000);last=now
 if(playing){
 musicTime+=dt
 t+=dt*(rec?1:opts.speed)
 if(t>=30){if(rec?rec.manual:opts.free?displayLoop:loop){t%=30;returned=true}else{t=30;playback(false)}}
 }
 if(playing&&opts.free&&opts.auto){
  if(spinDelay>0)spinDelay-=dt
  else{
   controls.autoRotate=true;controls.autoRotateSpeed=1.4*opts.speed
   controls.update(Math.min(dt,.1));controls.autoRotate=false
  }
 }
 if(playing||opts.dirty){
 if(playing&&audioReady&&!muted&&(!document.hidden||rec))sound.sync(t,rec?1:opts.speed,opts,volume,musicTime,musicVolume)
 draw()
 if(rec&&!rec.stopping){rec.frame(words(t));$('status').textContent=tr('recording')+' · '+rec.elapsed()+' s';if(t===30)stop()}
 }
 requestAnimationFrame(tick)
}
let initialLanguage='zh'
try{initialLanguage=localStorage.getItem('pearl.language')||'zh'}catch{}
applyLanguage(initialLanguage);playback(true);requestAnimationFrame(tick)
if(import.meta.env.DEV)window.testScene={bowReady,seek,draw,opts,controls,resize,renderer,evaluateScene,detail}
