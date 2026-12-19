'use strict';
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
 for(const [key,values] of Object.entries({layout:['halo','poster','panel'],mark:['star','bell','none'],effect:['wave','breath','still'],digits:['zero','now','off'],font:['sans','serif','mono','local']}))o[key]=choice(a[key],values,o[key]);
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
 const text=`<div class="arrivalCopy">${title}<span>${esc(a.message||detail)}</span></div>`;
 return `${a.mark==='none'?'':`<div class="arrivalOrb">${icon(a.mark,36)}</div>`}${a.brand?`<span class="arrivalBrand">${brand}</span>`:''}${a.layout==='poster'?clockMarkup(a)+text:text+clockMarkup(a)}`
}
function previewFinish(inside=$('inside')){
 const box=inside?.querySelector('#finishDemo');if(!box)return;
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
  box.innerHTML=`<div class="finishSample">${finishHeading(a,`<strong>${ui('专注阅读','Reading')}</strong>`,endLabel('down'),ui('星回','Xinghui'))}</div><div class="sampleActions"><b>${ui(a.delay+' 分钟后提醒我','Snooze '+a.delay+' min')}</b><span>${esc(a.dismiss||ui('知道了','Dismiss'))}</span></div>`;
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
function tweakFinish(k,v){arrivalDraft[k]=v;previewFinish()}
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
 <div class="two">${pick('layout',ui('排版','Layout'),[['halo','居中','Centered'],['poster','海报','Poster'],['panel','卡片','Card']])}${pick('mark',ui('图标','Symbol'),[['bell','铃铛','Bell'],['star','星星','Star'],['none','隐藏','Hide']])}</div>
 ${pick('effect',ui('动画','Animation'),[['wave','水波','Ripple'],['breath','呼吸','Breathe'],['still','静止','Still']])}
 <p class="tip">${ui('应用于所有计时器的全屏提醒。切换样式会替换背景和字体，保留文字与延迟设置。','Applies to all full-screen alerts. Presets replace the background and font but keep text and snooze settings.')}</p>`;
 if(tab==='paint')root.innerHTML=`${navLine('plus',a.pic?ui('更换背景图片','Change photo'):ui('选择本地图片','Choose photo'),'finishMedia(false)')}
 ${a.pic?`<button class="link" onclick="arrivalDraft.pic='';finishTab('paint',false)">${ui('移除图片','Remove photo')}</button>${slider('shade',ui('图片遮罩','Tint opacity'),0,95,'%')}`:''}
 <div class="two colors">${palette('bg',a.pic?ui('遮罩色','Tint'):ui('底色','Base'))}${!a.pic?palette('second',ui('渐变色','Gradient')):''}${palette('fg',ui('文字','Text'))}${palette('accent',ui('按钮与图标','Accent'))}</div>
 <p class="tip warn" id="contrastFinish"></p>${slider('radius',ui('按钮圆角','Button radius'),4,28,' dp')}
 <p class="tip">${ui('背景和文字会显示在锁屏上，请避免使用隐私内容。','Your lock screen can show this image and text. Avoid private material.')}</p>`;
 if(tab==='text')root.innerHTML=`<div class="two">${pick('font',ui('字体','Font'),[['sans','系统','System'],['serif','衬线','Serif'],['mono','等宽','Mono'],...(a.fontKey?[['local','本地字体','Custom']]:[])])}${pick('digits',ui('时间显示','Time'),[['zero','归零','Zero'],['now','当前时间','Clock'],['off','隐藏','Hide']])}</div>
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
