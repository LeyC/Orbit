'use strict';
const languageKey='xinghui-language';
let languageMode='system';
function systemLang(){
 try{return String((window.Rixu&&window.Rixu.systemLanguage&&window.Rixu.systemLanguage())||navigator.language||'zh').toLowerCase().split(/[-_]/)[0]}catch(e){return 'zh'}
}
try{languageMode=(window.Rixu?(window.Rixu.language&&window.Rixu.language()):localStorage.getItem(languageKey))||'system'}catch(e){}
if(!['zh','en','system'].includes(languageMode))languageMode='system';
const languageListeners=[];
function labels(factory){
 const labels=factory();
 languageListeners.push(()=>Object.assign(labels,factory()));
 return labels;
}
function syncLanguage(){
 const next=languageMode==='en'||(languageMode==='system'&&systemLang()!=='zh');
 const changed=english!==next;
 english=next;
 document.documentElement.lang=english?'en':'zh-CN';
 document.title=ui('星回','Xinghui');
 if(changed){
  languageListeners.forEach(fn=>fn());
  if(window.drawDesk)window.drawDesk()
 }
 return changed;
}
syncLanguage();
function langButton(){
 return '<button class="langBtn" id="language" aria-label="'+ui('切换语言','Change language')+'" onclick="languageSheet()"><span lang="zh-CN">中</span><i>/</i>EN</button>';
}
function languageSheet(){
 const choices=[['system',ui('跟随系统','Follow system'),systemLang()==='zh'?'简体中文':'English'],['zh','简体中文',''],['en','English','']];
 const body=choices.map(([id,name,note])=>'<button class="line langRow" data-lang="'+id+'" aria-pressed="'+(id===languageMode)+'" onclick="chooseLanguage(this.dataset.lang)"><b>'+name+'</b><small>'+note+'</small>'+(id===languageMode?icon('check',20):'')+'</button>').join('');
 showSheet('language',ui('语言','Language'),body+'<p class="tip">'+ui('仅切换界面语言，已保存的名称和备注保持原样。','Saved names and notes stay in their original language.')+'</p>')
}
function chooseLanguage(mode){
 if(!['system','en','zh'].includes(mode))return;
 try{
  if(N){if(N.setLanguage&&!N.setLanguage(mode))throw Error()}
  else localStorage.setItem(languageKey,mode);
 }catch(e){toast(ui('未能保存语言设置，请重试','Language was not saved. Try again.'));return}
 languageMode=mode;syncLanguage();closeSheet();
 if(rescue)recoveryPage();else draw();
}
window.addEventListener('languagechange',()=>{
 if(languageMode==='system'&&syncLanguage()&&!failedWrite){if(rescue)recoveryPage();else draw()}
});
const weekdays=()=>english?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:[...dayNames];
const monthName=s=>['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+s.slice(5,7)-1];
function layoutTitle(s){
 if(pref().profiles.some(p=>p.name===s))return s;
 const pair=[['日常','Daily'],['工作','Work'],['学习','Study'],['自定义','Custom']].find(x=>x.includes(s));
 return pair?ui(...pair):s;
}
