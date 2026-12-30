#if TEST
using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace FrameLoom {
    sealed partial class Editor {
        string outputFolder, completeFile;
        partial void TestSaved(string target,bool ok){
            Log("WebView2 terminal state "+Path.GetExtension(target)+" "+ok);
            if(ok)completeFile=target;
        }
        void Log(string s){File.AppendAllText(Path.Combine(outputFolder,"native.log"),DateTime.Now.ToString("HH:mm:ss")+" "+s+Environment.NewLine,Encoding.UTF8);}
        partial void TestDestination(string name, ref string target){
            target=Path.Combine(outputFolder,"saved"+Path.GetExtension(name));
            Log("native file dialog "+Path.GetExtension(name));
        }
        partial void LogPermission(string kind,bool allow){Log("Permission "+kind+" "+allow);}
        partial void TestError(string error){Log("ERROR "+error);}
        partial void ConfigureTests(){
            outputFolder=Path.GetFullPath(Path.Combine(root,"..",zh?"cn":"en"));
            Directory.CreateDirectory(outputFolder);
            StartPosition=FormStartPosition.Manual;
            Location=new Point(-3500,-2500);
            ShowInTaskbar=false;
            ClientSize=new Size(1440,884);
            Log("start");
        }
        async Task<string> JS(string s){return await web.ExecuteScriptAsync(s);}
        async Task WaitFor(string test,int timeout){
            DateTime limit=DateTime.Now.AddSeconds(timeout);
            while(DateTime.Now<limit){
                if(await JS("!!("+test+")")=="true")return;
                await Task.Delay(220);
            }
            throw new Exception("waiting for "+test);
        }
        async Task Screenshot(string name){
            using(var file=File.Create(Path.Combine(outputFolder,name+".png")))await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
        }
        partial void RunTests(){
            BeginInvoke((Action)(async()=>{
                try{
                    await WaitFor("document.getElementById('busy').hidden",30);
                    await Task.Delay(700);
                    Log(await JS("[list.length,scene.meta.width,scene.meta.height,voices.map(v=>v.lang),style.n,en,window.VideoEncoder!=null]"));
                    if(Array.IndexOf(Environment.GetCommandLineArgs(),"--create")>=0){
                        await WaitFor("$('creator').open",10);
                        await Screenshot("blank");
                        Log("Custom dialog launched");
                        await JS("$('cancelCreate').click()");
                    }
                    await Screenshot("editor");
                    if(Array.IndexOf(Environment.GetCommandLineArgs(),"--captions")>=0){
                        await JS("$('help').click()");
                        await WaitFor("popup.open&&$('content').textContent.includes('© 2026 FrameLoom contributors')&&$('content').textContent.includes(en?'Community License 1.0':'社区许可 1.0')",10);
                        await Screenshot("license");
                        await JS("$('close').click();Builder.open(true);$('scriptExample').click();$('cutVoice').value='off';$('generate').click();if($('creator').open&&$('cutError').textContent)$('generate').click()");
                        await WaitFor("!$('creator').open&&project.shots&&ready&&project.lines.length===4&&(!en||project.lines[0].startsWith('Dawn'))",20);
                        await JS("pause();seek(14.1)");
                        await WaitFor("ready&&!renderTask&&document.querySelectorAll('.captionEdit').length===4&&document.querySelector('.captionEdit').innerText.trim()===(en?'Edit':'编辑')",15);
                        await Task.Delay(300);
                        await Screenshot("captions");
                        await JS("document.querySelectorAll('.captionEdit')[2].click()");
                        Log(await JS("[active,playing,document.hasFocus(),document.activeElement.id,$('captionLine3').selectionStart,$('captionLine3').selectionEnd,project.lines[2].length]"));
                        await WaitFor("!playing&&active===2&&document.activeElement===$('captionLine3')&&$('captionLine3').selectionStart===0&&$('captionLine3').selectionEnd===project.lines[2].length",8);
                        await WaitFor("ready&&!renderTask&&at>=8&&at<12",12);
                        await Task.Delay(280);
                        await Screenshot("editing");
                        Log("PASS caption edit");
                        finished=true;Close();return;
                    }
                    if(Array.IndexOf(Environment.GetCommandLineArgs(),"--custom")>=0){
                        await CustomVideo();
                        Log("PASS");finished=true;Close();return;
                    }
                    await JS("$('new').click();document.querySelector('#actions .primary').click()");
                    await WaitFor("ready",15);
                    if(!zh){
                        await JS("document.querySelector('[data-id=\"131\"]').click()");
                        await WaitFor("ready&&style.n===131",20);
                        await JS("document.querySelector('[data-ratio=\"9:16\"]').click()");
                        await WaitFor("ready&&scene.meta.height===1920",15);
                    }
                    await JS("document.querySelector('[data-tab=\"audio\"]').click();$('narrate').click()");
                    await WaitFor("!processing&&track&&track.length>0",40);
                    Log(await JS("[project.duration,track.length,track.some(x=>Math.abs(x)>.015),project.audioName]"));
                    await Screenshot("narration");
                    await JS("$('save').click()");
                    await CheckSaved(".frameloom",20);
                    await JS("$('export').click();$('beginExport').click()");
                    await WaitFor("!processing",230);
                    Log(await JS("[popup.open,$('modalTitle').textContent]"));
                    await CheckSaved(".mp4",30);
                    Log("PASS");finished=true;Close();return;
                }catch(Exception ex){
                    Log("FAILED "+ex.Message);
                }
                if(!finished){
                    try{
                        Log(await JS("[document.title,document.body.innerText.slice(-280),typeof ready,document.getElementById('busy').innerText]"));
                        await Screenshot("error");
                    }catch{}
                }
                finished=true;Close();
            }));
        }
        async Task CustomVideo(){
            await WaitFor("voices.length>0",20);
            await JS("$('help').click()");
            await WaitFor("popup.open&&$('content').textContent.includes('© 2026 FrameLoom contributors')&&$('content').textContent.includes(en?'Community License 1.0':'社区许可 1.0')",10);
            await Screenshot("license");
            await JS("$('close').click();$('create').click();if(!$('fresh').hidden)$('fresh').click();$('scriptExample').click()");
            await WaitFor("$('creator').open&&document.querySelectorAll('.shotRow').length===4&&!$('generate').disabled&&document.querySelector('.shotPicture img[data-loaded=true]')",15);
            await JS("if(en)document.querySelector('[data-cut=\"9:16\"]').click();$('scriptName').value=en?'Into the light':'一束光的旅行';const s=document.querySelectorAll('.shotLength input')[2];s.value=5;s.dispatchEvent(new Event('input'))");
            await Task.Delay(450);
            Log(await JS("[$('cutCount').textContent,$('cutVoice').selectedOptions[0].text,en]"));
            await Screenshot("plan");
            await JS("$('generate').click();if($('creator').open&&$('cutError').textContent.trim())$('generate').click()");
            await WaitFor("!$('creator').open&&project.schema===2&&project.duration===17&&ready&&track&&!processing&&project.shots.length===4",65);
            Log(await JS("[project.lines,project.shots.map(q=>q.source),project.duration,track.length,track.some(x=>Math.abs(x)>.015),project.audioName]"));
            await JS("pause();seek(1.9)");
            await WaitFor("!renderTask&&ready",15);await Task.Delay(150);await Screenshot("custom");
            await JS("seek(5.4)");
            await WaitFor("!renderTask&&ready",15);await Task.Delay(180);await Screenshot("orbit");
            await JS("$('save').click()");
            await CheckSaved(".frameloom",20);
            await JS("$('export').click();$('beginExport').click()");
            await WaitFor("!processing",230);
            await CheckSaved(".mp4",30);
        }
        async Task CheckSaved(string ext,int timeout){
            string file=Path.Combine(outputFolder,"saved"+ext);
            for(int i=0;i<timeout*5;i++){
                if(completeFile==file && File.Exists(file)&&new FileInfo(file).Length>2048){Log("file "+ext+" "+new FileInfo(file).Length);return;}
                await Task.Delay(200);
            }
            throw new Exception("no "+ext);
        }
    }
}
#endif

