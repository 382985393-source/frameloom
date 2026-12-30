'use strict';
const Media=(()=>{
  const hz=48000;
  const asData=blob=>new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onerror=reject;r.onload=()=>resolve(r.result);r.readAsDataURL(blob);
  });
  async function image(data){
    if(!data)return null;
    const f=await (await fetch(data)).blob();
    const pic=await createImageBitmap(f);
    if(pic.width*pic.height>40000000){pic.close();throw Error('image')}
    return pic;
  }
  async function audio(data){
    if(!data)return null;
    const bytes=await (await fetch(data)).arrayBuffer();
    const reader=new OfflineAudioContext(1,1,hz);
    const input=await reader.decodeAudioData(bytes);
    if(input.duration>600||input.duration<.05)throw Error('audio');
    const count=Math.min(hz*120,input.length),mono=new Float32Array(count);
    for(let i=0;i<input.numberOfChannels;i++){
      const ch=input.getChannelData(i);
      for(let k=0;k<count;k++)mono[k]+=ch[k]/input.numberOfChannels;
    }
    return mono;
  }
  function asWav(pcm){
    const buffer=new ArrayBuffer(44+pcm.length*2),out=new DataView(buffer);
    function tag(i,name){for(const ch of name)out.setUint8(i++,ch.charCodeAt(0))}
    tag(0,'RIFF');out.setUint32(4,buffer.byteLength-8,true);tag(8,'WAVEfmt ');
    for(const [offset,value] of [[16,16],[24,hz],[28,hz*2],[40,pcm.length*2]])out.setUint32(offset,value,true);
    for(const [offset,value] of [[20,1],[22,1],[32,2],[34,16]])out.setUint16(offset,value,true);
    tag(36,'data');
    for(let i=0;i<pcm.length;i++)out.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,pcm[i]))*32767),true);
    return new Blob([buffer],{type:'audio/wav'});
  }
  async function narration(parts,s){
    const duration=s.duration;
    if(parts.length!==s.lines.length)throw Error('narration');
    const samples=new Float32Array(duration*hz);
    for(let i=0;i<parts.length;i++){
      if(!parts[i])continue;
      const stride=Math.round(Cut.span(s,i)*hz),start=Math.round(Cut.start(s,i)*hz);
      const track=await audio('data:audio/wav;base64,'+parts[i]);
      const n=Math.min(track.length,stride-Math.min(9600,stride*.12))|0;
      for(let j=0;j<n;j++){
        const pos=j*track.length/n,a=Math.floor(pos),r=pos-a;
        samples[start+2400+j]=(track[a]*(1-r)+(track[a+1]||0)*r)*Math.min(1,j/100,(n-j)/100);
      }
    }
    return {pcm:samples,url:await asData(asWav(samples))};
  }
  function mix(track,state){
    if(!track||!state.volume)return null;
    const out=new Float32Array(hz*state.duration);
    const n=state.loopAudio?out.length:Math.min(out.length,track.length);
    const gain=state.volume/100;
    for(let i=0;i<n;i++)out[i]=track[i%track.length]*gain*Math.min(1,(n-i)/500);
    return out;
  }
  let context,node,buffer,latest;
  function stop(){
    if(node){try{node.stop()}catch{}node.disconnect();node=null}
  }
  function play(track,s,time){
    stop();
    if(!track)return;
    if(!context)context=new AudioContext({sampleRate:hz});
    if(context.state==='suspended')context.resume();
    if(latest!==track){
      buffer=context.createBuffer(1,track.length,hz);
      buffer.copyToChannel(track,0);latest=track;
    }
    if(!s.loopAudio&&time>=buffer.duration)return;
    node=context.createBufferSource();node.buffer=buffer;node.loop=s.loopAudio;
    const gain=context.createGain();gain.gain.value=s.volume/100;
    node.connect(gain);gain.connect(context.destination);node.start(0,time%buffer.duration);
  }
  function drawWave(el,track,s){
    const pen=el.getContext('2d'),w=el.width,h=el.height;
    pen.clearRect(0,0,w,h);pen.fillStyle='#b8a4ff';
    for(let i=0;i<w;i+=4){
      let peak=0;
      const start=Math.round(i/w*hz*s.duration);
      for(let j=0;j<1400;j+=13){
        let k=start+j;
        if(s.loopAudio)k%=track.length;
        peak=Math.max(peak,Math.abs(track[k]||0));
      }
      const size=Math.min(h-2,1+peak*h*1.25*s.volume/100);
      pen.fillRect(i,(h-size)/2,2,size);
    }
  }
  function bounds(w,h,pic,s){
    const width=Math.min(w*s.picWidth/100,h*pic.width/pic.height);
    const height=width*pic.height/pic.width;
    return {x:Math.min(w-width,Math.max(0,w*s.x-width/2)),y:Math.min(h-height,Math.max(0,h*s.y-height/2)),width,height};
  }
  function paint(ctx,bitmap,s,at,pic){
    const w=ctx.canvas.width,h=ctx.canvas.height;
    ctx.save();
    ctx.drawImage(bitmap,0,0,w,h);
    if(pic){
      const p=bounds(w,h,pic,s);
      ctx.globalAlpha=s.opacity/100;
      ctx.drawImage(pic,p.x,p.y,p.width,p.height);ctx.globalAlpha=1;
    }
    const i=Cut.index(s,at),q=s.shots?.[i];
    if(s.subs){
      const line=s.lines[i].trim();
      if(line){
        const families={sans:'"Segoe UI","Microsoft YaHei UI",sans-serif',serif:'Georgia,"SimSun",serif',mono:'Consolas,"Microsoft YaHei UI",monospace'};
        if(q&&Cut.kinds.includes(q.source)){
          Motion.title(ctx,s,at,i,families);
        }else{
          let size=s.size*Math.min(w,h)/1080,rows;
          const width=w*.86;
          do{
            ctx.font='600 '+size+'px '+families[s.font];
            rows=[''];
            for(const word of line.match(/[A-Za-z0-9]+(?:[.’'-][A-Za-z0-9]+)*|./gu)||[]){
              const run=ctx.measureText(word).width<=width?[word]:Array.from(word);
              for(const ch of run){
                const i=rows.length-1;
                if(rows[i]&&ctx.measureText(rows[i]+ch).width>width)rows.push(ch.trimStart());
                else rows[i]+=ch;
              }
            }
            if(rows.length<=3||size<18)break;
            size*=.91;
          }while(true);
          const leading=size*1.34,baseline=s.position==='bottom'?h*.916-(rows.length-1)*leading:s.position==='middle'?h*.5-(rows.length-1)*leading/2:h*.092;
          ctx.textAlign='center';ctx.textBaseline='middle';
          if(s.backdrop==='box'){
            const bw=Math.max(...rows.map(r=>ctx.measureText(r).width))+1.04*size;
            ctx.fillStyle='rgba(9,10,18,.76)';ctx.beginPath();
            ctx.roundRect((w-bw)/2,baseline-leading*.61,bw,(rows.length+.22)*leading,size*.21);ctx.fill();
          }else if(s.backdrop==='shadow'){
            ctx.shadowBlur=size*.17;ctx.shadowColor='#000000ee';ctx.shadowOffsetY=.045*size;
            ctx.lineWidth=.07*size;ctx.lineJoin='round';ctx.strokeStyle='rgba(0,0,0,.42)';
          }
          ctx.fillStyle=s.color;
          rows.forEach((r,i)=>{
            if(s.backdrop==='shadow')ctx.strokeText(r,w/2,baseline+i*leading);
            ctx.fillText(r,w/2,baseline+i*leading);
          });
        }
      }
    }
    ctx.restore();
    if(q){
      const local=at-Cut.start(s,i);
      const edge=Math.min(i>0?local:1,i<s.shots.length-1?q.seconds-local:1);
      if(edge<.15){
        ctx.save();ctx.fillStyle='#090b1a';ctx.globalAlpha=.84*(1-clamp(edge/.15,0,1))**2;
        ctx.fillRect(0,0,w,h);ctx.restore();
      }
    }
  }
  async function sound(samples,signal){
    if(!samples)return;
    if(!window.AudioEncoder)throw Error('audioEncoder');
    for(const [id,type,step] of [['mp4a.40.2','aac',1024],['opus','opus',960]]){
      const config={codec:id,numberOfChannels:1,sampleRate:hz,bitrate:128000};
      if(!await AudioEncoder.isConfigSupported(config).then(x=>x.supported,()=>false))continue;
      let failed=false;
      const list=[];
      const encoder=new AudioEncoder({output:(chunk,meta)=>list.push([chunk,meta]),error:()=>{failed=true}});
      try{
        encoder.configure(config);
        for(let i=0;i<samples.length;i+=step){
          signal.throwIfAborted();
          if(failed)throw Error('audioEncoder');
          const pcm=samples.subarray(i,i+step);
          const data=new AudioData({format:'f32',numberOfChannels:1,sampleRate:hz,numberOfFrames:pcm.length,timestamp:Math.round(i*1e6/hz),data:pcm});
          try{encoder.encode(data)}finally{data.close()}
          if(encoder.encodeQueueSize>48)await new Promise(r=>setTimeout(r,4));
        }
        await encoder.flush();
        if(!list.length||failed)throw Error('audioEncoder');
        return {spec:{codec:type,sampleRate:hz,numberOfChannels:1},write(mux){
          for(const [chunk,meta] of list){
            const t=chunk.timestamp-list[0][0].timestamp;
            if(t<samples.length*1e6/hz)mux.addAudioChunk(chunk,meta,t);
          }
        }};
      }finally{if(encoder.state!=='closed')encoder.close()}
    }
    throw Error('audioEncoder');
  }
  async function movie(scene,s,pic,track,size,fps,signal,update){
    if(!window.VideoEncoder||!window.VideoFrame)throw Error('videoEncoder');
    const short=size,long=Math.round(size*16/9/2)*2,tall=s.ratio==='9:16';
    const width=tall?short:long,height=tall?long:short;
    const config={codec:size===1080?'avc1.420028':'avc1.42001f',width,height,framerate:fps,bitrate:Math.round(width*height*fps*.157),avc:{format:'avc'},latencyMode:'realtime'};
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('videoEncoder');
    const audioTrack=await sound(mix(track,s),signal);
    const target=new Mp4Muxer.ArrayBufferTarget();
    const mux=new Mp4Muxer.Muxer({target,video:{codec:'avc',width,height,frameRate:fps},...(audioTrack?{audio:audioTrack.spec}:{}),fastStart:'in-memory'});
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false});
    let failed=false;
    const encoder=new VideoEncoder({output:(chunk,meta)=>{try{mux.addVideoChunk(chunk,meta)}catch{failed=true}},error:()=>{failed=true}});
    try{
      encoder.configure(config);
      const count=s.duration*fps;
      let last=0;
      for(let i=0;i<count;i++){
        signal.throwIfAborted();
        if(failed)throw Error('videoEncoder');
        const frame=await scene.frame(i/count*scene.meta.duration,s.labels);
        try{paint(ctx,frame.bitmap,s,i/fps,pic)}finally{frame.bitmap.close()}
        const t=Math.round(i*1e6/fps);
        const v=new VideoFrame(canvas,{timestamp:t,duration:Math.round((i+1)*1e6/fps)-t});
        try{encoder.encode(v,{keyFrame:i%(2*fps)===0})}finally{v.close()}
        if(encoder.encodeQueueSize>6)await encoder.flush();
        if(i+1===count||performance.now()-last>120){last=performance.now();update(i+1,count);await new Promise(r=>setTimeout(r,0))}
      }
      await encoder.flush();signal.throwIfAborted();
      if(failed)throw Error('videoEncoder');
      audioTrack?.write(mux);mux.finalize();
      return new Blob([target.buffer],{type:'video/mp4'});
    }finally{if(encoder.state!=='closed')encoder.close();canvas.width=1;canvas.height=1}
  }
  return {asData,image,audio,narration,play,stop,drawWave,bounds,paint,movie};
})();
