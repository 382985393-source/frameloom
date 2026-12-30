'use strict';
// Procedural backgrounds are drawn at the requested timestamp, including when seeking backwards.
const Motion=(()=>{
  const tau=Math.PI*2,clamp01=x=>Math.max(0,Math.min(1,x));
  function random(text,i){
    let n=6131+i;
    for(const x of text)n=(Math.imul(n,31)+x.codePointAt(0))>>>0;
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
  }
  function stops(g,colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function disk(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function glow(c,x,y,r,colors){
    disk(c,x,y,r,stops(c.createRadialGradient(x,y,0,x,y,r),colors));
  }
  function sky(c,w,h,colors){
    c.fillStyle=stops(c.createLinearGradient(0,0,0,h),colors);c.fillRect(0,0,w,h);
  }
  function dawn(c,w,h,f,r){
    const x=w*(.65+r()*.08)+35*f,y=h*(.422-.084*f),line=h*.532;
    sky(c,w,h,['#313566','#c57691','#ffd095','#5a4c74','#131d39']);
    glow(c,x,y,470,['#fff6baed','#fda55b72','#ff923b00']);
    disk(c,x,y,91,'#fff4c4');
    for(let j=0;j<19;j++){
      const a=r()*w,b=r()*line*.91,k=80+240*r();
      c.fillStyle='#ffe6ce35';c.beginPath();c.ellipse(a+f*(j+22),b,k,1+r()*4,-.025,0,tau);c.fill();
    }
    const layers=['#ce7379','#a75770','#744269','#463660','#2c2d50'];
    layers.forEach((color,j)=>{
      const seed=r()*12,speed=22+j*j*7;
      c.beginPath();c.moveTo(0,line);
      for(let a=0;a<w+7;a+=6){
        const u=a+speed*f,dist=Math.abs(a/w-.62);
        const rough=Math.sin(u*.012+seed)*23+Math.sin(u*.037+seed)*8+Math.sin(u*.087)*2;
        const b=line-(4-j)*21-248*dist+rough+Math.sin(u*.005+seed)*45;
        c.lineTo(a,Math.min(line,b));
      }
      c.lineTo(w,line);c.closePath();c.fillStyle=color;c.fill();
    });
    c.fillStyle=stops(c.createLinearGradient(0,line,0,h),['#df9090','#57416b','#242844','#0f1c32']);c.fillRect(0,line,w,h-line);
    c.save();c.beginPath();c.rect(0,line,w,h-line);c.clip();
    glow(c,x,line,238,['#ffd993bc','#f4997c52','#f29b8000']);
    for(let j=0;j<530;j++){
      const a=r(),b=line+a*a*(h-line),len=4+r()*52;
      const cx=(j%2?r()*w:x+(r()-.5)*(90+a*480))+Math.cos(f*5+j)*12;
      c.fillStyle=Math.abs(cx-x)<30+a*99?'#ffdf97':'#ffd2da';
      c.globalAlpha=(j%2?.13:.56)*(1-a*.83)*(.73+.25*Math.sin(j+f*8));
      c.fillRect(cx-len/2,b,len,1+a*2);
    }
    c.restore();
    for(let j=0;j<6;j++){
      const px=w*(.14+.22*f)+j*39,py=h*.32+Math.sin(j*4)*29-40*f,t=Math.sin(f*15+j)*8;
      c.strokeStyle='#392945';c.lineWidth=2.6;c.beginPath();c.moveTo(px-12,py+t);c.quadraticCurveTo(px-4,py-4,px,py+3);c.quadraticCurveTo(px+5,py-5,px+14,py+t);c.stroke();
    }
    for(let side=0;side<2;side++){
      c.save();if(side){c.translate(w,0);c.scale(-1,1)}
      const edge=side?w*.35:w*.56;
      c.fillStyle=side?'#111630':'#161d36';
      c.beginPath();c.moveTo(0,h);
      for(let a=0;a<=edge+50;a+=4){
        const depth=a/edge;
        c.lineTo(a,h*(side?.61:.55)+a*.35+Math.sin(a*.013)*18+Math.max(0,depth-.81)*h*.77);
      }
      c.lineTo(edge+50,h);c.closePath();c.fill();
      for(let j=0;j<116;j++){
        const a=r()*edge-55+f*(side?48:-72),base=h*(side?.65:.58)+a*.35+Math.sin(a*.013)*18;
        const v=(.34+r()*.75)*Math.max(.2,1-a/edge)*220;
        c.fillStyle=side?'#111630':'#161d36';c.beginPath();c.moveTo(a,base-v);
        for(let k=1;k<=5;k++){c.lineTo(a-v*.03*k,base-v+v*.215*k);c.lineTo(a-v*.014*k,base-v+v*.194*k)}
        c.lineTo(a-v*.075,base+17);c.lineTo(a+v*.075,base+17);
        for(let k=5;k>=1;k--){c.lineTo(a+v*.03*k,base-v+v*.215*k);c.lineTo(a+v*.014*k,base-v+v*.194*k)}
        c.fill();
      }
      c.restore();
    }
  }
  function orbit(c,w,h,f,r){
    const x=w*(.61+r()*.05)+50*f,y=h*.368,z=178+35*f;
    sky(c,w,h,['#080b23','#20225c','#0c102c','#060817']);
    glow(c,x-210,y,792,['#c497fa9e','#645ad258','#44009900']);
    for(let j=0;j<420;j++){
      const a=r(),b=r()*h,d=r()*1.8,px=(a*w+f*d*14)%w;
      disk(c,px,b,d+.26,'rgba(224,232,255,'+(.59+.31*Math.cos(j+f*5))+')');
    }
    c.save();c.translate(x,y);c.rotate(-.29);
    for(let j=0;j<6;j++){
      c.beginPath();c.ellipse(0,0,z*(1.56+j*.52),z*(.47+j*.23),0,0,tau);
      c.lineWidth=j?1:2;c.strokeStyle=j?'#b6c6ff3a':'#ededff90';c.stroke();
    }
    glow(c,-z*.52,-z*.42,z*1.6,['#eaf6ff','#788eff9a','#373aca00']);
    disk(c,0,0,z+3,'#cceaff');
    disk(c,0,0,z,stops(c.createRadialGradient(z*.32,z*.68,0,0,0,z),['#090b29','#0e1637','#17235c','#3769ac','#a8dfff']));
    c.save();c.beginPath();c.arc(0,0,z,0,tau);c.clip();
    for(let j=0;j<30;j++){
      c.beginPath();c.ellipse(-z*.35+f*13,-z*1.3,z*(1+j*.046),z*(.58+j*.062),-.27,0,tau);
      c.strokeStyle='#e0daff0b';c.lineWidth=8;c.stroke();
    }
    c.restore();
    for(let j=0;j<40;j++){
      const k=z*(1.44+r()*.47);
      c.beginPath();c.ellipse(0,0,k,k*.301,0,0,Math.PI);c.lineWidth=1.6+r()*2;c.strokeStyle=j%3?'#b8b2ff63':'#ffdbfea8';c.stroke();
    }
    for(let j=1;j<=3;j++){
      const angle=f*2.3+j*2.2,px=z*(1.56+j*.52)*Math.cos(angle),py=z*(.47+j*.23)*Math.sin(angle);
      glow(c,px,py,53,['#ffe9e4ae','#ffc8f300']);disk(c,px,py,10+j*2,j===1?'#ffddb4':'#d7eaff');
    }
    c.restore();
  }
  function signal(c,w,h,f,r){
    sky(c,w,h,['#05232b','#0a3840','#071b25','#06141f']);
    glow(c,w*.68,h*.28,535,['#36d8cb52','#14758200']);
    c.lineWidth=1;c.strokeStyle='#9bd0d226';c.beginPath();
    for(let x=0;x<w;x+=65){c.moveTo(x,0);c.lineTo(x,h)}
    for(let y=0;y<h;y+=65){c.moveTo(0,y);c.lineTo(w,y)}c.stroke();
    c.save();c.translate(w*.59,h*.36);c.rotate(-.22+f*.2);
    for(let j=0;j<44;j++){
      const a=j/43,z=114+180*a+32*Math.cos(j*.12+f*4);
      c.beginPath();c.ellipse(Math.cos(f*2+j*.1)*48,Math.sin(f*1.8+j*.09)*55,z,z*.72,a*1.3+f*.95,0,tau);
      c.strokeStyle='rgba('+(j>33?'196,252,128':'75,239,222')+','+(.27+.6*a)+')';c.lineWidth=2.8;c.stroke();
    }
    c.restore();
    for(let j=0;j<32;j++){
      const a=r()*w,b=h*(r()*.49+.06),d=2+r()*4;
      c.strokeStyle='#c1f9e197';c.lineWidth=1.4;c.beginPath();c.moveTo(a-d,b);c.lineTo(a+d,b);c.moveTo(a,b-d);c.lineTo(a,b+d);c.stroke();
    }
  }
  function paint(c,source,line,i,f,pic){
    const k=Math.min(c.canvas.height,c.canvas.width)/1080,w=c.canvas.width/k,h=c.canvas.height/k;
    c.save();c.scale(k,k);
    const r=random(line,i);
    if(pic){
      const scale=Math.max(w/pic.width,h/pic.height)*(1+.105*(i%2?1-f:f));
      const a=pic.width*scale,b=pic.height*scale;
      c.imageSmoothingQuality='high';c.drawImage(pic,(w-a)*(.4+.2*f),(h-b)*.5,a,b);
    }else ({dawn,orbit,signal})[source](c,w,h,f,r);
    c.restore();
  }
  function title(c,s,at,i,fonts){
    const k=Math.min(c.canvas.height,c.canvas.width)/1080,w=c.canvas.width/k,h=c.canvas.height/k;
    const line=s.lines[i].trim(),q=s.shots[i],time=at-Cut.start(s,i);
    if(!line)return;
    c.save();c.scale(k,k);
    const ink=q.source==='dawn'?'#ffd6a1':q.source==='signal'?'#adf594':'#bdb5ff';
    const groups=line.match(/[a-zA-Z0-9]+(?:[.,’'-][a-zA-Z0-9]+)*\s*|./gu)||[];
    let size=s.size*(w>h?2.15:1.82),rows;
    do{
      c.font='bold '+size+'px '+fonts[s.font];rows=[''];
      for(const word of groups){
        for(const ch of c.measureText(word).width>w*.82?Array.from(word):[word]){
          if(rows.at(-1)&&c.measureText(rows.at(-1)+ch).width>w*.82)rows.push(ch.trimStart());
          else rows[rows.length-1]+=ch;
        }
      }
      if(rows.length<=(w>h?3:5)||size<29)break;
      size*=.91;
    }while(true);
    const leading=size*1.22,x=w*.087,y=s.position==='top'?h*.14:s.position==='middle'?h*.5-leading*rows.length/2:h*.885-rows.length*leading;
    const rise=1-Math.pow(1-clamp01(time/Math.min(.64,q.seconds*.42)),3);
    c.fillStyle=stops(c.createLinearGradient(0,y-95,0,y+leading*rows.length+73),['#05081800','#05081887','#050818a0','#05081800']);
    if(s.backdrop==='shadow')c.fillRect(0,0,w,h);
    const pos=y+(1-rise)*32;
    if(s.backdrop==='box'){
      c.fillStyle='#070a1cc7';
      c.beginPath();c.roundRect(x-24,pos-26,Math.max(...rows.map(a=>c.measureText(a).width))+51,rows.length*leading+52,16);c.fill();
    }
    c.fillStyle=ink;c.fillRect(x,pos-16,24+rise*75,6);
    c.fillStyle=s.color;c.textAlign='left';c.textBaseline='middle';
    if(s.backdrop==='shadow'){c.shadowBlur=20;c.shadowColor='#050819ad';c.shadowOffsetY=4}
    rows.forEach((row,j)=>{
      const step=clamp01((time-j*.043)/Math.min(.39,q.seconds*.3));
      c.globalAlpha=.26+.74*step;
      c.fillText(row,x+(1-step)*18,pos+leading*(j+.55),w*.83);
    });
    c.restore();
  }
  return {paint,title};
})();
