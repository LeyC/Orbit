
const templates=[
 ['松林',{...styleDefault()}],['极简',{bg:'#ffffff',fg:'#1e362f',accent:'#135342',opacity:0,showTitle:false,bold:true,align:'center',size:19}],
 ['杂志',{bg:'#533627',fg:'#fff7ed',accent:'#ffcba2',font:'serif',bold:true,opacity:58,layout:'horizontal',align:'center',border:1,stroke:'#fff2e2'}],
 ['手账',{bg:'#fff6dc',fg:'#463b32',accent:'#994d38',stroke:'#c39b60',border:2,radius:10,tracking:5,opacity:97}],
 ['磨砂',{fill:'gradient',bg:'#e4fbff',second:'#cfd3ff',fg:'#142948',accent:'#154f80',border:1,stroke:'#f0fbff',radius:26,opacity:65,blur:10}],
 ['极夜',{bg:'#000000',fg:'#ffffff',accent:'#d0f6ae',opacity:100,bold:true}]
];
let wKind='plan',wId='',wTab='skin',draft,widgetSize=2;
const dimensions=[[1,1],[2,1],[2,2],[4,2],[4,4]];
const kindLabel=k=>k==='plan'?'今日待办':'我的计日';

function widgetName(key){return pref().widgetNames[key]||''}
function widgetLabels(kind,ids=widgetIds(kind)){
 return [['','默认样式'],...ids.map(id=>{
  const name=widgetName('w'+id);
  return ['w'+id,name?esc(name)+' · #'+id:(N?'桌面':'模拟')+' #'+id]
 })]
}
function nameWidget(key=wId){
 if(!key)return;
 askFirst('命名小组件',`${field('组件名称',input('newLabel',widgetName(key),'text','maxlength="20" placeholder="例如，工作桌面"'))}<p>名称将显示在组件列表和开启标题的桌面组件上。清空后恢复默认名称。</p>`,'保存',()=>{
  const label=val('newLabel');
  if(label)pref().widgetNames[key]=label;else delete pref().widgetNames[key];
  if(!save())return;
  if(modalKind==='widget'){
   $('instance').innerHTML=options(widgetLabels(wKind),wId);sample()
  }else if(modalKind==='widgetMenu')widgetMenu();
  if(!N&&window.refreshPreview)window.refreshPreview();
 })
}
function placed(k,ids){
 return ids.map(id=>`<div class="line namedWidget"><button onclick="widgetForm('${k}','w${id}')">${esc(widgetName('w'+id)||kindLabel(k))}<small>#${id}</small></button><b></b><button class="link" onclick="nameWidget('w${id}')">${icon('edit',15)}命名</button></div>`).join('')
}
function widgetMenu(){
 pageTurns.sample=0;
 const ids={plan:widgetIds('plan'),days:widgetIds('days')};
 showSheet('widgetMenu','桌面小组件',`<p class="tip">先配置默认样式，再添加到桌面。已放置的小组件可以单独设置。</p>
 ${['plan','days'].map(k=>`<button class="widgetCard" data-kind="${k}" onclick="widgetForm('${k}')">${widgetHTML(k,pref().widgets[k],3)}<b>${kindLabel(k)}　${icon('right',15)}</b></button>${placed(k,ids[k])}`).join('')}`);
 // The picker owns the snapshot. Closing or replacing it drops the cache.
 $('inside').widgetPicker={ids,day:today(),rev};
}
function widgetIds(k){
 return N?JSON.parse(N.widgetIds(k)):(k==='plan'?[101,102]:[201,202]);
}
function widgetStyle(k,id){
 const a=pref().instances[id];return copy(id&&a&&a.kind===k?a:pref().widgets[k]);
}
function widgetList(k,s,editing=false){
 const day=today(),a=k==='plan'?onDay(day):db.dates.slice();
 if(editing&&k==='plan'){
  const included=new Set(a);
  for(const x of db.tasks)if(!included.has(x))a.push(x);
 }
 const order=s.order||[];
 if(order.length){
  const ranks=new Map();
  order.forEach((id,i)=>{if(!ranks.has(id))ranks.set(id,i)});
  const rank=x=>ranks.has(x.id)?ranks.get(x.id):order.length;
  a.sort((x,y)=>rank(x)-rank(y));
 }
 if(editing)return a;
 const omitted=new Set(s.omit||[]);
 return a.filter(x=>{
  if(omitted.has(x.id))return false;
  if(s.hideDone&&k==='plan'&&complete(x,day))return false;
  const f=s.filter||'all';if(f==='all')return true;
  if(f==='timed'||f==='loose')return (f==='timed')===!!x.start;
  if(f.startsWith('c'))return 'c'+x.color===f;
  return f===x.mode;
 });
}
let pageTurns={plan:0,days:0,sample:0};
function pageTurn(which){
 pageTurns[which]++;
 if(which==='sample')sample();else if(window.refreshPreview)window.refreshPreview()
}
function widgetHTML(k,s,dim=3,interactive=false,instance=''){
 const custom=widgetName(instance);
 const [w,h]=dimensions[dim],small=w===1,header=s.showTitle&&w>2&&h>1,plan=k==='plan';
 const day=today();
 let arr=widgetList(k,s);
 let example=false;
 if(!arr.length&&!interactive){example=true;arr=(plan?[['晨间阅读','08:00'],['散步','18:30']]:[['旅行','还有 12 天'],['阅读','已过 23 天']]).map(([name,txt])=>({name,txt}))}
 const tile=w<4||s.layout!=='list'||s.align!=='left';
 const cols=s.layout==='grid'?Math.min(2,w):s.layout==='horizontal'?Math.min(3,w):1;
 const lines=s.layout==='horizontal'?1:Math.max(1,Math.floor((h*74-(header?36:0))/(tile?Math.max(52,s.size*2+18):Math.max(35,s.size+14))));
 const cap=cols*lines;
 const which=interactive?k:'sample',pages=Math.max(1,Math.ceil(arr.length/cap)),pos=pageTurns[which]%pages;
 // Format only the cells on the visible page, especially for annual dates.
 const shown=arr.slice(pos*cap,pos*cap+cap);
 const cells=example?shown:shown.map(x=>{
  const d=plan&&complete(x,day),[word,n]=plan?['',0]:dayText(x,day);
  return {id:x.id,name:(plan?(d?'✓  ':'○  '):'')+x.name,txt:plan?x.start:word+(n?' '+n+' 天':''),done:d}
 });
 const pageBtn=pages>1?`<span style="color:${s.accent}" class="pageTurn" onclick="event.stopPropagation();pageTurn('${which}')">${pos+1} / ${pages} ›</span>`:`<span style="color:${s.accent}">↗</span>`;
 const type=s.font==='custom'?useFont(s.fontKey):s.font==='sans'?'system-ui':s.font;
 const tint=s.bg+alphaHex(s.opacity),color=s.fill==='gradient'?`linear-gradient(135deg,${tint},${s.second+alphaHex(s.opacity)})`:tint;
 const pic=s.pic&&getPicture(s.pic);
 return `<div class="widgetBox" style="width:${w*25}%;height:${h*74}px;color:${s.fg};font-size:${s.size}px;font-family:${type};font-weight:${s.bold?700:400};letter-spacing:${s.tracking/100}em;border-radius:${s.radius}px;box-shadow:inset 0 0 0 ${s.border}px ${s.stroke}">
 ${pic?`<div class="wallPhoto" style="background-image:url(${pic});background-position:${s.panX}% ${s.panY}%;filter:brightness(${s.light}%) blur(${s.blur}px);transform:scale(${s.zoom/100});transform-origin:${s.panX}% ${s.panY}%"></div>`:''}
 <div class="wallPhoto" style="background:${color}"></div>
 ${header?`<div class="row between widgetCaption"><b>${esc(custom||kindLabel(k))}　${custom.length>=6?'':example?'示例':short(day)}</b>${pageBtn}</div>`:''}
 <div class="widgetGrid" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${lines},minmax(0,1fr));text-align:${s.align}">
 ${cells.map(x=>`<div class="widgetCell ${tile?'stacked':''}" ${interactive&&plan?`onclick="toggle('${x.id}',today())"`:''}><span style="${x.done?'text-decoration:line-through;opacity:.6':''}">${esc(x.name)}</span><span style="color:${s.accent}">${esc(x.txt)}</span></div>`).join('')||`<span>${plan?'暂无待办':'添加计日'}</span>`}</div></div>`;
}
const widgetTabs=[['skin','样式'],['picture','背景'],['type','文字'],['items','内容']];
let widgetOffsets={};
function widgetForm(k,id=''){
 const inEditor=modalKind==='widget';
 const menu=modalKind==='widgetMenu'?$('inside'):null;
 const picker=menu&&menu.widgetPicker;
 const ids=picker?picker.ids[k]:widgetIds(k);
 const preview=!id&&picker&&picker.rev===rev&&picker.day===today()?
  menu.querySelector(`.widgetCard[data-kind="${k}"] .widgetBox`):null;
 if(!N&&window.changeExample&&$('desktop'+k))changeExample(k,id);
 pageTurns.sample=0;wKind=k;wId=id;draft=widgetStyle(k,id);widgetOffsets={};
 if(!inEditor){wTab='skin';widgetSize=3}
 showSheet('widget',kindLabel(wKind),`<div class="sampleHead">
 <div class="toolpicker ${wId?'named':''}">${dropdown('instance',widgetLabels(wKind,ids),wId,`widgetForm(wKind,this.value)`)}
 ${wId?btn('edit','命名小组件','nameWidget()','ib light',17):''}${dropdown('dim',dimensions.map(([w,h],i)=>[i,w+' × '+h]),widgetSize,`widgetSize=+this.value;sample()`)}</div>
 <div id="sample"></div>
 <div class="segments wide" role="tablist" aria-label="小组件外观" onkeydown="widgetKey(event)">${widgetTabs.map(([key,n])=>`<button type="button" role="tab" id="tab-${key}" aria-controls="widgetControls" aria-selected="${wTab===key}" tabindex="${wTab===key?0:-1}" data-tab="${key}" onclick="selectWidgetTab('${key}')" class="${wTab===key?'chosen':''}">${n}</button>`).join('')}</div></div>
 <div class="tabbody" id="widgetControls" role="tabpanel" aria-labelledby="tab-${wTab}"><div class="panelMask"><div class="panelContent">${widgetPanel()}</div></div></div>`,`${wId?`<button class="secondary" onclick="useDefault()">跟随默认</button>`:`<button class="secondary" onclick="pinWidget()">${icon('plus',17)}添加到桌面</button>`}<button class="primary" onclick="commitWidget();closeSheet()">完成</button>`,inside=>{
  const target=inside.querySelector('#sample');
  if(preview)target.appendChild(preview);
  else target.innerHTML=widgetHTML(wKind,draft,widgetSize,false,wId);
 });
}
// A tab change updates only the controls. The preview and its image stay mounted.
function selectWidgetTab(next){
 if(modalKind!=='widget'||wTab===next)return;
 widgetOffsets[wTab]=$('widgetControls').scrollTop;
 const dir=Math.sign(widgetTabs.findIndex(([k])=>k===next)-widgetTabs.findIndex(([k])=>k===wTab));
 wTab=next;
 for(const b of modal.querySelectorAll('[role=tab]')){
  const picked=b.dataset.tab===next;
  b.classList.toggle('chosen',picked);b.setAttribute('aria-selected',String(picked));b.tabIndex=picked?0:-1;
 }
 refreshWidgetPanel(widgetOffsets[next]||0);
 arrive($('widgetControls').querySelector('.panelContent'),dir*10,0,150);
}
function widgetKey(e){
 const i=widgetTabs.findIndex(([k])=>k===wTab),n=widgetTabs.length;
 const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
 if(!Number.isInteger(next))return;
 e.preventDefault();selectWidgetTab(widgetTabs[next][0]);$('tab-'+wTab).focus();
}
function refreshWidgetPanel(top){
 const panel=$('widgetControls');if(!panel)return;
 const y=top==null?panel.scrollTop:top;
 panel.setAttribute('aria-labelledby','tab-'+wTab);
 panel.querySelector('.panelContent').innerHTML=widgetPanel();panel.scrollTop=y;
}
function saveWidgetPanel(){
 if(!commitWidget())return;
 sample();refreshWidgetPanel();
}
function sample(){if($('sample'))$('sample').innerHTML=widgetHTML(wKind,draft,widgetSize,false,wId)}
function commitWidget(){
 if(wId)pref().instances[wId]={...copy(draft),kind:wKind};
 else pref().widgets[wKind]=copy(draft);
 return save();
}
function liveStyle(k,v,commit=true){draft[k]=v;sample();if(commit)commitWidget()}
function useDefault(){
 delete pref().instances[wId];if(!save())return;
 draft=widgetStyle(wKind,wId);pageTurns.sample=0;
 sample();refreshWidgetPanel();toast('已恢复跟随默认样式')
}
function pinWidget(){commitWidget();if(N)N.pin(wKind);else toast('电脑端可切换模拟组件，安装版可添加到桌面')}
function template(i){
 const s=draft;
 draft={...styleDefault(),...templates[i][1],pic:s.pic||'',filter:s.filter,order:s.order,omit:s.omit,hideDone:s.hideDone};
 saveWidgetPanel()
}
function slider(k,label,min,max,unit='',step=1){
 return rangeInput(k,label,draft[k],min,max,step,unit,`liveStyle('${k}',+this.value,false)`);
}
function wc(k,n){return field(n,input(k,draft[k],'color',`oninput="liveStyle('${k}',this.value,false)"`))}
function ws(k,n,choices){return field(n,dropdown(k,choices,draft[k],`liveStyle('${k}',this.value)`))}
document.addEventListener('change',e=>{if(modalKind==='widget'&&['color','range'].includes(e.target.type))commitWidget()});
function widgetPanel(){
 let s=draft,k=wKind;
 if(wTab==='skin')return `<p class="tip">即时保存。尺寸仅用于预览，实际大小请在桌面长按组件拖动调整。</p>
 <div class="presets">${templates.map(([n,o],i)=>`<button onclick="template(${i})"><i style="background:${o.bg};color:${o.fg}">Aa</i>${n}</button>`).join('')}</div>
 <div class="two">${ws('layout','排版',[['list','纵向列表'],['grid','双列网格'],['horizontal','横向']])}${ws('align','文字对齐',[['left','左对齐'],['center','居中'],['right','右对齐']])}</div>
 ${switcher('showTitle','显示标题',s.showTitle,`liveStyle('showTitle',this.checked)`)}
 ${slider('radius','圆角',0,40)}${slider('border','边框粗细',0,7)}
 <div class="colors">${wc('stroke','边框颜色')}</div>`;
 if(wTab==='picture')return `${ws('fill','底色',[['solid','纯色'],['gradient','渐变']])}<div class="two colors">${wc('bg','底色')}${wc('second','渐变终点')}</div>${slider('opacity','底色不透明度',0,100,'%')}
 <div class="row chooseImage"><button class="link" onclick="widgetPic()">${icon('photo')}${s.pic?'更换背景图片':'选择背景图片'}</button>${s.pic?`<button class="link warn" onclick="draft.pic='';draft.photo=false;saveWidgetPanel()">移除图片</button>`:''}</div>
 ${s.pic?slider('zoom','图片缩放',100,300,'%')+slider('panX','水平裁剪',0,100,'%')+slider('panY','垂直裁剪',0,100,'%')+slider('blur','图片模糊',0,20)+slider('light','明暗',20,160,'%'):''}`;
 if(wTab==='type')return `<div class="two colors">${wc('fg','文字颜色')}${wc('accent','强调色')}</div>
 ${ws('font','字体',[['sans','系统默认'],['serif','衬线体'],['monospace','等宽体'],...(s.fontKey?[['custom','本地字体']]:[])])}
 <button class="link" onclick="widgetFont()">${icon('edit',17)}导入本地字体</button>${slider('size','字号',11,26)}${slider('tracking','字间距',-3,18)}${switcher('bold','粗体',s.bold,`liveStyle('bold',this.checked)`)}`;
 const items=widgetList(k,s,true),omitted=new Set(s.omit);
 return `${ws('filter','筛选',[['all','全部'],...(k==='plan'?[['timed','仅定时日程'],['loose','仅未定时待办']]:[['up','仅正计日'],['down','仅倒计日']]),...['绿','橙','紫','粉','蓝','黄'].map((t,i)=>['c'+i,t+'色标签'])])}
 ${k==='plan'?switcher('hideDone','隐藏已完成',s.hideDone,"liveStyle('hideDone',this.checked)"):''}
 <div class="line"><b>项目顺序与显示</b><button class="link" onclick="draft.order=[];draft.omit=[];draft.filter='all';saveWidgetPanel()">还原</button></div>
 ${k==='plan'?'<p class="tip">可预选其他日期的安排，组件只显示当天项目。</p>':''}
 ${items.map((x,i)=>`<div class="line"><b>${esc(x.name)}</b>${arrows(i,items.length,'shiftWidget')}${switcher('item'+i,'',!omitted.has(x.id),`widgetToggle('${x.id}',this.checked)`)}</div>`).join('')||'<p class="tip">暂无项目</p>'}`;
}

function widgetPic(){
 const current=draft;
 selectMedia(false,k=>{
  if(current!==draft||modalKind!=='widget')return;
  draft.pic=k;draft.photo=true;draft.opacity=Math.min(45,draft.opacity);saveWidgetPanel()
 })
}
function widgetFont(){
 const current=draft;
 selectMedia(true,k=>{
  if(current!==draft||modalKind!=='widget')return;
  draft.font='custom';draft.fontKey=k;saveWidgetPanel()
 })
}
function widgetToggle(id,on){liveStyle('omit',on?draft.omit.filter(i=>i!==id):[...draft.omit,id])}
function shiftWidget(i,direction){
 const list=widgetList(wKind,draft,true).map(x=>x.id);move(list,i,direction);
 draft.order=list;saveWidgetPanel();
}
