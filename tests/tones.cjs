const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const render=require('../app/src/main/assets/sounds.js');
const out=path.resolve(__dirname,'../app/src/main/res/raw');
if(process.argv.includes('--write'))fs.mkdirSync(out,{recursive:true});
const rate=24000;
for(const key of ["bell","harp","pulse","bamboo","dew","dawn","orbit","echo","beacon"]){
 const samples=render(key,rate),wav=Buffer.alloc(44+samples.length*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);
 let energy=0;
 for(let i=0;i<samples.length;i++){
  const v=samples[i];assert.ok(Math.abs(v)<.9);energy+=v*v;
  wav.writeInt16LE(Math.round(v*32767),44+i*2)
 }
 const rms=Math.sqrt(energy/samples.length);
 assert.ok(rms>.07&&rms<.55&&samples.length>rate*2&&samples.length<rate*5);
 const file=path.join(out,key+'.wav');
 if(process.argv.includes('--write'))fs.writeFileSync(file,wav);
 assert.ok(wav.equals(fs.readFileSync(file)));
 console.log(key,(samples.length/rate).toFixed(2)+'s','rms',rms.toFixed(2))
}
