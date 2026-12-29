#!/usr/bin/env python3
"""
Palla / quiz-chorcha Autonomous Multi-Viewport DOM, Geometry & Visual Audit Loop
Zero Node.js required — runs directly on Python 3 + Chrome CDP.
"""
import base64, json, os, sys, time
sys.path.insert(0, '/Users/setab/.gemini/antigravity/brain/5414ebd0-7360-402e-891d-232bafd42b89/scratch')
from profile_mobile_4x import launch_chrome
from verify_v50 import start_server, ev

REPO_ROOT = '/Users/setab/Projects/palla-site'
AUDIT_DIR = os.path.join(REPO_ROOT, 'audit_artifacts')

VIEWPORTS = [
    (1920, 1080, 1, False, 'desktop-1920'),
    (1440, 900,  1, False, 'macbook-1440'),
    (1280, 720,  1, False, 'laptop-1280'),
    (1024, 768,  1, False, 'tablet-land-1024'),
    (768,  1024, 1, True,  'tablet-port-768'),
    (430,  932,  2, True,  'phone-430'),
    (390,  844,  2, True,  'iphone-390'),
    (360,  740,  2, True,  'android-360'),
    (320,  568,  2, True,  'ultra-narrow-320'),
    (844,  390,  2, True,  'landscape-844x390'),
]

VIEWS = ['dashboard', 'qbank', 'flow', 'graphs', 'formulas']

AUDIT_JS = r"""
((viewId) => {
  const bugs = [];
  const vw = window.innerWidth, vh = window.innerHeight;
  const root = document.getElementById('view-' + viewId) || document.body;

  // 1) Page Horizontal Overflow (P1)
  const docOverflow = document.documentElement.scrollWidth - vw;
  if (docOverflow > 2) {
    bugs.push({ sev: 'P1', kind: 'PAGE_OVERFLOW', sel: 'html', detail: `scrollWidth=${document.documentElement.scrollWidth} > innerWidth=${vw} (+${Math.round(docOverflow)}px)` });
  }

  // 2) Visible interactive elements overlap & clipping check
  const isVis = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.getAttribute('aria-hidden') === 'true' || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
  };
  const isScrollableAncestor = (el, ancestor) => {
    let p = el.parentElement;
    while (p && p !== ancestor) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowX)) return true;
      p = p.parentElement;
    }
    return false;
  };
  const labelOf = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : ''));

  // 2a) Check header height / line count on desktop
  if (vw >= 1024) {
    const hdrMap = { qbank: 'palla-qb-top-chrome', flow: 'fl-top-chrome', graphs: 'gr-top-chrome' };
    const hid = hdrMap[viewId];
    if (hid) {
      const hEl = document.getElementById(hid);
      if (hEl && isVis(hEl)) {
        const hr = hEl.getBoundingClientRect();
        if (hr.height > 128) {
          bugs.push({ sev: 'P1', kind: 'HEADER_TALL', sel: '#' + hid, detail: `height=${Math.round(hr.height)}px (>128px, likely >2 lines)` });
        }
      }
    }
  }

  // 2b) Collect visible interactive buttons inside active view + sticky chrome
  const inter = Array.from(root.querySelectorAll('button, a[href], select, input[type="search"]')).filter(el => {
    if (!isVis(el)) return false;
    if (el.closest('#sidebar') && vw < 1024) return false;
    if (el.closest('.hidden')) return false;
    if (el.closest('details:not([open])') && !el.closest('summary')) return false;
    return true;
  }).slice(0, 60);

  // Pairwise bounding-box overlap check (use effective clipped rect inside overflow-x:auto containers!)
  const clipRect = (el) => {
    let r = el.getBoundingClientRect();
    let p = el.parentElement;
    let l = r.left, t = r.top, ri = r.right, bt = r.bottom;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (/(hidden|clip|auto|scroll)/.test(cs.overflowX)) {
        const pr = p.getBoundingClientRect();
        l = Math.max(l, pr.left); ri = Math.min(ri, pr.right);
      }
      p = p.parentElement;
    }
    return { left: l, top: t, right: ri, bottom: bt, width: Math.max(0, ri - l), height: Math.max(0, bt - t) };
  };
  let overlaps = 0;
  for (let i = 0; i < inter.length && overlaps < 8; i++) {
    const a = inter[i], ra = clipRect(a);
    if (ra.width < 3 || ra.height < 3) continue;
    for (let j = i + 1; j < inter.length && overlaps < 8; j++) {
      const b = inter[j], rb = clipRect(b);
      if (rb.width < 3 || rb.height < 3) continue;
      if (a.contains(b) || b.contains(a)) continue;
      const aSticky = Boolean(a.closest('.palla-ahh-sticky'));
      const bSticky = Boolean(b.closest('.palla-ahh-sticky'));
      if (aSticky !== bSticky) continue;
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 3 && oy > 3) {
        overlaps++;
        bugs.push({ sev: 'P1', kind: 'OVERLAP', sel: `${labelOf(a)} x ${labelOf(b)}`, detail: `ox=${Math.round(ox)}px oy=${Math.round(oy)}px` });
      }
    }
  }

  // 2c) Click-occlusion check on first 16 primary visible buttons (non-scrolled headers)
  let occlusions = 0;
  const stickyEl = root.querySelector('.palla-ahh-sticky');
  const testEls = stickyEl ? Array.from(stickyEl.querySelectorAll('button')).filter(isVis).slice(0, 12) : inter.slice(0, 10);
  const bottomBar = document.getElementById('palla-bottom-nav');
  const bottomBarTop = (bottomBar && isVis(bottomBar)) ? bottomBar.getBoundingClientRect().top : vh;
  const installBar = document.getElementById('palla-mob-install-bar');
  const safeBottom = (installBar && isVis(installBar)) ? Math.min(bottomBarTop, installBar.getBoundingClientRect().top) : bottomBarTop;
  for (const el of testEls) {
    if (isScrollableAncestor(el, root)) continue;
    const r = el.getBoundingClientRect();
    const cx = Math.max(1, Math.min(vw - 2, r.left + r.width / 2));
    const cy = Math.max(1, Math.min(vh - 2, r.top + r.height / 2));
    if (r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1 || r.top < -1) continue;
    // Normal scrolled page buttons passing behind fixed bottom nav / install prompt are reachable by scrolling
    const isFixedSelf = (() => { let p = el; while (p && p !== document.body) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') return true; p = p.parentElement; } return false; })();
    if (!isFixedSelf && cy >= safeBottom - 4) continue;
    const topEl = document.elementFromPoint(cx, cy);
    if (topEl && topEl !== el && !el.contains(topEl) && !topEl.contains(el)) {
      if (occlusions < 5) {
        occlusions++;
        bugs.push({ sev: 'P1', kind: 'OCCLUDED', sel: labelOf(el), detail: `covered by ${labelOf(topEl)} at (${Math.round(cx)},${Math.round(cy)})` });
      }
    }
  }

  // 3) Text / Math / Data Sanity Scan
  const txt = root.innerText || '';
  if (/\[object Object\]/.test(txt)) {
    bugs.push({ sev: 'P0', kind: 'OBJECT_OBJECT', sel: '#view-' + viewId, detail: '[object Object] rendered in DOM' });
  }
  if (/উত্তর:\s*None\b/i.test(txt)) {
    bugs.push({ sev: 'P1', kind: 'BAD_ANSWER', sel: '#view-' + viewId, detail: 'উত্তর: None found' });
  }
  const rawDollarCmd = txt.match(/\$\\[a-zA-Z]+/);
  if (rawDollarCmd) {
    bugs.push({ sev: 'P1', kind: 'RAW_LATEX', sel: '#view-' + viewId, detail: `Raw LaTeX: ${rawDollarCmd[0]}` });
  }
  const katexErrs = root.querySelectorAll('.katex-error').length;
  if (katexErrs > 0) {
    bugs.push({ sev: 'P1', kind: 'KATEX_ERROR', sel: '#view-' + viewId, detail: `${katexErrs} .katex-error node(s)` });
  }

  // 4) Broken <img> / zero-size visible <svg>
  root.querySelectorAll('img').forEach(img => {
    if (isVis(img) && (!img.complete || img.naturalWidth === 0)) {
      bugs.push({ sev: 'P1', kind: 'BROKEN_IMG', sel: labelOf(img), detail: img.src?.slice(0, 60) || 'no src' });
    }
  });

  // 5) Vault badge sanity (NEVER 0 once hydrated!)
  const sbQ = document.getElementById('sidebar-qbank-count')?.textContent?.trim();
  const sbF = document.getElementById('sidebar-formulas-count')?.textContent?.trim();
  const sbG = document.getElementById('sidebar-graphs-count')?.textContent?.trim();
  if (sbQ === '0' || sbQ === '০') bugs.push({ sev: 'P0', kind: 'ZERO_BADGE', sel: '#sidebar-qbank-count', detail: `qbank badge=${sbQ}` });
  if (sbF === '0' || sbF === '০' || sbF === '75' || sbF === '৭৫') bugs.push({ sev: 'P1', kind: 'BAD_BADGE', sel: '#sidebar-formulas-count', detail: `formulas badge=${sbF}` });
  if (sbG === '0' || sbG === '০') bugs.push({ sev: 'P0', kind: 'ZERO_BADGE', sel: '#sidebar-graphs-count', detail: `graphs badge=${sbG}` });

  // 6) Verify universal filter bar exists on flow, graphs & formulas
  if (viewId === 'flow' && !document.getElementById('fl-chapter-select')) {
    bugs.push({ sev: 'P1', kind: 'MISSING_FILTER', sel: '#view-flow', detail: 'Missing #fl-chapter-select' });
  }
  if (viewId === 'graphs' && !document.getElementById('gr-top-chrome')) {
    bugs.push({ sev: 'P1', kind: 'MISSING_FILTER', sel: '#view-graphs', detail: 'Missing #gr-top-chrome' });
  }

  return { bugs, docOverflow: Math.round(docOverflow), badges: { sbQ, sbF, sbG } };
})
"""

def run_audit(iter_num=1, mode='local', quick=False):
    out_dir = os.path.join(AUDIT_DIR, f'iter_{iter_num}')
    os.makedirs(out_dir, exist_ok=True)
    srv = None
    if mode == 'local':
        srv, base_url = start_server()
        url = f'{base_url}?nosw=1&cb={int(time.time())}'
    else:
        url = f'https://setabprinting-hub.github.io/quiz-chorcha/palla.html?cb={int(time.time())}'

    vps = VIEWPORTS if not quick else [VIEWPORTS[1], VIEWPORTS[2], VIEWPORTS[4], VIEWPORTS[7], VIEWPORTS[8], VIEWPORTS[9]]
    all_bugs = []
    console_errs = []

    try:
        proc, ws = launch_chrome(1440, 900, visible=False)
        try:
            ws.send('Runtime.enable'); ws.send('Page.enable'); ws.send('Network.enable')
            ws.send('Network.setCacheDisabled', {'cacheDisabled': True})
            ws.send('Page.addScriptToEvaluateOnNewDocument', {'source': """
              window.__auditErrs = [];
              window.addEventListener('error', (e) => window.__auditErrs.push('ERR:' + (e.message || String(e))));
              window.addEventListener('unhandledrejection', (e) => window.__auditErrs.push('REJ:' + (e.reason?.message || e.reason)));
            """})
            ws.send('Page.navigate', {'url': url})
            for _ in range(50):
                time.sleep(0.45)
                st = ev(ws, "({q: window.PallaQBankAPI?.getAll()?.length||0, f: window.PallaFormulaAPI?.getAll()?.length||0, g: window.PallaGraphsAPI?.getAll()?.length||0})")
                if st and st.get('q', 0) >= 1420 and st.get('f', 0) >= 1099 and st.get('g', 0) >= 203:
                    break
            time.sleep(0.6)

            for (w, h, dpr, mob, vp_name) in vps:
                ws.send('Emulation.setDeviceMetricsOverride', {'width': w, 'height': h, 'deviceScaleFactor': dpr, 'mobile': mob})
                time.sleep(0.25)
                for theme in ('dark', 'light'):
                    ev(ws, f"document.documentElement.classList.{'add' if theme=='light' else 'remove'}('light-mode')")
                    for vid in VIEWS:
                        ev(ws, f"window.showView ? window.showView('{vid}') : document.querySelector('[data-nav=\"{vid}\"]')?.click()")
                        ev(ws, "window.scrollTo(0, 0)")
                        time.sleep(0.28)
                        res = ev(ws, f"({AUDIT_JS})('{vid}')") or {'bugs': []}
                        for b in res.get('bugs', []):
                            b['vp'] = f'{vp_name} ({w}x{h})'
                            b['theme'] = theme
                            b['view'] = vid
                            all_bugs.append(b)
                        # Save key screenshots on Dark theme for visual inspection
                        if theme == 'dark' and vp_name in ('macbook-1440', 'android-360', 'ultra-narrow-320') and vid in ('qbank', 'flow', 'graphs', 'formulas'):
                            shot = ws.send('Page.captureScreenshot', {'format': 'png'})
                            sp = os.path.join(out_dir, f'{vp_name}_{vid}.png')
                            open(sp, 'wb').write(base64.b64decode(shot['data']))
                # reset theme
                ev(ws, "document.documentElement.classList.remove('light-mode')")

            console_errs = ev(ws, "window.__auditErrs || []") or []
            for ce in console_errs:
                all_bugs.append({'sev': 'P0', 'kind': 'CONSOLE_ERR', 'vp': 'global', 'theme': 'both', 'view': 'global', 'sel': 'window', 'detail': str(ce)[:140]})
        finally:
            try: ws.close()
            except Exception: pass
            try: proc.terminate()
            except Exception: pass
    finally:
        if srv:
            try: srv.shutdown()
            except Exception: pass

    # Deduplicate same bug signature across viewports for crisp ledger
    seen_sig = {}
    for b in all_bugs:
        sig = (b['sev'], b['kind'], b['view'], b['sel'])
        if sig not in seen_sig:
            seen_sig[sig] = {**b, 'vps': [b['vp']]}
        elif b['vp'] not in seen_sig[sig]['vps']:
            seen_sig[sig]['vps'].append(b['vp'])

    deduped = list(seen_sig.values())
    counts = {'P0': 0, 'P1': 0, 'P2': 0, 'P3': 0}
    for b in deduped:
        counts[b['sev']] = counts.get(b['sev'], 0) + 1

    # Write ledger
    ledger_p = os.path.join(AUDIT_DIR, 'BUG_LEDGER.md')
    lines = [
        f"\n## Iteration {iter_num} ({mode.upper()}) — P0:{counts['P0']} | P1:{counts['P1']} | P2:{counts['P2']} | Total Unique:{len(deduped)}\n",
        "| ID | Sev | Kind | View | Selector | Viewports | Detail |",
        "|---|---|---|---|---|---|---|",
    ]
    for i, b in enumerate(deduped, 1):
        vps_s = ', '.join(b['vps'][:3]) + (f' (+{len(b["vps"])-3})' if len(b['vps']) > 3 else '')
        lines.append(f"| B{iter_num:02d}-{i:02d} | {b['sev']} | {b['kind']} | {b['view']} | `{b['sel']}` | {vps_s} | {b['detail']} |")
    with open(ledger_p, 'a' if iter_num > 1 else 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

    print(f"\n=== AUDIT ITER {iter_num} ({mode.upper()}): P0={counts['P0']} P1={counts['P1']} P2={counts['P2']} (unique={len(deduped)}, raw={len(all_bugs)}) ===")
    for b in deduped[:25]:
        print(f"  [{b['sev']}] {b['kind']} | {b['view']} | {b['sel']} | {b['detail']} | {b['vps'][:2]}")
    return 0 if (counts['P0'] == 0 and counts['P1'] == 0 and counts['P2'] == 0) else 1

if __name__ == '__main__':
    it = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    md = sys.argv[2] if len(sys.argv) > 2 else 'local'
    qk = '--quick' in sys.argv
    sys.exit(run_audit(it, md, qk))
