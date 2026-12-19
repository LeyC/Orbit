
const redactAge=()=>db.trash=db.trash.filter(r=>r.at>Date.now()-2592000000);
function confirmRemove(list,id,occurrence=''){
 let x=byID(db[list],id),series=occurrence&&x.repeat!=='none';
 showSheet('delete',ui('移到回收站',"Move to trash"),`<p class="bodycopy">${esc(x.name)}${series?ui(' 是重复日程，可以只移除当天。',"  repeats. Remove this occurrence only?"):ui(' 将保留 30 天。',"  will stay in Trash for 30 days.")}</p>`,
 `${series?`<button class="secondary" id="skipOnly">${ui("仅此日","This day")}</button>`:''}<button class="primary red" id="removeAll">${series?ui('整个系列',"Whole series"):ui('移到回收站',"Move to trash")}</button>`);
 if(series)$('skipOnly').onclick=()=>{
  db.trash.unshift({list,at:Date.now(),s:occurrence,x:copy(x)});x.skip=[...(x.skip||[]),occurrence];if(!save())return;closeSheet();draw()
 };
 $('removeAll').onclick=()=>{
  if(list==='timers'&&x.started)endSession(db,x,snap(x).done,Date.now(),monoNow(),boot);
  db.trash.unshift({list,at:Date.now(),x:copy(x)});
  db[list]=db[list].filter(y=>y.id!==id);if(!save())return;closeSheet();draw();
 };
}
function trashForm(){
 redactAge();
 showSheet('trash',ui('回收站',"Trash"),`<p class="tip">${ui("已删除的项目可在 30 天内恢复。恢复计时器后需手动启动。","Restore items within 30 days. Restart restored timers manually.")}</p>
 ${db.trash.map(({x,at,s,list},i)=>`<div class="line log"><b>${esc(x.name)}<small>${({dates:ui('计日',"Dates"),tasks:ui('日程',"Event"),timers:ui('计时器',"Timer")})[list]} ${s||''} · ${ui("剩余","Left")} ${Math.ceil((at+2592000000-Date.now())/86400000)} ${ui("天","days")}</small></b><button class="mini" onclick="recover(${i})">${ui("恢复","Restore")}</button>${btn('trash',ui('彻底删除',"Delete forever"),`erase(${i})`,'ib warn',17)}</div>`).join('')||ui('<div class="emptyline">回收站是空的</div>',"<div class=\"emptyline\">Trash is empty</div>")}`);
}
function recover(i){
 const {x,list,s}=db.trash[i];
 if(list==='timers'&&db.timers.length>=20)return toast(ui('计时器已满，请先腾出一个位置',"Remove another timer first (20 max)"));
 const original=byID(db[list],x.id);
 if(s&&original){
  original.skip=(original.skip||[]).filter(t=>t!==s);
 }else if(s){
  db.tasks.push({...x,id:makeId(),date:s,repeat:'none',skip:[],until:''});
 }else{
  if(original)x.id=makeId();db[list].push(x)
 }
 db.trash.splice(i,1);if(!save())return;draw();trashForm();toast(ui('已恢复',"Restored"))
}
function erase(i){
 showSheet('erase',ui('彻底删除',"Delete forever"),`<p>${ui("永久移除","Delete ")}「${esc(db.trash[i].x.name)}」${ui("后将无法恢复。"," permanently? This cannot be undone.")}</p>`,`<button class="secondary" onclick="trashForm()">${ui("取消","Cancel")}</button><button class="primary red" onclick="db.trash.splice(${i},1);if(!save())return;draw();trashForm()">${ui("确认删除","Delete")}</button>`)
}
function previousBackup(content=false){
 if(N)return {at:N.undoAt(),data:content?N.previous():''};
 const p=JSON.parse(localStorage.getItem(key+'-previous')||'{}');
 if(p.at<Date.now()-604800000){localStorage.removeItem(key+'-previous');return {}}
 return p;
}
function undoImport(){
 const {at,data}=previousBackup(true);
 if(!at||!data)return toast(ui('没有可用的本机副本',"No local copy available"));
 reviewImport({at,data,kind:'backup'},true);
}
function storageForm(){
 const undo=previousBackup().at;
 const info=N?N.autoInfo():'';
 showSheet('storage',ui('备份与恢复',"Backup & restore"),`<section class="summary"><h3>${ui("本机数据","On this device")}</h3><p>${countLabel(db.tasks.length,"条安排","event")} · ${countLabel(db.timers.length,"个计时器","timer")} · ${countLabel(db.dates.length,"个计日","date")}</p><small>${countLabel(db.history.length,"条历史","session")} · ${ui("回收站","Trash")} ${countLabel(db.trash.length,"项","item")}</small></section>
 ${navLine('save',ui('导出完整备份',"Export full backup"),`exportDoc('backup')`)}${navLine('archive',ui('从文件恢复',"Restore from file"),`importDoc('backup')`)}
 <p class="tip">${ui("备份包含记录、设置、背景图和字体。文件未加密，请保存在私人目录。覆盖前会在本机保留一份原数据，有效期 7 天。","Backups include records, settings, images and fonts. Store unencrypted files privately. The previous records are kept for 7 days after a restore.")}</p>
 ${undo?navLine('history',ui('恢复上次覆盖前的数据',"Restore pre-import copy"),'undoImport()',iso(new Date(undo))):''}
 <h3 class="cap">${ui("紧急恢复","Emergency recovery")}</h3>
 ${copyStale?navLine('history',ui('恢复副本未更新，点此重试','Recovery copy out of date. Tap to retry.'),'checkpoint();refreshStorage()'):''}
 <p class="tip">${copyStale?ui('主数据已保存。请先导出完整备份，再检查可用空间。','Your records are saved. Export a full backup and check available space.'):ui('本机已保留一份正常记录。若启动时读取失败，星回会暂停写入，等你确认后再恢复。卸载会清除这份副本。','A local copy is available. If records cannot be read at startup, writes pause until you confirm recovery. Uninstalling deletes this copy.')}</p>
 <h3 class="cap">${ui("每日自动备份","Daily auto backup")}</h3>
 ${N?`${navLine('clock',info?ui('更换备份文件夹',"Change folder"):ui('选择本地文件夹',"Choose local folder"),'N.autoDir()')}${info?`<p class="tip">${esc(info)}</p><button class="link warn" onclick="N.stopAuto();refreshStorage()">${ui("停止自动备份","Stop auto backup")}</button>`:''}
 <p class="tip">${ui("选择文件夹后立即备份一次，此后每天约 21 时生成独立文件。系统休眠可能延迟写入，请定期整理旧文件。","Backs up now and daily around 21:00. Sleep can delay backups. Remove old files periodically.")}</p>`:ui('<p class="tip">安卓端可选本地文件夹，每天自动备份。电脑端可手动导出。</p>',"<p class=\"tip\">Auto backup is available on Android. Use manual export in this preview.</p>")}`);
}
function refreshStorage(){if(modalKind==='storage')storageForm();draw()}
const isKey=k=>typeof k==='string'&&/^(plan|days|[pf][a-z0-9]{8,48})$/.test(k);
function refs(value,set=new Set()){
 if(value&&typeof value==='object')for(let [k,v] of Object.entries(value)){
  if(k==='tone'&&isAudioKey(v))set.add(v);
  else if((k==='pic'||k==='fontKey')&&isKey(v))set.add(v);
  else if(typeof v==='object')refs(v,set);
 }
 return set;
}
function exportDoc(kind){
 redactAge();
 const data=kind==='look'?currentLook():db;
 if(N){N.exportDoc(kind,JSON.stringify(data));return}
 const assets={};
 for(let k of refs(data)){
  const url=isAudioKey(k)?localStorage.getItem('rixu2-media-'+k):getPicture(k);if(!url)return toast(ui('找不到部分素材，请重新选择图片或字体',"Missing media. Select images and fonts again."));
  assets[k]=url.split(',')[1];
 }
 const doc={format:'rixu-offline-2',kind,at:Date.now(),data:JSON.stringify(data),assets};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}));a.download=`${ui('星回','Orbit')}-${kind}-${today()}.json`;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
let staged=null;
function importDoc(kind){
 if(N){N.importDoc(kind);return}
 const f=document.createElement('input');f.type='file';f.accept='.json,application/json';
 f.onchange=async()=>{
  if(!f.files[0])return;
  try{
   const d=JSON.parse(await f.files[0].text());ensure(d.format==='rixu-offline-2'&&d.kind===kind);reviewImport(d);
  }catch(e){toast(ui('请选择对应的星回文件',"Choose a matching Orbit file."))}
 };
 f.click();
}
// Reconstruct only fields used in local UI, alarm scheduling and native rendering.
function ensure(ok){if(!ok)throw Error(ui('无效的文件或数据',"Invalid file or data"))}
function integer(x,min,max,alt){if(x==null&&alt!==undefined)return alt;ensure(Number.isSafeInteger(x)&&x>=min&&x<=max);return x}
function string(x,n=200){ensure(typeof x==='string'&&x.length<=n);return x}
function choice(x,values,alt){if(x==null&&alt!==undefined)return alt;ensure(values.includes(x));return x}
function token(x){ensure(typeof x==='string'&&/^[a-z0-9]{1,48}$/.test(x));return x}
function array(x,f){ensure(Array.isArray(x));return x.map(v=>f(v))}
function dateSafe(x){ensure(typeof x==='string'&&validDate(x));return x}
function timeSafe(x){ensure(typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x));return x}
function hexSafe(x){ensure(typeof x==='string'&&/^#[a-fA-F0-9]{6}$/.test(x));return x}
function distinct(a){ensure(new Set(a).size===a.length);return a}
function mediaKey(k,style,fonts=false){
 if(!k)return;
 ensure(isKey(k)&&k.startsWith('f')===fonts);style[fonts?'fontKey':'pic']=k
}
function safeStyle(obj){
 const out=styleDefault();
 for(let k of ['bg','fg','accent','second','stroke'])if(obj[k])out[k]=hexSafe(obj[k]);
 for(let k of ['showTitle','hideDone','bold'])if(k in obj)out[k]=!!obj[k];
 for(const [k,a,b] of [['opacity',0,100],['size',11,26],['radius',0,40],['tracking',-3,18],['border',0,7],['zoom',100,300],['panX',0,100],['panY',0,100],['blur',0,20],['light',20,160]])out[k]=integer(obj[k],a,b,out[k]);
 if(obj.skin)out.skin=choice(obj.skin,artKinds);
 out.layout=choice(obj.layout,['list','horizontal','grid','single'],'list');out.align=choice(obj.align,['left','center','right'],'left');
 out.font=choice(obj.font,['sans','serif','monospace','custom'],'sans');out.fill=choice(obj.fill,['solid','gradient'],'solid');
 out.filter=choice(obj.filter,['all','timed','loose','up','down',...range(swatches.length).map(i=>'c'+i)],'all');
 for(let k of ['order','omit'])out[k]=distinct(array(obj[k]||[],token));
 mediaKey(obj.pic,out);mediaKey(obj.fontKey,out,true);out.photo=!!out.pic;return out
}
function cleanLook(o){
 let a={theme:integer(o.theme,0,8),pages:{},nav:{},motion:o.motion!==false,autoTheme:!!o.autoTheme};
 for(let k of ['canvas','primary'])if(o[k])a[k]=hexSafe(o[k]);
 mediaKey(o.fontKey,a,true);
 for(let p of [...pageIds,'settings']){
  let cfg=(o.pages||{})[p];if(cfg){
   const x={compact:!!cfg.compact};
   for(let [k,lo,hi] of [['theme',0,8],['alpha',25,100],['shade',0,95],['radius',0,32],['scale',85,120],['blur',0,20]])if(cfg[k]!=null)x[k]=integer(cfg[k],lo,hi);
   mediaKey(cfg.pic,x);a.pages[p]=x;
  }
  if(o.nav&&o.nav[p])a.nav[p]=choice(o.nav[p],Object.keys(icons));
 }
 return a;
}
function safeRule(x){
 let repeat=choice(x.repeat,rules.map(v=>v[0]),'none'),days=array(x.days||[],v=>integer(v,0,6));
 return {repeat,days,every:repeat==='interval'?integer(x.every,1,999):2,until:x.until?dateSafe(x.until):''};
}
function safeItem(x,list,at){
 const base={id:token(x.id),name:string(x.name,60),color:integer(x.color,0,list==='tasks'?swatches.length-1:5)};
 if(list==='tasks'){
  let start=x.start?timeSafe(x.start):'',finish=x.finish?timeSafe(x.finish):'';
  ensure(!start||finish>start);
  return {...base,date:dateSafe(x.date),group:x.group?token(x.group):'',start,finish,note:string(x.note||'',1000),lead:integer(x.lead,-1,43200,-1),done:array(x.done||[],dateSafe),skip:array(x.skip||[],dateSafe),...safeRule(x)};
 }
 if(list==='dates')return {...base,mode:choice(x.mode,['up','down']),date:dateSafe(x.date),annual:!!x.annual,inclusive:!!x.inclusive,alert:x.alert?timeSafe(x.alert):'',alertDate:x.alert?dateSafe(x.alertDate):'',...safeRule(x)};
 const t={...base,kind:choice(x.kind,['up','down','loop']),seconds:integer(x.seconds,0,359999),rounds:integer(x.rounds,2,99,4),rest:integer(x.rest,0,59999,300),
  bonus:integer(x.bonus,x.kind==='down'?1-x.seconds:0,1e8,0),finished:!!x.finished,started:integer(x.started,0,9e14,0)};
 ensure(t.seconds>0||t.kind==='up');
 if(x.alert!=null)t.alert=safeAlert(x.alert);
 let elapsed=integer(x.elapsed,0,9e14,0);
 if(x.since)elapsed+=Math.max(0,at-integer(x.since,1,9e14));
 freeze(t,t.started?Math.min(elapsed,Math.max(0,timerLimit(t)-1)):0);
 return t;
}

function safeAlert(a){
 ensure(a&&typeof a==='object'&&!Array.isArray(a));
 for(const key of ['ring','vibrate','full','silentMedia'])ensure(a[key]==null||typeof a[key]==='boolean');
 ensure(a.tone==null||safeTone(a.tone));
 return timerOptions({alert:a})
}
function safeQuickLog(q){
 return {seconds:integer(q.seconds,1,359999),color:integer(q.color,0,5),alert:safeAlert(q.alert||{full:true})}
}
function safeLayout(p){
 const modules=distinct(array(p.modules,v=>choice(v,sections))),off=distinct(array(p.off,v=>choice(v,sections)));
 ensure(modules.length===sections.length);
 const sizes={};
 for(const [k,v] of Object.entries(p.sizes||{}))sizes[choice(k,sections)]=integer(v,1,3);
 const partNames={};
 for(const [k,v] of Object.entries(p.partNames||{}))partNames[choice(k,sections)]=string(v,12);
 return {modules,off,sizes,partNames,featured:p.featured?token(p.featured):'',quickOff:distinct(array(p.quickOff||[],token))}
}
function cleanDB(d,at){
 ensure([2,3].includes(d.version));let o=initial(),p={...d.prefs};
 if(d.version===2){
  p.modules=[...p.modules,'focus','featured'];p.off=[...p.off,'focus','featured'];
 }
 for(let k of ['tasks','timers','dates']){
  o[k]=array(d[k],x=>safeItem(x,k,at));distinct(o[k].map(x=>x.id))
 }
 ensure(o.timers.length<=20&&o.timers.every((_,i)=>!d.timers[i].quick));
 o.instant=array(d.instant||[],x=>{
  ensure(x.quick===true&&x.kind==='down'&&x.started>0);
  return {...safeItem(x,'timers',at),quick:true}
 });
 ensure(o.instant.length<=20);distinct(o.timers.concat(o.instant).map(x=>x.id));
 if(p.quickAlert)o.prefs.quickAlert=safeAlert(p.quickAlert);
 if(p.arrivalLooks)o.prefs.arrivalLooks=array(p.arrivalLooks,x=>({name:string(x.name,20),look:safeArrival(x.look)}));
 if(p.arrival)o.prefs.arrival=safeArrival(p.arrival);
 o.history=array(d.history,x=>({id:token(x.id),name:string(x.name,60),kind:choice(x.kind,['up','down','loop']),round:integer(x.round,1,99,1),start:integer(x.start,0,9e14),end:integer(x.end,0,9e14),ms:integer(x.ms,0,9e14),focus:integer(x.focus,0,9e14),done:!!x.done,...(x.quick?{quick:safeQuickLog(x.quick)}:{})}));
 o.trash=array(d.trash,r=>{
  const list=choice(r.list,['tasks','timers','dates']);
  return {list,at:integer(r.at,0,9e14),x:safeItem(r.x,list,at),s:r.s?dateSafe(r.s):''}
 }).filter(t=>t.at>Date.now()-2592000000);
 Object.assign(o.prefs,cleanLook(p));
 if(p.recentColors)o.prefs.recentColors=array(p.recentColors,hexSafe).slice(0,8);

 o.prefs.order=distinct(array(p.order,v=>choice(v,pageIds)));
 ensure(o.prefs.order.length===pageIds.length);
 o.prefs.hidden=distinct(array(p.hidden,v=>choice(v,pageIds)));
 Object.assign(o.prefs,safeLayout(p));
 o.prefs.layoutName=string(p.layoutName||ui('自定义',"Custom"),16);
 o.prefs.profiles=array(p.profiles||[],x=>({name:string(x.name,16),...safeLayout(x)}));
 o.prefs.groups=array(p.groups||groupDefaults(),g=>({id:token(g.id),name:string(g.name,14),...(g.customName===true?{customName:true}:{}),icon:choice(g.icon,storedSymbols),color:integer(g.color,0,swatches.length-1)}));
 distinct(o.prefs.groups.map(g=>g.id));
 for(const [k,v] of Object.entries(p.widgetNames||{})){
  ensure(/^w\d{1,11}$/.test(k));o.prefs.widgetNames[k]=string(v,20)
 }

 o.prefs.view=choice(p.view,['day','week','month']);o.prefs.columns=integer(p.columns,1,2);
 for(let k of ['plan','days'])o.prefs.widgets[k]=safeStyle(p.widgets[k]);
 for(const [k,v] of Object.entries(p.instances||{})){
  ensure(/^w\d{1,11}$/.test(k));o.prefs.instances[k]={...safeStyle(v),kind:choice(v.kind,['plan','days'])}
 }
 o.prefs.looks=array(p.looks||[],x=>({name:string(x.name,18),look:cleanLook(x.look)}));return o;
}

function remapMedia(data,map){
 if(!data||typeof data!=='object')return;
 for(let [k,v] of Object.entries(data)){
  if((k==='pic'||k==='fontKey'||k==='tone'&&isAudioKey(v))&&map[v])data[k]=map[v];
  else if(typeof v==='object')remapMedia(v,map);
 }
}
function reviewImport(inputDoc,local=false){
 try{
  const file=N&&!local?JSON.parse(N.pendingImport()):inputDoc;
  const kind=choice(file.kind,['look','backup']),parsed=JSON.parse(file.data),at=integer(file.at,0,9e14,Date.now());
  const doc=kind==='look'?cleanLook(parsed):cleanDB(parsed,at);
  const keys=local?[]:N?file.keys:Object.keys(file.assets);
  let map={};
  if(!local)for(let k of refs(doc)){
   ensure(keys.includes(k));map[k]=(isAudioKey(k)?'a':k.startsWith('f')?'f':'p')+makeId();
   if(!N)ensure(typeof file.assets[k]==='string'&&/^[A-Za-z0-9+/=]+$/.test(file.assets[k]));
  }
  remapMedia(doc,map);staged={doc,map,kind,assets:file.assets,local};
  showSheet('restore',kind==='look'?ui('应用主题',"Apply theme"):ui('确认恢复',"Confirm restore"),kind==='look'?ui('<p>替换当前主题、字体、页面装饰和导航图标。日程与计时数据将保留。</p>',"<p>Replace the theme, fonts, page styles and icons. Keep your records.</p>"):
   `<div class="summary"><h3>${countLabel(doc.tasks.length,'条安排','event')} · ${countLabel(doc.dates.length,'个计日','date')}</h3><p>${countLabel(doc.timers.length,'个计时器','timer')} · ${countLabel(doc.history.length,'条历史','session')}</p></div><p class="bodycopy">${ui("恢复会覆盖当前数据。备份中未结束的计时会以暂停状态恢复。请确认已保存本地数据。","This replaces your current data. Active timers will be restored paused. Check that you have a backup.")}</p>`,
   `<button class="secondary" onclick="closeSheet()">${ui("取消","Cancel")}</button><button class="primary" onclick="commitImport()">${ui("确认","Confirm ")}${kind==='look'?ui('应用',"Apply"):ui('覆盖',"restore")}</button>`)
 }catch(e){if(N)N.discard();toast(ui('文件内容无效或素材缺失，未作更改',"Invalid file or missing media. Nothing was changed."))}
}
function commitImport(){
 if(!staged)return;
 const {doc,map,kind,assets,local}=staged;
 try{
  if(N&&!local&&!staged.accepted){ensure(N.acceptFiles(JSON.stringify(map)));staged.accepted=true}
  else if(!N){
   const extra=[];
   for(let [k,dest] of Object.entries(map)){
    localStorage.setItem('rixu2-media-'+dest,(isAudioKey(dest)?'data:audio/mpeg':dest.startsWith('f')?'data:font/ttf':'data:image/jpeg')+';base64,'+assets[k]);
    if(isAudioKey(dest))extra.push({key:dest,name:ui('导入的音频','Imported tone')+' '+(extra.length+1),ms:0})
   }
   if(extra.length){loadTones();localStorage.setItem('xinghui-tones',JSON.stringify({items:[...toneLibrary.items,...extra]}))}
  }
  const prev=db;
  if(kind==='look'){db=copy(prev);for(let k of lookKeys)delete db.prefs[k];Object.assign(db.prefs,doc)}
  else db=doc;
  if(!persist(kind==='backup')){db=prev;throw Error()}
  if(kind==='backup'){groupFilter='';pg=active()[0]||'settings';selected=today();view=pref().view;byTime=false;showDone=false}
  if(rescue)finishRecovery();
  closeSheet();draw(true);toast(kind==='look'?ui('已应用主题',"Theme applied"):ui('已恢复备份',"Backup restored"))
 }catch(e){
  if(!N)Object.values(map).forEach(k=>localStorage.removeItem('rixu2-media-'+k));
  toast(ui('恢复失败，请检查剩余空间或重新导入',"Restore failed. Check storage or import again."))
 }
}
