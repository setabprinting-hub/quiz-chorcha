#!/usr/bin/env python3
"""
Palla Local-First Static Build Pipeline
Splits the monolithic src/palla.source.html into:
  - Tiny preloaded shell: palla.html (no inline 2.34MB JSON, no 1.28MB JS, no Tailwind CDN!)
  - Pre-rendered KaTeX 0.16.11 chunked JSON: data/formulas/<subject>-<paper>.<hash>.json + data/manifest.<hash>.json
  - Minified static CSS: assets/css/fonts.<hash>.css, assets/css/tailwind.<hash>.css, assets/css/app.<hash>.css
  - External JS modules: assets/js/store.<hash>.js, assets/js/compute-worker.<hash>.js, assets/js/module-app.<hash>.js, assets/js/chrome-ui.<hash>.js, assets/js/qbank-upgrade.<hash>.js
  - Full-app precaching Service Worker: sw.js (Cache-First hashed assets/data, Network-First HTML)
"""
import hashlib, json, os, re, shutil, subprocess, tempfile, gzip

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_HTML = os.path.join(ROOT, 'src', 'palla.source.html')
ASSETS_CSS = os.path.join(ROOT, 'assets', 'css')
ASSETS_JS = os.path.join(ROOT, 'assets', 'js')
DATA_FORMULAS = os.path.join(ROOT, 'data', 'formulas')
KATEX_JS = os.path.join(ROOT, 'assets', 'vendor', 'katex', 'katex.min.js')
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

CACHE_VERSION = 'palla-pwa-v128'

def short_hash(data_bytes):
    return hashlib.sha256(data_bytes).hexdigest()[:8]

def minify_css(css):
    # Safe fast CSS minifier (removes comments + redundant whitespace, preserves calc() / strings)
    css = re.sub(r'/\*[\s\S]*?\*/', '', css)
    css = re.sub(r'\s+', ' ', css)
    # Colons are also part of pseudo-selectors. Removing the whitespace
    # before a colon corrupts descendant selectors such as "html :is(...)"
    # into the unrelated "html:is(...)" and silently hides controls.
    css = re.sub(r'\s*([{};,>~])\s*', r'\1', css)
    css = css.replace(';}', '}')
    return css.strip()

def write_hashed(directory, stem, ext, content_bytes):
    os.makedirs(directory, exist_ok=True)
    # Remove old hashed variants of same stem
    prefix = f'{stem}.'
    for fn in os.listdir(directory):
        if fn.startswith(prefix) and fn.endswith(f'.{ext}') and len(fn) == len(prefix) + 8 + 1 + len(ext):
            try: os.unlink(os.path.join(directory, fn))
            except OSError: pass
    h = short_hash(content_bytes)
    fname = f'{stem}.{h}.{ext}'
    full = os.path.join(directory, fname)
    with open(full, 'wb') as f:
        f.write(content_bytes)
    rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
    return f'./{rel}', fname, len(content_bytes)

def prerender_katex_batch(formulas):
    """Pre-render display equations via macOS jsc + local KaTeX 0.16.11 (output:'html' for half DOM nodes!)."""
    items = [{'id': f['id'], 'latex': f.get('latex', '')} for f in formulas]
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as tf:
        json.dump(items, tf, ensure_ascii=False)
        in_path = tf.name
    out_path = in_path + '.out.json'
    js = f"""
load({repr(KATEX_JS)});
var items = JSON.parse(readFile({repr(in_path)}));
function splitSafe(raw) {{
  var out = [], cur = '', depth = 0, env = 0;
  for (var i = 0; i < raw.length; i++) {{
    if (raw.slice(i, i + 7) === '\\\\begin{{') {{ env++; cur += '\\\\begin{{'; i += 6; continue; }}
    if (raw.slice(i, i + 5) === '\\\\end{{') {{ if (env > 0) env--; cur += '\\\\end{{'; i += 4; continue; }}
    if (raw[i] === '\\\\' && raw[i + 1] === '\\\\' && env === 0 && depth === 0) {{
      if (cur.trim()) out.push(cur.trim());
      cur = ''; i++; continue;
    }}
    if (raw[i] === '{{') depth++;
    else if (raw[i] === '}}' && depth > 0) depth--;
    cur += raw[i];
  }}
  if (cur.trim()) out.push(cur.trim());
  return out;
}}
var ok = 0, skippedBn = 0, errs = 0;
var result = {{}};
for (var i = 0; i < items.length; i++) {{
  var raw = String(items[i].latex || '').trim().replace(/^\\$\\$|\\$\\$$|^\\$|\\$$/g, '');
  if (!raw) continue;
  var hasBnProse = /[\\u0980-\\u09FF]/.test(raw.replace(/\\\\text\\{{[^}}]*\\}}/g, ''));
  if (hasBnProse && raw.indexOf('\\\\begin{{') === -1) {{ skippedBn++; continue; }}
  var lines = splitSafe(raw);
  var htmls = [];
  var allOk = true;
  for (var j = 0; j < lines.length; j++) {{
    try {{
      var h = katex.renderToString(lines[j], {{ displayMode: true, output: 'html', throwOnError: true, strict: false, trust: false }});
      htmls.push('<div class="formula-eq-line math-render" data-math-sig="pre">' + h + '</div>');
    }} catch (e) {{
      allOk = false; errs++; break;
    }}
  }}
  if (allOk && htmls.length) {{
    result[items[i].id] = htmls.join('');
    ok++;
  }}
}}
print(JSON.stringify({{ ok: ok, skippedBn: skippedBn, errs: errs, map: result }}));
"""
    try:
        res = subprocess.run([JSC, '-e', js], capture_output=True, text=True, timeout=60)
        if res.returncode != 0:
            raise RuntimeError(f"jsc KaTeX failed: {res.stderr}")
        payload = json.loads(res.stdout.strip())
        return payload['map'], payload['ok'], payload['skippedBn'], payload['errs']
    finally:
        os.unlink(in_path)

def main():
    assert os.path.exists(SRC_HTML), f"Missing {SRC_HTML}"
    html = open(SRC_HTML, 'r', encoding='utf-8').read()
    # Compose individually maintainable view templates; preserve exact markup
    # and ID/event contracts before the existing local-first extraction pipeline.
    view_rx = re.compile(r'<!-- PALLA_VIEW:([a-z-]+) -->')
    expected_views = {'dashboard','flow','home','rooms','saved-quizzes','qbank','formulas','graphs','profiles','history','admin','lobby','battle','victory'}
    view_names = view_rx.findall(html)
    assert len(view_names) == len(expected_views) and set(view_names) == expected_views, f'View template inventory mismatch: {view_names}'
    html = view_rx.sub(lambda m: open(os.path.join(ROOT, 'src', 'views', m.group(1) + '.html'), encoding='utf-8').read(), html)
    html = re.sub(r'/\* PALLA_UI:([a-z-]+) \*/', lambda m: open(
        os.path.join(ROOT, 'src', 'ui', m.group(1) + '.js'), encoding='utf-8').read(), html)
    mark = open(os.path.join(ROOT, 'src', 'ui', 'mark.svg'), encoding='utf-8').read().strip()
    html = html.replace('<!-- PALLA_MARK -->', mark.replace('<svg ', '<svg class="palla-battle-logo" '))
    html = html.replace('/* PALLA_INLINE_MARK */', json.dumps(mark))
    print(f"Source HTML: {len(html.encode('utf-8')):,} B")

    # 1. Extract & chunk default-formulas JSON + sanitize + pre-render KaTeX
    m_json = re.search(r'<script[^>]*id="default-formulas"[^>]*>(.*?)</script>', html, re.S)
    assert m_json, "default-formulas JSON missing!"
    formulas = json.loads(m_json.group(1).strip())
    orig_count = len(formulas)

    # Hygiene check (cite/span already cleaned in v46, double-check & enforce)
    cite_rx = re.compile(r'\s*\[cite[^\]]*\]', re.I)
    span_rx = re.compile(r'\[span_\d+\]\((?:start|end)_span\)', re.I)
    hygiene_cleaned = 0
    for f in formulas:
        for k in ('title', 'latex', 'tip'):
            if isinstance(f.get(k), str):
                ns = span_rx.sub('', cite_rx.sub('', f[k]))
                if ns != f[k]:
                    f[k] = ns; hygiene_cleaned += 1

    rendered_map, k_ok, k_bn, k_err = prerender_katex_batch(formulas)
    print(f"Pre-rendered KaTeX (output:'html'): ok={k_ok}, bnProse={k_bn}, errs={k_err}, hygieneCleaned={hygiene_cleaned}")

    # Attach pre-rendered rLatex onto each formula record
    for f in formulas:
        rl = rendered_map.get(f['id'])
        if rl:
            f['rLatex'] = rl

    # Group into chunks by (subject, paper)
    os.makedirs(DATA_FORMULAS, exist_ok=True)
    for fn in os.listdir(DATA_FORMULAS):
        if fn.endswith('.json'):
            os.unlink(os.path.join(DATA_FORMULAS, fn))
    buckets = {}
    taxonomy_map = {}
    for f in formulas:
        subj = f.get('subject') or 'physics'
        paper = str(f.get('paper') or '1')
        bk = f"{subj}-{paper}"
        buckets.setdefault(bk, []).append(f)
        tk = f"{subj}|{paper}|{f.get('topic') or 'সাধারণ'}"
        if tk not in taxonomy_map:
            taxonomy_map[tk] = {'subject': subj, 'paper': paper, 'chapter': f.get('topic') or 'সাধারণ', 'count': 0}
        taxonomy_map[tk]['count'] += 1

    chunks_meta = []
    precache_data = []
    total_chunk_count = 0
    total_chunk_bytes = 0
    for bk in sorted(buckets.keys()):
        recs = buckets[bk]
        total_chunk_count += len(recs)
        raw_b = json.dumps(recs, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        rel_url, fname, bsz = write_hashed(DATA_FORMULAS, bk, 'json', raw_b)
        total_chunk_bytes += bsz
        chunks_meta.append({'key': bk, 'url': rel_url, 'count': len(recs), 'bytes': bsz})
        precache_data.append(rel_url)
    assert total_chunk_count == orig_count, f"Parity mismatch: {total_chunk_count} != {orig_count}"

    manifest = {
        'version': CACHE_VERSION,
        'totalFormulas': orig_count,
        'prerenderedCount': k_ok,
        'chunks': chunks_meta,
        'taxonomy': list(taxonomy_map.values())
    }
    man_bytes = json.dumps(manifest, ensure_ascii=False, separators=(',', ':')).encode('utf-8')

    # 1b. Emit content-hashed verified Default Question Bank JSON (offline-precached!)
    default_qb_path = os.path.join(ROOT, 'src', 'default-qbank.json')
    default_qb_url = ''
    default_qb_meta = {}
    if os.path.exists(default_qb_path):
        dqb_obj = json.load(open(default_qb_path, 'r', encoding='utf-8'))
        dqb_qs = dqb_obj.get('questions', []) if isinstance(dqb_obj, dict) else (dqb_obj if isinstance(dqb_obj, list) else [])
        dqb_raw = json.dumps(dqb_obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        default_qb_url, _, dqb_sz = write_hashed(os.path.join(ROOT, 'data'), 'default-qbank', 'json', dqb_raw)
        precache_data.append(default_qb_url)
        default_qb_meta = {
            'version': str(dqb_obj.get('version') or CACHE_VERSION) if isinstance(dqb_obj, dict) else CACHE_VERSION,
            'label': str(dqb_obj.get('label') or f'ডিফল্ট প্রশ্ন ব্যাংক ({len(dqb_qs)}টি)') if isinstance(dqb_obj, dict) else f'ডিফল্ট প্রশ্ন ব্যাংক ({len(dqb_qs)}টি)',
            'total': len(dqb_qs),
            'counts': dqb_obj.get('counts', {}) if isinstance(dqb_obj, dict) else {}
        }
        manifest['defaultQBankUrl'] = default_qb_url
        manifest['defaultQBankVersion'] = default_qb_meta['version']
        manifest['defaultQBankLabel'] = default_qb_meta['label']
        manifest['defaultQBankTotal'] = len(dqb_qs)
        man_bytes = json.dumps(manifest, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        print(f"Default QBank bundled: {len(dqb_qs)} Qs ({dqb_sz:,} B) -> {default_qb_url}")

    man_url, _, man_sz = write_hashed(os.path.join(ROOT, 'data'), 'manifest', 'json', man_bytes)
    precache_data.append(man_url)
    print(f"Chunks: {len(chunks_meta)} files ({total_chunk_bytes:,} B raw, parity {total_chunk_count}/{orig_count}), manifest: {man_sz:,} B")

    # 2. Extract CSS blocks (#2..#5) into ONE minified assets/css/app.<hash>.css (KEEP #1 critical above-fold inline!)
    # Match ONLY real <style> tags before </head>
    head_end = html.index('</head>')
    head_part = html[:head_end]
    body_part = html[head_end:]

    extracted_css = []
    def strip_non_critical_style(m):
        attrs, content = m.group(1), m.group(2)
        if 'palla-critical-above-fold' in attrs:
            return m.group(0)
        extracted_css.append(content)
        return ''

    head_part = re.sub(r'<style([^>]*)>(.*?)</style>', strip_non_critical_style, head_part, flags=re.S | re.I)
    app_css_min = minify_css('\n'.join(extracted_css))
    app_css_url, _, app_css_sz = write_hashed(ASSETS_CSS, 'app', 'css', app_css_min.encode('utf-8'))

    # Hash fonts.css + tailwind.css + design-tokens.css
    fonts_raw = open(os.path.join(ASSETS_CSS, 'fonts.css'), 'r', encoding='utf-8').read()
    fonts_url, _, fonts_sz = write_hashed(ASSETS_CSS, 'fonts', 'css', minify_css(fonts_raw).encode('utf-8'))
    tw_raw = open(os.path.join(ASSETS_CSS, 'tailwind.css'), 'r', encoding='utf-8').read()
    tw_url, _, tw_sz = write_hashed(ASSETS_CSS, 'tailwind', 'css', minify_css(tw_raw).encode('utf-8'))
    dt_path = os.path.join(ROOT, 'src', 'design-tokens.css')
    dt_raw = open(dt_path, 'r', encoding='utf-8').read() if os.path.exists(dt_path) else ''
    dt_url, _, dt_sz = write_hashed(ASSETS_CSS, 'design-tokens', 'css', minify_css(dt_raw).encode('utf-8'))
    mt_path = os.path.join(ROOT, 'src', 'minimal-theme-v85.css')
    mt_raw = open(mt_path, 'r', encoding='utf-8').read() if os.path.exists(mt_path) else ''
    mt_url, _, mt_sz = write_hashed(ASSETS_CSS, 'minimal-theme-v85', 'css', minify_css(mt_raw).encode('utf-8'))
    v98_path = os.path.join(ROOT, 'src', 'v98-design-system.css')
    v98_raw = open(v98_path, 'r', encoding='utf-8').read() if os.path.exists(v98_path) else ''
    v98_url, _, v98_sz = write_hashed(ASSETS_CSS, 'v98-design-system', 'css', minify_css(v98_raw).encode('utf-8'))
    rw_css_url, _, _ = write_hashed(ASSETS_CSS, 'rebuild-ui', 'css', minify_css(open(os.path.join(ROOT, 'src', 'rebuild-ui.css'), encoding='utf-8').read()).encode('utf-8'))
    sc_css_url, _, _ = write_hashed(ASSETS_CSS, 'quiz-canvas', 'css', minify_css('\n'.join(open(os.path.join(ROOT, 'src', f), encoding='utf-8').read() for f in ('quiz-canvas.css','expressive.css','motion.css','desktop.css','study-controls.css','ui/atlas.css','ui/day.css','ui/collection.css','ui/study.css','ui/folio.css'))).encode('utf-8'))
    print(f"CSS bundled: fonts={fonts_sz:,}B, tailwind={tw_sz:,}B, app={app_css_sz:,}B, tokens={dt_sz:,}B")

    # Remove runtime Tailwind CDN, remote Google Fonts <link>, and remote KaTeX CDN tags!
    head_part = re.sub(r'\s*<script[^>]*src="https://cdn\.tailwindcss\.com"[^>]*></script>', '', head_part)
    head_part = re.sub(r'\s*<script[^>]*src="https://cdn\.jsdelivr\.net/npm/katex@[^"]*"[^>]*></script>', '', head_part)
    head_part = re.sub(r'\s*<link[^>]*href="https://fonts\.googleapis\.com[^"]*"[^>]*>', '', head_part)
    head_part = re.sub(r'\s*<link[^>]*href="https://fonts\.gstatic\.com[^"]*"[^>]*>', '', head_part)
    head_part = re.sub(r'\s*<link[^>]*href="https://cdn\.jsdelivr\.net/npm/katex@[^"]*katex\.min\.css"[^>]*>', '', head_part)
    # Remove inline tailwind.config block safely (no tailwind global anymore)
    head_part = re.sub(r'<script>\s*if\s*\(\s*typeof\s+tailwind\s*!==[\s\S]*?</script>', '', head_part)
    head_part = re.sub(r'<script>\s*tailwind\.config\s*=[\s\S]*?</script>', '', head_part)

    # Inject local preloaded CSS + local KaTeX CSS + local KaTeX deferred JS (ONLY for dynamic new QB pastes!)
    local_head_links = (
        f'\n  <link rel="stylesheet" href="{fonts_url}" />'
        f'\n  <link rel="stylesheet" href="{tw_url}" />'
        f'\n  <link rel="stylesheet" href="./assets/vendor/katex/katex.min.css" />'
        f'\n  <link rel="stylesheet" href="{app_css_url}" />'
        f'\n  <link rel="stylesheet" href="{dt_url}" />'
        f'\n  <link rel="stylesheet" href="{mt_url}" />'
        f'\n  <link rel="stylesheet" href="{v98_url}" />'
        f'\n  <link rel="stylesheet" href="{rw_css_url}" />'
        f'\n  <link rel="stylesheet" href="{sc_css_url}" />'
        f'\n  <script defer src="./assets/vendor/katex/katex.min.js"></script>'
        f'\n  <script defer src="./assets/vendor/katex/auto-render.min.js"></script>\n'
    )
    head_part = head_part + local_head_links

    # 3. Extract <script id="default-formulas">, <script type="module">, and trailing classic JS blocks
    body_part = re.sub(r'\s*<script[^>]*id="default-formulas"[^>]*>.*?</script>', '', body_part, flags=re.S)

    # Extract giant <script type="module"> -> assets/js/module-app.<hash>.js
    mod_m = re.search(r'<script\s+type="module">([\s\S]*?)</script>', body_part)
    assert mod_m, "Main module script not found!"
    mod_js = mod_m.group(1)

    # Patch getDefaultFormulasLazy() to read from PallaStore / window.__PALLA_DEFAULT_FORMULAS__
    old_lazy = """    function getDefaultFormulasLazy() {
      if (_cachedDefaultFormulas) return _cachedDefaultFormulas;
      try {
        const el = document.getElementById("default-formulas");
        _cachedDefaultFormulas = el ? JSON.parse(el.textContent) : [];
      } catch (e) {
        _cachedDefaultFormulas = [];
      }
      return _cachedDefaultFormulas;
    }"""
    new_lazy = """    function getDefaultFormulasLazy() {
      const storeArr = (window.PallaStore && window.PallaStore.getAllFormulas && window.PallaStore.getAllFormulas().length)
        ? window.PallaStore.getAllFormulas()
        : (window.__PALLA_DEFAULT_FORMULAS__ || []);
      if (storeArr.length) {
        _cachedDefaultFormulas = storeArr;
        return storeArr;
      }
      return _cachedDefaultFormulas || [];
    }
    window.__pallaOnFormulasHydrated = (arr) => {
      _cachedDefaultFormulas = Array.isArray(arr) ? arr : [];
      try {
        if (typeof state !== 'undefined') {
          const existing = Array.isArray(state.formulas) ? state.formulas : [];
          const pending = Array.isArray(window.__PALLA_PENDING_BUNDLE_FORMULAS__) ? window.__PALLA_PENDING_BUNDLE_FORMULAS__ : [];
          window.__PALLA_PENDING_BUNDLE_FORMULAS__ = [];
          const merged = [];
          const seen = new Set();
          const pushItem = (f, idx, isDef) => {
            if (!f || !f.latex) return;
            const fid = String(f.id || '');
            if (fid && seen.has(fid)) return;
            if (fid) seen.add(fid);
            const rec = typeof normalizeFormulaRecord === 'function'
              ? normalizeFormulaRecord(isDef ? { ...f, isDefault: true } : f, idx)
              : (isDef ? { ...f, isDefault: true } : f);
            if (rec) merged.push(rec);
          };
          _cachedDefaultFormulas.forEach((f, i) => pushItem(f, i + 1, true));
          existing.forEach((f, i) => pushItem(f, merged.length + i + 1, false));
          pending.forEach((f, i) => pushItem(f, merged.length + i + 1, false));
          state.formulas = merged;
        }
        const totalF = (typeof state !== 'undefined' && Array.isArray(state.formulas) && state.formulas.length)
          ? state.formulas.length
          : _cachedDefaultFormulas.length;
        if (typeof renderFormulasView === 'function' && document.getElementById('view-formulas') && !document.getElementById('view-formulas').classList.contains('hidden')) {
          renderFormulasView(false);
        }
        const sbEl = document.getElementById('sidebar-formulas-count');
        if (sbEl && totalF > 0) sbEl.textContent = (typeof toBnNum === 'function') ? toBnNum(totalF) : String(totalF);
        const kpi = document.getElementById('dash-kpi-vault');
        if (kpi && totalF > 0) kpi.textContent = String(totalF + ((typeof state !== 'undefined' && Array.isArray(state.questionBank) ? state.questionBank.length : 0)));
      } catch (e) { console.warn('[Palla formulas hydrate]', e); }
    };"""
    if old_lazy in mod_js:
        mod_js = mod_js.replace(old_lazy, new_lazy, 1)
    else:
        print("WARN: exact getDefaultFormulasLazy() block not matched, using regex fallback")
        mod_js = re.sub(
            r'function getDefaultFormulasLazy\(\)\s*\{[^}]*getElementById\("default-formulas"\)[^}]*\}[^}]*\}',
            new_lazy,
            mod_js,
            count=1
        )

    mod_url, _, mod_sz = write_hashed(ASSETS_JS, 'module-app', 'js', mod_js.encode('utf-8'))

    # Extract trailing classic scripts (after module script) into assets/js/chrome-ui.<hash>.js
    after_mod = body_part[mod_m.end():]
    classic_chunks = []
    def collect_classic(m):
        attrs, code = m.group(1), m.group(2)
        if re.search(r'\bsrc\s*=', attrs, re.I): return m.group(0)
        if re.search(r'type\s*=\s*["\']application/', attrs, re.I): return m.group(0)
        if not code.strip(): return ''
        classic_chunks.append(f'/* {attrs.strip()} */\n{code}')
        return ''
    after_mod_clean = re.sub(r'<script([^>]*)>([\s\S]*?)</script>', collect_classic, after_mod)
    chrome_js = '\n;\n'.join(classic_chunks)
    chrome_url, _, chrome_sz = write_hashed(ASSETS_JS, 'chrome-ui', 'js', chrome_js.encode('utf-8'))

    # Write qb-topic-classifier.js, qb-engine.js, store.js, compute-worker.js, glass-cursor.js, cross-vault.js, live-room-studio.js, book-sheet-engine.js, qbank-upgrade.js
    clf_url, _, clf_sz = write_hashed(ASSETS_JS, 'qb-topic-classifier', 'js', open(os.path.join(ROOT, 'src', 'qb-topic-classifier.js'), 'rb').read())
    qb_engine_url, _, qb_engine_sz = write_hashed(ASSETS_JS, 'qb-engine', 'js', open(os.path.join(ROOT, 'src', 'qb-engine.js'), 'rb').read())
    worker_url, _, worker_sz = write_hashed(ASSETS_JS, 'compute-worker', 'js', open(os.path.join(ROOT, 'src', 'compute-worker.js'), 'rb').read())
    store_url, _, store_sz = write_hashed(ASSETS_JS, 'store', 'js', open(os.path.join(ROOT, 'src', 'store.js'), 'rb').read())
    gc_url, _, gc_sz = write_hashed(ASSETS_JS, 'glass-cursor', 'js', open(os.path.join(ROOT, 'src', 'glass-cursor.js'), 'rb').read())
    lr_url, _, lr_sz = write_hashed(ASSETS_JS, 'live-room-studio', 'js', open(os.path.join(ROOT, 'src', 'live-room-studio.js'), 'rb').read())
    ls_url, _, ls_sz = write_hashed(ASSETS_JS, 'layout-schema', 'js', open(os.path.join(ROOT, 'src', 'layout-schema.js'), 'rb').read())
    bs_url, _, bs_sz = write_hashed(ASSETS_JS, 'book-sheet-engine', 'js', open(os.path.join(ROOT, 'src', 'book-sheet-engine.js'), 'rb').read())
    fe_url, _, fe_sz = write_hashed(ASSETS_JS, 'flowchart-engine', 'js', open(os.path.join(ROOT, 'src', 'flowchart-engine.js'), 'rb').read())
    qp_url, _, qp_sz = write_hashed(ASSETS_JS, 'quick-peek', 'js', open(os.path.join(ROOT, 'src', 'quick-peek.js'), 'rb').read())
    ahh_url, _, ahh_sz = write_hashed(ASSETS_JS, 'auto-hide-header', 'js', open(os.path.join(ROOT, 'src', 'auto-hide-header.js'), 'rb').read())
    uvf_url, _, uvf_sz = write_hashed(ASSETS_JS, 'universal-filter', 'js', open(os.path.join(ROOT, 'src', 'universal-filter.js'), 'rb').read())
    dsb_url, _, dsb_sz = write_hashed(ASSETS_JS, 'desktop-sidebar-modes', 'js', open(os.path.join(ROOT, 'src', 'desktop-sidebar-modes.js'), 'rb').read())
    pro_url, _, pro_sz = write_hashed(ASSETS_JS, 'pro-features', 'js', open(os.path.join(ROOT, 'src', 'pro-features.js'), 'rb').read())
    uhu_url, _, uhu_sz = write_hashed(ASSETS_JS, 'unified-header-ux', 'js', open(os.path.join(ROOT, 'src', 'unified-header-ux.js'), 'rb').read())
    ico_url, _, ico_sz = write_hashed(ASSETS_JS, 'icon-first-ui', 'js', open(os.path.join(ROOT, 'src', 'icon-first-ui.js'), 'rb').read())
    ucb_url, _, ucb_sz = write_hashed(ASSETS_JS, 'unified-command-bar', 'js', open(os.path.join(ROOT, 'src', 'unified-command-bar.js'), 'rb').read())
    cv_url, _, cv_sz = write_hashed(ASSETS_JS, 'cross-vault', 'js', open(os.path.join(ROOT, 'src', 'cross-vault.js'), 'rb').read())
    qb_url, _, qb_sz = write_hashed(ASSETS_JS, 'qbank-upgrade', 'js', open(os.path.join(ROOT, 'src', 'qbank-upgrade.js'), 'rb').read())

    rw_js_url, _, _ = write_hashed(ASSETS_JS, 'rebuild-ui', 'js', b'\n'.join(open(os.path.join(ROOT, 'src', f), 'rb').read() for f in ('ui/adaptive.js','rebuild-ui.js','expressive.js','motion.js','desktop.js')))
    print(f"JS bundled: clf={clf_sz:,}B, qb-engine={qb_engine_sz:,}B, store={store_sz:,}B, worker={worker_sz:,}B, module-app={mod_sz:,}B, chrome-ui={chrome_sz:,}B, glass-cursor={gc_sz:,}B, live-room={lr_sz:,}B, book-sheet={bs_sz:,}B, flow-engine={fe_sz:,}B, quick-peek={qp_sz:,}B, auto-hide={ahh_sz:,}B, uvf={uvf_sz:,}B, cross-vault={cv_sz:,}B, qbank-upgrade={qb_sz:,}B")

    # Inject manifest + modules cleanly
    boot_block = (
        f'\n<script>window.__PALLA_MANIFEST__={json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))};'
        f'window.__PALLA_WORKER_URL__={json.dumps(worker_url)};'
        f'window.__PALLA_DEFAULT_QBANK_URL__={json.dumps(default_qb_url)};'
        f'window.__PALLA_DEFAULT_QBANK_META__={json.dumps(default_qb_meta, ensure_ascii=False, separators=(",", ":"))};</script>'
        f'\n<script src="{clf_url}"></script>'
        f'\n<script src="{qb_engine_url}"></script>'
        f'\n<script src="{store_url}"></script>'
        f'\n<script type="module" src="{mod_url}"></script>'
        f'\n<script defer src="{chrome_url}"></script>'
        f'\n<script defer src="{gc_url}"></script>'
        f'\n<script defer src="{lr_url}"></script>'
        f'\n<script defer src="{ls_url}"></script>'
        f'\n<script defer src="{bs_url}"></script>'
        f'\n<script defer src="{fe_url}"></script>'
        f'\n<script defer src="{qp_url}"></script>'
        f'\n<script defer src="{ahh_url}"></script>'
        f'\n<script defer src="{uvf_url}"></script>'
        f'\n<script defer src="{dsb_url}"></script>'
        f'\n<script defer src="{pro_url}"></script>'
        f'\n<script defer src="{uhu_url}"></script>'
        f'\n<script defer src="{ico_url}"></script>'
        f'\n<script defer src="{ucb_url}"></script>'
        f'\n<script defer src="{cv_url}"></script>'
        f'\n<script defer src="{qb_url}"></script>'
        f'\n<script defer src="{rw_js_url}"></script>\n'
    )
    out_html = head_part + body_part[:mod_m.start()] + boot_block + after_mod_clean
    out_bytes = out_html.encode('utf-8')
    out_gz = len(gzip.compress(out_bytes, 9))
    with open(os.path.join(ROOT, 'palla.html'), 'wb') as f:
        f.write(out_bytes)
    print(f"BUILT palla.html: {len(out_bytes):,} B raw ({out_gz/1024:.1f} KB gzip-9!) — down from 4,752,140 B raw / 823.4 KB gzip!")

    # Produce both entry points in the same build. Never publish a partial
    # migration or purge the old installation's profiles, drafts or databases.
    install = os.path.join(ROOT, 'src', 'install')
    legacy = os.path.join(ROOT, 'codex-v2')
    os.makedirs(legacy, exist_ok=True)
    with open(os.path.join(install, 'entry.html'), encoding='utf-8') as f:
        entry = f.read()
    for target, prefix in [(ROOT, './'), (legacy, '../')]:
        with open(os.path.join(target, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(entry.replace('@ROOT@', prefix))
    shutil.copyfile(os.path.join(install, 'retire-worker.js'), os.path.join(legacy, 'sw.js'))
    shutil.copyfile(os.path.join(ROOT, 'src', 'ui', 'mark.svg'), os.path.join(ROOT, 'favicon.svg'))
    for file in ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
        shutil.copyfile(os.path.join(install, file), os.path.join(ROOT, file))
    # 4. Generate full-app precaching sw.js
    katex_fonts = sorted(os.listdir(os.path.join(ROOT, 'assets', 'vendor', 'katex', 'fonts')))
    local_fonts = sorted(os.listdir(os.path.join(ROOT, 'assets', 'fonts')))
    precache_list = [
        './index.html',
        './codex-v2/index.html',
        './palla.html',
        './manifest.webmanifest',
        './favicon.svg',
        './icon-192.png',
        './icon-512.png',
        './icon-maskable-512.png',
        fonts_url,
        tw_url,
        app_css_url,
        dt_url,
        mt_url,
        v98_url,
        rw_css_url,
        sc_css_url,
        clf_url,
        qb_engine_url,
        store_url,
        worker_url,
        mod_url,
        chrome_url,
        gc_url,
        lr_url,
        ls_url,
        bs_url,
        fe_url,
        qp_url,
        ahh_url,
        uvf_url,
        dsb_url,
        pro_url,
        uhu_url,
        ico_url,
        ucb_url,
        cv_url,
        qb_url,
        rw_js_url,
        './assets/vendor/katex/katex.min.css',
        './assets/vendor/katex/katex.min.js',
        './assets/vendor/katex/auto-render.min.js',
    ] + [f'./assets/fonts/{fn}' for fn in local_fonts if fn.endswith(('.woff2', '.ttf'))] \
      + [f'./assets/vendor/katex/fonts/{fn}' for fn in katex_fonts if fn.endswith('.woff2')] \
      + precache_data

    sw_code = f"""// Palla Local-First Service Worker {CACHE_VERSION} — Full Precache + Cache-First Hashed Assets + Network-First HTML
const CACHE_NAME = '{CACHE_VERSION}';
const PRECACHE_ASSETS = {json.dumps(precache_list, indent=2)};

self.addEventListener('install', (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS.map((u) => new Request(u, {{ cache: 'reload' }}))))
  );
}});

self.addEventListener('activate', (event) => {{
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^palla-pwa-v[0-9]+$/.test(k) && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener('fetch', (event) => {{
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' && url.pathname === new URL('./codex-v2/', self.location).pathname) {{
    const target = new URL('./palla.html', self.location);
    target.search = url.search;
    event.respondWith(Response.redirect(target.href, 302));
    return;
  }}
  // New shells must not reference chunks evicted by an earlier worker.
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {{
    event.respondWith((async () => {{
      const fallback = async () => {{
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(req, {{ignoreSearch:true}})) || cache.match('./palla.html');
      }};
      if (self.navigator.onLine === false) return fallback();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 2500);
      try {{
        const response = await fetch(req, {{cache:'no-cache', signal:ctrl.signal}});
        if (response.status === 200) {{
          const copy = response.clone();
          url.search = '';
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(url.href, copy)).catch(() => {{}}));
        }}
        return response;
      }} catch {{
        return fallback();
      }} finally {{
        clearTimeout(timer);
      }}
    }})());
    return;
  }}

  // Cache-First for immutable content-hashed assets, fonts, KaTeX, and formula JSON chunks
  event.respondWith(
    caches.match(req, {{ cacheName: CACHE_NAME }}).then((cached) => {{
      if (cached) return cached;
      return fetch(req).then((resp) => {{
        if (resp && resp.status === 200) {{
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {{}});
        }}
        return resp;
      }}).catch(() => cached);
    }})
  );
}});

// No forced takeover. Activation waits for existing sessions to finish.
"""
    with open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8') as f:
        f.write(sw_code)
    print(f"Generated sw.js ({CACHE_VERSION}) precaching {len(precache_list)} assets.")

if __name__ == '__main__':
    main()
