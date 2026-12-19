'use strict';
let rescue=false,failedWrite=null,originalData='',lastHealthy=null,copyStale=false,readyUI=false;
const snapshotKey=key+'-verified';
function validated(raw){
 const data=JSON.parse(raw);
 ensure(data&&[1,2,3].includes(data.version)&&data.prefs&&['tasks','dates','timers'].every(k=>Array.isArray(data[k])));
 if(data.version===3)ensure(Array.isArray(data.history)&&Array.isArray(data.trash));
 const result=migrate(data);
 // Use the import validator without replacing live timers with paused copies.
 cleanDB(result,Date.now());
 return result;
}
function read(allowUpgrade=true){
 try{
  const revision=N?N.revision():0,raw=N?N.load():localStorage.getItem(key);
  originalData=raw||'';
  const hasCopy=N?(N.hasCheckpoint&&N.hasCheckpoint()):localStorage.getItem(snapshotKey)!==null;
  if(!raw&&(hasCopy||revision>0))throw Error('missing');
  let next,update=!raw;
  if(raw){
   const meta=JSON.parse(raw);
   update=meta.version!==3||(meta.trash||[]).some(t=>t.at<=Date.now()-2592000000);
   next=validated(raw);
  }else{
   next=initial();
   if(!N&&window.example)window.example(next);
  }
  db=next;rev=revision;
  if(update&&allowUpgrade&&!persist())writeProblem();
  return true;
 }catch(e){enterRecovery();return false}
}
function checkpoint(){
 if(rescue||failedWrite)return;
 const warn=copyStale;
 try{
  if(N){
   if(N.checked&&!N.checked(rev))throw Error('snapshot');
  }else{
   const raw=localStorage.getItem(key);
   if(!raw||raw!==originalData)throw Error('changed');
   let last;
   try{last=JSON.parse(localStorage.getItem(snapshotKey)||'null')}catch(e){}
   if(!last||last.data!==raw)localStorage.setItem(snapshotKey,JSON.stringify({at:Date.now(),data:raw}));
  }
  copyStale=false;
 }catch(e){copyStale=true}
 if(!warn&&copyStale)toast(ui('主数据已保存，恢复副本未更新，请导出备份','Saved. Recovery copy out of date. Export a backup.'));
}
function persist(protect=false){
 if(rescue&&!protect)return false;
 try{
  const data=JSON.stringify(db);
  cleanDB(db,Date.now());
  if(N){
   if(!(protect?N.restore(data,rev):N.save(data,rev)))return false;
   rev++;originalData=data;
  }else{
   const old=localStorage.getItem(key);
   if((old||'')!==originalData)return false;
   if(protect){
    if(rescue&&old)localStorage.setItem(key+'-damaged-'+Date.now(),old);
    else if(old)localStorage.setItem(key+'-previous',JSON.stringify({at:Date.now(),data:old}));
   }
   localStorage.setItem(key,data);originalData=data;rev++;
  }
 }catch(e){return false}
 if(!rescue&&!failedWrite)checkpoint();
 if(!N&&window.refreshPreview&&!rescue)try{window.refreshPreview()}catch(e){}
 return true;
}
function save(){
 if(rescue||failedWrite)return false;
 if(persist())return true;
 writeProblem();return false;
}
// Freeze other edits and retain the exact submitted version until retry or
// explicit dismissal. Keep the underlying form nodes and field values intact.
const editable=['task','date','timer','pageStyle','widget','arrivalStyle','keep','custom'];
function writeProblem(){
 const root=$('saveIssue');
 if(!failedWrite){
  const prompt=isShown($('question'))&&!!$('question').querySelector('input[type=text]');
  failedWrite={rev,kind:modalKind,raw:JSON.stringify(db),focus:document.activeElement,prompt};
 }
 if(originalData)try{db=migrate(JSON.parse(originalData))}catch(e){}
 if(document.activeElement)document.activeElement.blur();
 let conflict=false;
 try{conflict=N?N.revision()!==failedWrite.rev:(localStorage.getItem(key)||'')!==originalData}catch(e){}
 const edit=failedWrite.prompt||editable.includes(failedWrite.kind);
 const title=ui('未能保存','Changes not saved');
 const message=conflict?
  ui('本机记录已在别处更新。将先读取最新记录，以免覆盖。请核对后重新保存。','Records changed elsewhere. Check the latest data before saving again.'):
  ui('请检查剩余空间后重试。重试前，请勿关闭应用。','Check available storage and retry. Stay in the app until this is resolved.');
 const tip=edit?ui('返回编辑时会保留当前表单。','Your form will be kept when you return.'):ui('放弃更改会退回到上一次保存的记录。','Discarding changes reloads the last saved records.');
 root.innerHTML='<div class="prompt" role="alertdialog" aria-modal="true" aria-labelledby="issueTitle"><h2 id="issueTitle">'+title+'</h2><div class="promptBody"><p>'+message+'</p><p>'+tip+'</p></div><div class="row"><button class="secondary" id="backEdit" onclick="cancelRetry()">'+(edit?ui('返回编辑','Back to edit'):ui('放弃更改','Discard changes'))+'</button>'+(conflict?'':'<button id="retrySave" class="primary" onclick="retrySave()">'+ui('重试保存','Retry save')+'</button>')+'</div></div>';
 root.hidden=false;
 for(const el of [shell,modal,$('question'),$('focus'),$('desk')])if(el)el.inert=true;
 ($('retrySave')||$('backEdit')).focus();
}
function endIssue(keepPrompt=false){
 failedWrite=null;$('saveIssue').hidden=true;$('saveIssue').innerHTML='';
 for(const el of [shell,modal,$('question'),$('focus'),$('desk')])if(el)el.inert=false;
 if(!keepPrompt&&isShown($('question')))dismissPrompt();
}
function retrySave(){
 if(!failedWrite)return;
 if(!N&&(localStorage.getItem(key)||'')!==originalData)return writeProblem();
 db=JSON.parse(failedWrite.raw);rev=failedWrite.rev;
 if(!persist())return writeProblem();
 const alertNeeded=!failedWrite.prompt&&((failedWrite.kind==='task'&&$('timed')&&$('timed').checked&&val('lead')!=='-1')||(failedWrite.kind==='date'&&$('alertOn')&&$('alertOn').checked));
 const keep=failedWrite.kind==='widget',nested=failedWrite.prompt&&failedWrite.kind==='task';
 endIssue();checkpoint();
 if(nested)$('category').innerHTML=groupOptions(val('category'));
 else if(!keep)closeSheet();else{draft=widgetStyle(wKind,wId);$('instance').innerHTML=options(widgetLabels(wKind),wId);sample();refreshWidgetPanel()}
 if(focusId&&!byID(allTimers(),focusId))exitFocus();
 draw();toast(ui('已保存','Saved'));if(alertNeeded)ask();
}
function cancelRetry(){
 if(!failedWrite)return;
 const {kind,focus,prompt}=failedWrite;
 endIssue(prompt);
 if(!read(false))return;
 if(!prompt&&!editable.includes(kind))closeSheet();
 view=pref().view;
 if(!active().includes(pg)&&pg!=='settings')pg=active()[0]||'settings';
 draw();
 if(focus&&focus.isConnected&&focus.tagName==='INPUT')focus.focus();
}
function enterRecovery(){
 rescue=true;failedWrite=null;readyUI=false;
 try{if(N){if(N.isolate)N.isolate();rev=N.revision()}else rev=0}catch(e){}
 db=initial();pg='settings';view='day';focusId='';modalKind='';staged=null;
 for(const el of [modal,$('question'),$('focus'),$('saveIssue')]){
  el.hidden=true;el.innerHTML='';el.inert=false;el.removeAttribute('data-exit')
 }
 shell.hidden=true;document.body.classList.add('isolated');
 lastHealthy=null;
 try{
  const copy=JSON.parse((N?N.checkpoint():localStorage.getItem(snapshotKey))||'null');
  if(copy&&copy.data){validated(copy.data);lastHealthy=copy}
 }catch(e){}
 recoveryPage();
}
function recoveryPage(){
 const root=$('rescue');
 const title=ui('紧急恢复','Emergency recovery');
 const note=ui('本机记录无法正常读取。已暂停写入，不会用空白数据覆盖原记录。请选择恢复来源，核对内容后再确认。','Local records could not be read. Writes are paused. Choose a recovery source and review it before confirming.');
 let when='';
 if(lastHealthy)when=new Date(lastHealthy.at).toLocaleString(english?locale:'zh-CN');
 let undo=false;try{undo=!!previousBackup().at}catch(e){}
 root.innerHTML='<div class="lifeboat"><div class="row between"><b>'+ui('星回','Orbit')+'</b>'+langButton()+'</div><h1>'+title+'</h1><p>'+note+'</p>'+
 (lastHealthy?'<button id="lastGood" class="primary" onclick="useCheckpoint()">'+ui('恢复最近正常副本','Restore last good copy')+'</button><small>'+esc(when)+'</small>':'<p>'+ui('没有可读取的正常副本，可从备份文件恢复。','No usable local copy. Restore a backup file instead.')+'</p>')+
 '<button id="rescueImport" class="secondary" onclick="importDoc(\'backup\')">'+ui('从文件恢复','Restore from file')+'</button>'+
 (undo?'<button class="secondary" onclick="undoImport()">'+ui('恢复上次覆盖前的数据','Use pre-restore copy')+'</button>':'')+
 (originalData?'<button id="salvage" class="secondary" onclick="exportOriginal()">'+ui('导出原始记录','Export original records')+'</button>':'')+
 '<p>'+ui('恢复前会单独封存现有原始记录。运行中的计时将暂停。原始记录用于排查，不能作为正常备份导入。','Original records are archived separately before recovery. Running timers will pause. Raw records are for diagnosis, not for normal import.')+'</p></div>';
 root.hidden=false;
}
function useCheckpoint(){
 try{const d=validated(lastHealthy.data);reviewImport({kind:'backup',data:JSON.stringify(d),at:lastHealthy.at},true)}
 catch(e){toast(ui('副本不可用，请选择其他文件','Copy unavailable. Choose a file.'))}
}
function exportOriginal(){
 if(!rescue||!originalData)return;
 if(N){N.exportDoc('original',originalData);return}
 const a=document.createElement('a');
 a.download=ui('星回','Orbit')+'-original-'+Date.now()+'.json';
 a.href=URL.createObjectURL(new Blob([originalData],{type:'application/json'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function finishRecovery(){
 rescue=false;readyUI=true;lastHealthy=null;
 $('rescue').hidden=true;$('rescue').innerHTML='';
 document.body.classList.remove('isolated');shell.hidden=false;shell.inert=false;
 if(window.drawDesk)window.drawDesk();
 checkpoint()
}
