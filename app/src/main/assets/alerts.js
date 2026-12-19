'use strict';
const stockTones=[
 ['bell','清钟','Chime',3750],['harp','星弦','Starlight',3410],['pulse','短笛','Pipes',3090],
 ['bamboo','竹影','Bamboo',3550],['dew','晨露','Dew',3930],['dawn','破晓','Dawn',4400],
 ['orbit','星轨','Orbit',4090],['echo','远山','Echo',4430],['beacon','灯塔','Beacon',3100]
];
const stockKeys=stockTones.map(x=>x[0]);
const isAudioKey=k=>typeof k==='string'&&/^a[a-z0-9]{8,48}$/.test(k);
const systemTone=k=>k==='system'||k==='notice';
const safeTone=k=>stockKeys.includes(k)||systemTone(k)||isAudioKey(k);
let toneLibrary={items:[]},toneDurations={},sampleKey='',sampleStarted=0,sampleTicker=0;
const toneNames=(only='')=>[
 ...stockTones.map(([k,z,e])=>[k,ui(z,e)]),
 ['system',ui('系统闹钟','System alarm')],['notice',ui('系统通知音','System notification')],
 ...toneLibrary.items.filter(t=>!only||t.key===only).map(t=>[t.key,esc(t.name)])
];
function loadTones(json){
 try{
  const data=JSON.parse(json||(N&&N.tones?N.tones():!N?localStorage.getItem('xinghui-tones')||'{}':'{}'));
  toneLibrary={...data,items:(data.items||[]).filter(x=>isAudioKey(x.key))};
 }catch(e){toneLibrary={items:[]}}
}
function toneMs(key){
 return Number(toneDurations[key]||stockTones.find(t=>t[0]===key)?.[3]||toneLibrary.items.find(t=>t.key===key)?.ms||toneLibrary[key]||0)
}
function toneLength(key){
 const ms=toneMs(key);
 if(!(ms>0))return !N&&systemTone(key)?ui('手机端可用','On Android'):ui('试听查看时长','Play to see length');
 if(ms<60000)return (ms/1000).toFixed(2).replace(/0$/,'')+ui(' 秒',' s');
 return Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)
}
// A custom tone remains selectable and saveable while its title is in transit.
function editorTones(key,single=false){
 const list=toneNames(single?key:'');
 if(isAudioKey(key)&&!list.some(([id])=>id===key))list.push([key,ui('本地音频','Custom audio')]);
 return list
}
let toneRequest=0;
function receiveToneLibrary(id,json){
 const field=$('endTone');
 if(!field||field.libraryId!==id||!isShown(modal))return;
 loadTones(json);
 const current=field.value;
 field.innerHTML=options(editorTones(current),current);
 if(choosing===field){
  const list=choiceLayer.querySelector('.choiceBody');
  list.innerHTML=renderChoices(field);
  sampleIcon()
 }else updateToneInfo()
}
function requestToneLengths(field){
 if(!N?.measureTones||field.measured)return;
 field.measured=true;N.measureTones()
}
function receiveToneLengths(system,notice){
 toneLibrary.system=system;toneLibrary.notice=notice;
 updateToneInfo()
}
function prepareSounds(field){
 if(N?.requestToneLibrary&&!field.libraryId){
  field.libraryId=++toneRequest;
  N.requestToneLibrary(field.libraryId)
 }
 if(systemTone(field.value))requestToneLengths(field)
}
function refreshTones(newKey=''){
 const field=$('endTone');
 if(!field||!['timer','arrivalStyle'].includes(modalKind)){if(newKey)toast(ui('音频已导入','Tone imported'));return}
 loadTones();
 if(newKey){
  field.libraryId=++toneRequest;
  stopSample();
  field.innerHTML=options(toneNames(),newKey);field.value=newKey;
  if(choosing===field)closeChoices();
  field.dispatchEvent(new Event('change',{bubbles:true}));
  toast(ui('已选用导入的音频，保存后生效','Imported tone selected. Save to apply.'))
 }
 updateToneInfo()
}
function updateToneInfo(){
 if(!$('endTone')||!$('toneInfo'))return;
 const key=val('endTone'),total=toneLength(key),ms=toneMs(key);
 $('toneInfo').textContent=ms>0?ui(`总时长 ${total}`,`Length ${total}`)+(ms>8000?ui(' · 到点播放前 8 秒',' · Plays first 8 s'):''):total;
 for(const node of document.querySelectorAll('#choices [data-length]'))node.textContent=toneLength(node.dataset.length);
}
function audioContext(){
 if(!soundContext)soundContext=new AudioContext();
 if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});
 return soundContext
}
function pickAudio(){
 stopSample();
 if(N&&N.chooseAudio){N.chooseAudio();return}
 const input=document.createElement('input');input.type='file';input.accept='audio/*';
 input.onchange=async()=>{
  const f=input.files?.[0];if(!f)return;
  if(f.size>16*1024*1024)return toast(ui('音频文件不能超过 16 MB','Maximum file size is 16 MB'));
  let decoded;
  try{decoded=await audioContext().decodeAudioData(await f.arrayBuffer())}
  catch(e){return toast(ui('此音频无法播放，请换一个文件','Unsupported audio file'))}
  const key='a'+makeId(),item={key,name:f.name.slice(0,96),ms:Math.round(1000*decoded.duration)};
  try{
   const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});
   localStorage.setItem('rixu2-media-'+key,url);
   localStorage.setItem('xinghui-tones',JSON.stringify({items:[...toneLibrary.items,item]}));
   refreshTones(key)
  }catch(e){localStorage.removeItem('rixu2-media-'+key);toast(ui('浏览器空间不足，请在手机导入或选择较小的文件','Browser storage full. Try a smaller file or import on Android.'))}
 };
 input.click()
}
function audioNode(key){
 if(!isAudioKey(key))return browserChime(key);
 try{
  const context=audioContext(),raw=localStorage.getItem('rixu2-media-'+key);
  if(!raw)throw Error();
  const bytes=Uint8Array.from(atob(raw.split(',')[1]),c=>c.charCodeAt(0));
  const source=context.createBufferSource();
  source.connect(context.destination);
  let quit=false;
  context.decodeAudioData(bytes.buffer).then(buf=>{
   if(quit)return;
   source.buffer=buf;source.start();if(sampleKey===key)sampleLoaded(key,buf.duration*1000);
  }).catch(()=>{if(!quit&&sampleKey===key)sampleEnded(true)});
  return {stop:()=>{quit=true;if(source.buffer)source.stop()}}
 }catch(e){return null}
}
function sampleIcon(){
 const b=$('listenTone');if(!b)return;
 const selected=val('endTone'),playing=playingSample&&sampleKey===selected;
 b.innerHTML=icon(playing?'stop':'play',16)+(playing?ui('停止','Stop'):ui('试听','Listen'));
 b.disabled=!N&&systemTone(selected);
 for(const node of document.querySelectorAll('#choices [data-listen]')){
  const on=playingSample&&sampleKey===node.dataset.listen;
  node.classList.toggle('playing',on);
  node.setAttribute('aria-pressed',String(on));node.innerHTML=icon(on?'stop':'play',17)
 }
 updateToneInfo()
}
function samplePosition(){
 if(!playingSample)return;
 const length=toneMs(sampleKey),pos=performance.now()-sampleStarted;
 const note=length>0?`${(Math.min(pos,length)/1000).toFixed(1)} / ${toneLength(sampleKey)}`:toneLength(sampleKey);
 if($('toneInfo')&&val('endTone')===sampleKey)$('toneInfo').textContent=note;
 for(const node of document.querySelectorAll('#choices [data-length]'))if(node.dataset.length===sampleKey)node.textContent=note
}
function sampleLoaded(key,ms){
 if(!playingSample||sampleKey!==key||ms<=0)return;
 toneDurations[key]=Math.round(ms);sampleStarted=performance.now();
 updateToneInfo();clearTimeout(sampleTimer);
 sampleTimer=setTimeout(stopSample,Math.min(60000,ms+160))
}
function sampleEnded(error=false){
 stopSample();
 if(error)toast(ui('无法试听这段音频','Unable to play this tone'))
}
function stopSample(){
 if(!playingSample)return;
 clearTimeout(sampleTimer);clearInterval(sampleTicker);
 playingSample=false;sampleKey='';
 if(N&&N.previewTone)N.previewTone('',false);
 if(sampleNode){try{sampleNode.stop()}catch(e){}sampleNode=null}
 sampleIcon()
}
function timerOptions(x){
 const o=x.alert||{};
 return {vibrate:o.vibrate!==false,ring:o.ring!==false,tone:safeTone(o.tone)?o.tone:'bell',silentMedia:o.silentMedia!==false,full:o.full===true}
}
function alertFields(x){
 if(!N?.requestToneLibrary)loadTones();
 const a=timerOptions(x);
 return `<section id="alertFields">
 <div class="row between arrivalTitle"><h3>${icon('bell',18)}${ui('到点提醒','When the timer ends')}</h3>
 <button type="button" class="previewAlert" onclick="testArrival()">${ui('预览界面','Preview')}${icon('right',14)}</button></div>
 ${switcher('endVibrate',ui('振动','Vibrate'),a.vibrate,'syncAlertForm()')}
 ${switcher('endRing',ui('响铃','Play sound'),a.ring,'syncAlertForm()')}
 <div id="ringOptions" class="row">
 <label for="endTone">${ui('铃声','Tone')}</label>${dropdown('endTone',editorTones(a.tone,!!N?.requestToneLibrary),a.tone,'syncAlertForm()')}
 <button id="listenTone" class="mini" onclick="playSample()" type="button"></button>
 </div>
 <div id="soundExtra">
 <div class="toneTools"><span id="toneInfo"></span><button class="mini" type="button" id="importTone" onclick="pickAudio()">${icon('plus',15)}${ui('导入音频','Import audio')}</button></div>
 ${switcher('quietMedia',ui('静音时优先使用媒体音量','Use media volume in silent mode'),a.silentMedia,'syncAlertForm()')}
 <p id="soundRoute"></p></div>
 ${switcher('endFull',ui('全屏提醒','Full-screen alert'),a.full,'syncAlertForm()')}
 <div id="arrivalHint"></div>
 <div id="arrivalAccess"></div>
 <button type="button" id="tryTimerAlert" class="mini" onclick="tryTimerAlert()"><span>${icon('clock',17)}${ui('5 秒实测','Test in 5 s')}</span>${ui('使用当前设置，不计入历史','Uses these settings · No log')}</button>
 </section>`
}
function editedOptions(){
 return {vibrate:$('endVibrate').checked,ring:$('endRing').checked,tone:val('endTone'),silentMedia:$('quietMedia').checked,full:$('endFull').checked}
}
function syncAlertForm(recheck=false){
 if(!$('alertFields'))return;
 stopSample();
 const up=val('kind')==='up';
 shown('alertFields',!up);
 if(up)return;
 const a=editedOptions();
 shown('ringOptions',a.ring);shown('soundExtra',a.ring);
 const fields=$('alertFields'),field=$('endTone');
 sampleIcon();
 if(!N?.requestAlertInfo){
  paintAlertInfo(N?directAccessInfo(false):{});
  if(a.ring)prepareSounds(field);
  return
 }
 if(recheck){fields.infoId=0;field.measured=false}
 paintAlertInfo(fields.accessInfo||{});
 if(fields.queued)return;
 fields.queued=true;
 afterSheetMotion(fields,()=>{
  fields.queued=false;
  if(fields.hidden||fields.closest('[hidden]'))return;
  if(!fields.infoId)N.requestAlertInfo(fields.infoId=++alertRequestId,false);
  if($('endRing').checked)prepareSounds(field)
 })
}
function paintAlertInfo(info){
 const a=editedOptions();
 const media=a.silentMedia&&info.usingMedia;
 const quiet=info.quietMode;
 $('soundRoute').textContent=media?ui('手机处于静音或振动模式，本次使用媒体音量。','Silent or vibrate mode · using media volume.'):quiet&&a.silentMedia?ui('当前使用闹钟音量，请检查媒体音量和勿扰模式。','Using alarm volume. Check media volume and Do Not Disturb.'):a.silentMedia?ui('平时使用闹钟音量，不更改系统音量。','Normally uses alarm volume. System volume stays unchanged.'):ui('始终使用闹钟音量。','Always use alarm volume.');
 const lines=[],access=[];
 if(val('kind')==='loop')lines.push(ui('换段短暂响铃或振动，全部循环结束后显示完成提醒。','Brief signals between intervals. The completion screen appears after the final round.'));
 if(a.full){
  if(info.overlayAllowed===false)lines.push(ui('要在桌面或其他应用上全屏提醒，请允许「显示在其他应用上层」。如出现应用列表，请选「星回」。','For alerts over other apps, allow “Display over other apps”. Choose Xinghui in the list.'));
  else lines.push(ui('全屏会显示计时器名称。锁屏和其他应用上的显示方式取决于系统授权。','Full-screen alerts show the timer name. The lock screen and other apps require separate system permissions.'));
 }
 if(!N&&a.ring&&['system','notice'].includes(a.tone))lines.push(ui('系统铃声请在手机上试听。','Preview system sounds on your phone.'));
 if(N){
  if(info.allowed===false)access.push(['notify',ui('允许计时通知','Allow notifications')]);
  else if(info.timerChannelHigh===false)access.push(['timerChannel',ui('将计时通知设为重要','Raise timer notification priority'),ui('去设置','Settings')]);
  if(info.exact===false)access.push(['exact',ui('允许准时提醒','Allow exact alarms')]);
  if(a.full&&info.fullAllowed===false)access.push(['full',ui('允许锁屏全屏提醒','Allow lock-screen alerts')]);
  if(a.full&&info.overlayAllowed===false)access.push(['overlay',ui('允许在其他应用上层显示','Allow display over other apps')]);
  if(a.ring&&!media&&info.alarmMuted)access.push(['volume',ui('闹钟音量为零','Alarm volume is off'),ui('去调整','Adjust')]);
  if(a.vibrate&&info.hasMotor===false)lines.push(ui('未检测到振动马达。','No vibrator detected.'));
 }
 $('arrivalHint').textContent=lines.join(' ');
 $('arrivalAccess').innerHTML=access.map(([id,label,act])=>`<button class="line" type="button" data-access="${id}" onclick="N.authorize('${id}')"><b>${label}</b>${act||ui('去开启','Enable')}${icon('right',16)}</button>`).join('');
}
let timerTrial=0;
function tryTimerAlert(){
 stopSample();
 const a=editedOptions();
 if(N){
  const result=N.timerTest(a.tone,a.ring,a.vibrate,a.full,a.silentMedia);
  if(result<0)return toast(ui('无法启动测试，请检查闹钟权限','Could not start test. Check alarm access.'));
  if(!result)return toast(ui('已安排测试，未允许精确闹钟，提醒可能延迟','Test set. Without exact alarm access it may be late.'));
 }else{
  clearTimeout(timerTrial);
  if(a.ring&&window.AudioContext){
   try{if(!soundContext)soundContext=new AudioContext();soundContext.resume().catch(()=>{})}catch(e){}
  }
  timerTrial=setTimeout(()=>showArrival({...a,tag:'trial.'+Date.now(),name:ui('星回 · 计时测试','Xinghui · Timer test'),detail:endLabel('down')}),5000)
 }
 toast(N?ui('5 秒后按当前设置提醒，可切到桌面或锁屏','Test in 5 seconds. Go Home or lock the screen.'):ui('5 秒后演示，振动和跨应用显示需在手机测试','Demo in 5 seconds. Test vibration and overlays on Android.'))
}
let soundContext=null,playingSample=false,sampleTimer=0,sampleNode=null;
function browserChime(key){
 if(!stockKeys.includes(key)||!window.AudioContext)return null;
 try{
  if(!soundContext)soundContext=new AudioContext();
  if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});
  const samples=renderChime(key),buffer=soundContext.createBuffer(1,samples.length,24000);
  buffer.getChannelData(0).set(samples);
  const node=soundContext.createBufferSource();
  node.buffer=buffer;node.connect(soundContext.destination);
  node.start();return node
 }catch(e){return null}
}
function playSample(key=val('endTone')){
 const same=playingSample&&sampleKey===key;
 stopSample();if(same)return;
 if(N&&N.previewTone)N.previewTone(key,$('quietMedia')?.checked!==false);
 else{
  sampleNode=audioNode(key);
  if(!sampleNode)return toast(ui('请在手机上试听','Listen on your phone'))
 }
 playingSample=true;sampleKey=key;sampleStarted=performance.now();sampleIcon();
 sampleTimer=setTimeout(stopSample,Math.min(60000,(toneMs(key)||10000)+160));
 sampleTicker=setInterval(samplePosition,150)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSample()});

const pendingArrivals=new Map(),arrivalSounds=new Map();
function testArrival(){
 if(pendingArrivals.size){if(pendingArrivals.has('sample'))clearArrival('sample');else return}
 const a=editedOptions();
 showArrival({...a,tag:'sample',sample:true,name:val('name')||ui('我的计时器','My timer'),detail:endLabel(val('kind'))})
}
function endLabel(kind){return kind==='loop'?ui('全部循环已完成','All rounds complete'):ui('倒计时已结束','Time is up')}
function closeAlertEditor(){
 stopSample();clearArrival('sample')
}
function showArrival(a){
 if(!a||!a.tag||pendingArrivals.has(a.tag)||rescue)return;
 stopSample();stopPull();cancelCardTap();
 if(!a.sample)pendingArrivals.delete('sample');
 if(!pendingArrivals.size)delayMinutes=a.sample&&modalKind==='arrivalStyle'?arrivalDraft.delay:safeArrival(pref().arrival||{}).delay;
 pendingArrivals.set(a.tag,a);
 if(!N&&!a.sample&&a.ring){
  const sound=audioNode(a.tone);
  if(sound){arrivalSounds.set(a.tag,sound);setTimeout(()=>{if(arrivalSounds.delete(a.tag))try{sound.stop()}catch(e){}},8000)}
 }
 paintArrivals()
}
function clearArrival(tag){
 if(!pendingArrivals.delete(tag))return;
 const node=arrivalSounds.get(tag);
 if(node){try{node.stop()}catch(e){}arrivalSounds.delete(tag)}
 paintArrivals()
}
function dismissArrivals(){
 for(const tag of [...pendingArrivals.keys()]){
  if(tag!=='sample'&&N&&N.dismissAlert)N.dismissAlert(tag);
  clearArrival(tag)
 }
}
let delayMinutes=5;
function adjustDelay(step){
 delayMinutes=Math.max(1,Math.min(60,delayMinutes+step*currentArrival().step));
 const button=$('snoozeArrival');if(!button)return;
 $('delayValue').textContent=ui(`${delayMinutes} 分钟`,`${delayMinutes} min`);
 button.textContent=ui(`${delayMinutes} 分钟后提醒我`,`Snooze for ${delayMinutes} min`);
 $('delayLess').disabled=delayMinutes===1;
 $('delayMore').disabled=delayMinutes===60
}
function snoozeControls(){
 const step=currentArrival().step;
 return `<div class="snoozeRow">
 <button type="button" id="delayLess" onclick="adjustDelay(-1)" aria-label="${ui(`减少 ${step} 分钟`,`Subtract ${step} min`)}">−</button>
 <output id="delayValue" aria-live="polite" aria-label="${ui('延迟时间','Snooze duration')}"></output>
 <button type="button" id="delayMore" onclick="adjustDelay(1)" aria-label="${ui(`增加 ${step} 分钟`,`Add ${step} min`)}">+</button></div>
 <button type="button" id="snoozeArrival" onclick="snoozeArrivals()"></button><span role="status" id="delayError"></span>`
}
function snoozeArrivals(){
 const list=[...pendingArrivals.values()].filter(a=>!a.sample);
 if(!list.length){dismissArrivals();toast(ui('仅预览，未设置提醒','Preview only. No reminder scheduled.'));return}
 const mins=delayMinutes;
 if(N){
  if(!N.snooze||!N.snooze(JSON.stringify(list),mins)){
   $('delayError').textContent=ui('安排提醒失败，请重试','Could not snooze. Try again.');return
  }
 }else if(window.deferPreview){
  window.deferPreview(list,mins)
 }else{
  setTimeout(()=>{for(const item of list)showArrival({...item,tag:'later.'+item.tag+'.'+Date.now(),detail:ui('稍后提醒','Snoozed reminder')})},mins*60000)
 }
 dismissArrivals();
 toast(ui(`将在 ${mins} 分钟后提醒`,`Snoozed for ${mins} min`))
}
function paintArrivals(pickDelay=false){
 const root=$('arrivals'),items=[...pendingArrivals.values()];
 root.hidden=!items.length;
 root.removeAttribute('style');delete root.dataset.layout;delete root.dataset.effect;
 if(!items.length){root.innerHTML='';root.className='';return}
 const full=pickDelay||items.some(a=>a.full),many=items.length>1;
 const a=currentArrival(),sample=items[0].sample;
 root.className=full?'arrivalFull':'arrivalBanner';
 if(full)styleFinish(root,a);
 if(full&&canMove()&&a.effect!=='still')root.classList.add('alarmMotion');
 const title=items.map(a=>`<strong>${esc(a.name)}</strong>`).join('');
 const desc=many?ui(`${items.length} 个计时已结束`,`${items.length} timers finished`):items[0].detail;
 const dismiss=a.dismiss||(items.some(quickTarget)?ui('不固定','Don’t save'):many?ui('全部知道了','Dismiss all'):ui('知道了','Dismiss'));
 const label=sample?ui('提醒预览','Preview'):ui('星回','Xinghui');
 const pin=items.some(quickTarget)?`<button type="button" id="pinInstant" onclick="beginPin()">${icon('plus',17)}${ui('命名并固定','Name & save')}</button>`:'';
 const content=full?`${finishHeading(a,title,desc,label)}${pin}${snoozeControls()}`:`${icon('bell',23)}
 <div class="arrivalCopy">${title}<span>${esc(desc)}</span></div>${pin}
 <button type="button" id="chooseSnooze" onclick="paintArrivals(true)">${ui('稍后提醒','Snooze')}</button>`;
 root.innerHTML=`<section role="${full?'alertdialog':'alert'}" aria-label="${esc(desc)}">${full?'<div class="finishBody">':''}${content}
 <button type="button" id="dismissArrival" onclick="dismissArrivals()">${esc(dismiss)}</button>${full?'</div>':''}</section>`;
 if(full){adjustDelay(0);$('dismissArrival').focus({preventScroll:true})}
}
