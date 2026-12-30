"""Assemble only distributable code and app files. No caches, profiles or personal projects."""
from pathlib import Path
import hashlib, json, os, re, zipfile
root=Path(__file__).resolve().parents[1]
os.chdir(root)
app=Path('.work/release-path.txt').read_text('utf8')
app=Path(app).resolve()
assert app.parent==(root/'dist').resolve()
runtime=[f for f in app.rglob('*') if f.is_file()]
source=[Path(x) for x in ['.gitignore','README.md','README.zh-CN.md','CHANGELOG.md','LICENSE','NOTICE.md']]
for d in ['desktop','tools','tests','licenses','docs','ui']:
    source.extend(f for f in Path(d).rglob('*') if f.is_file() and f.suffix in {'.md','.cs','.manifest','.ico','.py','.js','.cjs','.txt','.json','.html','.css','.svg','.jpg','.webp','.glb'})
def sha(b):return hashlib.sha256(b).hexdigest()
assert len(list((app/'ui/kit/scenes').glob('*.json')))==133
assert len(list((app/'ui/kit/covers').glob('*.webp')))==133
assert len(list((app/'ui/kit/frames').glob('*.webp')))==665
assert len(list((app/'ui/kit/modules').glob('*.js')))==19
for scene in (app/'ui/kit/scenes').glob('*.json'):
    data=json.loads(scene.read_bytes())
    assert all((scene.parent/f).is_file() for f in data['files'])
    assert all((app/'ui/kit/modules'/(f+'.js')).is_file() for f in data['deps'])
    assert not re.search(r'\beval\(|\bfetch\(|new\s+Function\(|localStorage\b|XMLHttpRequest|WebSocket\b|postMessage\(',data['js']),scene
assert (app/'FrameLoom.exe').read_bytes()==(app/'帧织.exe').read_bytes()
for s in ['native.log','RunTests','TestDestination','saved.frameloom']:
    b=(app/'FrameLoom.exe').read_bytes()
    assert s.encode('utf8') not in b and s.encode('utf-16le') not in b
for f in runtime+source:
    assert not f.is_symlink() and f.resolve().is_relative_to(root)
    assert f.suffix not in ('.mp4','.frameloom','.log','.m4a','.pdb')
    assert not any(d in f.parts for d in ('.work','node_modules','FrameLoom-Data','.git','__pycache__'))
    if f.suffix in {'.webp','.jpg','.glb','.ico','.dll','.exe'}:continue
    b=f.read_bytes()
    assert not re.search(rb'(?:\b[A-Z]:[\\/]+(?:Users\b|[\w .-]+[\\/]+[\w .-]+[\\/]+)|https?://[a-zA-Z0-9.-]+/(?:api|private)/|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|sk-[a-zA-Z0-9]{32,}|[\w.]+@[\w.]+\.(?:com|org|net)\b)',b,re.I),f
    if f in source and f.parts[0] in ('ui','licenses','docs'):
        assert sha((app/f).read_bytes())==sha(b),f
for f in ('licenses/THIRD-PARTY.txt','ui/kit/NOTICES.txt'):
    notice=(app/f).read_text('utf8')
    assert all(n in notice for n in ('Crazy Mei','Vanilagy','three.js authors'))
for f in ['licenses/CREDITS.md','ui/kit/NOTICES.txt']:
    assert all(n in (app/f).read_text('utf8') for n in ('Rob Holland','EOxCloudless','creativecommons.org/licenses/by/4.0/'))
for entry in ('LICENSE','NOTICE.md','README.md','README.zh-CN.md','CHANGELOG.md'):
    assert Path(entry).read_bytes()==(app/entry).read_bytes()
assert (app/'licenses/THIRD-PARTY.txt').read_bytes() in (app/'NOTICE.md').read_bytes()
assert all(x in (app/'ui/kit/NOTICES.txt').read_text('utf8') for x in ('社区许可 1.0','Community License 1.0','FrameLoom contributors'))
release='FrameLoom-0.2.3'
sums=[]
for name,base,files in [(release+'-win-x64',app,runtime),(release+'-source',root,source)]:
    output=root/'dist'/(name+'.zip')
    assert not output.exists(),output
    with zipfile.ZipFile(output,'x',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for f in sorted(files):
            z.write(f,name+'/'+f.resolve().relative_to(base).as_posix())
    with zipfile.ZipFile(output) as z:
        assert z.testzip() is None and len(z.namelist())==len(files)
    sums.append(sha(output.read_bytes())+'  '+output.name)
    print(name,len(files),output.stat().st_size)
(root/'dist'/(release+'-SHA256SUMS.txt')).write_text('\n'.join(sums)+'\n','utf8')

