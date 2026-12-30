using System;
using System.Collections.Generic;
using System.IO;
using System.Drawing;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Speech.Synthesis;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace FrameLoom {
    static class Program {
        [STAThread]
        static void Main() {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Editor());
        }
    }

    sealed partial class Editor : Form {
        const string Origin = "https://frameloom.invalid/";
        readonly string root = AppDomain.CurrentDomain.BaseDirectory;
        readonly bool zh = Path.GetFileNameWithoutExtension(Application.ExecutablePath) == "帧织";
        readonly WebView2 view = new WebView2();
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 48000000, RecursionLimit = 10 };
        readonly Timer closeTimer = new Timer { Interval = 4200 };
        CoreWebView2 web;
        VoiceInfo[] voices = new VoiceInfo[0];
        bool closing, finished, loaded, speaking, closeAfterSave, startupHandled;
        readonly HashSet<CoreWebView2DownloadOperation> pending = new HashSet<CoreWebView2DownloadOperation>();
        partial void TestSaved(string target,bool ok);
        string Txt(string cn,string en) { return zh ? cn : en; }
        public Editor() {
            Text = Txt("帧织 · FrameLoom 0.2.3","FrameLoom 0.2.3");
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(25,26,32);
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.CenterScreen;
            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            ClientSize = new Size(Math.Min(2240,Math.Min(area.Width-46,Math.Max(1450,(int)(area.Width*.88)))),
                Math.Min(1390,Math.Min(area.Height-74,Math.Max(865,(int)(area.Height*.82)))));
            MinimumSize = new Size(Math.Min(944,area.Width),Math.Min(586,area.Height));
            view.DefaultBackgroundColor = BackColor;
            view.Dock = DockStyle.Fill;
            Controls.Add(view);
            closeTimer.Tick += delegate { TryClose(false,false); };
            Shown += async delegate { await Initialize(); };
            FormClosing += OnClosingEditor;
            ConfigureTests();
        }
        partial void LogPermission(string kind,bool allow);
        partial void ConfigureTests();
        partial void RunTests();
        partial void TestError(string detail);
        partial void TestDestination(string name,ref string target);
        void FitEditor() {
            if(web==null||WindowState==FormWindowState.Minimized||ClientSize.Width<1)return;
            double dpi;
            using(var g=CreateGraphics())dpi=g.DpiX/96.0;
            double fit=Math.Min(ClientSize.Width/1260.0,ClientSize.Height/740.0);
            double zoom=Math.Min(1,Math.Max(.50,fit/dpi));
            if(Math.Abs(view.ZoomFactor-zoom)>.005)view.ZoomFactor=zoom;
        }
        async Task Initialize() {
            try {
                string folder = Path.Combine(root,"ui");
                if (!File.Exists(Path.Combine(folder,"kit","catalog.json"))) throw new IOException();
                string profile = Path.GetFullPath(Path.Combine(root,"..","FrameLoom-Data"));
                Directory.CreateDirectory(profile);
                string temp = Path.Combine(profile,"Temp");
                Directory.CreateDirectory(temp);
                Environment.SetEnvironmentVariable("TEMP",temp);
                Environment.SetEnvironmentVariable("TMP",temp);
                var options = new CoreWebView2EnvironmentOptions("--disable-background-networking --disable-sync --disable-features=CalculateNativeWinOcclusion");
                var env = await CoreWebView2Environment.CreateAsync(null,profile,options);
                await view.EnsureCoreWebView2Async(env);
                web = view.CoreWebView2;
                web.Settings.AreDevToolsEnabled=false;
                web.Settings.AreDefaultContextMenusEnabled=false;
                web.Settings.AreHostObjectsAllowed=false;
                web.Settings.AreDefaultScriptDialogsEnabled=false;
                web.Settings.IsPasswordAutosaveEnabled=false;
                web.Settings.IsGeneralAutofillEnabled=false;
                web.Settings.IsStatusBarEnabled=false;
                web.Settings.IsZoomControlEnabled=false;
                web.Settings.IsWebMessageEnabled=true;
                Resize += delegate { FitEditor(); };
                FitEditor();
                web.Settings.IsBuiltInErrorPageEnabled=false;
                web.SetVirtualHostNameToFolderMapping("frameloom.invalid",folder,CoreWebView2HostResourceAccessKind.Deny);
                web.PermissionRequested += (o,e)=> {
                    e.SavesInProfile=false;
                    // Downloads still require a native Save As dialog, a supported extension and a local blob.
                    bool localDownload=e.PermissionKind==CoreWebView2PermissionKind.MultipleAutomaticDownloads &&
                        Trusted(web.Source) && e.Uri.StartsWith(Origin,StringComparison.Ordinal);
                    e.State=localDownload?CoreWebView2PermissionState.Allow:CoreWebView2PermissionState.Deny;
                    LogPermission(e.PermissionKind.ToString(),localDownload);
                };
                web.NewWindowRequested += (o,e)=> e.Handled=true;
                web.NavigationStarting += (o,e)=> { if(!Trusted(e.Uri))e.Cancel=true; };
                web.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
                web.WebResourceRequested += (o,e)=> {
                    string u=e.Request.Uri;
                    if(u.StartsWith(Origin,StringComparison.Ordinal) || u.StartsWith("blob:",StringComparison.Ordinal) ||
                        u.StartsWith("data:",StringComparison.Ordinal) || u=="about:blank" || u=="about:srcdoc")return;
                    e.Response=env.CreateWebResourceResponse(null,403,"Forbidden","Content-Length: 0");
                };
                web.WebMessageReceived += OnMessage;
                web.DownloadStarting += Download;
                web.NavigationCompleted += (o,e)=> {
                    loaded=e.IsSuccess;
                    if(loaded){
                        FitEditor();
                        if(startupHandled||!Trusted(web.Source))return;
                        startupHandled=true;
                        RunTests();
                        if(Environment.GetCommandLineArgs().Contains("--create"))
                            web.ExecuteScriptAsync("window.frameLoomCreate && window.frameLoomCreate()");
                    }
                    else Report("应用文件无法加载，请重新解压。","Application files could not load. Extract the package again.");
                };
                web.ProcessFailed += (o,e)=> {
                    if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited ||
                       e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited){
                        loaded=false;
                        Report("预览已停止。请重新打开软件恢复草稿。","Preview stopped. Reopen FrameLoom to restore your draft.");
                    }
                };
                try {
                    using(var reader=new SpeechSynthesizer()){
                        voices=reader.GetInstalledVoices().Where(v=>v.Enabled).Select(v=>v.VoiceInfo).ToArray();
                    }
                }catch { voices=new VoiceInfo[0]; }
                web.Navigate(Origin+"index.html?lang="+(zh?"zh":"en"));
            } catch(Exception ex) {
                TestError("Startup "+ex.GetType().Name+" "+ex.Message);
                finished=true;
#if !TEST
                MessageBox.Show(Txt("无法启动。请检查软件目录可写，并确认已安装 Microsoft Edge WebView2 运行时及 .NET Framework 4.8。","Could not start. Check folder permissions and install Microsoft Edge WebView2 Runtime and .NET Framework 4.8."),Text);
#endif
                Close();
            }
        }
        bool Trusted(string url) {
            return url==Origin+"index.html?lang=zh" || url==Origin+"index.html?lang=en";
        }
        void Report(string cn,string en) {
            TestError(en);
#if !TEST
            if(!IsDisposed)BeginInvoke((Action)(()=>MessageBox.Show(this,Txt(cn,en),Text,MessageBoxButtons.OK,MessageBoxIcon.Information)));
#endif
        }
        void Post(object msg) {
            if(web!=null && !IsDisposed)web.PostWebMessageAsJson(json.Serialize(msg));
        }
        sealed class Request {
            public string action {get;set;}
            public int id {get;set;}
            public int voice {get;set;}
            public string[] lines {get;set;}
            public bool ok {get;set;}
            public bool busy {get;set;}
        }
        static string[] Narrate(string name,string[] lines) {
            var parts=new string[lines.Length];
            using(var reader=new SpeechSynthesizer()){
                reader.SelectVoice(name);
                for(int i=0;i<lines.Length;i++){
                    if(String.IsNullOrWhiteSpace(lines[i]))continue;
                    using(var data=new MemoryStream()){
                        reader.SetOutputToWaveStream(data);
                        reader.Speak(lines[i]);
                        reader.SetOutputToNull();
                        if(data.Length>2800000)throw new InvalidDataException();
                        parts[i]=Convert.ToBase64String(data.ToArray());
                    }
                }
            }
            return parts;
        }
        async void OnMessage(object sender,CoreWebView2WebMessageReceivedEventArgs e) {
            if(!Trusted(e.Source))return;
            try {
                string raw=e.WebMessageAsJson;
                if(raw.Length>14000)return;
                var r=json.Deserialize<Request>(raw);
                if(r.action=="voices") {
                    Post(new {type="voices",items=voices.Select((v,i)=>new {id=i,name=v.Name,lang=v.Culture.Name}).ToArray()});
                }else if(r.action=="speak") {
                    string[] parts=null;
                    if(!speaking && r.voice>=0&&r.voice<voices.Length&&r.lines!=null&&r.lines.Length>=1&&r.lines.Length<=12&&r.lines.All(x=>x!=null&&x.Length<=150)){
                        speaking=true;
                        string name=voices[r.voice].Name;
                        try{parts=await Task.Run(()=>Narrate(name,r.lines));}
                        catch(Exception ex){TestError("Speech "+ex.Message);}
                        finally{speaking=false;}
                    }
                    Post(new {type="narration",id=r.id,parts=parts});
                }else if(r.action=="close"&&closing) {
                    BeginInvoke((Action)(()=>TryClose(r.ok,r.busy)));
                }
            }catch(Exception ex){TestError("Message "+ex.Message);}
        }
        void OnClosingEditor(object sender,FormClosingEventArgs e) {
            if(finished||!loaded||web==null||e.CloseReason!=CloseReason.UserClosing)return;
            e.Cancel=true;
            if(pending.Count>0){closeAfterSave=true;return;}
            if(closing)return;
            closing=true;closeTimer.Start();
            web.ExecuteScriptAsync("window.frameLoomClosing && window.frameLoomClosing()");
        }
        void TryClose(bool saved,bool busy) {
            if(!closing)return;
            closeTimer.Stop();closing=false;
            if(pending.Count>0){closeAfterSave=true;return;}
            if(busy||!saved){
                string q=busy?Txt("任务尚未完成，仍要退出吗？","A task is running. Exit anyway?"):
                    Txt("无法确认草稿已保存，仍要退出吗？","Draft saving could not be verified. Exit anyway?");
                if(MessageBox.Show(this,q,Text,MessageBoxButtons.YesNo,MessageBoxIcon.Warning)!=DialogResult.Yes)return;
            }
            finished=true;Close();
        }
        void Download(object sender,CoreWebView2DownloadStartingEventArgs e) {
            var op=e.DownloadOperation;
            string file=Path.GetFileName(e.ResultFilePath);
            string ext=Path.GetExtension(file).ToLowerInvariant();
            if(!Trusted(web.Source)||!op.Uri.StartsWith("blob:"+Origin,StringComparison.Ordinal)||
              (ext!=".mp4"&&ext!=".frameloom")){
                e.Cancel=true;Post(new {type="saved",ok=false});TestError("Blocked download "+ext);return;
            }
            var deferral=e.GetDeferral();
            pending.Add(op);
            BeginInvoke((Action)delegate {
                try {
                    string target=null;
                    TestDestination(file,ref target);
                    if(target==null){
                        using(var dlg=new SaveFileDialog()){
                            dlg.FileName=file;dlg.DefaultExt=ext.Substring(1);
                            dlg.OverwritePrompt=true;dlg.AddExtension=true;dlg.CheckPathExists=true;
                            dlg.Title=ext==".mp4"?Txt("保存视频","Save video"):Txt("保存工程","Save project");
                            dlg.Filter=ext==".mp4"?"MP4 (*.mp4)|*.mp4":"FrameLoom (*.frameloom)|*.frameloom";
                            if(dlg.ShowDialog(this)==DialogResult.OK)target=dlg.FileName;
                        }
                    }
                    if(target==null||!String.Equals(Path.GetExtension(target),ext,StringComparison.OrdinalIgnoreCase)){
                        e.Cancel=true;Post(new {type="saved",ok=false,cancelled=true});return;
                    }
                    e.ResultFilePath=target;e.Handled=true;
                    op.StateChanged+=(s,a)=>{
                        if(op.State==CoreWebView2DownloadState.InProgress || !pending.Remove(op))return;
                        bool ok=op.State==CoreWebView2DownloadState.Completed && File.Exists(target);
                        TestSaved(target,ok);
                        Post(new {type="saved",ok=ok});
                        if(!ok)closeAfterSave=false;
                        if(pending.Count==0 && closeAfterSave){
                            closeAfterSave=false;
                            BeginInvoke((Action)(()=>Close()));
                        }
                    };
                }catch(Exception ex){TestError("Save "+ex.Message);e.Cancel=true;Post(new {type="saved",ok=false});}
                finally{if(e.Cancel){pending.Remove(op);closeAfterSave=false;}deferral.Complete();}
            });
        }
    }
}
