'use strict';
const languageKey='xinghui-language';
const languages={zh:'简体中文','zh-Hant':'繁體中文',en:'English',fr:'Français',de:'Deutsch',es:'Español',ja:'日本語',ko:'한국어'};
const supported=mode=>mode==='system'||Object.prototype.hasOwnProperty.call(languages,mode);
let languageMode='system';
function systemLang(){
 try{
  const tag=String((window.Rixu&&window.Rixu.systemLanguage&&window.Rixu.systemLanguage())||navigator.language||'zh').toLowerCase().replace(/_/g,'-');
  const code=tag.split('-')[0];
  if(code==='zh'&&(/^zh-hant(?:-|$)/.test(tag)||/^zh-(tw|hk|mo)(?:-|$)/.test(tag)))return 'zh-Hant';
  return supported(code)&&code!=='system'?code:'en'
 }catch(e){return 'zh'}
}
const dateCache=new Map();
function formatted(s,kind){
 let fmt=dateCache.get(kind);
 if(!fmt){
  const options={weekday:{weekday:'short'},month:{month:'short'},yearMonth:{month:'short',year:'numeric'},date:{day:'numeric',month:'short'},full:{day:'numeric',month:'short',year:'numeric'},numeric:{day:'numeric',month:'numeric'}};
  fmt=new Intl.DateTimeFormat(locale,options[kind]);dateCache.set(kind,fmt)
 }
 return fmt.format(local(s))
}
try{languageMode=(window.Rixu?(window.Rixu.language&&window.Rixu.language()):localStorage.getItem(languageKey))||'system'}catch(e){}
if(!supported(languageMode))languageMode='system';
const languageListeners=[];
function labels(factory){
 const labels=factory();
 languageListeners.push(()=>Object.assign(labels,factory()));
 return labels;
}
function syncLanguage(){
 const next=languageMode==='system'?systemLang():languageMode;
 const changed=locale!==next;
 locale=next;english=locale!=='zh';
 if(changed)dateCache.clear();
 document.documentElement.lang=english?locale:'zh-CN';
 document.title=ui('星回','Orbit');
 if(changed){
  languageListeners.forEach(fn=>fn());
  if(window.drawDesk)window.drawDesk()
 }
 return changed;
}
syncLanguage();
function langButton(){
 return `<button class="langBtn" id="language" aria-label="${ui('切换语言','Change language')}" onclick="languageSheet()"><svg viewBox="0 0 24 24" fill="none" width="18" height="18" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>${locale==='zh-Hant'?'繁中':locale.toUpperCase()}</button>`
}
function languageSheet(){
 const choices=[['system',ui('跟随系统','Follow system'),languages[systemLang()]],...Object.entries(languages).map(([id,title])=>[id,title,''])];
 const body=choices.map(([id,name,note])=>'<button class="line langRow" data-lang="'+id+'" aria-pressed="'+(id===languageMode)+'" onclick="chooseLanguage(this.dataset.lang)"><b lang="'+(id==='system'?locale:id)+'">'+name+'</b><small>'+note+'</small>'+(id===languageMode?icon('check',20):'')+'</button>').join('');
 showSheet('language',ui('语言','Language'),body+'<p class="tip">'+ui('仅切换界面语言，已保存的名称和备注保持原样。','Saved names and notes stay in their original language.')+'</p>')
}
function chooseLanguage(mode){
 if(!supported(mode))return;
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
const weekdays=()=>localized()?range(7).map(i=>formatted('2024-01-0'+(i+1),'weekday')):english?['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:[...dayNames];
const monthName=s=>localized()?formatted(s.length===7?s+'-01':s,'month'):['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+s.slice(5,7)-1];
function layoutTitle(s){
 if(pref().profiles.some(p=>p.name===s))return s;
 const pair=[['日常','Daily'],['工作','Work'],['学习','Study'],['自定义','Custom']].find(([z,e])=>[z,e,...(catalog[e]||[])].includes(s));
 return pair?ui(...pair):s;
}
