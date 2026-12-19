'use strict';
// Lists, saved presets and imported backups use the same stable IDs.
const finishLayouts=[
 ['halo','居中','Centered','名称居中，时间在下','Title above time'],
 ['poster','海报','Poster','左对齐，突出时间','Left aligned, time first'],
 ['panel','卡片','Card','圆角底卡包围内容','One rounded card'],
 ['dial','星盘','Dial','双环表盘围绕时间','Clock inside twin rings'],
 ['duet','并列','Side by side','图标与标题左右并排','Symbol beside title'],
 ['ticket','票根','Ticket','页眉与虚线分隔操作区','Ticket with a perforated edge'],
 ['horizon','天际','Horizon','沿天际线靠右排布','Right aligned on the horizon']
];
const finishMarks=[
 ['bell','铃铛','Bell'],['star','星星','Star'],['moon','弯月','Moon'],['sun','太阳','Sun'],
 ['planet','行星','Planet'],['hourglass','沙漏','Hourglass'],['leaf','新叶','Leaf']
];
const finishEffects=[
 ['wave','水波','Ripple'],['breath','呼吸','Breathe'],['orbit','星轨','Star trail'],['float','悬浮','Float'],
 ['swing','摇摆','Swing'],['bounce','轻跃','Bounce'],['flip','翻转','Flip']
];
Object.assign(icons,{
 moon:'M20.4 14.4A9 9 0 0 1 9.6 3.6a8.6 8.6 0 1 0 10.8 10.8ZM17 3v5m-2.5-2.5h5',
 planet:'M5.2 9a7.5 7.5 0 0 1 14.2 4M18.8 15A7.5 7.5 0 0 1 4.6 11M4.6 11C-6 20 9 16 16 12S24 5 17 6',
 hourglass:'M5 3h14M5 21h14M7 3v3c0 3 5 5 5 6s-5 3-5 6v3m10 0v-3c0-3-5-5-5-6s5-3 5-6V3M8 7h8m-6 11h4',
 viewHalo:'M7 14h10m-8 4h6M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 viewPoster:'M4 5h5M4 10h16m-16 4h10m-10 4h7',
 viewPanel:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 9h8m-6 5h4',
 viewDial:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12h8M12 3v2m0 14v2',
 viewDuet:'M9 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm4-2h7m-7 4h4M4 18h16',
 viewTicket:'M3 4h18v6a2 2 0 0 0 0 4v6H3v-6a2 2 0 0 0 0-4ZM8 12h1m2.5 0h1m2.5 0h1',
 viewHorizon:'M3 13h18M7 13a5 5 0 0 1 10 0M11 18h9'
});
const finishKeys={
 layout:finishLayouts.map(row=>row[0]),mark:[...finishMarks.map(row=>row[0]),'none'],
 effect:[...finishEffects.map(row=>row[0]),'still'],digits:['zero','now','off'],font:['sans','serif','mono','local']
};
const finishStyles=[
 ['星海','Starlight','halo','bell','wave','zero','sans','#0e2143','#234f87','#f4f9ff','#a8f0e7',28],
 ['云笺','Ivory','poster','none','still','now','serif','#f8f3e5','#eee3cb','#393129','#845124',9],
 ['松露','Pine','panel','star','breath','off','serif','#0c423b','#267569','#fafff7','#d8f5ab',18],
 ['日落','Sunset','poster','star','breath','now','sans','#491b37','#b34245','#fff6e6','#ffd58d',24],
 ['极简','Mono','halo','none','still','zero','mono','#101315','#262a32','#ffffff','#fafafa',6],
 ['风铃','Lilac','panel','bell','wave','zero','sans','#e4e0ff','#f3ecff','#392c62','#623dbc',28]
];
function finishPreset(i){
 const [,,layout,mark,effect,digits,font,bg,second,fg,accent,radius]=finishStyles[i];
 return {preset:i,layout,mark,effect,digits,font,bg,second,fg,accent,radius,pic:'',fontKey:'',size:100,shade:58,brand:true,message:'',dismiss:'',delay:5,step:1}
}
function safeArrival(a){
 const o=finishPreset(integer(a.preset,0,finishStyles.length-1,0));
 for(const [key,values] of Object.entries(finishKeys))o[key]=choice(a[key],values,o[key]);
 for(const k of ['bg','second','fg','accent'])if(a[k]!=null)o[k]=hexSafe(a[k]);
 for(const [k,min,max] of [['shade',0,95],['size',80,130],['radius',4,28],['delay',1,60]])o[k]=integer(a[k],min,max,o[k]);
 o.message=string(a.message||'',48);o.dismiss=string(a.dismiss||'',16);
 o.brand=a.brand!==false;o.step=choice(a.step,[1,5,10],1);
 mediaKey(a.pic,o);mediaKey(a.fontKey,o,true);
 return o
}
let arrivalDraft=null,arrivalTab='style';
function currentArrival(){
 return pendingArrivals.has('sample')&&modalKind==='arrivalStyle'&&arrivalDraft?arrivalDraft:safeArrival(pref().arrival||{})
}
function finishClock(){const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())}
function clockMarkup(a){
 return a.digits==='off'?'':`<div class="zeroFace" ${a.digits==='now'?'data-wallclock':''}>${a.digits==='now'?finishClock():'00:00:00'}</div>`
}
function styleFinish(node,a){
 const key=JSON.stringify([a.bg,a.second,a.shade,a.pic]);
 if(node.id!=='finishDemo'||node.paintKey!==key){
  const pic=a.pic&&getPicture(a.pic);
  const shade=a.bg+Math.round(a.shade*2.55).toString(16).padStart(2,'0');
  node.style.setProperty('--finishPaint',pic?`linear-gradient(${shade},${shade}),url("${pic}")`:`linear-gradient(156deg,${a.second},${a.bg} 84%)`);
  node.paintKey=key
 }
 const family=a.font==='local'?useFont(a.fontKey):a.font==='serif'?'serif':a.font==='mono'?'monospace':'system-ui';
 node.dataset.layout=a.layout;node.dataset.effect=a.effect;
 const on=contrastPair(a.accent,'#ffffff')>contrastPair(a.accent,'#101820')?'#ffffff':'#101820';
 for(const [k,v] of Object.entries({finishText:a.fg,finishAccent:a.accent,onFinish:on,finishRadius:a.radius+'px',finishSize:a.size/100,finishFont:family,finishBg:a.bg}))node.style.setProperty('--'+k,v);
}
function finishHeading(a,title,detail,brand){
 const name=a.brand?`<span class="arrivalBrand">${brand}</span>`:'';
 const mark=a.mark==='none'?'':`<div class="arrivalOrb">${icon(a.mark,36)}</div>`;
 const clock=clockMarkup(a);
 const text=`<div class="arrivalCopy">${title}<span>${esc(a.message||detail)}</span></div>`;
 switch(a.layout){
  case 'poster':return mark+name+clock+text;
  case 'dial':return (mark||name||clock?`<div class="finishDial">${mark}${name}${clock}</div>`:'')+text;
  case 'duet':return `<div class="finishDuo">${mark}<div>${name}${text}</div></div>${clock}`;
  case 'ticket':return `<div class="ticketHead">${name}${mark}</div>${clock}${text}<div class="ticketEdge"></div>`;
  case 'horizon':return `${name}${clock}<div class="skyline">${mark}</div>${text}`;
  default:return mark+name+text+clock
 }
}
function previewFinish(inside=$('inside')){
 const box=inside&&inside.querySelector('#finishDemo');if(!box)return;
 const a=arrivalDraft;
 // The slide uses the chosen palette. Read custom media only when it settles.
 const shown=box.deferMedia?{...a,pic:'',font:a.font==='local'?'sans':a.font}:a;
 const key=JSON.stringify(shown);
 if(box.previewKey!==key){
  styleFinish(box,shown);
  box.previewKey=key;
 }
 const content=JSON.stringify([a.layout,a.mark,a.brand,a.digits,a.message,a.delay,a.dismiss]);
 if(box.contentKey!==content){
  box.contentKey=content;
  box.innerHTML=`<div class="finishSample">${finishHeading(a,`<strong>${ui('专注阅读','Reading')}</strong>`,endLabel('down'),ui('星回','Orbit'))}</div><div class="sampleActions"><b>${msg('{0} 分钟后提醒我','Snooze {0} min',a.delay)}</b><span>${esc(a.dismiss||ui('知道了','Dismiss'))}</span></div>`;
 }
 const note=inside.querySelector('#contrastFinish');
 if(note)note.textContent=(!a.pic&&Math.min(contrastPair(a.fg,a.bg),contrastPair(a.fg,a.second))<3)?ui('文字对比度较低，建议调整文字或背景色。','Low text contrast. Try adjusting the text or background.'):''
}
function fullSample(){
 if([...pendingArrivals.keys()].some(k=>k!=='sample'))return;
 clearArrival('sample');
 showArrival({tag:'sample',sample:true,name:ui('专注阅读','Reading'),detail:endLabel('down'),full:true,ring:false})
}
function arrivalStudio(page='style'){
 arrivalDraft=safeArrival(pref().arrival||{});
 showSheet('arrivalStyle',ui('计时结束界面','Timer alert screen'),`<div class="finishTop"><button id="finishDemo" onclick="fullSample()" aria-label="${ui('全屏预览','Full preview')}"></button>
 <div class="segments wide" id="finishTabs">${[['style','样式','Style'],['paint','背景','Color'],['text','文字','Text'],['action','操作','Actions'],['quick','临时','Quick']].map(([id,z,e])=>`<button data-tab="${id}" onclick="finishTab('${id}')">${ui(z,e)}</button>`).join('')}</div></div>
 <div id="finishControls"></div>
 <div id="quickConfig" hidden></div>`,
 `<button class="secondary" onclick="fullSample()">${icon('expand',17)}${ui('全屏预览','Preview')}</button><button class="primary" onclick="saveArrival()" id="applyArrival">${ui('保存设置','Save')}</button>`,inside=>{
  const box=inside.querySelector('#finishDemo');
  box.deferMedia=!!(N&&canMove()&&(arrivalDraft.pic||arrivalDraft.font==='local'));
  finishTab(page,true,inside)
 });
 const box=$('finishDemo');
 if(box.deferMedia)afterSheetMotion(box,()=>{box.deferMedia=false;previewFinish()});
 if(page==='quick')syncAlertForm()
}
function finishControl(k,label,values,off){
 const enabled=arrivalDraft[k]!==off;
 const s=dropdown('fin_'+k,values.map(([id,z,e])=>[id,ui(z,e)]),arrivalDraft[k],`tweakFinish('${k}',this.value)`);
 return `<div class="finishControl">${switcher('show_'+k,label,enabled,`toggleFinish('${k}','${off}')`)}
 ${s.replace('<select ',`<select aria-label="${label}" ${enabled?'':'disabled'} `)}</div>`
}
function toggleFinish(k,off){
 const select=$('fin_'+k);
 select.disabled=!$('show_'+k).checked;
 tweakFinish(k,select.disabled?off:select.value)
}
function tweakFinish(k,v){
 arrivalDraft[k]=v;previewFinish();
 if(!['layout','mark','effect'].includes(k))return;
 const sample=$('finishDemo'),a=arrivalDraft;
 if(!sample)return;
 sample.classList.remove('demoMotion');
 // Only play a short sample after a deliberate change, never during entry.
 if(a.mark!=='none'&&a.effect!=='still'&&canMove()){
  requestAnimationFrame(()=>{if(sample.isConnected&&arrivalTab==='style')sample.classList.add('demoMotion')})
 }
}
function applyFinishPreset(i){
 const a=arrivalDraft;
 Object.assign(a,finishPreset(i),{message:a.message,dismiss:a.dismiss,delay:a.delay,step:a.step,brand:a.brand,fontKey:a.fontKey});
 finishTab('style',false)
}
function finishMedia(font){
 selectMedia(font,k=>{
  if(modalKind!=='arrivalStyle')return;
  if(font){arrivalDraft.fontKey=k;arrivalDraft.font='local'}else arrivalDraft.pic=k;
  finishTab(font?'text':'paint',false)
 })
}
function finishLibrary(){
 return `<div class="myFinish"><div class="row between"><b>${ui('我的方案','My styles')}</b><button class="mini" id="saveFinishLook" onclick="rememberFinish()">${icon('plus',14)}${ui('存为方案','Save a copy')}</button></div>
 ${(pref().arrivalLooks||[]).map(({name,look},i)=>`<div class="row between"><button class="savedFinish" onclick="restoreFinish(${i})"><i style="background:linear-gradient(135deg,${look.second},${look.bg});border-color:${look.accent}"></i><b>${esc(name)}</b></button>${btn('trash',ui('删除方案','Delete style'),`forgetFinish(${i})`,'ib warn',16)}</div>`).join('')}</div>`
}
function rememberFinish(){
 const list=pref().arrivalLooks||[];
 askFirst(ui('存为提醒方案','Save alert style'),field(ui('方案名称','Name'),input('finishName',ui('方案 ','Style ')+(list.length+1),'text','maxlength="20"')),ui('保存方案','Save copy'),()=>{
  const name=val('finishName');
  if(!name){toast(ui('请填写方案名称','Enter a name'));return false}
  if(list.some(x=>x.name===name)){toast(ui('已有同名方案，请换个名字','This name is taken'));return false}
  pref().arrivalLooks=[...list,{name,look:safeArrival(arrivalDraft)}];
  if(!save())return false;
  finishTab('style',false);toast(ui('方案已保存','Style saved'))
 })
}
function restoreFinish(i){
 arrivalDraft=safeArrival(pref().arrivalLooks[i].look);
 finishTab('style');toast(ui('已载入，保存设置后生效','Loaded. Tap Save to apply.'))
}
function forgetFinish(i){
 const item=pref().arrivalLooks[i];
 askFirst(ui('删除方案？','Delete style?'),`<p>${esc(item.name)}</p>`,ui('删除','Delete'),()=>{
  pref().arrivalLooks=pref().arrivalLooks.filter(x=>x!==item);
  if(!save())return false;finishTab('style',false)
 })
}
function finishTab(tab,reset=true,inside=$('inside')){
 arrivalTab=tab;
 if(tab!=='quick')stopSample();
 const root=inside.querySelector('#finishControls'),quick=inside.querySelector('#quickConfig'),a=arrivalDraft;
 for(const b of inside.querySelector('#finishTabs').children){b.classList.toggle('chosen',b.dataset.tab===tab);b.setAttribute('aria-pressed',b.dataset.tab===tab)}
 quick.hidden=tab!=='quick';root.hidden=tab==='quick';
 if(tab==='quick'&&!quick.childElementCount){
  const temp=pref().quickAlert||{full:true};
  quick.innerHTML=`<p class="tip">${ui('仅用于之后启动的临时倒计时。常用计时器沿用各自设置。','Applies to new quick timers. Saved timers keep their own alerts.')}</p>
 <input id="kind" type="hidden" value="down"><input id="name" type="hidden" value="${ui('临时倒计时','Quick timer')}">${alertFields({alert:temp})}`;
  if(inside.isConnected){
   quick.querySelectorAll(choiceSelector).forEach(enhanceChoice);
  }
 }
 const pick=(k,label,values)=>field(label,dropdown('fin_'+k,values.map(([id,z,e])=>[id,ui(z,e)]),a[k],`tweakFinish('${k}',this.value)`));
 const slider=(k,label,low,high,unit='')=>`<label class="finishSlider"><span>${label}<b>${a[k]}${unit}</b></span><input type="range" id="fin_${k}" min="${low}" max="${high}" value="${a[k]}" oninput="this.previousElementSibling.lastElementChild.textContent=this.value+'${unit}';tweakFinish('${k}',+this.value)"></label>`;
 const palette=(k,label)=>colorField('fin_'+k,label,a[k]);
 const edit=(k,label,max,hint)=>field(label,input('fin_'+k,a[k],'text',`maxlength="${max}" placeholder="${hint}" oninput="tweakFinish('${k}',this.value)"`));
 if(tab==='style')root.innerHTML=`<div class="finishThemes">${finishStyles.map(([z,e,layout,mark,,,font,bg,second,fg,accent,radius],i)=>`<button onclick="applyFinishPreset(${i})" aria-pressed="${i===a.preset}" style="--tileFg:${fg};--tileBg:${bg};--tileAccent:${accent};--tileEnd:${second}"><i class="finishSwatch ${layout}">${mark==='none'?'':icon(mark,14)}<em style="font-family:${font==='mono'?'monospace':font==='serif'?'serif':'system-ui'}">12:30</em><b style="border-radius:${radius/4}px"></b></i><span>${ui(z,e)}${i===a.preset?icon('check',15):''}</span></button>`).join('')}</div>
 ${finishLibrary()}
 ${pick('layout',ui('排版','Layout'),finishLayouts)}
 <div class="two finishOptions">${finishControl('mark',ui('图标','Symbol'),finishMarks,'none')}${finishControl('effect',ui('动画','Animation'),finishEffects,'still')}</div>
 <p class="tip">${ui('图标和动画可单独关闭。开启图标后可预览动效。切换样式会替换背景和字体，保留文字与延迟设置。','Turn on the symbol to see its animation. Presets replace the background and font but keep text and snooze settings.')}</p>`;
 if(tab==='paint')root.innerHTML=`${navLine('plus',a.pic?ui('更换背景图片','Change photo'):ui('选择本地图片','Choose photo'),'finishMedia(false)')}
 ${a.pic?`<button class="link" onclick="arrivalDraft.pic='';finishTab('paint',false)">${ui('移除图片','Remove photo')}</button>${slider('shade',ui('图片遮罩','Tint opacity'),0,95,'%')}`:''}
 <div class="two colors">${palette('bg',a.pic?ui('遮罩色','Tint'):ui('底色','Base'))}${!a.pic?palette('second',ui('渐变色','Gradient')):''}${palette('fg',ui('文字','Text'))}${palette('accent',ui('按钮与图标','Accent'))}</div>
 <p class="tip warn" id="contrastFinish"></p>${slider('radius',ui('按钮圆角','Button radius'),4,28,' dp')}
 <p class="tip">${ui('背景和文字会显示在锁屏上，请避免使用隐私内容。','Your lock screen can show this image and text. Avoid private material.')}</p>`;
 if(tab==='text')root.innerHTML=`<div class="two">${pick('font',ui('字体','Font'),[['sans','系统','System'],['serif','衬线','Serif'],['mono','等宽',localized()?'Monospace':'Mono'],...(a.fontKey?[['local','本地字体','Custom']]:[])])}${pick('digits',ui('时间显示','Time'),[['zero','归零','Zero'],['now','当前时间','Clock'],['off','隐藏','Hide']])}</div>
 ${slider('size',ui('标题与时间大小','Title & time'),80,130,'%')}
 ${navLine('plus',a.fontKey?ui('更换本地字体','Replace font'):ui('导入本地字体','Import font'),'finishMedia(true)','TTF / OTF')}
 ${switcher('fin_brand',ui('显示星回名称','Show app name'),a.brand,`tweakFinish('brand',this.checked)`)}
 ${edit('message',ui('提醒文案','Message'),48,ui('留空显示计时状态','Blank for timer status'))}
 ${edit('dismiss',ui('确认按钮文字','Dismiss label'),16,ui('知道了','Dismiss'))}`;
 if(tab==='action')root.innerHTML=`${slider('delay',ui('默认稍后提醒','Default snooze'),1,60,ui(' 分钟',' min'))}
 <div class="finishSteps">${[1,5,10].map(n=>`<button aria-pressed="${a.step===n}" onclick="tweakFinish('step',${n});finishTab('action',false)">± ${n}${ui(' 分钟',' min')}</button>`).join('')}</div>
 <p class="tip">${ui('设置「−」「+」每次调整的分钟数。系统通知的快捷延迟也会使用上方的默认时长。','Choose how many minutes each tap changes. The notification shortcut also uses your default snooze.')}</p>
 ${navLine('reset',ui('恢复默认界面','Reset appearance'),"arrivalDraft=finishPreset(0);finishTab('style')")}`;
 if(tab==='quick')root.innerHTML='';
 if(inside.isConnected){
  root.querySelectorAll(choiceSelector).forEach(enhanceChoice);
  if(tab==='quick')syncAlertForm()
 }
 previewFinish(inside);
 if(reset&&inside.isConnected)inside.scrollTop=0
}
function saveArrival(){
 pref().arrival=safeArrival(arrivalDraft);
 if($('quickConfig').childElementCount)pref().quickAlert=editedOptions();
 for(const c of ['bg','second','fg','accent'])rememberColor(arrivalDraft[c]);
 if(!save())return;
 closeSheet();draw();toast(ui('已保存计时结束界面','Alert screen saved'))
}
