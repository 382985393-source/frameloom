const {verify}=require('./env.cjs')
verify(async(p,origin)=>{
 const tag=process.argv[2]||'first'
 await p.goto(origin+'/index.html')
 await p.waitForTimeout(1800)
 console.log(await p.evaluate(()=>[document.getElementById('busy').hidden,document.getElementById('count').textContent,document.title,document.body.scrollHeight,document.getElementById('screen').width]))
 await p.screenshot({path:'.work/qa/'+tag+'-zh.png'})
 await p.setViewportSize({width:1250,height:710})
 await p.locator('#language').click()
 await p.waitForTimeout(350)
 await p.screenshot({path:'.work/qa/'+tag+'-en.png'})
}).catch(e=>{console.error(e.message);process.exitCode=1})
