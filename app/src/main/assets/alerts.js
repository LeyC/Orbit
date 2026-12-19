'use strict';
const toneNames=()=>[
 ['bell',ui('清钟','Chime')],['harp',ui('星弦','Starlight')],['pulse',ui('短笛','Pipes')],
 ['system',ui('系统闹钟','System alarm')],['notice',ui('系统通知音','System notification')]
];
function timerOptions(x){
 const o=x.alert||{};
 return {vibrate:o.vibrate!==false,ring:o.ring!==false,tone:toneNames().some(([k])=>k===o.tone)?o.tone:'bell',full:o.full===true}
}
function alertFields(x){
 const a=timerOptions(x);
 return `<section id="alertFields">
 <div class="row between arrivalTitle"><h3>${icon('bell',18)}${ui('到点提醒','When the timer ends')}</h3>
 <button type="button" class="previewAlert" onclick="testArrival()">${ui('预览界面','Preview')}${icon('right',14)}</button></div>
 ${switcher('endVibrate',ui('振动','Vibrate'),a.vibrate,'syncAlertForm()')}
 ${switcher('endRing',ui('响铃','Play sound'),a.ring,'syncAlertForm()')}
 <div id="ringOptions" class="row">
 <label for="endTone">${ui('铃声','Tone')}</label>${dropdown('endTone',toneNames(),a.tone,'syncAlertForm()')}
 <button id="listenTone" class="mini" onclick="playSample()" type="button"></button>
 </div>
 ${switcher('endFull',ui('全屏提醒','Full-screen alert'),a.full,'syncAlertForm()')}
 <div id="arrivalHint"></div>
 <div id="arrivalAccess"></div>
 <button type="button" id="tryTimerAlert" class="mini" onclick="tryTimerAlert()"><span>${icon('clock',17)}${ui('5 秒实测','Test in 5 s')}</span>${ui('使用当前设置，不计入历史','Uses these settings · No log')}</button>
 </section>`
}
function editedOptions(){
 return {vibrate:$('endVibrate').checked,ring:$('endRing').checked,tone:val('endTone'),full:$('endFull').checked}
}
function syncAlertForm(){
 if(!$('alertFields'))return;
 stopSample();
 const up=val('kind')==='up';
 shown('alertFields',!up);
 if(up)return;
 const a=editedOptions();
 shown('ringOptions',a.ring);
 const lines=[],access=[];
 if(val('kind')==='loop')lines.push(ui('换段短暂响铃或振动，全部循环结束后显示完成提醒。','Brief signals between intervals. The completion screen appears after the final round.'));
 if(a.full){
  if(N&&N.overlayAllowed&&!N.overlayAllowed())lines.push(ui('要在桌面或其他应用上全屏提醒，请允许「显示在其他应用上层」。如出现应用列表，请选「星回」。','For alerts over other apps, allow “Display over other apps”. Choose Xinghui in the list.'));
  else lines.push(ui('全屏会显示计时器名称。锁屏和其他应用上的显示方式取决于系统授权。','Full-screen alerts show the timer name. The lock screen and other apps require separate system permissions.'));
 }
 if(!N&&a.ring&&['system','notice'].includes(a.tone))lines.push(ui('系统铃声请在手机上试听。','Preview system sounds on your phone.'));
 if(N){
  if(!N.allowed())access.push(['notify',ui('允许计时通知','Allow notifications')]);
  else if(N.timerChannelHigh&&!N.timerChannelHigh())access.push(['timerChannel',ui('将计时通知设为重要','Raise timer notification priority'),ui('去设置','Settings')]);
  if(!N.exact())access.push(['exact',ui('允许准时提醒','Allow exact alarms')]);
  if(a.full&&N.fullAllowed&&!N.fullAllowed())access.push(['full',ui('允许锁屏全屏提醒','Allow lock-screen alerts')]);
  if(a.full&&N.overlayAllowed&&!N.overlayAllowed())access.push(['overlay',ui('允许在其他应用上层显示','Allow display over other apps')]);
  if(a.ring&&N.alarmMuted&&N.alarmMuted())access.push(['volume',ui('闹钟音量为零','Alarm volume is off'),ui('去调整','Adjust')]);
  if(a.vibrate&&N.hasMotor&&!N.hasMotor())lines.push(ui('未检测到振动马达。','No vibrator detected.'));
 }
 $('arrivalHint').textContent=lines.join(' ');
 $('arrivalAccess').innerHTML=access.map(([id,label,act])=>`<button class="line" type="button" data-access="${id}" onclick="N.authorize('${id}')"><b>${label}</b>${act||ui('去开启','Enable')}${icon('right',16)}</button>`).join('');
 sampleIcon()
}
let timerTrial=0;
function tryTimerAlert(){
 stopSample();
 const a=editedOptions();
 if(N){
  const result=N.timerTest(a.tone,a.ring,a.vibrate,a.full);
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
function sampleIcon(){
 const b=$('listenTone');if(!b)return;
 b.innerHTML=icon(playingSample?'stop':'play',16)+(playingSample?ui('停止','Stop'):ui('试听','Listen'));
 b.disabled=!N&&['system','notice'].includes(val('endTone'))
}
function stopSample(){
 if(!playingSample)return;
 clearTimeout(sampleTimer);playingSample=false;
 if(N&&N.previewTone)N.previewTone('');
 if(sampleNode){try{sampleNode.stop()}catch(e){}sampleNode=null}
 sampleIcon()
}
function browserChime(key){
 if(!['bell','harp','pulse'].includes(key)||!window.AudioContext)return null;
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
function playSample(){
 if(playingSample){stopSample();return}
 const key=val('endTone');
 if(N&&N.previewTone)N.previewTone(key);
 else{
  sampleNode=browserChime(key);
  if(!sampleNode)return toast(ui('请在手机上试听','Listen on your phone'))
 }
 playingSample=true;sampleIcon();
 sampleTimer=setTimeout(stopSample,({bell:3750,harp:3410,pulse:3090})[key]||5000)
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
 pendingArrivals.set(a.tag,a);
 if(!N&&!a.sample&&a.ring){
  const sound=browserChime(a.tone);
  if(sound)arrivalSounds.set(a.tag,sound)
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
function paintArrivals(){
 const root=$('arrivals'),items=[...pendingArrivals.values()];
 root.hidden=!items.length;
 if(!items.length){root.innerHTML='';root.className='';return}
 const full=items.some(a=>a.full),many=items.length>1;
 root.className=full?'arrivalFull':'arrivalBanner';
 const title=items.map(a=>`<strong>${esc(a.name)}</strong>`).join('');
 const desc=many?ui(`${items.length} 个计时已结束`,`${items.length} timers finished`):esc(items[0].detail);
 const dismiss=many?ui('全部知道了','Dismiss all'):ui('知道了','Dismiss');
 const label=items[0].sample?ui('提醒预览','Preview'):ui('星回','Xinghui');
 root.innerHTML=`<section role="${full?'alertdialog':'alert'}" aria-label="${desc}">
 ${full?`<div class="arrivalOrb">${icon('bell',38)}</div><span class="arrivalBrand">${label}</span>`:icon('bell',23)}
 <div class="arrivalCopy">${title}<span>${desc}</span></div>
 ${full?'<div class="zeroFace">00:00:00</div>':''}
 <button type="button" id="dismissArrival" onclick="dismissArrivals()">${dismiss}</button></section>`;
 if(full)$('dismissArrival').focus({preventScroll:true})
}
