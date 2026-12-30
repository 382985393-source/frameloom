/* FrameLoom | trusted packaged templates only. The scene has an opaque origin, no file access and no host API. */
'use strict';
(() => {
  function sceneHost() {
    let work, pen, loaded=false, failed=false;
    const post=(type,payload={},transfer=[])=>parent.postMessage({type,...payload},'*',transfer);
    function fault(){ if(!failed){failed=true;post('fault')} }
    window.addEventListener('error',fault);
    window.addEventListener('unhandledrejection',fault);
    let strings=new Set(), replacements=new Map();
    // Record live canvas labels. Substitute literal text only, keeping its original width.
    const proto=CanvasRenderingContext2D.prototype, measure=proto.measureText;
    for(const method of ['fillText','strokeText']){
      const native=proto[method];
      proto[method]=function(text,x,y,limit){
        const original=String(text), key=original.trim();
        const editable=key.length>=2&&key.length<=120&&/[a-z\u4e00-\u9fff]/i.test(key)
          && !/EOX|Holland|sentinel|copyright|NASA|license|credits?|attribution|mapzen|CC BY|creativecommons|©|https?:/i.test(key);
        if(editable&&strings.size<96)strings.add(key);
        if(editable&&replacements.has(key)){
          const w=measure.call(this,original).width;
          return native.call(this,replacements.get(key),x,y,Math.min(limit||Infinity,Math.max(1,w*1.06)));
        }
        return native.apply(this,arguments);
      };
    }
    const url=source=>URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    async function boot({parts,data,ratio}){
      window.__params='capture=1&hud=0&aspect='+ratio;
      const imports={};
      for(const [id,code] of Object.entries(parts))imports[id]=url(code);
      const map=document.createElement('script');
      map.type='importmap';map.textContent=JSON.stringify({imports});document.head.append(map);
      for(const block of data.blocks)document.body.insertAdjacentHTML('beforeend',block);
      await Promise.all([...document.images].map(pic=>pic.decode()));
      await import(url(data.js));
      const stage=window.STAGE;
      if(!stage||!window.READY||!window.seekTo)throw Error();
      stage.playing=false;cancelAnimationFrame(stage._rafId);
      work=document.createElement('canvas');
      work.width=stage.W;work.height=stage.H;
      pen=work.getContext('2d',{alpha:false});
      const text=c=>String(c?.text||c?.title||'').trim().slice(0,145);
      const captions=(stage.meta.captions||[]).map(text).filter(Boolean);
      const chapters=(stage.meta.chapters||[]).map(text).filter(Boolean);
      loaded=true;
      post('ready',{duration:stage.meta.duration,width:stage.W,height:stage.H,captions,chapters});
    }
    async function frame({time,labels,id}){
      if(!loaded)throw Error();
      const stage=window.STAGE;
      strings.clear();replacements=new Map(labels);
      window.seekTo(Math.max(0,Math.min(time,stage.meta.duration-.0001)));
      pen.fillStyle=stage.meta.bg||'#121218';pen.fillRect(0,0,work.width,work.height);
      for(const layer of document.querySelectorAll('#explainer-stage-wrapper canvas')){
        if(layer.width&&layer.height)pen.drawImage(layer,0,0,work.width,work.height);
      }
      const bitmap=await createImageBitmap(work);
      post('frame',{id,bitmap,labels:[...strings]},[bitmap]);
    }
    window.addEventListener('message',evt=>{
      if(evt.source!==parent||failed)return;
      if(evt.data?.cmd==='init'&&!work)boot(evt.data).catch(fault);
      if(evt.data?.cmd==='draw')frame(evt.data).catch(fault);
    });
    post('online');
  }
  const modules=new Map();
  const templatePage='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\' blob:;style-src \'unsafe-inline\';img-src blob: data:;connect-src blob: data:;worker-src blob:;base-uri \'none\';form-action \'none\'"><body><script>('+sceneHost.toString()+')()<\/script>';
  async function read(url,format){
    const r=await fetch('kit/'+url,{credentials:'omit',redirect:'error'});
    if(!r.ok)throw Error('resource');
    return r[format]();
  }
  function base64(blob){
    return new Promise((resolve,reject)=>{
      const io=new FileReader();
      io.onload=()=>resolve(io.result.split(',')[1]);
      io.onerror=reject;
      io.readAsDataURL(blob);
    });
  }
  async function source(n){
    if(!Number.isInteger(n)||n<1||n>133)throw Error('index');
    const data=await read('scenes/'+n+'.json','json');
    const parts={};
    await Promise.all(data.deps.map(async id=>{
      if(!/^motion\d+$/.test(id))throw Error('module');
      if(!modules.has(id))modules.set(id,await read('modules/'+id+'.js','text'));
      parts[id]=modules.get(id);
    }));
    const files=await Promise.all((data.files||[]).map(async file=>{
      if(!/^\d+-\d+\.(glb|jpg|webp|png)$/.test(file))throw Error('media');
      return base64(await read('scenes/'+file,'blob'));
    }));
    const embed=code=>code.replace(/@@MEDIA(\d+)@@/g,(_,i)=>files[Number(i)]);
    if(files.length){data.js=embed(data.js);data.blocks=data.blocks.map(embed)}
    return {data,parts};
  }
  class StudioScene {
    constructor(root){
      this.root=root;this.sequence=0;this.busy=null;
      this.message=e=>{
        if(!this.node||e.source!==this.node.contentWindow||!e.data)return;
        const d=e.data;
        if(d.type==='online'){
          this.send({cmd:'init',...this.input});this.input=null;
        }else if(d.type==='fault'){
          this.failed=true;this.busy?.end(false,Error('scene'));
        }else if(d.type==='ready'&&this.busy?.kind==='loading'){
          this.busy.end(true,d);
        }else if(d.type==='frame'){
          if(this.busy?.id===d.id)this.busy.end(true,d);
          else d.bitmap?.close();
        }
      };
      addEventListener('message',this.message);
    }
    close(){
      this.busy?.end(false,Error('closed'));
      this.dead=true;this.node?.remove();this.node=null;
      removeEventListener('message',this.message);
    }
    send(d){this.node.contentWindow.postMessage(d,'*')}
    wait(kind,id){
      return new Promise((resolve,reject)=>{
        const end=(ok,value)=>{clearTimeout(timer);this.busy=null;ok?resolve(value):reject(value)};
        const timer=setTimeout(()=>end(false,Error('timeout')),20000);
        this.busy={kind,id,end};
      });
    }
    async open(n,ratio){
      this.input={...await source(n),ratio};
      if(this.dead)throw Error('closed');
      this.node=document.createElement('iframe');
      this.node.sandbox='allow-scripts';
      this.node.tabIndex=-1;
      this.node.srcdoc=templatePage;
      const promise=this.wait('loading',0);
      this.root.replaceChildren(this.node);
      this.meta=await promise;
      return this.meta;
    }
    frame(time,labels=[]){
      if(this.busy||this.dead||this.failed||!this.meta)return Promise.reject(Error('unavailable'));
      const id=++this.sequence,promise=this.wait('drawing',id);
      this.send({cmd:'draw',time,labels,id});
      return promise;
    }
  }
  window.StudioScene=StudioScene;
})();

