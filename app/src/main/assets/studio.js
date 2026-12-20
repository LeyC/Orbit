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
  }catch(e){toast(ui('无法保存，请换用较小的有效文件或在安卓端选择',"Try a smaller file or choose one in the Android app."))}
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
 return [ui('自选',"Custom"),background,night?mix(background,'#ffffff',.08):'#ffffff',primary,derive(.25),night?'#fafafa':'#202528',night?'#bcc7cb':'#606669',night?mix(background,'#ffffff',.15):mix(background,'#000000',.1),derive(.1)];
}
function palette(index){
 if(index===8)return customPalette(pref());
 return themes[index]||themes[0];
}
const alphaHex=n=>Math.round(n*255/100).toString(16).padStart(2,'0');
function applyTheme(page=pg,root=document.documentElement,wall=$('wall')){
 let p=pref(),cfg=p.pages[page]||{},night=p.autoTheme&&cfg.theme==null&&(N?N.night():matchMedia('(prefers-color-scheme:dark)').matches);
 let t=palette(cfg.theme==null?(p.autoTheme&&night?3:p.theme):cfg.theme);
 const isDark=lum(t[1])<125;
 if(root===document.documentElement){dark=isDark;compact=cfg.compact}
 ['bg','paper','primary','lime','text','muted','line','soft'].forEach((name,i)=>root.style.setProperty('--'+name,t[i+1]));
 if(root===document.documentElement){root.classList.toggle('noMotion',!p.motion);if(!p.motion)endMoves()}
 root.classList.toggle('dark',isDark);root.classList.toggle('compact',!!compact);
 const css=(n,v)=>root.style.setProperty('--'+n,v);
 css('scale',(cfg.scale||100)/100);css('radius',(cfg.radius==null?22:cfg.radius)+'px');
 css('on',lum(t[3])>155?'#142c26':'#ffffff');
 css('surface',t[2]+alphaHex(cfg.alpha==null?100:cfg.alpha));css('cardBlur',cfg.blur?'blur('+cfg.blur+'px)':'none');
 css('type',p.fontKey?useFont(p.fontKey):'system-ui');
 if(wall.dataset.picture!==(cfg.pic||'')||wall.dataset.base!==t[1]+cfg.shade){
   const pic=getPicture(cfg.pic);
   const dim=t[1]+alphaHex(cfg.shade==null?48:cfg.shade);
   wall.style.background=pic?`linear-gradient(${dim},${dim}),url(${pic}) center/cover`:t[1];
   wall.dataset.picture=cfg.pic||'';wall.dataset.base=t[1]+cfg.shade;
 }
 if(N&&root===document.documentElement)N.theme(t[1],dark);
 return isDark;
}
const palettes=(current,action,follow=false)=>`<div class="themes">${(follow?[-1,0,1,2,3,4,5,6,7,8]:range(9)).map(i=>{
 let t=palette(i===-1?pref().theme:i);
 return `<button onclick="${action}(${i})" class="${i===current?'picked':''}"><span style="background:${t[1]};color:${t[3]}"><i style="background:${t[3]}"></i><i style="background:${t[4]}"></i></span>${i===-1?ui('跟随',"Default"):t[0]}</button>`}).join('')}</div>`;
function setPreference(k,v){pref()[k]=v;if(!save())return;draw()}
function themeChange(i){if(i===8)customForm();else setPreference('theme',i)}
function settings(){
 return `${pageHead(ui('设置',"Settings"),ui('星回','Orbit')+' · 4.0.1',langButton())}
 <section class="card rows">${navLine('home',ui('首页布局',"Home layout"),'homeForm()')}${navLine('book',ui('日程分类',"Categories"),'categoryManager()')}${navLine('widget',ui('桌面小组件',"Home screen widgets"),'widgetMenu()')}${navLine('bell',ui('计时结束界面','Timer alert screen'),'arrivalStudio()')}${navLine('palette',ui('主题与字体',"Theme & font"),'appearance()')}${navLine('sort',ui('页面外观与顺序',"Page styles & order"),'navigationForm()')}</section>
 <h3 class="cap">${ui("本地数据","Local data")}</h3><section class="card rows">${navLine('archive',ui('备份与恢复',"Backup & restore"),'storageForm()',N&&N.autoInfo()?ui('自动备份已开启',"Auto backup on"):'')}${navLine('trash',ui('回收站',"Trash"),'trashForm()',countLabel(db.trash.length,'项','item'))}${navLine('history',ui('计时历史',"Timer history"),'historyForm()',countLabel(db.history.length,'条','record'))}</section>
 <h3 class="cap">${ui("提醒自检","Reminder check")}</h3><section class="card rows"><div id="permissions">${permissionRows()}</div>${N?navLine('bell',ui('发送 5 秒测试提醒',"Send test in 5 seconds"),'probe()'):''}</section><p class="tip" id="report">${N?esc(N.requestAlertInfo?settingsInfo&&settingsInfo.report||'':N.report()):ui('电脑预览使用独立的示例数据，可在此导出测试备份。',"Preview data is stored separately. You can export a test backup here.")}</p>
 <p class="tip footnote">${ui("数据保存在本机。卸载或清除应用数据前，请先备份。","Data stays on this device. Back up before uninstalling or clearing app data.")}</p>`;
}
function probe(){if(!N.allowed()){N.authorize('notify');return}N.test();if(N.requestAlertInfo)requestSettingsInfo();else $('report').textContent=N.report();toast(ui('5 秒后发送，可以锁屏测试',"5 seconds until test. Lock the screen to check."));setTimeout(()=>{if($('report'))$('report').textContent=N.report()},6500)}
function navigationForm(){
 showSheet('nav',ui('页面外观与顺序',"Page styles & order"),`<p class="tip">${ui("首个可见页面作为启动页。隐藏页面会保留数据和提醒。","The first visible page opens at startup. Hiding a page keeps its data and reminders.")}</p><div id="pageList"></div>${navLine('settings',ui('设置页外观',"Settings appearance"),"pageStyle('settings')")}`,`<button class="primary" onclick="closeSheet()">${ui("完成","Done")}</button>`);
 refreshNavigation();
}
function refreshNavigation(){
 $('pageList').innerHTML=pref().order.map((p,i)=>`<div class="line"><button class="link" onclick="pageStyle('${p}')">${icon((pref().nav||{})[p]||p)}${names[p]}</button><b></b>${btn('palette',ui('美化',"Style ")+names[p],`pageStyle('${p}')`,'ib subtle')}${arrows(i,4,'sortNav')}${switcher('vis'+p,'',active().includes(p),`checkList('hidden','${p}',this.checked)`)}</div>`).join('');
}
function sortNav(i,n){movePage(i,n);refreshNavigation()}
function appearance(){
 let p=pref();
 showSheet('look',ui('主题与字体',"Theme & font"),`${palettes(p.theme,'applyPalette')}${switcher('night',ui('夜间跟随系统深色',"Follow system dark mode"),p.autoTheme,"setPreference('autoTheme',this.checked)")}${switcher('motion',ui('界面过渡动画',"Animations"),p.motion,"setPreference('motion',this.checked)")}
 ${navLine('edit',p.fontKey?ui('更换本地字体',"Change local font"):ui('导入本地字体',"Import font"),'pickType()','TTF / OTF')}${p.fontKey?`<button class="link" onclick="setPreference('fontKey','');appearance()">${ui("恢复系统字体","Use system font")}</button>`:''}
 <h3 class="cap">${ui("我的主题","My themes")}</h3>${navLine('save',ui('保存当前主题',"Save current theme"),'keepLook()')}
 ${p.looks.map((x,i)=>`<div class="line"><button onclick="loadLook(${i})">${esc(x.name)}</button><b></b>${btn('trash',ui('移除预设',"Remove preset"),`pref().looks.splice(${i},1);if(!save())return;appearance()`,'ib subtle',18)}</div>`).join('')}
 ${navLine('archive',ui('导出当前主题',"Export theme"),`exportDoc('look')`)}${navLine('palette',ui('导入主题',"Import theme"),`importDoc('look')`)}`,`<button class="primary" onclick="closeSheet()">${ui("完成","Done")}</button>`);
}
function applyPalette(i){themeChange(i);if(i!==8&&!failedWrite)appearance()}
function pickType(){selectMedia(true,k=>{setPreference('fontKey',k);appearance()})}
const lookKeys=['theme','autoTheme','primary','canvas','fontKey','nav','motion','pages'];
function currentLook(){return copy(lookKeys.reduce((out,k)=>{out[k]=pref()[k];return out},{}))}
function keepLook(){
 showSheet('keep',ui('保存主题',"Save theme"),input('lookName',ui('我的主题 ',"My themes ")+(pref().looks.length+1),'text','maxlength=18'),`<button class="primary" onclick="if(val('lookName')){pref().looks.push({name:val('lookName'),look:currentLook()});if(!save())return;appearance()}">${ui("保存","Save")}</button>`);
}
function applyLook(data){for(let k of lookKeys)delete pref()[k];Object.assign(pref(),data);if(!save())return;draw()}
function loadLook(i){applyLook(copy(pref().looks[i].look));appearance()}

let editingPage,styleDraft;
function pageStyle(p,fresh=true){
 if(fresh){editingPage=p;styleDraft=copy(pref().pages[p]||{});styleDraft.icon=(pref().nav||{})[p]||p}
 const a=styleDraft,list=[p,'home','plan','leaf','sun','star','days','timer','clock','task','settings','grid'];
 showSheet('pageStyle',names[p]+ui('外观'," appearance"),`<div id="styleSample"></div>
 <h3 class="cap">${ui("页面配色","Page colors")}</h3><div id="pickPage">${palettes(a.theme==null?-1:a.theme,'choosePage',true)}</div>
 <h3 class="cap">${ui("导航图标","Tab icon")}</h3><div class="iconSet">${[...new Set(list)].map(n=>btn(n,ui('选择图标',"Choose icon"),`chooseIcon('${n}')`,'ib '+(a.icon===n?'solid':'light'),19)).join('')}</div>
 <div class="row chooseImage"><button class="link" onclick="chooseWall()">${icon('photo')} ${a.pic?ui('更换背景图',"Change background"):ui('选择背景图',"Select background")}</button>${a.pic?`<button class="link warn" onclick="styleDraft.pic='';pageStyle(editingPage,false)">${ui("移除图片","Remove image")}</button>`:''}</div>
 ${a.pic?rangeInput('shade',ui('背景遮罩',"Overlay"),a.shade==null?48:a.shade,0,95,1,'%',`draftValue('shade',+this.value)`):''}
 ${[['alpha',ui('卡片不透明度',"Card opacity"),100,25,100,1,'%'],['blur',ui('卡片背景模糊',"Card blur"),0,0,20,1,''],['scale',ui('字体大小',"Text size"),100,85,120,5,'%'],['radius',ui('卡片圆角',"Card corners"),22,0,32,2,'']].map(([k,n,v,low,high,step,u])=>rangeInput(k,n,a[k]==null?v:a[k],low,high,step,u,`draftValue('${k}',+this.value)`)).join('')}
 ${switcher('dense',ui('紧凑间距',"Compact spacing"),a.compact,`draftValue('compact',this.checked)`)}`,
 `<button class="secondary" onclick="styleDraft={icon:editingPage};setPage()">${ui("恢复默认","Use default")}</button><button class="primary" onclick="setPage()">${ui("保存","Save")}</button>`,inside=>{
  const sample=inside.querySelector('#styleSample');
  sample.deferMedia=!!(N&&canMove()&&a.pic&&!mediaCache.has(a.pic));
  demoStyle(sample)
 });
 const sample=$('styleSample');
 if(sample.deferMedia)afterSheetMotion(sample,()=>{sample.deferMedia=false;demoStyle(sample)});
}
function chooseIcon(k){styleDraft.icon=k;pageStyle(editingPage,false)}
function chooseWall(){selectMedia(false,k=>{styleDraft.pic=k;if(!styleDraft.alpha)styleDraft.alpha=85;pageStyle(editingPage,false)})}
function choosePage(i){styleDraft.theme=i===-1?null:i;$('pickPage').innerHTML=palettes(i,'choosePage',true);demoStyle()}
function draftValue(k,v){styleDraft[k]=v;demoStyle()}
function demoStyle(sample=$('styleSample')){
 const a=styleDraft,t=palette(a.theme==null?pref().theme:a.theme);
 const shade=t[1]+alphaHex(a.shade==null?48:a.shade);
 if(!sample.firstElementChild){
  sample.innerHTML=`<div style="border-radius:18px;padding:18px"><div class="row">${icon(a.icon)}<b>${names[editingPage]}${ui("预览","Preview")}</b></div></div>`
 }
 const wall=sample.firstElementChild,card=wall.firstElementChild;
 const pic=sample.deferMedia?'':a.pic;
 const key=[shade,pic].join(':');
 if(wall.paintKey!==key){
  const src=pic&&getPicture(pic);
  wall.style.background=src?`linear-gradient(${shade},${shade}),url("${src}") center/cover`:t[1];
  wall.paintKey=key
 }
 Object.assign(card.style,{background:t[2]+alphaHex(a.alpha||100),backdropFilter:a.blur?`blur(${a.blur}px)`:'none',color:t[3],padding:(a.compact?9:18)+'px',borderRadius:(a.radius==null?22:a.radius)+'px',fontSize:(a.scale||100)+'%'})
}
function setPage(){
 const p=pref(),a=styleDraft;
 if(!p.nav)p.nav={};
 p.nav[editingPage]=a.icon;p.pages[editingPage]={...a};delete p.pages[editingPage].icon;if(!save())return;draw();navigationForm()
}
