"""Build a self-contained FrameLoom app folder. No installer or service is needed."""
import hashlib, json, os, pathlib, shutil, subprocess, sys, urllib.request, zipfile, datetime
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
WORK=ROOT/'.work'
(WORK/'tmp').mkdir(exist_ok=True,parents=True)
os.environ['TEMP']=os.environ['TMP']=str(WORK/'tmp')
SDK='1.0.4191.47'
DIGEST='adf91bda1a71d860c098cd0e426b5a238e187ea73c694832f8fde36809a9165fda8844fc9c2b9fc8a870b0da53cd9eb97ec140d9a2f104a228301ffae841db8c'
VERSION='0.2.3'
TEST='--test' in sys.argv
name='microsoft.web.webview2.'+SDK+'.nupkg'
package=WORK/'packages'/name
package.parent.mkdir(exist_ok=True)
if not package.exists():
    url='https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/'+SDK+'/'+name
    with urllib.request.urlopen(url,timeout=60) as r: package.write_bytes(r.read(16000000))
if hashlib.sha512(package.read_bytes()).hexdigest()!=DIGEST:raise ValueError('SDK SHA512 mismatch / SDK 校验失败')
stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
folder=WORK/('qa-'+stamp)/'app' if TEST else ROOT/'dist'/('FrameLoom-'+VERSION+'-win-x64')
if folder.exists():
    folder=ROOT/'dist'/('FrameLoom-'+VERSION+'-win-x64-'+stamp)
folder.mkdir(parents=True)
sdkfiles=['lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll']
with zipfile.ZipFile(package) as parts:
    for path in sdkfiles:
        (folder/Path(path).name).write_bytes(parts.read(path))
    for f in ['LICENSE.txt','NOTICE.txt']:
        (Path('licenses')/('WebView2-'+f)).write_bytes(parts.read(f))
required=Path('licenses/THIRD-PARTY.txt').read_text('utf8')
for mark in ['Crazy Mei','three.js authors','Vanilagy']:
    if mark not in required:raise ValueError('Missing attribution / 署名缺失')
Path('ui/kit/NOTICES.txt').write_text(Path('licenses/CREDITS.md').read_text('utf8')+'\n\n'+required+'\n\n'+Path('LICENSE').read_text('utf8'),'utf8')
for sub in ['ui','licenses','docs']:
    shutil.copytree(sub,folder/sub)
for f in ['README.md','README.zh-CN.md','CHANGELOG.md','LICENSE','NOTICE.md']:
    if Path(f).is_file():shutil.copyfile(f,folder/f)
csc=Path(os.environ['WINDIR'])/'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
speech=next((Path(os.environ['WINDIR'])/'Microsoft.NET/assembly/GAC_MSIL/System.Speech').glob('*/System.Speech.dll'))
options=['/nologo','/target:winexe','/platform:x64','/optimize+','/utf8output','/codepage:65001','/debug-','/win32icon:'+str(ROOT/'desktop/mark.ico'),'/win32manifest:'+str(ROOT/'desktop/app.manifest'),'/out:'+str(folder/'FrameLoom.exe')]
references=['System.dll','System.Core.dll','System.Web.Extensions.dll','System.Drawing.dll','System.Windows.Forms.dll',speech]+[folder/Path(x).name for x in sdkfiles[:2]]
if TEST:options+=['/define:TEST',str(ROOT/'tests/NativeSmoke.cs')]
subprocess.run([csc,*options,*['/reference:'+str(x) for x in references],ROOT/'desktop/Assembly.cs',ROOT/'desktop/Editor.cs'],check=True)
shutil.copyfile(folder/'FrameLoom.exe',folder/'帧织.exe')
(WORK/('test-path.txt' if TEST else 'release-path.txt')).write_text(str(folder),'utf8')
print(folder)

