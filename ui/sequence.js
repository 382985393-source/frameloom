'use strict';
// Schema 1 is a single template. Schema 2 stores an ordered cut of local resources.
const Cut=(()=>{
  const max=12;
  const kinds=['dawn','orbit','signal'];
  function start(s,i){
    if(!s.shots)return i*s.duration/s.lines.length;
    let t=0;for(let j=0;j<i;j++)t+=s.shots[j].seconds;
    return t;
  }
  function span(s,i){return s.shots?s.shots[i].seconds:s.duration/s.lines.length}
  function index(s,t){
    let end=0;
    for(let i=0;i<s.lines.length-1;i++){
      end+=span(s,i);if(t+1e-7<end)return i;
    }
    return s.lines.length-1;
  }
  function retime(s,duration){
    if(s.shots){
      let left=Math.max(s.shots.length,duration),old=s.duration;
      for(const [i,shot] of s.shots.entries()){
        const n=clamp(Math.round(shot.seconds*left/old),1,left-(s.shots.length-i-1));
        old-=shot.seconds;left-=n;shot.seconds=n;
      }
    }
    s.duration=duration;
  }
  function rangeOK(q){
    return !('range' in q)||(Number.isInteger(q.source)&&q.source>=1&&q.source<=133&&
      Array.isArray(q.range)&&q.range.length===2&&q.range.every(Number.isFinite)&&
      q.range[0]>=0&&q.range[1]<=list[q.source-1].dur&&q.range[1]-q.range[0]>=.099999);
  }
  function read(raw){
    if(!Array.isArray(raw.shots)||raw.n!==0||!raw.shots.length||raw.shots.length!==raw.lines.length||raw.shots.length>max)throw Error('shots');
    let size=0,total=0;
    const shots=raw.shots.map(q=>{
      const {source,part,seconds}=q;
      if(!Number.isInteger(seconds)||seconds<1||seconds>120)throw Error('time');
      total+=seconds;
      if(!Number.isInteger(part)||part<0||part>4||!rangeOK(q))throw Error('part');
      if(source==='image'){
        if(typeof q.image!=='string'||q.image.length>1800000||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(q.image))throw Error('media');
        size+=q.image.length;
        return {source,seconds,part,image:q.image};
      }
      if(!kinds.includes(source)&&!(Number.isInteger(source)&&source>=1&&source<=133))throw Error('source');
      return {source,part,seconds,...(q.range?{range:q.range.slice()}:{})};
    });
    if(size>20000000||total<3||total>120||raw.duration!==total)throw Error('duration');
    return shots;
  }
  async function photo(url){
    const f=await Media.image(url);
    if(!f||Math.max(f.width,f.height)>1920){f?.close();throw Error('size')}
    return f;
  }
  // Keep at most the active scene and its successor resident. A switch releases the older iframe.
  class Sequence {
    constructor(root,s){
      this.root=root;this.s=s;this.slots=new Map();
      const tall=s.ratio==='9:16';
      this.meta={width:tall?1080:1920,height:tall?1920:1080,get duration(){return s.duration}};
      this.paper=document.createElement('canvas');
      this.paper.width=this.meta.width;this.paper.height=this.meta.height;
      this.pen=this.paper.getContext('2d',{alpha:false});
    }
    async open(){return this.meta}
    close(){
      this.dead=true;
      for(const r of this.slots.values())r.close();
      this.slots.clear();this.paper.width=this.paper.height=1;
    }
    id(i){
      const k=this.s.shots[i]?.source;
      return k==='image'?'pic'+i:typeof k==='number'?k:null;
    }
    load(i){
      const key=this.id(i);
      if(!key||this.dead)return;
      if(this.slots.has(key))return this.slots.get(key);
      const q=this.s.shots[i],r={};
      if(q.source==='image'){
        r.close=()=>{r.dead=true;r.pic?.close()};
        r.loaded=photo(q.image).then(pic=>{if(r.dead)pic.close();else r.pic=pic});
      }else{
        const mount=document.createElement('div');this.root.append(mount);
        const player=new StudioScene(mount);r.player=player;
        r.close=()=>{player.close();mount.remove()};
        r.loaded=player.open(q.source,this.s.ratio);
      }
      r.loaded=r.loaded.catch(()=>{r.failed=true});
      this.slots.set(key,r);return r;
    }
    async frame(time,labels){
      const s=this.s,i=index(s,time),q=s.shots[i],m=this.id(i),next=this.id(i+1);
      const f=clamp((time-start(s,i))/q.seconds,0,.99999);
      for(const [key,entry] of this.slots)if(key!==m&&key!==next){entry.close();this.slots.delete(key)}
      const r=this.load(i);
      if(r)await r.loaded;
      if(this.dead||r?.failed)throw Error('scene');
      this.load(i+1);
      if(r?.player){
        const offset=q.range?q.range[0]+(q.range[1]-q.range[0])*f:(q.part+.025+f*.95)*r.player.meta.duration/5;
        return r.player.frame(offset,labels);
      }
      Motion.paint(this.pen,q.source,s.lines[i],i,f,r?.pic);
      return {bitmap:await createImageBitmap(this.paper),labels:[]};
    }
  }
  return {start,index,span,retime,rangeOK,read,max,kinds,photo,Sequence};
})();
