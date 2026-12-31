"""Compose V2 from authored views + shared Palla components, without touching V1."""
from pathlib import Path
from tempfile import TemporaryDirectory
from hashlib import sha256
import json, re, shutil, subprocess, sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SRC = HERE / 'src'

def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':'))

def catalog():
    data = json.loads((ROOT/'src/default-qbank.json').read_text())
    groups = ('questions','formulas','graphs','flowcharts')
    seen = {k:{str(x['id']) for x in data[k] if x.get('id')} for k in groups}
    inputs = ['src/default-qbank.json']
    # Only authored data is imported. Manifests, reports, rules and the emitted
    # copy of the default bank aren't study material.
    for path in sorted(ROOT.rglob('*.json')):
        rel = path.relative_to(ROOT)
        if rel.parts[0] not in ('src','data','bundles') or rel.parts[:2] == ('data','formulas'): continue
        if str(rel) in inputs or re.match(r'(manifest|default-qbank)\.[\da-f]+\.json$',path.name): continue
        extra = json.loads(path.read_text())
        if not isinstance(extra,dict) or not any(isinstance(extra.get(k), list) for k in groups): continue
        inputs.append(str(rel))
        for k in groups:
            for row in extra.get(k,[]):
                rid = str(row.get('id') or sha256(dump(row).encode()).hexdigest()[:20])
                if rid not in seen[k]:
                    data[k].append({**row,'id':rid})
                    seen[k].add(rid)
    q = data['questions']
    counts = {k:len(data[k]) for k in groups}
    counts['written'] = sum(i.get('type')=='written' for i in q)
    counts['mcq'] = len(q)-counts['written']
    return data, dict(inputs=inputs,counts=counts)

def build(stage):
    data, meta = catalog()
    shutil.copytree(ROOT/'src',stage/'src')
    shutil.copyfile(SRC/'dashboard.html',stage/'src/views/dashboard.html')
    if len(meta['inputs'])>1:
        data['version']='v2-'+sha256(dump(data).encode()).hexdigest()[:12]
        (stage/'src/default-qbank.json').write_text(dump(data))
    for name in ['assets/fonts','assets/vendor','assets/css']:
        shutil.copytree(ROOT/name, stage/name)
    shell = stage/'src/palla.source.html'
    html = shell.read_text().replace('<html lang="bn"','<html data-codex="2" lang="bn"',1)
    html = re.sub(r'<title>.*?</title>','<title>Palla · পড়ার ঘর</title>',html,count=1)
    html = html.replace('</head>', '<link rel="stylesheet" href="./src/workspace.css">\n</head>',1)
    html = html.replace('</body>', '<script type="module" src="./src/workspace.js"></script>\n</body>')
    shell.write_text(html)
    # Run the repository compiler in isolation. Resolve identical hashed
    # bundles against the shared site, so the 21 MB database exists only once.
    compiler = (ROOT/'scripts/build-app.py').read_text()
    def change(original, replacement):
        nonlocal compiler
        assert original in compiler, original
        compiler=compiler.replace(original,replacement)
    change('return f\'./{rel}\', fname, len(content_bytes)',
           f"return ('../' if os.path.isfile(os.path.join({str(ROOT)!r},rel)) else './') + rel, fname, len(content_bytes)")
    change('./assets/vendor/', '../assets/vendor/')
    change('./assets/fonts/', '../assets/fonts/')
    change("'palla.html'", "'index.html'")
    (stage/'scripts').mkdir()
    tool = stage/'scripts/build-app.py'
    tool.write_text(compiler)
    subprocess.run([sys.executable,str(tool)],check=True,cwd=stage)
    files=json.loads(re.search(r'const PRECACHE_ASSETS = (\[.*?\]);',(stage/'sw.js').read_text(),re.S)[1])
    files=list(dict.fromkeys(u for u in files if u!='./palla.html'))
    for u in files:
        if u.startswith('./assets/') or u.startswith('./data/'):
            target=HERE/u
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(stage/u,target)
    for name in ('favicon.svg','icon-192.png','icon-512.png','icon-maskable-512.png'):
        shutil.copyfile(ROOT/name,HERE/name)
    manifest=json.loads((ROOT/'manifest.webmanifest').read_text().replace('palla.html','index.html'))
    manifest.update(name='Palla · পড়ার ঘর',short_name='Palla V2',theme_color='#151418',background_color='#151418')
    (HERE/'manifest.webmanifest').write_text(dump(manifest))
    shutil.copyfile(stage/'index.html',HERE/'index.html')
    manifest_url=next(u for u in files if '/manifest.' in u and u.endswith('.json'))
    db=json.loads((HERE/manifest_url).read_text())
    meta['chunks']=[x['url'] for x in db['chunks']]
    meta['counts']['coreFormulas']=db['totalFormulas']
    (HERE/'catalog.json').write_text(dump(meta))
    files+=['./catalog.json','./src/workspace.css','./src/workspace.js','./src/study.js']
    worker=(SRC/'worker.js').read_text()
    checksum=sha256(worker.encode())
    for u in files:
        checksum.update((HERE/u).read_bytes())
    (HERE/'sw.js').write_text("const version='palla-codex-v2-"+checksum.hexdigest()[:12]+"';\nconst resources="+dump(files)+";\n"+worker)
    print(meta['counts'],len(files),'offline assets')

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        build(Path(tmp))
