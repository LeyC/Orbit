'use strict';
// Original short motifs. Render the same samples into Android resources and
// the offline browser preview, without reading files from the user's device.
function renderChime(key,rate=24000){
 const phrases={
  bamboo:[[0,587],[.24,740],[.54,880],[.75,1175],[1.27,880],[1.55,740],[1.92,587],[2.28,880]],
  dew:[[0,1319],[.18,1760],[.81,1047],[1.1,1568],[1.82,1175],[2,1760],[2.66,1319]],
  dawn:[[0,392],[.5,494],[1.02,587],[1.5,784],[2.06,988],[2.68,1175]],
  orbit:[[0,523],[.32,784],[.49,1047],[.91,784],[1.26,622],[1.54,932],[1.77,1245],[2.16,932],[2.5,784],[2.82,1047]],
  echo:[[0,466],[.76,698],[1.52,466],[2.28,698],[2.71,932]],
  beacon:[[0,880],[.21,1175],[.42,880],[.63,1175],[1.35,880],[1.56,1175],[1.77,880],[1.98,1175],[2.7,1319],[2.91,1319]],
  bell:[[0,659],[.48,988],[1.55,659],[2.03,988]],
  harp:[[0,440],[.21,554],[.42,659],[.68,880],[1.42,554],[1.65,659],[1.89,880],[2.14,1109]],
  pulse:[[0,784],[.25,784],[.5,1047],[1.2,784],[1.45,784],[1.7,1047],[2.4,784],[2.65,784],[2.9,1047]]
 };
 const notes=phrases[key]||phrases.bell,short=['pulse','beacon'].includes(key),soft=['harp','bamboo','dew','orbit'].includes(key);
 const times=short ? .19 : soft?1.27:1.72;
 const samples=new Float32Array(Math.ceil(rate*(notes[notes.length-1][0]+times)));
 for(const [at,f] of notes){
  const first=Math.round(at*rate);
  for(let i=0;i<times*rate;i++){
   const t=i/rate,p=t*2*Math.PI*f;
   const env=Math.min(1,t/.012,(times-t)/.043)*Math.exp(-(short?2:soft?4.5:3.45)*t);
   if(key==='bamboo'||key==='dawn'){
    samples[first+i]+=Math.sin(p+.22*Math.sin(p*2))*Math.min(1,t/.05)*env*(1+.075*Math.sin(33*t));continue
   }
   if(key==='echo'||key==='dew'){
    samples[first+i]+=env*(Math.sin(p)+.25*Math.sin(p*2.71)+.16*Math.sin(p*3.99));continue
   }
   samples[first+i]+=env*(Math.sin(p)+.21*Math.sin(p*(soft?2:2.006))+.075*Math.sin(p*(short?3:3.01)))
  }
 }
 let peak=0;for(const n of samples)peak=Math.max(peak,Math.abs(n));
 for(let i=0;i<samples.length;i++)samples[i]*=.74/peak;
 return samples
}
if(typeof module!=='undefined')module.exports=renderChime;
