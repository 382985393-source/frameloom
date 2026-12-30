const {verify}=require('./env.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
verify(async(p,origin)=>{
 const target=process.argv[2]||'all'
 const list=target==='all'?Array.from({length:133},(_,n)=>n+1):target.split(',').map(Number)
 await p.goto(origin+'/test')
 const result=[],file='.work/qa/styles-'+Date.now()+'.jsonl'
 const tools=await p.evaluate(async()=>({video:!!window.VideoEncoder,audio:!!window.AudioEncoder,aac:!!(await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',numberOfChannels:1,sampleRate:48000,bitrate:128000})).supported,webgl:!!document.createElement('canvas').getContext('webgl2')}))
 console.log(file,tools)
 for(const n of list){
  for(const ratio of ['16:9','9:16']){
   const row=await p.evaluate(async({n,ratio})=>{
    const s=new StudioScene(document.getElementById('root'))
    try{
     const m=await s.open(n,ratio),samples=[]
     const canvas=document.createElement('canvas');canvas.width=98;canvas.height=70
     const ctx=canvas.getContext('2d',{willReadFrequently:true})
     for(const k of [.245,.643]){
      const v=await s.frame(k*m.duration)
      ctx.drawImage(v.bitmap,0,0,98,70);v.bitmap.close()
      const data=ctx.getImageData(0,0,98,70).data
      let hash=1
      for(let x=0;x<data.length;x+=4)hash=Math.imul(hash,31)+(data[x]+data[x+1]*2+data[x+2])|0
      samples.push({hash,colors:new Set(new Uint32Array(data.buffer)).size,text:v.labels.slice(0,4)})
     }
     return {n,ratio,ok:(m.width>m.height)===(ratio==='16:9')&&samples[0].hash!==samples[1].hash&&samples.some(x=>x.colors>8),m,samples}
    }catch(e){return {n,ratio,ok:false,msg:e.message}}
    finally{s.close()}
   },{n,ratio})
   fs.appendFileSync(file,JSON.stringify(row)+'\n')
   if(!row.ok)console.log('failed',n,ratio,row.msg||row.samples.map(x=>x.colors))
   result.push(row)
  }
  if(n%20===0)console.log('tested',n)
 }
 console.log('passed',result.filter(x=>x.ok).length,'/',result.length)
 assert.ok(result.every(x=>x.ok))
}).catch(e=>{console.error(e);process.exitCode=1})

