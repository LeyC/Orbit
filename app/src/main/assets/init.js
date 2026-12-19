
function startUI(){
 try{
  syncClock();if(!read())return;
  view=pref().view;pg=active()[0]||'settings';draw(true);readyUI=true;
  if(!failedWrite){checkpoint();if(N&&N.check)N.check();tick()}
 }catch(e){enterRecovery()}
}
startUI();
setInterval(tick,400);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncClock();tick()}});
window.addEventListener('focus',()=>{if(!N)tick()});
const systemDark=matchMedia('(prefers-color-scheme:dark)');
if(systemDark.addEventListener)systemDark.addEventListener('change',()=>{if(!rescue)applyTheme()});
