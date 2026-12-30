'use strict'
const {chromium}=require('playwright-core')
const path=require('node:path'),http=require('node:http'),fs=require('node:fs'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),ui=path.join(root,'ui')
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.html':'text/html; charset=utf-8','.txt':'text/plain','.png':'image/png','.jpg':'image/jpeg'}
async function verify(test){
 const srv=http.createServer((q,r)=>{
  const name=decodeURIComponent(new URL(q.url,'http://localhost').pathname)
  if(name==='/test'){
   r.writeHead(200,{'Content-Type':types['.html']})
   return r.end('<div id="root"></div><script src="renderer.js"></script>')
  }
  const f=path.join(ui,name)
  if(!f.startsWith(ui+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)
 })
 await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+srv.address().port
 let browser
 try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--no-first-run','--disable-background-networking','--disable-sync','--mute-audio','--disable-component-update']})
  const c=await browser.newContext({viewport:{width:1520,height:924},locale:'zh-CN',acceptDownloads:true})
  const outside=[],errors=[]
  await c.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!==origin){outside.push(u.origin);return r.abort()}
   return r.continue()
  })
  const p=await c.newPage()
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,160))})
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))})
  p.setDefaultTimeout(12000)
  await test(p,origin,c)
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
 }finally{await browser?.close();srv.close()}
}
module.exports={verify,root}

