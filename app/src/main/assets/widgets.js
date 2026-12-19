
const templates=labels(()=>[
 [ui('霁蓝时序','Blue hour'),startStyle('plan')],
 [ui('透明浮字','Air'),{skin:'air',bg:'#26344b',fg:'#ffffff',accent:'#fcf5c2',opacity:0,showTitle:false,bold:true,align:'center',size:18,layout:'horizontal'}],
 [ui('星轨','Orbit'),{skin:'orbit',fill:'gradient',bg:'#111935',second:'#363d76',fg:'#f4f4ff',accent:'#ffe0a2',opacity:100,radius:24,layout:'grid',align:'center',bold:true,size:15}],
 [ui('纸上手账','Notebook'),{skin:'paper',bg:'#fff7e4',fg:'#4c3a30',accent:'#a14028',font:'serif',tracking:3,radius:10,opacity:100,size:15}],
 [ui('远行票根','Boarding pass'),{skin:'ticket',bg:'#ffead3',fg:'#642a14',accent:'#ab3d16',opacity:100,radius:16,font:'monospace',layout:'single',size:17,bold:true}],
 [ui('紫藤清单','Lilac'),{skin:'capsule',bg:'#ede6ff',fg:'#322550',accent:'#6742bb',radius:24,opacity:98,size:15,fill:'gradient',second:'#e4edff'}],
 [ui('山间日出','Sunrise'),startStyle('days')],
 [ui('夜间看板','Terminal'),{skin:'matrix',bg:'#101b1e',fg:'#e0f9f4',accent:'#a1f6b8',opacity:100,radius:14,font:'monospace',size:14}]
]);
const artKinds=['plain','timeline','air','orbit','paper','ticket','capsule','hill','matrix'];
function gallery(k,s){
 return `<div class="presets designs">${templates.map(([name,o],i)=>`<button onclick="template(${i})" aria-pressed="${s.skin===o.skin}"><div class="designMini">${widgetHTML(k,{...styleDefault(),...o},3,false,'',true)}</div><em>${name}${s.skin===o.skin?icon('check',15):''}</em></button>`).join('')}</div>`
}
let wKind='plan',wId='',wTab='skin',draft,widgetSize=2;
const dimensions=[[1,1],[2,1],[2,2],[4,2],[4,4]];
const kindLabel=k=>k==='plan'?ui('今日待办',"Tasks today"):ui('我的计日',"My dates");

function widgetName(key){return pref().widgetNames[key]||''}
function widgetLabels(kind,ids=widgetIds(kind)){
 return [['',ui('默认样式',"Default style")],...ids.map(id=>{
  const name=widgetName('w'+id);
  return ['w'+id,name?esc(name)+' · #'+id:(N?ui('桌面',"Widget"):ui('模拟',"Demo"))+' #'+id]
 })]
}
function nameWidget(key=wId){
 if(!key)return;
 askFirst(ui('命名小组件',"Rename widget"),`${field(ui('组件名称',"Widget name"),input('newLabel',widgetName(key),'text',ui('maxlength="20" placeholder="例如，工作桌面"',"maxlength=\"20\" placeholder=\"e.g. Work\"")))}<p>${ui("名称将显示在组件列表和开启标题的桌面组件上。清空后恢复默认名称。","This name appears in the widget list and in the header when shown. Leave empty to reset.")}</p>`,ui('保存',"Save"),()=>{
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
 return ids.map(id=>`<div class="line namedWidget"><button onclick="widgetForm('${k}','w${id}')">${esc(widgetName('w'+id)||kindLabel(k))}<small>#${id}</small></button><b></b><button class="link" onclick="nameWidget('w${id}')">${icon('edit',15)}${ui("命名","Rename")}</button></div>`).join('')
}
function widgetMenu(){
 pageTurns.sample=0;
 const ids={plan:widgetIds('plan'),days:widgetIds('days')};
 showSheet('widgetMenu',ui('桌面小组件',"Home screen widgets"),`<p class="tip">${ui("先配置默认样式，再添加到桌面。已放置的小组件可以单独设置。","Customize a default style or choose an existing widget below to style it separately.")}</p>
 ${['plan','days'].map(k=>`<button class="widgetCard" data-kind="${k}" onclick="widgetForm('${k}')">${widgetHTML(k,pref().widgets[k],3,false,'',false,true)}<b>${kindLabel(k)}　${icon('right',15)}</b></button>${placed(k,ids[k])}`).join('')}`);
 // The picker owns the snapshot. Closing or replacing it drops the cache.
 $('inside').widgetPicker={ids,day:today(),rev};
 finishWidgetMedia($('inside'));
}
function widgetIds(k){
 return N?JSON.parse(N.widgetIds(k)):(k==='plan'?[101,102]:[201,202]);
}
function widgetStyle(k,id){
 const a=pref().instances[id];return {...styleDefault(),...copy(id&&a&&a.kind===k?a:pref().widgets[k])};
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
// The menu preview can move into the editor mid-animation. Re-check the node
// there, and fill its media in place without rebuilding the widget or its rows.
function finishWidgetMedia(scope){
 for(const box of scope.querySelectorAll('[data-late-photo],[data-late-font]')){
  afterSheetMotion(box,()=>{
   const {latePhoto,lateFont}=box.dataset;
   if(latePhoto){
    const pic=getPicture(latePhoto);
    if(pic)box.style.backgroundImage=`url("${pic}")`;
    delete box.dataset.latePhoto
   }
   if(lateFont){
    box.style.fontFamily=useFont(lateFont);
    delete box.dataset.lateFont
   }
  })
 }
}
function widgetHTML(k,s,dim=3,interactive=false,instance='',mini=false,opening=false){
 const custom=widgetName(instance),day=today(),plan=k==='plan';
 const [w,h]=dimensions[dim],small=w===1,header=s.showTitle&&w>2&&h>1;
 const single=s.layout==='single',skin=s.skin||'plain';
 let arr=mini?[]:widgetList(k,s),example=false;
 if(!arr.length&&!interactive){
  example=true;
  arr=(plan?[[ui('晨间阅读','Reading'),'08:00'],[ui('周会','Check-in'),'10:30'],[ui('散步','Walk'),'18:30'],[ui('读书','Study'),'19:00']]:[[ui('去海边','Beach trip'),ui('还有 12 天','In 12 days')],[ui('开始阅读','Reading'),ui('已过 23 天','23 days ago')],[ui('生日','Birthday'),ui('还有 56 天','In 56 days')],[ui('旅行','Trip'),ui('还有 72 天','In 72 days')]]).map(([name,txt])=>({name,txt}))
 }
 const tile=w<4||s.layout!=='list'||s.align!=='left';
 const cols=s.layout==='grid'?Math.min(2,w):s.layout==='horizontal'?Math.min(3,w):1;
 const lines=single||s.layout==='horizontal'?1:Math.max(1,Math.floor((h*74-(header?36:0))/(tile?Math.max(52,s.size*2+18):skin==='matrix'?Math.max(26,s.size+10):Math.max(35,s.size+14))));
 const cap=cols*lines;
 const which=interactive?k:'sample',pages=Math.max(1,Math.ceil(arr.length/cap)),pos=mini?0:pageTurns[which]%pages;
 const shown=arr.slice(pos*cap,pos*cap+cap);
 const cells=example?shown:shown.map(x=>{
  const d=plan&&complete(x,day),[word,n]=plan?['',0]:dayText(x,day);
  return {id:x.id,name:x.name,txt:plan?x.start:word+(n?' '+n+' '+dayUnit(n,word):''),done:d}
 });
 const pageBtn=pages>1?`<span class="pageTurn" style="color:${s.accent}" onclick="event.stopPropagation();pageTurn('${which}')">${pos+1} / ${pages} ›</span>`:`<span style="color:${s.accent}">↗</span>`;
 const defer=opening&&N&&canMove();
 const fontLate=defer&&s.font==='custom'&&s.fontKey&&!$('face'+s.fontKey);
 const photoLate=defer&&s.pic&&!mediaCache.has(s.pic);
 const type=fontLate?'system-ui':s.font==='custom'?useFont(s.fontKey):s.font==='sans'?'system-ui':s.font;
 const tint=s.bg+alphaHex(s.opacity),color=s.fill==='gradient'?`linear-gradient(135deg,${tint},${s.second+alphaHex(s.opacity)})`:tint;
 const pic=s.pic&&!photoLate&&getPicture(s.pic);
 const cell=(x,index)=>{
  const hero=single&&!small,stub=hero&&skin==='ticket'&&w===4;
  let value=x.txt||(plan&&hero?ui('待办','Task'):'');
  const num=hero?value.match(plan?/\d\d:\d\d/:/\d+/):null;
  const tag=num?`<small>${esc(value.slice(0,num.index).trim())}</small><strong>${num[0]}</strong><small>${esc(value.slice(num.index+num[0].length).trim())}</small>`:esc(value);
  const prefix=plan?(x.done?'✓  ':'○  '):'';
  const label=skin==='matrix'&&!tile?`<i>${pad(pos*cap+index+1)}</i>`:'';
  return `<div class="widgetCell ${tile?'stacked':''} ${hero?'heroCell':''} ${stub?'stub':''} ${x.done?'isDone':''}" ${interactive&&plan?`onclick="toggle('${x.id}',today())"`:''}>
  ${label}<span class="cellName">${esc(prefix+x.name)}</span><span class="cellValue">${tag}</span></div>`
 };
 return `<div ${fontLate?`data-late-font="${esc(s.fontKey)}"`:''} class="widgetBox skin-${skin} ${small?'tiny':''} ${header?'hasTitle':''} ${h===1?'shallow':''}" style="width:${w*25}%;height:${h*74}px;color:${s.fg};--wc:${s.accent};--wg:${s.fg};--wash:${s.accent}18;--mute:${s.accent}44;font-size:${s.size}px;font-family:${type};font-weight:${s.bold?700:400};letter-spacing:${s.tracking/100}em;border-radius:${s.radius}px;box-shadow:inset 0 0 0 ${s.border}px ${s.stroke}">
 ${pic||photoLate?`<div class="wallPhoto" ${photoLate?`data-late-photo="${esc(s.pic)}"`:''} style="background-image:${pic?`url(${pic})`:'none'};background-position:${s.panX}% ${s.panY}%;filter:brightness(${s.light}%) blur(${s.blur}px);transform:scale(${s.zoom/100});transform-origin:${s.panX}% ${s.panY}%"></div>`:''}
 <div class="wallPhoto" style="background:${color}"></div>
 <div class="ornament"><i></i></div>
 ${header?`<div class="row between widgetCaption"><b>${esc(custom||kindLabel(k))}　${custom.length>=6?'':example&&!mini?ui('示例','Sample'):short(day)}</b>${pageBtn}</div>`:pages>1?`<span class="edgeTurn" onclick="event.stopPropagation();pageTurn('${which}')">›</span>`:''}
 <div class="widgetGrid" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${lines},minmax(0,1fr));text-align:${s.align}">
 ${cells.map(cell).join('')||`<span class="wEmpty">${plan?ui('暂无待办','No tasks'):ui('添加计日','Add date')}</span>`}</div></div>`
}
const widgetTabs=labels(()=>([['skin',ui('样式',"Style")],['picture',ui('背景',"Image")],['type',ui('文字',"Text")],['items',ui('内容',"Items")]]));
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
 ${wId?btn('edit',ui('命名小组件',"Rename widget"),'nameWidget()','ib light',17):''}${dropdown('dim',dimensions.map(([w,h],i)=>[i,w+' × '+h]),widgetSize,`widgetSize=+this.value;sample()`)}</div>
 <div id="sample"></div>
 <div class="segments wide" role="tablist" aria-label="${ui("小组件外观","Widget appearance")}" onkeydown="widgetKey(event)">${widgetTabs.map(([key,n])=>`<button type="button" role="tab" id="tab-${key}" aria-controls="widgetControls" aria-selected="${wTab===key}" tabindex="${wTab===key?0:-1}" data-tab="${key}" onclick="selectWidgetTab('${key}')" class="${wTab===key?'chosen':''}">${n}</button>`).join('')}</div></div>
 <div class="tabbody" id="widgetControls" role="tabpanel" aria-labelledby="tab-${wTab}"><div class="panelMask"><div class="panelContent">${widgetPanel()}</div></div></div>`,`${wId?`<button class="secondary" onclick="useDefault()">${ui("跟随默认","Use default")}</button>`:`<button class="secondary" onclick="pinWidget()">${icon('plus',17)}${ui("添加到桌面","Add widget")}</button>`}<button class="primary" onclick="if(commitWidget())closeSheet()">${ui("完成","Done")}</button>`,inside=>{
  const target=inside.querySelector('#sample');
  if(preview)target.appendChild(preview);
  else target.innerHTML=widgetHTML(wKind,draft,widgetSize,false,wId,false,!inEditor);
 });
 finishWidgetMedia($('sample'));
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
 sample();refreshWidgetPanel();toast(ui('已恢复跟随默认样式',"Default style restored"))
}
function pinWidget(){if(!commitWidget())return;if(N)N.pin(wKind);else toast(ui('电脑端可切换模拟组件，安装版可添加到桌面',"Use the Android app to add a widget"))}
function template(i){
 const s=draft;pageTurns.sample=0;
 draft={...styleDefault(),...templates[i][1],pic:s.pic||'',filter:s.filter,order:s.order,omit:s.omit,hideDone:s.hideDone};
 if(s.pic){draft.opacity=Math.min(55,draft.opacity,s.opacity);for(const f of ['zoom','panX','panY','light','blur'])draft[f]=s[f]}
 if(s.fontKey)draft.fontKey=s.fontKey;
 saveWidgetPanel()
}
function slider(k,label,min,max,unit='',step=1){
 return rangeInput(k,label,draft[k],min,max,step,unit,`liveStyle('${k}',+this.value,false)`);
}
function wc(k,n){return colorField(k,n,draft[k])}
function ws(k,n,choices){return field(n,dropdown(k,choices,draft[k],`liveStyle('${k}',this.value)`))}
document.addEventListener('change',e=>{if(modalKind==='widget'&&e.target.type==='range'&&e.target.closest('#widgetControls'))commitWidget()});
function widgetPanel(){
 let s=draft,k=wKind;
 if(wTab==='skin')return `<p class="tip">${ui("点选样式即保存。长按桌面小组件可调整大小。","Styles save on tap. Hold a widget on the home screen to resize it.")}</p>
 ${gallery(k,s)}
 <div class="two">${ws('layout',ui('排版',"Layout"),[['list',ui('纵向列表',"List")],['grid',ui('双列网格',"Grid")],['horizontal',ui('横向',"Horizontal")],['single',ui('单项大字','Spotlight')]])}${ws('align',ui('文字对齐',"Text alignment"),[['left',ui('左对齐',"Left")],['center',ui('居中',"Center")],['right',ui('右对齐',"Right")]])}</div>
 ${switcher('showTitle',ui('显示标题',"Show title"),s.showTitle,`liveStyle('showTitle',this.checked)`)}
 ${slider('radius',ui('圆角',"Corners"),0,40)}${slider('border',ui('边框粗细',"Border width"),0,7)}
 <div class="colors">${wc('stroke',ui('边框颜色',"Border color"))}</div>`;
 if(wTab==='picture')return `${ws('fill',ui('底色',"Background"),[['solid',ui('纯色',"Solid")],['gradient',ui('渐变',"Gradient")]])}<div class="two colors">${wc('bg',ui('底色',"Background"))}${wc('second',ui('渐变终点',"End color"))}</div>${slider('opacity',ui('底色不透明度',"Opacity"),0,100,'%')}
 <div class="row chooseImage"><button class="link" onclick="widgetPic()">${icon('photo')}${s.pic?ui('更换背景图片',"Change image"):ui('选择背景图片',"Choose image")}</button>${s.pic?`<button class="link warn" onclick="draft.pic='';draft.photo=false;saveWidgetPanel()">${ui("移除图片","Remove image")}</button>`:''}</div>
 ${s.pic?slider('zoom',ui('图片缩放',"Zoom"),100,300,'%')+slider('panX',ui('水平裁剪',"Horizontal position"),0,100,'%')+slider('panY',ui('垂直裁剪',"Vertical position"),0,100,'%')+slider('blur',ui('图片模糊',"Blur"),0,20)+slider('light',ui('明暗',"Brightness"),20,160,'%'):''}`;
 if(wTab==='type')return `<div class="two colors">${wc('fg',ui('文字颜色',"Text color"))}${wc('accent',ui('强调色',"Accent"))}</div>
 ${ws('font',ui('字体',"Font"),[['sans',ui('系统默认',"System")],['serif',ui('衬线体',"Serif")],['monospace',ui('等宽体',"Monospace")],...(s.fontKey?[['custom',ui('本地字体',"Local font")]]:[])])}
 <button class="link" onclick="widgetFont()">${icon('edit',17)}${ui("导入本地字体","Import font")}</button>${slider('size',ui('字号',"Size"),11,26)}${slider('tracking',ui('字间距',"Letter spacing"),-3,18)}${switcher('bold',ui('粗体',"Bold"),s.bold,`liveStyle('bold',this.checked)`)}`;
 const items=widgetList(k,s,true),omitted=new Set(s.omit);
 return `${ws('filter',ui('筛选',"Filter"),[['all',ui('全部',"All")],...(k==='plan'?[['timed',ui('仅定时日程',"Scheduled only")],['loose',ui('仅未定时待办',"Untimed only")]]:[['up',ui('仅正计日',"Counting up")],['down',ui('仅倒计日',"Counting down")]]),...[ui('绿',"Green"),ui('橙',"Orange"),ui('紫',"Purple"),ui('粉',"Pink"),ui('蓝',"Blue"),ui('黄',"Yellow")].map((t,i)=>['c'+i,t+ui('色标签'," label")])])}
 ${k==='plan'?switcher('hideDone',ui('隐藏已完成',"Hide completed"),s.hideDone,"liveStyle('hideDone',this.checked)"):''}
 <div class="line"><b>${ui("项目顺序与显示","Item order & visibility")}</b><button class="link" onclick="draft.order=[];draft.omit=[];draft.filter='all';saveWidgetPanel()">${ui("还原","Reset")}</button></div>
 ${k==='plan'?ui('<p class="tip">可预选其他日期的安排，组件只显示当天项目。</p>',"<p class=\"tip\">You can select future tasks here. The widget only shows tasks for today.</p>"):''}
 ${items.map((x,i)=>`<div class="line"><b>${esc(x.name)}</b>${arrows(i,items.length,'shiftWidget')}${switcher('item'+i,'',!omitted.has(x.id),`widgetToggle('${x.id}',this.checked)`)}</div>`).join('')||ui('<p class="tip">暂无项目</p>',"<p class=\"tip\">No items</p>")}`;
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
