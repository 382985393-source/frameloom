// Convert the same vector mark used by the editor to a Windows PNG-in-ICO resource.
const {chromium}=require('playwright-core'),path=require('path'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const page=await b.newPage()
 const svg=fs.readFileSync(path.join(__dirname,'../ui/logo.svg'),'utf8')
 const sizes=[16,24,32,48,64,128,256],images=[],header=Buffer.alloc(6+16*sizes.length)
 header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
 let offset=header.length
 for(const [i,s] of sizes.entries()){
  await page.setViewportSize({width:s,height:s})
  await page.setContent('<style>body{margin:0}svg{width:100%;height:100%;display:block;border-radius:20%;background:#1b1928;box-sizing:border-box;padding:10%}</style>'+svg)
  const png=await page.screenshot({omitBackground:true});images.push(png)
  const pos=6+i*16
  header[pos]=header[pos+1]=s%256
  header.writeUInt16LE(1,pos+4);header.writeUInt16LE(32,pos+6)
  header.writeUInt32LE(png.length,pos+8);header.writeUInt32LE(offset,pos+12)
  offset+=png.length
 }
 fs.writeFileSync(path.join(__dirname,'../desktop/mark.ico'),Buffer.concat([header,...images]))
 }finally{await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})

