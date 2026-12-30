'use strict'
const {verify}=require('./env.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const out=path.resolve('.work/qa','captions-'+Date.now()),checks=[]
fs.mkdirSync(out,{recursive:true});console.log(out)
function ok(name,result){assert.ok(result,name);checks.push(name)}
verify(async(p,origin)=>{
 const click=s=>p.locator(s).click()
 const snap=name=>p.screenshot({path:path.join(out,name+'.png')})
 const idle=()=>p.waitForFunction(()=>typeof project!=='undefined'&&ready&&!renderTask&&!processing)
 try{
  await p.goto(origin+'/index.html?lang=zh');await idle()
  for(const lang of ['zh','en']){
   if(lang==='en')await click('#language')
   for(const [width,height] of [[942,550],[1080,650],[1280,720],[1440,884]]){
    await p.setViewportSize({width,height})
    const result=await p.evaluate(()=>[...document.querySelectorAll('.part')].every(el=>{
      const edit=el.querySelector('.captionEdit'),field=el.querySelector('textarea'),meta=el.querySelector('.partMeta')
      return edit.innerText.trim()===(en?'Edit':'编辑')&&edit.offsetWidth>30&&edit.querySelector('svg')&&
       edit.getAttribute('aria-controls')===field.id&&getComputedStyle(field).borderStyle==='solid'&&
       [edit,meta,el,el.querySelector('.partPlay')].every(b=>b.scrollWidth<=b.clientWidth+1)
    }))
    ok(lang+' always visible '+width,result)
   }
   await click('#captionLine3')
   ok(lang+' caret',await p.evaluate(()=>active===2&&!playing&&document.activeElement===$('captionLine3')&&$('captionLine3').selectionStart===$('captionLine3').selectionEnd))
   await p.keyboard.press('Home');await p.keyboard.insertText('42')
   ok(lang+' partial edit',await p.evaluate(()=>project.lines[2].startsWith('42')&&$('seek').getAttribute('aria-valuetext').endsWith(project.lines[2])&&$('soundtrack').hidden))
   await click('.part:nth-child(4) .partPlay')
   ok(lang+' play',await p.evaluate(()=>active===3&&playing))
   await click('.part:nth-child(2) .captionEdit')
   ok(lang+' select and pause',await p.evaluate(()=>active===1&&!playing&&document.activeElement===$('captionLine2')&&$('captionLine2').selectionStart===0&&$('captionLine2').selectionEnd===project.lines[1].length))
   const copy=lang==='zh'?'把光线写进第二幕。':'Edit just this caption.'
   await p.keyboard.insertText(copy)
   ok(lang+' replace',await p.evaluate(s=>project.lines[1]===s&&project.lines[2].startsWith('42'),copy))
   await p.keyboard.press('Enter')
   ok(lang+' enter',await p.evaluate(()=>document.activeElement===$('captionLine3')&&active===2))
   await click('#undo');await idle()
   ok(lang+' undo',await p.evaluate(s=>project.lines[1]!==s,copy))
   await click('#redo');await idle()
   ok(lang+' redo',await p.evaluate(s=>project.lines[1]===s,copy))
  }
  await click('#create');await click('#scriptExample');await click('#generate')
  await p.waitForFunction(()=>ready&&project?.shots?.length===4)
  await p.evaluate(()=>{pause();seek(14.1)});await idle()
  ok('four shots',await p.locator('.captionEdit').count()===4)
  await click('.part:nth-child(4) .captionEdit');await p.keyboard.insertText('A new ending.')
  await p.evaluate(()=>saveDraft());await p.reload();await idle()
  ok('custom draft',await p.evaluate(()=>$('captionLine4').value==='A new ending.'&&project.shots.length===4))
  console.log('passed',checks.length)
 }catch(e){await snap('failed');console.log(checks.at(-1));throw e}
 finally{fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(checks,null,2))}
}).catch(e=>{process.exitCode=1;console.error(e.stack.slice(0,340))})
