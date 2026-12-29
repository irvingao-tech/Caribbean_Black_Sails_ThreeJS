const copy={
 page:['黑珍珠号 · 加勒比海盗 · 黑帆之下','The Black Pearl · Pirates of the Caribbean · Under Black Sails'],
 title:['加勒比海盗','Pirates of the Caribbean'],
 subtitle:['黑帆之下','Under Black Sails'],
 intro:['那一晚，风停了。','That night, the wind fell still.'],
 below:['海面下，却有东西在靠近。','Beneath the waves, something drew near.'],
 ending:['风回来了。它也回来了。','The wind returned. So did it.'],
 language:['语言','Language'],
 follow:['恢复镜头','Follow story'],
 free:['自由展示','Free view'],
 story:['返回故事','Back to story'],
 spin:['自动旋转','Auto-rotate'],
 stopSpin:['停止旋转','Stop rotation'],
 reset:['复位','Reset'],
 settings:['放映设置','Settings'],
 capture:['录制','Record'],
 full:['全屏','Full screen'],
 enable:['开启声音','Enable sound'],
 mute:['静音','Mute'],
 retry:['声音不可用，点击重试','Audio unavailable. Click to retry.'],
 play:['播放 / 暂停 · 空格','Play / Pause · Space'],
 restart:['从头重播','Restart'],
 seek:['故事进度','Story progress'],
 marks:['暗影|风停|破水|回卷|全景|拍击|风起|归航','Shadow|Stillness|Breach|Recoil|Wide shot|Impact|Wind rises|Homeward'],
 freeLoop:['自由展示循环','Loop free view'],
 storyLoop:['故事淡黑循环','Loop story with fade'],
 cc:['字幕','Captions'],
 hide:['隐藏界面 · H','Hide controls · H'],
 show:['显示界面','Show controls'],
 close:['关闭','Close'],
 storm:['暴雨与闪电','Rain and lightning'],
 fire:['循环炮击','Cannon volleys'],
 music:['背景音乐','Music'],
 volume:['音效音量','Sound effects'],
 quality:['画质','Quality'],
 speed:['播放速度','Speed'],
 detail:['观察位置','Viewpoint'],
 day:['时段','Time of day'],
 season:['季节','Season'],
 enabled:['开启|关闭','On|Off'],
 disabled:['关闭|开启','Off|On'],
 levels:['关闭|25%|50%|80%|100%','Off|25%|50%|80%|100%'],
 grades:['高|低','High|Low'],
 views:['全景|船首像|炮舷|艉楼|甲板|触腕','Wide shot|Figurehead|Broadside|Stern|Deck|Tentacles'],
 times:['月夜|清晨|白昼|黄昏','Moonlight|Dawn|Day|Dusk'],
 seasons:['秋|春|夏|冬','Autumn|Spring|Summer|Winter'],
 navigation:['拖动环绕 · 滚轮缩放','Drag to orbit · Scroll to zoom'],
 camera:['R 恢复故事镜头','R to follow the story camera'],
 shortcuts:['空格 播放 / 暂停　 H 隐藏界面','Space to play or pause · H to hide controls'],
 recordingTitle:['录制故事','Record story'],
 size:['输出尺寸','Resolution'],
 fps:['帧率','Frame rate'],
 text:['文案','Story text'],
 audioTrack:['录制声音','Include audio'],
 end:['结束方式','Stop recording'],
 endings:['单遍|手动停止','After one pass|Manually'],
 start:['开始录制','Start recording'],
 stop:['停止录制','Stop recording'],
 audioInfo:['声音包含音乐和音效，不使用麦克风','Audio includes music and effects. The microphone stays off.'],
 noAudio:['声音不可用，请关闭录制声音后重试','Turn off audio recording and try again.'],
 noRecorder:['浏览器不支持录制，可继续预览','Recording is unavailable in this browser. Playback still works.'],
 noFormat:['没有支持的录制格式','No supported recording format.'],
 failed:['录制失败，预览仍可用','Recording failed. Playback still works.'],
 recording:['录制中','Recording'],
 saving:['正在整理文件…','Preparing file…'],
 download:['下载','Download']
}

let locale='zh'
export function language(){return locale}
export function setLanguage(value){locale=value==='en'?'en':'zh'}
export function tr(key){return copy[key]?.[locale==='en'?1:0]??key}

// Update text in place so switching languages preserves focus and selections.
export function translate(root){
 for(const el of root.querySelectorAll('[data-msg]'))el.textContent=tr(el.dataset.msg)
 for(const el of root.querySelectorAll('[data-tip]'))el.title=tr(el.dataset.tip)
 for(const el of root.querySelectorAll('[data-choices]')){
  const choices=tr(el.dataset.choices).split('|')
  for(const option of el.options)option.textContent=choices[option.index]
 }
}
