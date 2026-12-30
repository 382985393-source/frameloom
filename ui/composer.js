'use strict';
const Builder=(()=>{
  let opened=false,launch=false,previous='',ratio,editing=false,shots=[],lines=[],inputMode=-1,working=false;
  let problem='',confirmReplace=false,epoch=0;
  const graphicNames={dawn:'山湖日出|Alpine dawn',orbit:'行星轨道|Planetary orbit',signal:'几何光环|Signal rings'};
  const rate=line=>/[\u3400-\u9fff]/.test(line)?7:20;
  const hints=[
    [/黑洞|black hole|引力透镜/i,85,1],[/白光|彩虹|色散|三棱镜|rainbow|prism/i,87,4],
    [/潜水|海底|水下|underwater/i,87,2],[/热气球|纸艺|气球|balloon|paper craft/i,131,1],
    [/土星|saturn|木星|jupiter/i,96,1],[/太阳系|轨道仿真|solar system/i,117,2],
    [/宇宙|银河|星系|cosmos|galaxy|deep space/i,113,2],[/空间站|中继站|space station/i,133,2],
    [/星球|行星|星空|月亮|星光|星辰|星际|stars?\b|moon|planet|orbit/i,'orbit',0],
    [/日出|晨光|日落|黄昏|黎明|清晨|山|湖|海岸|sunrise|sunset|mountain|lake|dawn/i,'dawn',0],
    [/大海|小船|boat|ocean/i,87,0],[/火柴人|stickman|stick figure/i,120,2],
    [/笔记本|laptop/i,1,2],[/手机|移动应用|smartphone|mobile app/i,3,2],
    [/数据中心|冷却|液冷|data cent(er|re)|liquid cooling/i,86,2],[/芯片|半导体|cpu|microchip/i,39,2],
    [/光缆|地球|全球网络|光纤|earth|global network/i,54,2],[/地铁|metro|subway/i,64,2],
    [/航班|客机|airliner|flight radar/i,45,1],[/直升机|helicopter/i,53,1],
    [/细胞|分子|cellular|molecule/i,97,2],[/神经|neuron/i,90,2],
    [/赛车|汽车|collision|racing car/i,98,1],[/电机|马达|electric motor/i,101,2],
    [/多米诺|domino/i,118,2],[/建筑|工程|architecture|building/i,100,2],
    [/城市|高楼|city|skyline/i,89,1],[/几何|数据|数字|科技|technology|data|digital/i,'signal',0]
  ];
  function guess(line,i,mode,count){
    if(mode==='auto'||mode==='mix'){
      const m=hints.find(([rule])=>rule.test(line));
      if(m)return {source:m[1],part:m[2],...(m[1]===87&&m[2]===4?{range:[18.6,20.3]}:{})};
      return {source:'signal',part:0};
    }
    const source=Cut.kinds.includes(mode)?mode:Number(mode);
    return {source,part:count===1?2:Math.round(i*4/(count-1))};
  }
  function split(raw){
    if(!raw.trim())return [];
    const rows=raw.split(/\r?\n/);
    if(rows.length>1&&(rows.filter(s=>s.trim()).length>1||shots.some(q=>q.image))){
      const trimmed=rows.map(s=>s.trim());
      return trimmed.filter((s,i)=>s||shots[i]?.image);
    }
    return [...new Intl.Segmenter(en?'en':'zh',{granularity:'sentence'}).segment(raw)]
        .map(s=>s.segment.trim()).filter(Boolean);
  }
  // One disposable sandbox renders mid-clip previews in sequence. Cache template stills only.
  const thumbs=new Map();
  let queue=Promise.resolve();
  function trimPreview(img,q){
    if(!q.range||!Cut.rangeOK(q))return;
    const n=q.source,mid=(q.range[0]+q.range[1])/2,key=n+':'+mid;
    img.dataset.preview=key;
    if(thumbs.has(key)){img.src=thumbs.get(key);img.dataset.loaded='true';return}
    queue=queue.then(async()=>{
      if(!img.isConnected||img.dataset.preview!==key)return;
      if(!thumbs.has(key)){
        const mount=make('div','trimSandbox'),player=new StudioScene(mount);
        document.body.append(mount);
        try{
          await player.open(n,'16:9');
          const frame=await player.frame(mid);
          const c=make('canvas');c.width=304;c.height=171;
          try{c.getContext('2d').drawImage(frame.bitmap,0,0,304,171)}finally{frame.bitmap.close()}
          if(thumbs.size>=32)thumbs.delete(thumbs.keys().next().value);
          thumbs.set(key,c.toDataURL('image/jpeg',.88));
        }finally{player.close();mount.remove()}
      }
      if(img.isConnected&&img.dataset.preview===key){img.src=thumbs.get(key);img.dataset.loaded='true'}
    }).catch(()=>{if(img.isConnected)img.title=t('缩略图未更新，请生成预览。','Thumbnail unavailable. Generate a preview.')});
  }
  function thumb(q,line,i){
    if(Cut.kinds.includes(q.source)){
      const c=make('canvas');c.width=304;c.height=171;
      Motion.paint(c.getContext('2d'),q.source,line,i,.42);
      return c;
    }
    const img=make('img');img.alt='';
    img.src=q.source==='image'?q.image:'kit/frames/'+q.source+'-'+q.part+'.webp';
    trimPreview(img,q);return img;
  }
  function refresh(i){
    const item=$('frames').children[i];
    if(item&&project.shots)item.firstChild.replaceWith(thumb(project.shots[i],project.lines[i],i));
  }
  function remember(name){previous=name;translate()}
  function translate(){
    const custom=!!project?.shots;
    $('editShots').hidden=!custom;$('resume').hidden=custom||!previous;
    $('resume').querySelector('span').textContent=t('上次自定义 · ','Last video · ')+previous;
    $('resume').title=previous;
    $('resetCopy').hidden=$('new').hidden=$('batch').hidden=custom;
  }
  function themeOptions(control,mode,current){
    const opts=[];
    if(mode){
      if(editing)opts.push(new Option(t('保留各镜画面','Keep shot visuals'),'mix'));
      opts.push(new Option(t('自动匹配关键词','Match keywords'),'auto'));
      if(project.n)opts.push(new Option(t('当前模板 · ','Current · ')+styleName(style),String(project.n)));
    }
    const motion=make('optgroup');motion.label=t('动态文字','Motion graphics');
    for(const key of Cut.kinds)motion.append(new Option(local(graphicNames[key]),key));
    if(!mode&&current==='image')opts.push(new Option(t('我的图片','My photo'),'image'));
    opts.push(motion);
    for(let cat=1;cat<categories.length;cat++){
      const g=make('optgroup');g.label=local(categories[cat]);
      for(const item of list){
        if(item.cat!==cat||(mode&&item.n===project.n))continue;
        g.append(new Option(String(item.n).padStart(3,'0')+'  '+styleName(item),String(item.n)));
      }
      opts.push(g);
    }
    control.replaceChildren(...opts);control.value=String(current);
  }
  function voicesList(){
    const box=$('cutVoice'),lang=en?'en':'zh';
    const opts=[new Option(t('不配音','No narration'),'off')];
    if(editing&&project.audio)opts.unshift(new Option(t('保留当前音轨','Keep audio'),'keep'));
    for(const v of voices)opts.push(new Option(v.name,String(v.id)));
    box.replaceChildren(...opts);
    if(!editing)box.value=String(voices.find(v=>v.lang.startsWith(lang))?.id??'off');
  }
  function setRatio(value){
    ratio=value;all('[data-cut]').forEach(b=>press(b,b.dataset.cut===value));
  }
  function note(){
    $('modeNote').textContent=$('cutTheme').value==='auto'?
      t('未匹配的句子使用动态文字。','Unmatched lines use motion graphics.'):
      t('选「自选」可截取任意片段。','Select Trim to set clip boundaries.');
  }
  function warn(msg){$('cutError').textContent=msg}
  function check(){
    $('clearScript').hidden=!$('script').value&&!shots.length;
    $('cutCount').hidden=!shots.length;
    const total=shots.reduce((n,q)=>n+q.seconds,0);
    const spoken=!['keep','off'].includes($('cutVoice').value);
    const tooFast=lines.findIndex((line,i)=>line.length>(shots[i]?.seconds||1)*rate(line));
    let error=problem;
    if(!error&&shots.some(q=>!Cut.rangeOK(q)))error=t('请在原片时长内选择至少 0.1 秒，结束需晚于开始。','Choose at least 0.1 s within the original clip. End must follow start.');
    if(!error&&shots.some(q=>!Number.isInteger(q.seconds)||q.seconds<1||q.seconds>120))error=t('每镜时长请输入 1–120 的整数。','Enter 1–120 whole seconds per shot.');
    if(!error&&shots.length&&(total<3||total>120))error=t('总时长需在 3–120 秒之间。','Total duration must be 3–120 seconds.');
    if(!error&&spoken&&tooFast>=0)error=t('第 '+(tooFast+1)+' 镜朗读太快，请延长或选不配音。','Extend shot '+(tooFast+1)+' for speech or turn narration off.');
    if(!error&&shots.some((q,i)=>!lines[i]&&q.source!=='image'))error=t('请为留空的镜头补充文案或图片。','Add text or an image to each blank shot.');
    if(!error&&shots.reduce((n,q)=>n+(q.image?.length||0),0)>20000000)error=t('图片总量过大，请减少图片。','Use fewer or smaller photos.');
    $('cutCount').textContent=shots.length+t(' 镜 · ',shots.length===1?' shot · ':' shots · ')+total+t(' 秒',' s');
    $('generate').disabled=!!error||!shots.length||working;
    if(!error&&$('cutVoice').value==='keep'&&project.narrated&&
       (lines.join('\n')!==project.lines.join('\n')||shots.some((q,i)=>q.seconds!==project.shots[i]?.seconds)))error=t('配音仍是旧版，重新选择语音可更新。','Choose a voice to update the existing narration.');
    warn(working?t('正在处理图片…','Processing images…'):error);
    return total;
  }
  function row(q,i){
    const item=make('article','shotRow'),pic=make('button','shotPicture');
    pic.append(thumb(q,lines[i],i),make('b','',two(i+1)),icon(make('i'),'image'));
    tip(pic,t('替换为本地图片','Replace with photo'));
    pic.onclick=()=>pick(i);
    const info=make('div','shotInfo'),heading=make('div','row'),line=make('span','lineText',lines[i]||t('无字幕','No caption'));
    line.title=lines[i];heading.append(line);
    const controls=make('div','row shotOptions'),select=make('select');
    themeOptions(select,false,q.source);tip(select,t('第 '+(i+1)+' 镜画面','Visual for shot '+(i+1)));
    select.onchange=()=>{
      if(select.value==='image')return;
      const source=Cut.kinds.includes(select.value)?select.value:+select.value;
      q.source=source;delete q.image;delete q.range;q.part=typeof source==='number'?2:0;q.manual=true;
      item.replaceWith(row(q,i));confirmReplace=false;check();
    };
    controls.append(select);
    if(typeof q.source==='number'){
      const part=make('select','take');
      for(let j=0;j<5;j++)part.append(new Option(t('片段 ','Clip ')+(j+1),j));
      part.append(new Option(t('自选','Trim'),'trim'));
      part.value=q.range?'trim':q.part;tip(part,t('模板片段或自选起止时间','Template clip or custom trim'));
      part.onchange=()=>{
        if(part.value==='trim'){
          const d=list[q.source-1].dur;
          q.range=[q.part,q.part+1].map(x=>Math.round(x*d*2)/10);
        }else{q.part=+part.value;delete q.range}
        q.manual=true;confirmReplace=false;item.replaceWith(row(q,i));check();
      };
      controls.append(part);
    }
    const time=make('label','row shotLength'),sec=make('input');
    sec.type='number';sec.min=1;sec.max=120;sec.value=q.seconds;tip(sec,t('时长（秒）','Duration in seconds'));
    sec.oninput=()=>{q.seconds=Number(sec.value);q.timed=true;confirmReplace=false;check()};
    time.append(sec,make('span','',t('秒','s')));
    const upload=make('button','text',t('换图','Photo'));upload.onclick=()=>pick(i);
    const del=icon(make('button','discard'),'close');tip(del,t('删除镜头','Remove shot'));
    del.onclick=()=>{
      shots.splice(i,1);lines.splice(i,1);$('script').value=lines.join('\n');confirmReplace=false;draw();
    };
    heading.append(upload,del);controls.append(time);
    info.append(heading,controls);
    if(q.range){
      const trim=make('div','row trimRow'),limit=list[q.source-1].dur;
      const fields=[];
      let timer;
      for(const j of [0,1]){
        const title=j?t('结束','End'):t('开始','Start');
        const label=make('label','row',title),input=make('input');
        input.type='number';input.step=.1;input.min=0;input.max=limit;input.value=q.range[j];
        tip(input,title+t('（原片秒数）',' in original seconds'));
        input.oninput=()=>{
          q.range=fields.map(f=>f.value===''?NaN:+f.value);q.manual=true;confirmReplace=false;check();
          clearTimeout(timer);
          if(Cut.rangeOK(q))timer=setTimeout(()=>{
            if(pic.isConnected)pic.firstChild.replaceWith(thumb(q,lines[i],i));
          },180);
        };
        fields.push(input);label.append(input);trim.append(label);
      }
      trim.append(make('span','push',limit+t(' 秒原片',' s source')));
      info.append(trim);
    }
    item.append(pic,info);return item;
  }
  function draw(){
    const dest=$('cutList'),pos=dest.scrollTop;
    dest.replaceChildren(...shots.map(row));dest.scrollTop=pos;
    if(!shots.length){
      const empty=make('div','storyEmpty');
      const swatches=make('div','filmSamples');
      for(const [i,source] of ['orbit','dawn','signal'].entries())swatches.append(thumb({source},'',i));
      empty.append(swatches,make('span','',t('输入文案或导入图片后预览分镜','Write a script or import photos to preview shots')));
      dest.append(empty);
    }
    note();check();
  }
  function rebuild(reset=false){
    const raw=$('script').value;
    let draft=raw.length<=4200?split(raw):[];
    while(draft.length&&!draft.at(-1)&&!shots[draft.length-1]?.image)draft.pop();
    if(draft.length<shots.length){
      const lastImage=shots.findLastIndex(q=>q.image);
      while(draft.length<=lastImage)draft.push('');
    }
    problem=raw.length>4200||draft.length>Cut.max?t('最多 12 镜，请合并句子或缩短文案。','Use up to 12 shots. Combine or shorten sentences.'):
      draft.some(x=>x.length>150)?t('每镜最多 150 个字符，请换行。','Limit each shot to 150 characters. Insert a line break.'):'';
    confirmReplace=false;
    if(problem){check();return}
    const mode=$('cutTheme').value,used=new Set(),assigned=draft.map(line=>{
      const j=lines.findIndex((a,k)=>line===a&&!used.has(k));
      if(j!==-1)used.add(j);return j;
    });
    const plan=draft.map((line,i)=>{
      const j=assigned[i],q=j>=0?shots[j]:!used.has(i)?shots[i]:null;
      const seconds=q?.timed?q.seconds:Math.max(4,Math.ceil(line.length/(rate(line)*.74)));
      if(q&&(q.image||(!reset&&q.manual)))return {...q,seconds};
      return {...guess(line,i,mode,draft.length),seconds,timed:!!q?.timed};
    });
    lines=draft;shots=plan;draw();
  }
  function example(){
    $('script').value=t('晨光越过群山，落在湖面。\n抬头，行星沿着轨道运行。\n更远的地方，黑洞让光线转了弯。\n一束白光，也能藏着整道彩虹。','Dawn reaches the lake.\nAbove us, planets follow their orbits.\nNear a black hole, light bends.\nA beam of light can hold a rainbow.');
    shots=[];lines=[];$('cutTheme').value='auto';rebuild(true);
  }
  function pick(i){
    if(working)return;
    inputMode=i;$('cutFiles').multiple=i===-1;$('cutFiles').click();
  }
  async function convert(file){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error();
    const img=await createImageBitmap(file);
    try{
      if(img.width*img.height>40000000)throw Error();
      const c=make('canvas'),scale=Math.min(1,1920/Math.max(img.width,img.height));
      c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
      const p=c.getContext('2d',{alpha:false});p.imageSmoothingQuality='high';p.drawImage(img,0,0,c.width,c.height);
      let result=c.toDataURL('image/webp',.9);
      if(result.length>1590000)result=c.toDataURL('image/webp',.72);
      if(!result.startsWith('data:image/webp;base64,')||result.length>1590000)throw Error();
      return result;
    }finally{img.close()}
  }
  async function importFiles(e){
    const files=[...e.target.files];e.target.value='';
    if(!files.length||working)return;
    if(files.length>Cut.max)return warn(t('一次最多选择 12 张图片。','Choose up to 12 photos.'));
    if(problem)return check();
    const token=epoch,index=Math.max(inputMode,0);
    working=true;check();$('creator').querySelector('.builderBody').inert=true;
    try{
      const urls=[];
      for(const f of files){
        urls.push(await convert(f));if(token!==epoch)return;
      }
      urls.forEach((image,k)=>{
        const i=index+k;
        shots[i]={source:'image',image,part:0,seconds:shots[i]?.seconds||4,manual:true,timed:shots[i]?.timed};
        if(lines[i]==null)lines[i]='';
      });
      $('script').value=lines.join('\n');confirmReplace=false;working=false;draw();
    }catch{
      if(token===epoch){working=false;check();warn(t('请使用 10 MB 以内的 JPG、PNG 或 WebP 图片。','Use a JPG, PNG or WebP up to 10 MB.'))}
    }finally{
      if(token===epoch){working=false;$('creator').querySelector('.builderBody').inert=false}
    }
  }
  function initPlan(fresh){
    editing=!fresh&&!!project.shots;
    $('creatorTitle').textContent=editing?t('编辑分镜','Edit shots'):t('自定义生成','Custom video');
    problem='';confirmReplace=false;
    lines=editing?[...project.lines]:[];
    shots=editing?project.shots.map(q=>({...q,timed:true,manual:true})):[];
    $('scriptName').value=editing?project.name:'';
    $('script').value=lines.join('\n');$('fresh').hidden=!editing;
    setRatio(project.ratio);
    themeOptions($('cutTheme'),true,editing?'mix':'auto');
    voicesList();draw();$('cutList').scrollTop=0;
  }
  function close(){
    epoch++;working=false;$('creator').querySelector('.builderBody').inert=false;
    $('creator').close();$('cutList').replaceChildren();shots=[];lines=[];
  }
  function open(fresh=false){
    if(processing||undoBusy||!project||popup.open||$('creator').open)return;
    ++openSeq;loadTicket++;pause();initPlan(fresh);
    $('creator').showModal();$('script').focus();
  }
  async function generate(){
    if(working||processing||!shots.length)return;
    const total=check(),voice=$('cutVoice').value;
    if($('generate').disabled)return;
    if(!editing&&previous&&!confirmReplace){
      confirmReplace=true;
      warn(t('将替换上次自定义草稿。再次点击确认，或先保存原工程。','This replaces your last custom draft. Click again to confirm or save the previous project first.'));
      return;
    }
    const s=editing?snapshot():base(customStyle);
    Object.assign(s,{schema:2,n:0,ratio,duration:total,shots,lines,subs:true,
      name:$('scriptName').value.trim()||Array.from(lines.find(x=>x)||styleName(customStyle)).slice(0,26).join('')});
    if(!editing&&!en&&shots.some(q=>q.source===85))s.labels=initialLabels(list[84]);
    if(voice!=='keep'){s.audio=s.audioName='';s.narrated=false}
    let next;
    try{next=valid(s)}catch{return warn(t('请检查镜头、图片和时长。','Check the shots, images and timing.'))}
    working=true;$('generate').disabled=true;
    const token=epoch;
    if(!await saveDraft()){
      if(token!==epoch)return;
      working=false;$('generate').disabled=false;warn(t('无法保存当前草稿，请先另存工程。','Could not save the current draft. Save a copy first.'));return;
    }
    if(token!==epoch)return;
    const withVoice=voice!=='keep'&&voice!=='off'&&next.lines.some(x=>x);
    const keepUndo=!!project.shots;
    if(keepUndo)checkpoint();
    close();++openSeq;
    if(document.body.classList.contains('large'))$('full').click();
    setTab('captions');
    await activate(next,0,keepUndo);
    if(project!==next||!ready||popup.open||$('creator').open||processing)return;
    if(withVoice){$('speaker').value=voice;await speak()}
    if(project===next&&ready&&!playing&&!processing&&!popup.open&&!$('creator').open&&!document.hidden)toggle();
  }
  function bind(){
    on('create',()=>open(true));on('editShots',()=>open());on('resume',()=>choose(0));
    on('closeCreate',close);on('cancelCreate',close);on('fresh',()=>initPlan(true));
    $('creator').oncancel=e=>{e.preventDefault();close()};
    on('scriptExample',example);on('clearScript',()=>{shots=[];lines=[];$('script').value='';rebuild();$('script').focus()});
    $('script').oninput=e=>{if(!e.isComposing)rebuild()};
    $('script').oncompositionend=()=>rebuild();
    $('cutTheme').onchange=()=>rebuild(true);$('cutVoice').onchange=()=>check();
    for(const b of all('[data-cut]'))b.onclick=()=>setRatio(b.dataset.cut);
    on('bulkPics',()=>pick(-1));$('cutFiles').onchange=importFiles;
    on('generate',generate);
  }
  function started(){opened=true;if(launch)open()}
  window.frameLoomCreate=()=>{if(opened)open();else launch=true};
  return {open,bind,thumb,refresh,rate,remember,translate,started,voicesList};
})();
