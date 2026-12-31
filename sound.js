import {strikes,volleyPeriod} from './cues.js'
import {breakers} from './waves.js'
const musicURL=new URL('./sound/fcfaf24821534a0c802422c0890c5e9a.mp3',import.meta.url).href

export function soundCues(guns){
 const cues=strikes.map(({time,bolt,delay},i)=>({
  name:delay>.65?'distant':'thunder',time:time+delay,
  pan:[-.28,.36,.07][bolt],rate:[.94,1.06,.88,1.13,1.01,.91,.83,1.09][i],
  gain:1.32-delay*.48,cutoff:6200/(1+delay*3)
 }))
 for(const [i,{time,strength}] of breakers.entries()){
  const large=strength>.8
  cues.push({name:large?'wash':'swell',time,pan:-.33,lead:large ? .62 : .75,
   rate:1.16-.32*strength+.05*(i%3),gain:strength*(large ? .84 : .49)})
 }
 for(let start=0;start<30;start+=volleyPeriod){
  guns.forEach(({delay,p},i)=>{
   // The far broadside is softer. Vary pitch and level without randomising replays.
   const n=i*7+start*3
   cues.push({name:'cannon',time:start+delay,pan:p.x*.15,
    rate:.87+(n%11)*.024,gain:(p.z>0 ? .31 : .17)*(.72+(n%5)*.07)})
  })
 }
 return cues.sort((a,b)=>a.time-b.time)
}

export function createSound(guns){
 const cues=soundCues(guns),buffers={}
 const track=new Audio(musicURL)
 track.loop=true
 track.preload='auto'
 let ctx,master,loading,run,musicLevel,musicVolume,musicStarted=false

 async function loadEffect(name){
  const response=await fetch(import.meta.env.BASE_URL+'audio/'+name+'.mp3')
  if(!response.ok)throw Error('音效加载失败 · '+name)
  buffers[name]=await ctx.decodeAudioData(await response.arrayBuffer())
 }

 // A blocked autoplay attempt can be resumed by the first user gesture.
 async function enable(){
  if(!ctx){
   ctx=new AudioContext()
   master=ctx.createDynamicsCompressor()
   master.threshold.value=-10
   master.knee.value=8
   master.ratio.value=5
   master.attack.value=.004
   master.release.value=.2
   master.connect(ctx.destination)
   musicLevel=ctx.createGain()
   musicLevel.gain.value=0
   ctx.createMediaElementSource(track).connect(musicLevel).connect(master)
  }
  const files=new Set(['storm',...cues.map(c=>c.name)])
  loading??=Promise.allSettled([...files].map(loadEffect))
  await ctx.resume()
 }

 // Only export needs every sound available before its first frame.
 async function prepareRecording(){
  const results=await loading
  const failed=results.find(r=>r.status==='rejected')
  if(failed){loading=null;throw failed.reason}
  if(track.error)throw Error('音乐加载失败')
  if(track.readyState<3)await new Promise((resolve,reject)=>{
   const done=()=>{
    track.removeEventListener('canplay',done)
    track.removeEventListener('error',done)
    if(track.error)reject(Error('音乐加载失败'))
    else resolve()
   }
   track.addEventListener('canplay',done)
   track.addEventListener('error',done)
  })
 }

 function stopEffects(){
  if(!run)return
  const now=ctx.currentTime
  run.bus.gain.setTargetAtTime(0,now,.005)
  for(const source of run.sources)source.stop(now+.03)
  run=null
 }

 function stop(){
  stopEffects()
  musicStarted=false
  track.pause()
 }

 // Keep the original tempo and let the full track span multiple 30 s scenes.
 function score(position,volume){
  if(!musicStarted&&!track.error){
   musicStarted=true
   track.currentTime=position%(track.duration||Infinity)
   track.play().catch(error=>{
    if(error.name!=='AbortError')console.warn('音乐播放失败',error)
   })
  }
  if(musicVolume!==volume){
   musicVolume=volume
   musicLevel.gain.setTargetAtTime(volume*.48,ctx.currentTime,.05)
  }
 }

 function voice(session,{name,time,rate,gain,pan,cutoff},t,now){
  // Resume only the still audible tail when seeking or changing speed.
  const offset=Math.max(0,(t-time)/session.speed)*rate
  if(name!=='storm'&&offset>=buffers[name].duration)return
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=buffers[name]
  source.loop=name==='storm'
  source.playbackRate.value=rate
  level.gain.value=gain
  source.connect(level)
  if(name==='storm')level.connect(session.wind)
  else{
   const stereo=ctx.createStereoPanner()
   stereo.pan.value=pan
   if(cutoff){
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=cutoff
    filter.Q.value=-4
    level.connect(filter).connect(stereo)
   }else level.connect(stereo)
   stereo.connect(name==='cannon'?session.fire:session.weather)
  }
  session.sources.add(source)
  source.onended=()=>session.sources.delete(source)
  source.start(now+Math.max(0,(time-t)/session.speed),offset%source.buffer.duration)
 }

 function sync(t,speed,opts,volume,musicTime,musicVolume){
  const now=ctx.currentTime
  score(musicTime,musicVolume)
  if(run&&(speed!==run.speed||t<run.last||Math.abs(t-run.last-(now-run.now)*speed)>.25))stopEffects()
  if(!run){
   const bus=ctx.createGain(),weather=ctx.createGain(),fire=ctx.createGain(),wind=ctx.createGain()
   wind.connect(weather).connect(bus)
   fire.connect(bus).connect(master)
   bus.gain.value=0
   weather.gain.value=+opts.storm
   fire.gain.value=+opts.fire
   // Align the loudest splash (after its approach) to the bow strike at any speed.
   const queue=cues.map(c=>c.lead?{...c,time:c.time-c.lead*speed/c.rate}:c)
    .sort((a,b)=>a.time-b.time)
   run={speed,sources:new Set(),bus,weather,fire,wind,index:0,queue,
    pending:[{name:'storm',time:0,rate:1,gain:.47}]}
  }
  run.last=t
  run.now=now
  function adjust(channel,value,duration=.01){
   if(run[channel+'Target']===value)return
   run[channel+'Target']=value
   run[channel].gain.setTargetAtTime(value,now,duration)
  }
  adjust('bus',volume)
  adjust('weather',+opts.storm)
  adjust('fire',+opts.fire)
  adjust('wind',t>8&&t<22 ? .58 : 1,.38)
  // Schedule ahead on the audio clock even if the renderer drops a frame.
  while(run.index<run.queue.length&&run.queue[run.index].time<t+.25*speed){
   run.pending.push(run.queue[run.index++])
  }
  for(let i=run.pending.length-1;i>=0;i--){
   if(!buffers[run.pending[i].name])continue
   voice(run,run.pending[i],t,now)
   run.pending.splice(i,1)
  }
 }

 function recording(){
  const output=ctx.createMediaStreamDestination()
  master.connect(output)
  return {track:output.stream.getAudioTracks()[0],disconnect:()=>master.disconnect(output)}
 }
 return {enable,sync,stop,recording,prepareRecording,get blocked(){return ctx?.state==='suspended'}}
}
