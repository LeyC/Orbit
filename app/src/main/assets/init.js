
syncClock();read();view=pref().view;pg=active()[0]||'settings';draw(true);tick();
setInterval(tick,400);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncClock();tick()}});
window.addEventListener('focus',()=>{if(!N)tick()});
const systemDark=matchMedia('(prefers-color-scheme:dark)');
if(systemDark.addEventListener)systemDark.addEventListener('change',()=>applyTheme());
