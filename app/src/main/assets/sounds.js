'use strict';
// Original short motifs. Render the same samples into Android resources and
// the offline browser preview, without reading files from the user's device.
function renderChime(key,rate=24000){
 const phrases={
  bell:[[0,659],[.48,988],[1.55,659],[2.03,988]],
  harp:[[0,440],[.21,554],[.42,659],[.68,880],[1.42,554],[1.65,659],[1.89,880],[2.14,1109]],
  pulse:[[0,784],[.25,784],[.5,1047],[1.2,784],[1.45,784],[1.7,1047],[2.4,784],[2.65,784],[2.9,1047]]
 };
 const notes=phrases[key]||phrases.bell,short=key==='pulse',soft=key==='harp';
 const times=short ? .19 : soft?1.27:1.72;
 const samples=new Float32Array(Math.ceil(rate*(notes[notes.length-1][0]+times)));
 for(const [at,f] of notes){
  const first=Math.round(at*rate);
  for(let i=0;i<times*rate;i++){
   const t=i/rate,p=t*2*Math.PI*f;
   const env=Math.min(1,t/.012,(times-t)/.043)*Math.exp(-(short?2:soft?4.5:3.45)*t);
   samples[first+i]+=env*(Math.sin(p)+.21*Math.sin(p*(soft?2:2.006))+.075*Math.sin(p*(short?3:3.01)))
  }
 }
 let peak=0;for(const n of samples)peak=Math.max(peak,Math.abs(n));
 for(let i=0;i<samples.length;i++)samples[i]*=.74/peak;
 return samples
}
if(typeof module!=='undefined')module.exports=renderChime;
