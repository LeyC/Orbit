
const sectionNames={progress:'今日进度',running:'进行中的计时',next:'下一项日程',agenda:'待办速览',counter:'重要日子',quick:'快捷计时'};
function homeTitle(label,action){
 return `<div class="homeLabel"><h3>${label}</h3><button class="link" onclick="${action}">查看${icon('right',15)}</button></div>`;
}
function homeView(){
 const s=today(),all=onDay(s),pending=all.filter(x=>!complete(x,s)),n=all.length-pending.length;
 const now=new Date(),time=hm(now.getHours()*60+now.getMinutes());
 const next=pending.find(x=>x.start&&x.finish>time);
 const running=db.timers.filter(x=>!!x.started);
 let quick=db.timers.filter(x=>!(pref().quickOff||[]).includes(x.id));
 let plan=active().includes('plan'),timer=active().includes('timer'),days=active().includes('days');
 const blocks={
 progress:()=>plan?`<section class="welcome dayHero"><div><small>${weekdayLabel(s)} · 今日进度</small>
 <h2>${all.length?(pending.length?'还剩 '+pending.length+' 项':'今天全部完成'):'今天还没有安排'}</h2>
 ${all.length?`<div class="meter"><i style="width:${n/all.length*100}%"></i></div><small>已完成 ${n} / ${all.length}</small>`:`<button class="mini action" onclick="taskForm('',false,today())">${icon('plus',16)}添加安排</button>`}</div>${art()}</section>`:'',
 running:()=>timer&&running.length?homeTitle('正在计时',"go('timer')")+`<div class="card runningBox">${running.map(x=>`<div class="line" style="${ink(x.color)}"><i class="dot"></i><button class="entryName" onclick="enterFocus('${x.id}')"><strong>${esc(x.name)}</strong><small data-stage="${x.id}"></small></button><b data-watch="${x.id}"></b><button class="play" data-play="${x.id}" onclick="run('${x.id}')"></button></div>`).join('')}</div>`:'',
 next:()=>plan&&next?homeTitle(next.start<=time?'进行中':'接下来','todayPlan()')+`<div class="card ledger">${rowItem(next,s)}</div>`:'',
 agenda:()=>{
  const group=pending.filter(x=>x!==next||pref().off.includes('next'));
  return plan&&group.length?homeTitle('待办速览','todayPlan()')+`<div class="card ledger">${group.slice(0,4).map(x=>rowItem(x,s)).join('')}</div>`:'';
 },
 counter:()=>days&&db.dates.length?homeTitle('重要日子',"go('days')")+`<div class="dateRail">${db.dates.slice(0,6).map(x=>{let [w,n]=dayText(x);return `<button class="dayChip" style="${ink(x.color)}" onclick="dayForm('${x.id}')"><span>${esc(x.name)}</span><div>${w} ${n?`<b>${n}</b> 天`:''}</div></button>`}).join('')}</div>`:'',
 quick:()=>timer&&quick.length?homeTitle('快捷计时',"go('timer')")+`<div class="shortcuts">${quick.map(x=>`<button style="${ink(x.color)}" onclick="run('${x.id}')">${icon(snap(x).running?'pause':'play',15)}<span>${esc(x.name)}</span></button>`).join('')}</div>`:''
 };
 const body=pref().modules.filter(k=>!pref().off.includes(k)).map(k=>blocks[k]()).join('');
 return `${pageHead(md(s),`${s.slice(0,4)} 年 · ${weekdayLabel(s)}`,btn('settings','编辑首页','homeForm()','ib light')+(plan?plus("taskForm('',false,today())"):""))}${body||`<div class="welcome tall"><h2>首页暂时没有内容</h2><button class="mini action" onclick="homeForm()">编辑首页</button>${art()}</div>`}`;
}
function todayPlan(){go('plan');view='day';select(today())}
function checkList(key,id,yes){
 let a=pref()[key]||[];
 pref()[key]=yes?a.filter(i=>i!==id):[...new Set([...a,id])];save();draw()
}
function reorder(which,index,step){move(pref()[which],index,step);save();draw();if(which==='modules')homeForm()}
function homeForm(){
 showSheet('home','编辑首页',`<p class="tip">按箭头调整模块顺序。空模块和对应功能已隐藏的模块会自动收起。</p>
 ${pref().modules.map((k,i)=>`<div class="line"><b>${sectionNames[k]}</b>${arrows(i,sections.length,'movePart')}${switcher('sec'+i,'',!pref().off.includes(k),`checkList('off','${k}',this.checked)`)}</div>`).join('')}
 <h3 class="cap">显示在快捷计时中</h3>${db.timers.map(x=>switcher('quick'+x.id,esc(x.name),!(pref().quickOff||[]).includes(x.id),`checkList('quickOff','${x.id}',this.checked)`)).join('')}`,
 `<button class="primary" onclick="closeSheet()">完成</button>`);
}
function movePart(i,step){reorder('modules',i,step)}
function movePage(i,step){reorder('order',i,step)}
const mediaCache=new Map();
function getPicture(k){
 if(!k||!/^(plan|days|[fp][a-z0-9]{8,48})$/.test(k))return '';
 if(!mediaCache.has(k)){
  if(mediaCache.size>4)mediaCache.delete(mediaCache.keys().next().value);
  mediaCache.set(k,N?N.photo(k):localStorage.getItem('rixu2-media-'+k)||'');
 }
 return mediaCache.get(k);
}
let afterMedia;
function photoReady(k){if(afterMedia){let cb=afterMedia;afterMedia=null;cb(k)}}
function selectMedia(font,cb){
 let k=(font?'f':'p')+makeId();afterMedia=cb;
 if(N){N.choose(k);return}
 let el=document.createElement('input');el.type='file';el.accept=font?'.ttf,.otf':'image/*';
 el.onchange=async()=>{
  const file=el.files[0];if(!file)return;
  try{
   const url=await new Promise((ok,no)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)});
   let data='';
   if(font){
    if(file.size>16*1024*1024)throw Error();
    data='data:font/ttf;base64,'+url.split(',')[1];await new FontFace('checkfont','url('+data+')').load();
   }else{
    let img=new Image();img.src=url;await img.decode();
    let c=document.createElement('canvas'),s=Math.min(1,1000/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',.83);
   }
   localStorage.setItem('rixu2-media-'+k,data);photoReady(k);
  }catch(e){toast('无法保存，请换用较小的有效文件或在安卓端选择')}
 };el.click();
}
function useFont(k){
 if(!k)return 'system-ui';
 const name='face'+k;
 if(!$(name)){
  let data=getPicture(k);if(!data)return 'system-ui';
  let style=document.createElement('style');style.id=name;
  style.textContent=`@font-face{font-family:${name};src:url(${data})}`;document.head.append(style)
 }
 return name;
}
const lum=hex=>[.299,.587,.114].reduce((n,w,i)=>n+w*parseInt(hex.slice(1+2*i,3+2*i),16),0);
function customPalette(p){
 const background=p.canvas||'#f4f6f1',primary=p.primary||'#246550',night=lum(background)<125;
 const mix=(a,b,v)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-v)+parseInt(b.slice(i,i+2),16)*v).toString(16).padStart(2,'0')).join('');
 const derive=v=>mix(background,primary,v);
 return ['自选',background,night?mix(background,'#ffffff',.08):'#ffffff',primary,derive(.25),night?'#fafafa':'#202528',night?'#bcc7cb':'#606669',night?mix(background,'#ffffff',.15):mix(background,'#000000',.1),derive(.1)];
}
function palette(index){
 if(index===8)return customPalette(pref());
 return themes[index]||themes[0];
}
const alphaHex=n=>Math.round(n*255/100).toString(16).padStart(2,'0');
function applyTheme(){
 let p=pref(),cfg=p.pages[pg]||{},night=N?N.night():matchMedia('(prefers-color-scheme:dark)').matches;
 let t=palette(cfg.theme==null?(p.autoTheme&&night?3:p.theme):cfg.theme);
 dark=lum(t[1])<125;compact=cfg.compact;
 const root=document.documentElement;
 ['bg','paper','primary','lime','text','muted','line','soft'].forEach((name,i)=>root.style.setProperty('--'+name,t[i+1]));
 root.classList.toggle('dark',dark);root.classList.toggle('compact',!!compact);
 const css=(n,v)=>root.style.setProperty('--'+n,v);
 css('scale',(cfg.scale||100)/100);css('radius',(cfg.radius==null?22:cfg.radius)+'px');
 css('on',lum(t[3])>155?'#142c26':'#ffffff');
 css('surface',t[2]+alphaHex(cfg.alpha==null?100:cfg.alpha));css('blur',(cfg.blur||0)+'px');
 css('type',p.fontKey?useFont(p.fontKey):'system-ui');
 const pic=getPicture(cfg.pic);
 if($('wall').dataset.picture!==(cfg.pic||'')||$('wall').dataset.base!==t[1]+cfg.shade){
   const dim=t[1]+alphaHex(cfg.shade==null?48:cfg.shade);
   $('wall').style.background=pic?`linear-gradient(${dim},${dim}),url(${pic}) center/cover`:t[1];
   $('wall').dataset.picture=cfg.pic||'';$('wall').dataset.base=t[1]+cfg.shade;
 }
 if(N)N.theme(t[1],dark);
}
const palettes=(current,action,follow=false)=>`<div class="themes">${(follow?[-1,0,1,2,3,4,5,6,7,8]:range(9)).map(i=>{
 let t=palette(i===-1?pref().theme:i);
 return `<button onclick="${action}(${i})" class="${i===current?'picked':''}"><span style="background:${t[1]};color:${t[3]}"><i style="background:${t[3]}"></i><i style="background:${t[4]}"></i></span>${i===-1?'跟随':t[0]}</button>`}).join('')}</div>`;
function setPreference(k,v){pref()[k]=v;save();draw()}
function themeChange(i){if(i===8)customForm();else setPreference('theme',i)}
function customForm(){
 const p=pref();
 showSheet('custom','自选配色',`<div class="two colors">${field('背景色',input('canvas',p.canvas||'#f5f6f1','color'))}${field('主题色',input('primary',p.primary||'#1d5947','color'))}</div><p class="tip">请选择明暗差异明显的两种颜色。</p>`,`<button class="primary" onclick="pref().canvas=val('canvas');pref().primary=val('primary');setPreference('theme',8);closeSheet()">应用</button>`);
}
function settings(){
 return `${pageHead('设置','日序 · 离线版 2.0',btn('archive','备份与恢复','storageForm()','ib light'))}
 <section class="card rows">${navLine('home','首页内容','homeForm()')}${navLine('widget','桌面小组件','widgetMenu()')}${navLine('palette','主题与字体','appearance()')}${navLine('sort','页面外观与顺序','navigationForm()')}</section>
 <h3 class="cap">本地数据</h3><section class="card rows">${navLine('archive','备份与恢复','storageForm()',N&&N.autoInfo()?'自动备份已开启':'')}${navLine('trash','回收站','trashForm()',db.trash.length+' 项')}${navLine('history','计时历史','historyForm()',db.history.length+' 条')}</section>
 <h3 class="cap">提醒自检</h3><section class="card rows"><div id="permissions">${permissionRows()}</div>${N?navLine('bell','发送 10 秒测试提醒','probe()'):''}</section><p class="tip" id="report">${N?esc(N.report()):'电脑预览使用独立的示例数据，可在此导出测试备份。'}</p>
 <p class="tip footnote">数据保存在本机。卸载或清除应用数据前，请先备份。</p>`;
}
function probe(){if(!N.allowed()){N.authorize('notify');return}N.test();$('report').textContent=N.report();toast('10 秒后发送，可以锁屏测试');setTimeout(()=>{if($('report'))$('report').textContent=N.report()},11500)}
function navigationForm(){
 showSheet('nav','页面外观与顺序',`<p class="tip">首个可见页面作为启动页。隐藏页面会保留数据和提醒。</p><div id="pageList"></div>${navLine('settings','设置页外观',"pageStyle('settings')")}`,`<button class="primary" onclick="closeSheet()">完成</button>`);
 refreshNavigation();
}
function refreshNavigation(){
 $('pageList').innerHTML=pref().order.map((p,i)=>`<div class="line"><button class="link" onclick="pageStyle('${p}')">${icon((pref().nav||{})[p]||p)}${names[p]}</button><b></b>${btn('palette','美化'+names[p],`pageStyle('${p}')`,'ib subtle')}${arrows(i,4,'sortNav')}${switcher('vis'+p,'',active().includes(p),`checkList('hidden','${p}',this.checked)`)}</div>`).join('');
}
function sortNav(i,n){movePage(i,n);refreshNavigation()}
function appearance(){
 let p=pref();
 showSheet('look','主题与字体',`${palettes(p.theme,'applyPalette')}${switcher('night','夜间跟随系统深色',p.autoTheme,"setPreference('autoTheme',this.checked)")}${switcher('motion','页面切换动画',p.motion,"setPreference('motion',this.checked)")}
 ${navLine('edit',p.fontKey?'更换本地字体':'导入本地字体','pickType()','TTF / OTF')}${p.fontKey?`<button class="link" onclick="setPreference('fontKey','');appearance()">恢复系统字体</button>`:''}
 <h3 class="cap">我的主题</h3>${navLine('save','保存当前主题','keepLook()')}
 ${p.looks.map((x,i)=>`<div class="line"><button onclick="loadLook(${i})">${esc(x.name)}</button><b></b>${btn('trash','移除预设',`pref().looks.splice(${i},1);save();appearance()`,'ib subtle',18)}</div>`).join('')}
 ${navLine('archive','导出当前主题',`exportDoc('look')`)}${navLine('palette','导入主题',`importDoc('look')`)}`,`<button class="primary" onclick="closeSheet()">完成</button>`);
}
function applyPalette(i){themeChange(i);if(i!==8)appearance()}
function pickType(){selectMedia(true,k=>{setPreference('fontKey',k);appearance()})}
const lookKeys=['theme','autoTheme','primary','canvas','fontKey','nav','motion','pages'];
function currentLook(){return copy(Object.fromEntries(lookKeys.map(k=>[k,pref()[k]])))}
function keepLook(){
 showSheet('keep','保存主题',input('lookName','我的主题 '+(pref().looks.length+1),'text','maxlength=18'),`<button class="primary" onclick="if(val('lookName')){pref().looks.push({name:val('lookName'),look:currentLook()});save();appearance()}">保存</button>`);
}
function applyLook(data){for(let k of lookKeys)delete pref()[k];Object.assign(pref(),data);save();draw()}
function loadLook(i){applyLook(copy(pref().looks[i].look));appearance()}

let editingPage,styleDraft;
function pageStyle(p,fresh=true){
 if(fresh){editingPage=p;styleDraft=copy(pref().pages[p]||{});styleDraft.icon=(pref().nav||{})[p]||p}
 const a=styleDraft,list=[p,'home','plan','leaf','sun','star','days','timer','clock','task','settings','grid'];
 showSheet('pageStyle',names[p]+'外观',`<div id="styleSample"></div>
 <h3 class="cap">页面配色</h3><div id="pickPage">${palettes(a.theme==null?-1:a.theme,'choosePage',true)}</div>
 <h3 class="cap">导航图标</h3><div class="iconSet">${[...new Set(list)].map(n=>btn(n,'选择图标',`chooseIcon('${n}')`,'ib '+(a.icon===n?'solid':'light'),19)).join('')}</div>
 <div class="row chooseImage"><button class="link" onclick="chooseWall()">${icon('photo')} ${a.pic?'更换背景图':'选择背景图'}</button>${a.pic?`<button class="link warn" onclick="styleDraft.pic='';pageStyle(editingPage,false)">移除图片</button>`:''}</div>
 ${a.pic?rangeInput('shade','背景遮罩',a.shade==null?48:a.shade,0,95,1,'%',`draftValue('shade',+this.value)`):''}
 ${[['alpha','卡片不透明度',100,25,100,1,'%'],['blur','卡片背景模糊',0,0,20,1,''],['scale','字体大小',100,85,120,5,'%'],['radius','卡片圆角',22,0,32,2,'']].map(([k,n,v,low,high,step,u])=>rangeInput(k,n,a[k]==null?v:a[k],low,high,step,u,`draftValue('${k}',+this.value)`)).join('')}
 ${switcher('dense','紧凑间距',a.compact,`draftValue('compact',this.checked)`)}`,
 `<button class="secondary" onclick="styleDraft={icon:editingPage};setPage()">恢复默认</button><button class="primary" onclick="setPage()">保存</button>`);
 demoStyle();
}
function chooseIcon(k){styleDraft.icon=k;pageStyle(editingPage,false)}
function chooseWall(){selectMedia(false,k=>{styleDraft.pic=k;if(!styleDraft.alpha)styleDraft.alpha=85;pageStyle(editingPage,false)})}
function choosePage(i){styleDraft.theme=i===-1?null:i;$('pickPage').innerHTML=palettes(i,'choosePage',true);demoStyle()}
function draftValue(k,v){styleDraft[k]=v;demoStyle()}
function demoStyle(){
 const a=styleDraft,t=palette(a.theme==null?pref().theme:a.theme);
 const shade=t[1]+alphaHex(a.shade==null?48:a.shade);
 $('styleSample').innerHTML=`<div style="border-radius:18px;padding:18px;background:${a.pic?`linear-gradient(${shade},${shade}),url(${getPicture(a.pic)}) center/cover`:t[1]}"><div class="row" style="background:${t[2]+alphaHex(a.alpha||100)};backdrop-filter:blur(${a.blur||0}px);color:${t[3]};padding:${a.compact?9:18}px;border-radius:${a.radius==null?22:a.radius}px;font-size:${a.scale||100}%">${icon(a.icon)}<b>${names[editingPage]}预览</b></div></div>`;
}
function setPage(){
 const p=pref(),a=styleDraft;
 if(!p.nav)p.nav={};
 p.nav[editingPage]=a.icon;delete a.icon;p.pages[editingPage]=a;save();draw();navigationForm()
}

