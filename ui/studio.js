'use strict';
const $=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)];
const on=(id,fn)=>{$(id).onclick=fn};
const make=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
const press=(el,v)=>el.setAttribute('aria-pressed',String(!!v));
const tip=(el,v)=>{el.title=v;el.setAttribute('aria-label',v)};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const num=(x,min,max,fallback)=>Number.isFinite(x)?clamp(x,min,max):fallback;
const two=x=>String(x).padStart(2,'0');
const clock=secs=>two(Math.floor(secs/60))+':'+two(Math.floor(secs)%60)+'.'+(Math.floor(secs*10+.0001)%10);
const version='0.2.3',host=window.chrome?.webview;
let en=new URLSearchParams(location.search).get('lang')==='en';
const t=(cn,eng)=>en?eng:cn;
const local=value=>value.split('|')[en?1:0];
const initial=[85,131,1,54,101,120,10,87,53,2,96,133,47,117,98,86,19,50,41,6,129,21,113];
const categories=['全部模板|All templates','产品展示|Product','创意短片|Creative','科技与工具|Technology','悬疑纪实|Documentary','财经地图|Finance & maps','科学与 3D|Science & 3D','课程人文|Education','创意品牌|Branding'];
const fonts=['sans','serif','mono'],positions=['top','middle','bottom'],backs=['none','shadow','box'];
const palette=['#ffffff','#ffe474','#ff9776','#89e4c0','#96cdff','#c7a5ff'];
const defaultStyle={font:'sans',size:48,color:palette[0],position:'bottom',backdrop:'shadow'};
let list=[],project,style,scene,frame,picture,track,at=0,active=0,playing=false,repeat=true,dirty=false,renderTask,ready=false,processing=false;
let generation=0,raf=0,startTime=0,editSession=0,saveTimer,toastId,tab='captions',voices=[],favOnly=false,byId=false,openSeq=0;
let historyBack=[],historyForward=[],undoBusy=false,db,lastWrite=Promise.resolve(),beforeEdit,drag,exporting,loadTicket=0;
const fav=new Set();
const gpu=$('screen').getContext('2d',{alpha:false});
const popup=$('popup');
const styleName=s=>en?s.en:s.name;
const example=s=>[...(en?s.english:s.lines)];
const lens=[['Near side','近侧'],['Far side','远侧'],['The shadow','黑洞阴影'],['Receding gas','远离的气体'],['Approaching gas','靠近的气体']];
const initialLabels=s=>s.n===85&&!en?lens.map(row=>row.slice()):[];
function localizeDefault(s,original){
  if(s.shots)return s;
  if(s.name===original.name||s.name===original.en)s.name=styleName(original);
  if(!s.audio && (s.lines.every((x,i)=>x===original.lines[i])||s.lines.every((x,i)=>x===original.english[i])))s.lines=example(original);
  if(s.n===85&&(s.labels.length===0||JSON.stringify(s.labels)===JSON.stringify(lens)))s.labels=initialLabels(original);
  return s;
}
function toast(cn,eng){
  const el=$('toast');el.textContent=t(cn,eng);el.hidden=false;
  clearTimeout(toastId);toastId=setTimeout(()=>el.hidden=true,3600);
}
function base(s){
  return {schema:1,n:s.n,name:styleName(s),duration:s.dur,lines:example(s),subs:true,...defaultStyle,
    ratio:'16:9',labels:initialLabels(s),image:'',imageName:'',picWidth:24,x:.82,y:.18,opacity:100,
    audio:'',audioName:'',volume:100,loopAudio:false};
}
const customStyle={name:'自定义短片',en:'Custom video',n:0,lines:[],english:[],dur:12};
function valid(raw){
  const custom=raw?.schema===2;
  if(!raw||!Array.isArray(raw.lines)||raw.lines.length>Cut.max||
    (!custom&&(raw.schema!==1||!Number.isInteger(raw.n)||!list[raw.n-1]||raw.lines.length!==5))||
    !raw.lines.every(s=>typeof s==='string'&&s.length<=150))throw Error('project');
  const s=base(custom?customStyle:list[raw.n-1]);
  if(custom){s.schema=2;s.shots=Cut.read(raw)}
  const allowed=(v,options,fallback)=>options.includes(v)?v:fallback;
  const str=(v,limit)=>typeof v==='string'?v.slice(0,limit):'';
  s.name=str(raw.name,60).trim()||s.name;
  s.duration=Math.round(num(raw.duration,3,120,s.duration));
  s.lines=raw.lines.map(x=>x.replace(/[\r\n]/g,' '));
  s.subs=raw.subs!==false;
  s.size=num(raw.size,28,88,48);
  s.font=allowed(raw.font,fonts,'sans');s.backdrop=allowed(raw.backdrop,backs,'shadow');
  s.position=allowed(raw.position,positions,'bottom');
  s.ratio=raw.ratio==='9:16'?'9:16':'16:9';
  if(/^#[a-f0-9]{6}$/i.test(raw.color))s.color=raw.color.toLowerCase();
  for(const key of ['volume','opacity','picWidth'])s[key]=num(raw[key],key==='picWidth'?5:0,100,s[key]);
  for(const key of ['x','y'])s[key]=num(raw[key],0,1,s[key]);
  s.loopAudio=raw.loopAudio===true;
  s.narrated=!!raw.audio&&raw.narrated===true;
  s.labels=Array.isArray(raw.labels)?raw.labels.slice(0,120).filter(row=>Array.isArray(row)&&row.length===2&&row.every(x=>typeof x==='string'&&x.length<=120)):[];
  if(raw.image){
    if(typeof raw.image!=='string'||raw.image.length>14100000||!/^data:image\/(?:png|jpeg|webp);base64,/.test(raw.image))throw Error('image');
    s.image=raw.image;s.imageName=str(raw.imageName,110);
  }
  if(raw.audio){
    if(typeof raw.audio!=='string'||raw.audio.length>42100000||!/^data:(?:audio\/(?:wav|x-wav|mpeg|mp4|mp3|x-m4a|aac)|video\/mp4);base64,/.test(raw.audio))throw Error('audio');
    s.audio=raw.audio;s.audioName=str(raw.audioName,110);
  }
  return s;
}
function snapshot(){return {...project,lines:[...project.lines],labels:project.labels.map(a=>a.slice()),...(project.shots?{shots:project.shots.map(x=>({...x}))}:{})}}
function requestDB(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open('frameloom-local',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('edits');
    r.onerror=rej;r.onsuccess=()=>res(r.result);
  });
}
const readDraft=n=>new Promise((resolve,reject)=>{
  if(!db)return resolve();
  const q=db.transaction('edits').objectStore('edits').get(n);
  q.onsuccess=()=>resolve(q.result);q.onerror=reject;
});
function saveDraft(){
  clearTimeout(saveTimer);
  if(!project)return;
  saveTimer=null;
  const copy=snapshot();const seq=++editSession;
  lastWrite=new Promise(resolve=>{
    try{
      if(!db)throw Error();
      const tx=db.transaction('edits','readwrite');
      tx.objectStore('edits').put(copy,copy.n);
      tx.oncomplete=()=>{
        try{localStorage.setItem('last',copy.n)}catch{}
        if(seq===editSession)$('saved').textContent=t('已自动保存','Saved locally');
        if(copy.shots)Builder.remember(copy.name);
        resolve(true);
      };
      tx.onabort=()=>resolve(false);
    }catch{resolve(false)}
  }).then(ok=>{
    if(!ok&&seq===editSession)$('saved').textContent=t('请另存工程','Save a copy');
    return ok;
  });
  return lastWrite;
}
function changed(){
  clearTimeout(saveTimer);++editSession;
  $('saved').textContent=t('保存中…','Saving…');saveTimer=setTimeout(saveDraft,480);
  if(undoBusy)return;
  $('undo').disabled=!historyBack.length;$('redo').disabled=!historyForward.length;
}
function checkpoint(){
  historyBack.push(snapshot());
  if(historyBack.length>28)historyBack.shift();
  historyForward=[];changed();
}
function startEdit(el){
  if(beforeEdit!==el){checkpoint();beforeEdit=el}
}
document.addEventListener('focusout',()=>{beforeEdit=null});
document.addEventListener('pointerup',e=>{if(e.target.type==='range')beforeEdit=null});
async function historyStep(from,to){
  if(!from.length||processing||undoBusy||!ready)return;
  const src=from.pop(),old=snapshot();to.push(old);
  undoBusy=true;
  try{await activate(src,at/project.duration,true)}
  finally{undoBusy=false;changed()}
}
function translate(){
  const lang=t('zh-CN','en');
  document.documentElement.lang=lang;
  document.title=t('帧织 · FrameLoom','FrameLoom');
  for(const el of all('[data-t]'))el.textContent=local(el.dataset.t);
  for(const el of all('[data-tip]'))tip(el,local(el.dataset.tip));
  for(const el of all('[data-placeholder]')){el.placeholder=local(el.dataset.placeholder);el.setAttribute('aria-label',el.placeholder)}
  $('language').textContent=t('EN','中文');
  const cat=$('category'),prior=cat.value;
  cat.replaceChildren(...categories.map((x,i)=>new Option(local(x),String(i))));cat.value=prior||'0';
  Builder.translate();
  $('screen').setAttribute('aria-label',t('动画预览','Video preview'));
  syncVoices();
}
function library(){
  const root=$('tiles'),filter=Number($('category').value);
  const query=$('find').value.trim().toLowerCase();
  const visible=list.filter(s=>(!filter||s.cat===filter)&&(!favOnly||fav.has(s.n))&&
      (s.en+' '+s.name+' '+String(s.n).padStart(3,'0')).toLowerCase().includes(query));
  if(!byId){
    const rank=x=>initial.includes(x.n)?initial.indexOf(x.n):200+x.n;
    visible.sort((a,b)=>rank(a)-rank(b));
  }
  $('count').textContent=visible.length;
  press($('sort'),byId);
  tip($('sort'),byId?t('按精选排序','Show featured first'):t('按编号排序','Sort by number'));
  press($('likes'),favOnly);
  const items=visible.map(s=>{
    const tile=make('div','tile'),btn=make('button'),cover=make('span','cover'),img=make('img');
    btn.dataset.id=s.n;btn.title='#'+String(s.n).padStart(3,'0')+'  '+styleName(s);
    img.alt='';img.loading='lazy';img.src='kit/covers/'+s.n+'.webp';
    cover.append(img,make('small','',two(s.dur)+'s'));
    btn.append(cover,make('span','title',styleName(s)));press(btn,s.n===project?.n);
    btn.onclick=()=>choose(s.n);
    const heart=icon(make('button','fav'),'heart');
    function paintStar(){
      heart.classList.toggle('liked',fav.has(s.n));press(heart,fav.has(s.n));
      tip(heart,(fav.has(s.n)?t('取消收藏','Unfavorite'):t('收藏','Favorite'))+' · '+styleName(s));
    }
    heart.onclick=()=>{
      if(fav.has(s.n))fav.delete(s.n);else fav.add(s.n);
      try{localStorage.setItem('favorites',JSON.stringify([...fav]))}catch{}
      paintStar();if(favOnly)library();
    };
    paintStar();tile.append(btn,heart);return tile;
  });
  root.replaceChildren(...items);
  if(!items.length)root.append(make('div','empty',t('没有匹配的模板','No matching templates')));
  root.scrollTop=0;
}
function focusTile(scroll=false){
  for(const btn of all('.tile [data-id]')){
    const selected=Number(btn.dataset.id)===project.n;press(btn,selected);
    if(scroll&&selected)btn.scrollIntoView({block:'nearest'});
  }
}
function modal(title,locked=false){
  if(!locked)pause();
  $('modalTitle').textContent=title;
  $('content').replaceChildren();$('actions').replaceChildren();$('close').hidden=locked;
  if(!popup.open)popup.showModal();return $('content');
}
function action(name,fn,primary=false){
  const btn=make('button',primary?'primary':'',name);btn.onclick=fn;$('actions').append(btn);return btn;
}
function closeModal(){popup.close()}
function cancel(){action(t('取消','Cancel'),closeModal)}
function explain(cn,eng){
  const el=modal(t('提示','Notice'));el.append(make('p','',t(cn,eng)));
  action(t('知道了','OK'),closeModal,true);
}
function confirmEdit(title,detail,label,fn){
  const box=modal(title);box.append(make('p','',detail));cancel();
  action(label,()=>{closeModal();fn()},true);
}
function toastLoad(){toast('读取失败，请检查文件格式和大小。','Cannot read this file. Check its type and size.')}
function sizeArt(){
  if(!project)return;
  const v=$('view'),k=project.ratio==='9:16'?9/16:16/9;
  const w=Math.max(2,Math.floor(Math.min(v.clientWidth,v.clientHeight*k)));
  $('artboard').style.width=w+'px';$('artboard').style.height=Math.floor(w/k)+'px';
}
new ResizeObserver(sizeArt).observe($('view'));
function setBusy(visible,error=false){
  $('busy').hidden=!visible;$('busy').querySelector('i').hidden=error;
  $('busy').querySelector('span').textContent=error?t('此场景加载失败','Scene could not load'):t('准备画面…','Loading scene…');
  $('retry').hidden=!error;
  for(const id of ['export','play','previous','next','seek'])$(id).disabled=visible;
}
function render(){
  if(!project||!frame)return;
  Media.paint(gpu,frame.bitmap,project,at,picture);
}
function describeSegment(){
  const text=project.subs?project.lines[active]:'';
  $('seek').setAttribute('aria-valuetext',[clock(Cut.start(project,active)),text].filter(Boolean).join(' · '));
}
function displayTime(){
  const index=Cut.index(project,at);
  $('now').textContent=clock(at);$('seek').value=String(Math.round(at*10000/project.duration));
  $('needle').style.left=at/project.duration*100+'%';
  if(index!==active){
    active=index;
    all('.part').forEach((n,i)=>n.classList.toggle('selected',i===index));
    all('#frames div').forEach((n,i)=>n.classList.toggle('active',i===index));
    describeSegment();
  }
}
function requestPaint(){
  dirty=true;
  if(!ready||processing||renderTask)return;
  const engine=scene,id=generation;
  renderTask=(async()=>{
    while(dirty&&engine===scene&&!processing){
      dirty=false;
      const bitmap=await engine.frame(at/project.duration*engine.meta.duration,project.labels);
      if(id!==generation){bitmap.bitmap.close();return}
      frame?.bitmap.close();frame=bitmap;render();
      if(tab==='visual'&&!playing&&document.activeElement?.closest('#labelList')==null)showLabels();
    }
  })().catch(()=>{
    if(engine===scene){ready=false;pause();setBusy(true,true)}
  }).finally(()=>{if(id===generation){renderTask=null;if(dirty&&ready&&!processing)requestPaint()}});
}
function seek(sec){
  at=clamp(sec,0,project.duration);
  if(playing){startTime=performance.now()-at*1000;Media.play(track,project,at)}
  displayTime();requestPaint();
}
function paintPlay(){
  icon($('play'),playing?'pause':'play');
  tip($('play'),playing?t('暂停  空格','Pause  Space'):t('播放  空格','Play  Space'));
}
function pause(){
  playing=false;cancelAnimationFrame(raf);Media.stop();paintPlay();
  if(tab==='visual'&&project)showLabels();
}
function tick(now){
  if(!playing)return;
  at=Math.max(0,(now-startTime)/1000);
  if(at>=project.duration){
    if(repeat){at=at%project.duration;startTime=now-at*1000;Media.play(track,project,at)}
    else {at=project.duration;pause()}
  }
  displayTime();requestPaint();if(playing)raf=requestAnimationFrame(tick);
}
function toggle(){
  if(!ready||processing)return;
  if(playing)return pause();
  if(at>=project.duration-.01)at=0;
  playing=true;paintPlay();Media.play(track,project,at);
  startTime=performance.now()-at*1000;raf=requestAnimationFrame(tick);
}
function skip(index){
  pause();seek(Cut.start(project,clamp(index,0,project.lines.length-1))+.01);
}
function segmentDates(){
  $('total').textContent=clock(project.duration);
  const len=project.lines.length,grid=project.lines.map((_,i)=>'minmax(0,'+Cut.span(project,i)+'fr)').join(' ');
  $('segments').textContent=len+t(' 段',len===1?' shot':' shots');
  $('frames').style.gridTemplateColumns=grid;
  $('length').min=project.shots?Math.max(3,len):3;
  $('ruler').replaceChildren(...Array.from({length:6},(_,i)=>make('span','',clock(i*project.duration/5).replace(/\.0$/,''))));
  const stamp=i=>clock(Cut.start(project,i)).replace(/\.0$/,'');
  for(const [i,el] of all('.part .time').entries())el.textContent=stamp(i)+' – '+stamp(i+1);
}
function layoutFrames(){
  $('frames').replaceChildren(...project.lines.map((line,i)=>{
    const box=make('div'),img=Builder.thumb(project.shots?.[i]||{source:style.n,part:i},line,i);
    box.append(img,make('small','',two(i+1)));
    return box;
  }));
}
function captionFields(){
  $('parts').replaceChildren(...project.lines.map((text,i)=>{
    const item=make('div','part'),meta=make('div','partMeta'),button=make('button','partPlay'),input=make('textarea');
    const edit=make('button','captionEdit');
    const number=i+1;
    input.id='captionLine'+number;
    edit.append(icon(make('i'),'edit'),make('span','',t('编辑','Edit')));
    edit.setAttribute('aria-controls',input.id);
    tip(edit,t('编辑第 '+number+' 段字幕','Edit caption '+number));
    input.rows=1;input.maxLength=150;input.spellcheck=false;input.value=text;
    input.placeholder=t('输入字幕…','Enter caption…');input.setAttribute('aria-label',t('字幕 ','Caption ')+(i+1));
    button.append(make('b','',two(i+1)),make('span','time'),icon(make('i'),'play'));
    button.onclick=()=>{skip(i);toggle()};
    tip(button,t('从第 '+number+' 段播放','Play from segment '+number));
    const locate=()=>{
      if(playing)pause();
      if(i!==active)seek(Cut.start(project,i)+.18*Cut.span(project,i));
    };
    edit.onclick=()=>{locate();input.focus();input.select()};
    item.onclick=e=>{if(e.target===item||e.target===meta){locate();input.focus()}};
    input.onpointerdown=input.onfocus=locate;
    input.oninput=()=>{
      startEdit(input);project.lines[i]=input.value.replace(/[\r\n]+/g,' ');input.value=project.lines[i];
      if(!project.subs){project.subs=true;press($('subs'),true)}
      describeSegment();changed();render();
      if(project.shots){Builder.refresh(i);requestPaint()}
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();all('#parts textarea')[(i+1)%project.lines.length].focus()}};
    meta.append(button,edit);item.append(meta,input);return item;
  }));
  segmentDates();active=-1;displayTime();
}
function formatName(){
  const field=$('name'),v=field.value;
  field.style.width=clamp([...v].reduce((n,c)=>n+(c.charCodeAt(0)>255?15:8),22),75,340)+'px';
}

function showLabels(){
  const root=$('labelList');
  if(!frame||document.activeElement?.closest('#labelList'))return;
  const labels=new Set([...project.labels.map(a=>a[0]),...frame.labels]);
  const map=new Map(project.labels);
  root.replaceChildren();
  if(!labels.size)root.append(make('p','minor',t('当前帧没有可编辑文字。','No editable text in this frame.')));
  for(const word of labels){
    const label=make('label','',word),field=make('input','entry');
    field.type='text';field.maxLength=120;field.value=map.get(word)??word;
    field.onfocus=()=>pause();
    field.oninput=()=>{
      startEdit(field);
      const dict=new Map(project.labels);
      if(field.value===word)dict.delete(word);else if(dict.size<120||dict.has(word))dict.set(word,field.value);
      else{field.value=word;toast('可替换的文字已达上限。','Text override limit reached.');return}
      project.labels=[...dict];changed();requestPaint();
    };
    label.append(field);root.append(label);
  }
}
function setTab(next){
  if(!project)return;
  tab=next;
  for(const b of all('[data-tab]')){
    const matches=b.dataset.tab===next;press(b,matches);$(b.dataset.tab).hidden=!matches;
  }
  document.querySelector('.scroll').scrollTop=0;
  if(tab==='visual'){pause();showLabels()}
}
function stylePreview(){
  const font=$('font').selectedOptions[0];
  $('ink').style.backgroundColor=project.color;
  $('fontSample').textContent=font.textContent+' · '+project.size;
}
function readouts(){
  stylePreview();
  for(const key of ['size','picWidth','opacity','volume']){
    const el=$(key);el.value=project[key];el.nextElementSibling.value=project[key]+(key==='size'?'':'%');
  }
}
function syncWidgets(){
  $('name').value=project.name;formatName();$('length').value=project.duration;
  $('name').title=project.shots?t('修改工程名称','Rename project'):'#'+style.n+' · '+styleName(style);
  Builder.translate();
  $('font').value=project.font;$('color').value=project.color;
  for(const key of ['subs','loopAudio'])press($(key),project[key]);
  for(const [key,prop] of [['ratio','ratio'],['pos','position'],['bg','backdrop'],['color','color']]){
    for(const button of all('[data-'+key+']'))press(button,project[prop]===button.dataset[key]);
  }
  readouts();
  $('undo').disabled=!historyBack.length;$('redo').disabled=!historyForward.length;
  $('audioOptions').hidden=$('audioHeader').hidden=!track;
  $('audioName').textContent=track?project.audioName+' · '+clock(track.length/48000):'';
  $('picOptions').hidden=$('pictureHeader').hidden=!picture;
  $('picName').textContent=project.imageName;
  $('screen').style.cursor=picture?'move':'default';
  alignButtons();refreshAudio();sizeArt();syncVoices();
}
function alignButtons(){
  for(const b of all('#align button')){
    const idx=+b.dataset.index;
    press(b,project.x===(idx%3)/2&&project.y===Math.floor(idx/3)/2);
  }
}
function refreshAudio(){
  const el=$('soundtrack');
  el.hidden=!track;
  el.replaceChildren();
  if(active>=0&&active<project.lines.length)describeSegment();
  if(!track)return;
  const canvas=make('canvas');
  canvas.width=1400;canvas.height=50;
  el.append(icon(make('i'),'sound'),make('span','',project.audioName),canvas);
  Media.drawWave(canvas,track,project);
}
async function activate(s,fraction=.29,keepHistory=false){
  const id=++generation;loadTicket++;pause();setBusy(true);
  const old=project;
  ready=false;scene?.close();scene=null;renderTask=null;frame?.bitmap.close();frame=null;dirty=false;
  beforeEdit=null;
  if(!keepHistory){historyBack=[];historyForward=[]}
  project=s;style=s.shots?customStyle:list[s.n-1];at=clamp(fraction,0,1)*project.duration;
  const tall=s.ratio==='9:16';
  $('screen').width=tall?1080:1920;$('screen').height=tall?1920:1080;
  layoutFrames();captionFields();focusTile();sizeArt();$('saved').textContent='';
  const player=s.shots?new Cut.Sequence($('isolate'),s):new StudioScene($('isolate'));scene=player;
  try{
    if(!old||old.image!==s.image||!picture){
      const pic=await Media.image(s.image);
      if(id!==generation){pic?.close();return}
      picture?.close();picture=pic;
    }
    if(!old||old.audio!==s.audio||!track){
      const audio=await Media.audio(s.audio);
      if(id!==generation)return;
      track=audio;
    }
    syncWidgets();
    const meta=await player.open(s.n,s.ratio);
    if(id!==generation)return;
    const first=await player.frame(fraction*meta.duration,s.labels);
    if(id!==generation){first.bitmap.close();return}
    frame=first;render();ready=true;setBusy(false);displayTime();
    if(tab==='visual')showLabels();
    saveDraft();
  }catch{
    if(id!==generation)return;setBusy(true,true);
  }
}
async function choose(n,scroll=false){
  if((n!==0&&!list[n-1])||processing||undoBusy)return;
  const token=++openSeq;
  if(n===project?.n){if(!ready)await activate(project,at/project.duration,true);return}
  pause();
  if(project&&!await saveDraft()){
    explain('当前草稿暂时无法保存。请先将工程保存为文件。','The current draft could not be saved. Save a project file first.');return;
  }
  let next=n===0?null:base(list[n-1]);
  try{
    const prev=await readDraft(n);
    if(prev&&prev.n===n)next=localizeDefault(valid(prev),list[n-1]);
  }catch{toast('无法恢复草稿，已载入默认模板。','Draft unavailable. Original template loaded.')}
  if(token!==openSeq)return;
  if(!next)return choose(85,true);
  await activate(next,next.shots?Math.min(.8/next.duration,.1):.29);if(scroll)focusTile(true);
}
function setProperty(key,value){
  if(project[key]===value||processing)return;
  checkpoint();
  if(key==='duration')Cut.retime(project,value);else project[key]=value;
  syncWidgets();changed();render();
}
function setupFields(){
  const files=$('files');
  function dismiss(returnFocus=false){
    if(!files.open)return;
    files.open=false;
    if(returnFocus)$('fileToggle').focus();
  }
  files.addEventListener('click',e=>{if(e.target.closest('button'))dismiss(true)},true);
  document.addEventListener('pointerdown',e=>{if(!files.contains(e.target))dismiss()});
  document.addEventListener('focusin',e=>{if(!files.contains(e.target))dismiss()});
  files.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&files.open){e.preventDefault();e.stopPropagation();dismiss(true)}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();files.open=true;
    const items=all('#files button').filter(b=>!b.hidden&&!b.disabled);
    const i=items.indexOf(document.activeElement);
    if(items.length)items[e.key==='ArrowDown'?(i+1)%items.length:(i<1?items.length-1:i-1)].focus();
  });
  $('styleControls').addEventListener('toggle',e=>{
    if(e.target.open&&!$('captions').hidden)e.target.scrollIntoView({block:'nearest'});
  });
  $('length').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
  $('name').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
  $('find').oninput=library;$('category').onchange=library;
  on('sort',()=>{byId=!byId;library()});
  on('likes',()=>{favOnly=!favOnly;library()});
  on('undo',()=>historyStep(historyBack,historyForward));on('redo',()=>historyStep(historyForward,historyBack));
  on('play',toggle);on('loop',()=>{repeat=!repeat;press($('loop'),repeat)});
  on('next',()=>skip(active+1));on('previous',()=>skip(active-1));
  on('full',()=>{
    const large=document.body.classList.toggle('large');
    icon($('full'),large?'shrink':'expand');tip($('full'),large?t('退出大屏  Esc','Exit  Esc'):t('大屏预览  F','Larger preview  F'));
  });
  $('seek').oninput=e=>{pause();seek(Number(e.target.value)/10000*project.duration)};
  $('name').oninput=e=>{startEdit(e.target);project.name=e.target.value;formatName();changed()};
  $('name').onchange=()=>{project.name=project.name.trim()||styleName(style);$('name').value=project.name;formatName();changed()};
  $('length').onchange=e=>{
    const n=clamp(Math.round(Number(e.target.value))||project.duration,+$('length').min,120);
    pause();const ratio=at/project.duration;setProperty('duration',n);e.target.value=n;segmentDates();seek(ratio*n);
  };
  for(const b of all('[data-ratio]'))b.onclick=()=>{
    if(project.ratio===b.dataset.ratio||!ready)return;
    checkpoint();const next=snapshot();next.ratio=b.dataset.ratio;activate(next,at/project.duration,true);
  };
  for(const b of all('[data-tab]'))b.onclick=()=>setTab(b.dataset.tab);
  for(const b of all('[data-pos]'))b.onclick=()=>setProperty('position',b.dataset.pos);
  for(const b of all('[data-bg]'))b.onclick=()=>setProperty('backdrop',b.dataset.bg);
  for(const key of ['subs','loopAudio'])on(key,()=>{if(key==='loopAudio')pause();setProperty(key,!project[key])});
  $('font').onchange=e=>setProperty('font',e.target.value);
  $('color').oninput=e=>{
    startEdit(e.target);project.color=e.target.value;stylePreview();
    all('[data-color]').forEach(b=>press(b,b.dataset.color===project.color));changed();render();
  };
  for(const color of palette){
    const b=make('button');b.dataset.color=color;b.style.background=color;tip(b,color);b.onclick=()=>setProperty('color',color);$('swatches').append(b);
  }
  for(const key of ['size','picWidth','opacity','volume']){
    $(key).oninput=e=>{
      startEdit(e.target);project[key]=+e.target.value;readouts();render();changed();
      if(key==='volume'){if(playing)Media.play(track,project,at);refreshAudio()}
    };
  }
  for(let i=0;i<9;i++){
    const b=make('button');b.dataset.index=i;tip(b,t('位置 ','Position ')+(i+1));
    b.onclick=()=>{checkpoint();project.x=(i%3)/2;project.y=Math.floor(i/3)/2;alignButtons();changed();render()};
    $('align').append(b);
  }
  on('retry',()=>activate(project,at/project.duration,true));
  on('resetStyle',()=>{checkpoint();Object.assign(project,defaultStyle);syncWidgets();changed();render()});
  on('resetCopy',()=>{pause();checkpoint();project.lines=example(style);captionFields();refreshAudio();changed();render()});
  on('clearLabels',()=>{pause();checkpoint();project.labels=[];requestPaint();changed()});
  on('batch',()=>{
    if(project.shots)return Builder.open();
    const box=modal(t('批量编辑字幕','Edit captions'));
    const a=make('textarea','entry');a.rows=9;a.spellcheck=false;a.value=project.lines.join('\n');
    box.append(make('p','',t('每行对应一段，共 5 行。每行最多 150 个字符。','One line per segment. Use up to 5 lines of 150 characters each.')),a);
    const hint=make('p');box.append(hint);cancel();
    action(t('应用','Apply'),()=>{
      const rows=a.value.split(/\r?\n/);
      if(rows.length>5||rows.some(x=>x.length>150)){hint.textContent=t('请减少行数或缩短每行文字。','Shorten the text or remove extra lines.');return}
      checkpoint();project.lines=Array.from({length:5},(_,i)=>rows[i]||'');project.subs=true;
      closeModal();captionFields();syncWidgets();changed();render();
    },true);
  });
  const pos=evt=>{
    const r=$('screen').getBoundingClientRect();return [(evt.clientX-r.left)/r.width,(evt.clientY-r.top)/r.height];
  };
  $('screen').onpointerdown=e=>{
    if(!picture||!ready||processing)return;
    const [x,y]=pos(e),w=gpu.canvas.width,h=gpu.canvas.height;
    const b=Media.bounds(w,h,picture,project);
    if(x*w<b.x||x*w>b.x+b.width||y*h<b.y||y*h>b.y+b.height)return;
    pause();checkpoint();drag=[x-(b.x+b.width*.5)/w,y-(b.y+b.height*.5)/h];e.target.setPointerCapture(e.pointerId);
  };
  $('screen').onpointermove=e=>{
    if(!drag)return;
    const [x,y]=pos(e);
    project.x=clamp(x-drag[0],0,1);project.y=clamp(y-drag[1],0,1);alignButtons();render();changed();
  };
  $('screen').onlostpointercapture=()=>drag=null;
  on('importImage',()=>{pause();$('imageFile').click()});on('importAudio',()=>{pause();$('audioFile').click()});
  on('removeImage',()=>{checkpoint();picture?.close();picture=null;project.image=project.imageName='';syncWidgets();changed();render()});
  on('removeAudio',()=>{pause();checkpoint();track=null;project.audio=project.audioName='';syncWidgets();changed()});
  for(const type of ['image','audio']){
    $(type+'File').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      const isImg=type==='image',token=++loadTicket;
      try{
        if(file.size>(isImg?10:30)*1024*1024)throw Error('limit');
        const url=await Media.asData(file);
        valid({...project,[type]:url});
        const data=await (isImg?Media.image(url):Media.audio(url));
        if(!data||token!==loadTicket||processing){data?.close?.();return}
        checkpoint();project[type]=url;project[type+'Name']=file.name;
        if(isImg){picture?.close();picture=data}else{track=data;project.loopAudio=false;project.narrated=false}
        syncWidgets();changed();render();
      }catch{toastLoad()}
    };
  }
}

function syncVoices(){
  const box=$('speaker'),previous=box.value;
  const options=voices.map(v=>new Option(v.name,v.id));
  box.replaceChildren(...options);box.hidden=!options.length;
  if(options.length)box.value=voices.find(v=>String(v.id)===previous)?.id??voices.find(v=>v.lang.startsWith(en?'en':'zh'))?.id??voices[0].id;
  $('narrate').disabled=!options.length;
  $('speechHint').textContent=!options.length?t('未检测到可用的 Windows 桌面语音，可导入本地音频。','No Windows desktop voice found. Import an audio file instead.'):t('生成后将替换当前音轨。','This replaces the current audio track.');
}
let narrationId=0,waitingSpeech;
function nativeMessage(e){
  const d=e.data;
  if(d?.type==='voices'){voices=d.items;syncVoices();if($('creator').open)Builder.voicesList()}
  if(d?.type==='narration'&&waitingSpeech?.id===d.id)waitingSpeech.end(d.parts);
  if(d?.type==='saved'){
    if(d.ok)toast('文件已保存','File saved');
    else if(!d.cancelled)toast('保存失败，请检查文件夹权限和磁盘空间。','Could not save. Check folder permissions and disk space.');
  }
}
async function speak(){
  if(!host||!voices.length||processing)return;
  if(!project.lines.some(x=>x.trim()))return toast('请先填写字幕','Add captions first.');
  if(project.lines.some((s,i)=>s.trim().length>Cut.span(project,i)*Builder.rate(s))){
    return explain('字幕太长，朗读会过快。请增加总时长或缩短字幕。','Narration would play too fast. Shorten captions or increase the duration.');
  }
  processing=true;pause();const id=++narrationId;
  const info=modal(t('系统朗读','System narration'),true);
  info.append(make('p','',t('正在使用本机语音朗读字幕…','Reading captions with the local voice…')));
  try{
    const parts=await new Promise(resolve=>{
      const timer=setTimeout(()=>waitingSpeech?.end(null),60000);
      waitingSpeech={id,end:data=>{clearTimeout(timer);waitingSpeech=null;resolve(data)}};
      host.postMessage({action:'speak',voice:+$('speaker').value,id,lines:project.lines});
      action(t('取消','Cancel'),()=>waitingSpeech?.end([]));
    });
    if(!parts)throw Error();
    if(!parts.length){closeModal();return}
    const voice=await Media.narration(parts,project);
    checkpoint();track=voice.pcm;project.audio=voice.url;project.loopAudio=false;project.narrated=true;
    project.audioName=t('字幕朗读','Narration')+' · '+$('speaker').selectedOptions[0].text;
    syncWidgets();changed();seek(0);closeModal();
    toast('朗读音轨已添加','Narration added');
  }catch{explain('朗读失败，请换一种系统语音或导入音频文件。','Narration failed. Select another voice or import audio.')}
  finally{processing=false;requestPaint()}
}
function download(blob,ext){
  const a=make('a'),url=URL.createObjectURL(blob);
  const safe=project.name.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').replace(/[. ]+$/,'').slice(0,64);
  const prefix=/^(CON|PRN|AUX|NUL|COM\d|LPT\d)(\.|$)/i.test(safe)?'_':'';
  a.href=url;a.download=prefix+(safe||'FrameLoom')+'.'+ext;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),180000);
}
function saveFile(){
  if(!ready||processing||popup.open)return;
  pause();saveDraft();download(new Blob([JSON.stringify(project)],{type:'application/octet-stream'}),'frameloom');
}
function chooseSetting(box,title,pairs,value){
  const label=make('label','',title),select=make('select');
  for(const [v,name] of pairs)select.append(new Option(name,v));
  select.value=String(value);label.append(select);box.append(label);return select;
}
function exportDialog(){
  if(!ready||processing)return;
  const el=modal(t('导出视频','Export video')),tall=project.ratio==='9:16';
  const cover=make('img');cover.src=$('screen').toDataURL('image/jpeg',.86);cover.alt='';cover.style.objectFit='contain';cover.style.background='#121317';
  el.append(cover,make('h3','',project.name),make('p','minor',project.duration+t(' 秒',' s')+'  ·  '+project.ratio+'  ·  MP4  ·  '+(track&&project.volume?t('有声','With audio'):t('无声','Silent'))));
  const res=chooseSetting(el,t('分辨率','Resolution'),[1080,720,480].map(y=>{
    const x=Math.round(y*16/18)*2;
    return [y,(tall?y+' × '+x:x+' × '+y)+'   ('+y+'p)'];
  }),1080);
  res.id='res';
  const fps=chooseSetting(el,t('帧率','Frame rate'),[[24,'24 fps'],[30,'30 fps']],24);fps.id='fps';
  if(project.n===41||project.shots?.some(q=>q.source===41))el.append(make('p','',t('分享成片时请附上「版权与许可」中的地图与照片署名。','Include the map and photo attribution from Licenses when sharing this clip.')));
  cancel();action(t('开始导出','Export'),()=>encode(+res.value,+fps.value),true).id='beginExport';
}
async function encode(res,fps){
  if(processing)return;
  pause();processing=true;loadTicket++;
  const controller=new AbortController();exporting=controller;
  const box=modal(t('正在导出','Exporting'),true),progress=make('progress'),status=make('p');
  progress.value=0;progress.max=project.duration*fps;
  box.append(make('h3','',project.name),status,progress);
  status.textContent=t('正在准备编码…','Preparing encoder…');
  const cancelBtn=action(t('取消导出','Cancel export'),()=>{cancelBtn.disabled=true;controller.abort()});
  const update=(done,total)=>{progress.value=done;status.textContent=Math.floor(done*100/total)+'%   ·   '+done+' / '+total+t(' 帧',' frames')};
  try{
    await renderTask;controller.signal.throwIfAborted();
    const blob=await Media.movie(scene,project,picture,track,res,fps,controller.signal,update);
    controller.signal.throwIfAborted();
    closeModal();download(blob,'mp4');
  }catch(e){
    if(controller.signal.aborted){closeModal();toast('已取消导出','Export cancelled')}
    else if(e.message==='audioEncoder')explain('无法编码音轨。请尝试静音导出。','Audio encoding unavailable. Try exporting without audio.');
    else if(e.message==='videoEncoder')explain('当前设备无法使用此编码设置。请试用 720p 或更新 WebView2。','These video settings are unavailable. Try 720p or update WebView2.');
    else explain('视频未能导出。请重试或选择较低分辨率。','Could not export the video. Retry or use a lower resolution.');
  }finally{processing=false;exporting=null;requestPaint()}
}
function help(){
  const content=modal(t('帧织使用帮助','FrameLoom help'));
  content.append(make('h3','','帧织 / FrameLoom  '+version),make('p','',t('© 2026 FrameLoom contributors · 社区许可 1.0','© 2026 FrameLoom contributors · Community License 1.0')));
  const notes=[
    ['左上角「自定义生成」可粘贴文案或导入图片。按句号或分行拆成 1–12 镜，每镜可选动态背景、模板片段或图片。按 Ctrl+N 开始。','Use Custom video at the top left, or press Ctrl+N. Paste a script or add images to create 1–12 shots. Set each shot to motion graphics, a template clip or a photo.'],
    ['通过左上角「文件」打开或保存工程。每个模板自动保存一份本机草稿。','Use File to open or save a project. Each template keeps a local draft.'],
    ['点击字幕直接修改，或点「编辑」全选本段。展开「字幕样式」可调整字体和颜色。','Click the text to edit, or use Edit to select a whole caption. Expand Caption style to change the font and color.'],
    ['单个模板的五段字幕均分总时长，可批量编辑。画面选项卡可替换当前帧的可编辑文字，也能叠加一张图片。模板自带的部分图形文字无法替换。','Single templates use five equal intervals. In Visuals, replace live text labels or overlay one image. Some text is built into the artwork.'],
    ['声音选项卡支持本机语音或导入一条本地音轨。导出时自动按视频长度裁剪音频。','Use a Windows voice or import one audio track. Audio is trimmed to the video length at export.'],
    ['空格 播放 / 暂停　F 大屏　Ctrl+K 搜索　Ctrl+Z 撤销　Ctrl+Y 重做　Ctrl+O 打开　Ctrl+E 导出','Space  Play / pause  ·  F  Enlarge  ·  Ctrl+K  Search  ·  Ctrl+Z  Undo  ·  Ctrl+Y  Redo  ·  Ctrl+O  Open  ·  Ctrl+E  Export']
  ];
  for(const pair of notes)content.append(make('p','',t(...pair)));
  action(t('版权与许可','Licenses'),licenses);action(t('关闭','Close'),closeModal,true);
}
async function licenses(){
  const content=modal(t('版权与许可','Licenses'));
  const pre=make('pre');
  content.append(make('h3','','帧织 / FrameLoom  '+version),make('p','',t('© 2026 FrameLoom contributors · 社区许可 1.0','© 2026 FrameLoom contributors · Community License 1.0')),make('p','',t('内置 133 套模板改编自 Crazy Mei 的 explainer-video。','Includes 133 templates adapted from explainer-video by Crazy Mei.')),pre);
  action(t('关闭','Close'),closeModal,true);
  try{pre.textContent=await (await fetch('kit/NOTICES.txt')).text()}catch{pre.textContent=t('请查看软件目录下的 licenses 文件夹。','See the licenses folder included with the app.')}
}
function bindFiles(){
  on('open',()=>{pause();$('projectFile').click()});on('save',saveFile);
  $('projectFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file||processing)return;
    try{
      if(file.size>78000000)throw Error('size');
      const next=valid(JSON.parse(await file.text()));
      const thumb=await Media.image(next.image);thumb?.close();
      if(next.audio)await Media.audio(next.audio);
      for(const q of next.shots||[])if(q.image)(await Cut.photo(q.image)).close();
      function openIt(){
        ++openSeq;saveDraft();$('find').value='';$('category').value='0';favOnly=false;library();activate(next,0).then(()=>focusTile(true));
      }
      if(await readDraft(next.n))confirmEdit(t('打开工程','Open project'),next.shots?t('打开后将替换上一次自定义草稿。','Opening replaces the last custom draft.'):t('打开后将替换这个模板的本机草稿。','Opening will replace this template’s local draft.'),t('打开','Open'),openIt);
      else openIt();
    }catch{explain('工程文件无效或包含无法读取的素材。','The project or one of its media files is invalid.')}
  };
  on('new',()=>project.shots?Builder.open(true):confirmEdit(t('重置当前模板','Reset template'),t('将恢复模板的默认内容和设置，可撤销。','Restore the original template and settings. You can undo this.'),t('重置','Reset'),()=>{
    checkpoint();activate(base(style),.29,true);setTab('captions');
  }));
  on('export',exportDialog);on('help',help);on('licenses',licenses);on('narrate',speak);
  on('language',()=>{
    pause();en=!en;$('speaker').replaceChildren();translate();
    localizeDefault(project,style);requestPaint();
    library();focusTile(true);captionFields();syncWidgets();paintPlay();showLabels();render();changed();
  });
  on('close',closeModal);
  popup.oncancel=e=>{if(processing){e.preventDefault();exporting?.abort()}};
  document.addEventListener('keydown',e=>{
    if(e.isComposing||processing||popup.open||$('creator').open||!project)return;
    const editing=e.target.matches('input:not([type=range]),textarea,select');
    let cmd;
    if(e.ctrlKey&&!e.altKey){
      cmd=({n:()=>Builder.open(true),k:()=>$('find').focus(),o:()=>$('open').click(),s:saveFile,e:exportDialog,
        z:editing?null:()=>$(e.shiftKey?'redo':'undo').click(),y:editing?null:()=>$('redo').click()})[e.key.toLowerCase()];
    }else if(!editing){
      if(e.code==='Space'&&!e.target.closest('summary'))cmd=toggle;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')cmd=()=>{pause();seek(at+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:1/24))};
      if(e.key.toLowerCase()==='f'||(e.key==='Escape'&&document.body.classList.contains('large')))cmd=()=>$('full').click();
    }
    if(cmd){e.preventDefault();cmd()}
  });
}
async function init(){
  let last=85;
  try{
    db=await requestDB();
    for(const n of JSON.parse(localStorage.getItem('favorites')||'[]'))fav.add(n);
    last=Number(localStorage.getItem('last')??85);
  }catch{}
  list=await (await fetch('kit/catalog.json')).json();
  if(last!==0&&!list[last-1])last=85;
  try{const draft=await readDraft(0);if(draft)Builder.remember(valid(draft).name)}catch{}
  host?.addEventListener('message',nativeMessage);
  host?.postMessage({action:'voices'});
  translate();setupFields();bindFiles();Builder.bind();library();
  await choose(last,true);
  Builder.started();
  addEventListener('pagehide',()=>{if(saveTimer)saveDraft()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!processing){pause();saveDraft()}});
}
window.frameLoomClosing=async()=>{
  pause();const ok=await saveDraft();host?.postMessage({action:'close',ok:!!ok,busy:processing||$('creator').open});
};
init().catch(()=>{setBusy(true,true);toast('未能读取模板库，请检查软件文件。','Could not load templates. Check the application files.')});

