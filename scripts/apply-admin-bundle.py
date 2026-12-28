#!/usr/bin/env python3
"""
Merge an Admin-exported `admin-default-bundle.json` cleanly into `src/` defaults
and rebuild palla.html + hashed assets + sw.js (zero Node.js required!).

Usage:
  python3 scripts/apply-admin-bundle.py /path/to/admin-default-bundle.json
"""
import hashlib, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_QB = os.path.join(ROOT, 'src', 'default-qbank.json')
EXTRA_FORMULAS = os.path.join(ROOT, 'src', 'default-formulas-extra.json')
EXTRA_GRAPHS = os.path.join(ROOT, 'src', 'default-graphs-extra.json')
EXTRA_FLOWS = os.path.join(ROOT, 'src', 'default-flows-extra.json')

def norm_sig(s):
    return ''.join(ch for ch in str(s or '').lower() if ch.isalnum())[:90]

def svg_hash(s):
    return hashlib.sha256(str(s or '').encode('utf-8')).hexdigest()[:12]

def load_json_list(path):
    if not os.path.exists(path):
        return []
    obj = json.load(open(path, 'r', encoding='utf-8'))
    return obj if isinstance(obj, list) else []

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/apply-admin-bundle.py admin-default-bundle.json")
        sys.exit(1)
    bundle_path = sys.argv[1]
    bundle = json.load(open(bundle_path, 'r', encoding='utf-8'))
    print(f"Loaded bundle from {bundle_path} (topic={bundle.get('topic', 'all')})")

    # 1. Merge Questions into src/default-qbank.json (deduped by stemHash/id)
    qb_obj = json.load(open(DEFAULT_QB, 'r', encoding='utf-8'))
    cur_qs = qb_obj.get('questions', [])
    seen_q = {q.get('stemHash') or norm_sig(q.get('stem') or q.get('question')) for q in cur_qs}
    added_q = 0
    for q in bundle.get('questions', []):
        sig = q.get('stemHash') or norm_sig(q.get('stem') or q.get('question'))
        if not sig or sig in seen_q:
            continue
        cur_qs.append(q)
        seen_q.add(sig)
        added_q += 1
    if added_q:
        qb_obj['questions'] = cur_qs
        counts = {}
        for q in cur_qs:
            t0 = (q.get('topics') or [{}])[0]
            subj = t0.get('subject') or 'অনির্ধারিত'
            counts[subj] = counts.get(subj, 0) + 1
        qb_obj['counts'] = counts
        with open(DEFAULT_QB, 'w', encoding='utf-8') as f:
            json.dump(qb_obj, f, ensure_ascii=False, separators=(',', ':'))

    # 2. Merge extra Formulas
    cur_f = load_json_list(EXTRA_FORMULAS)
    seen_f = {norm_sig(x.get('latex')) for x in cur_f if x.get('latex')}
    added_f = 0
    for fx in bundle.get('formulas', []):
        sig = norm_sig(fx.get('latex'))
        if not sig or sig in seen_f:
            continue
        cur_f.append(fx)
        seen_f.add(sig)
        added_f += 1
    if added_f:
        with open(EXTRA_FORMULAS, 'w', encoding='utf-8') as f:
            json.dump(cur_f, f, ensure_ascii=False, indent=2)

    # 3. Merge extra Graphs
    cur_g = load_json_list(EXTRA_GRAPHS)
    seen_g = {svg_hash(x.get('rawSvg')) if x.get('rawSvg') else norm_sig(x.get('title')) for x in cur_g}
    added_g = 0
    for gx in bundle.get('graphs', []):
        sig = svg_hash(gx.get('rawSvg')) if gx.get('rawSvg') else norm_sig(gx.get('title'))
        if not sig or sig in seen_g:
            continue
        cur_g.append(gx)
        seen_g.add(sig)
        added_g += 1
    if added_g:
        with open(EXTRA_GRAPHS, 'w', encoding='utf-8') as f:
            json.dump(cur_g, f, ensure_ascii=False, indent=2)

    # 4. Merge extra Flowcharts
    cur_fc = load_json_list(EXTRA_FLOWS)
    seen_fc = {norm_sig(x.get('title')) for x in cur_fc if x.get('title')}
    added_fc = 0
    for fcx in bundle.get('flowcharts', []):
        sig = norm_sig(fcx.get('title'))
        if not sig or sig in seen_fc:
            continue
        cur_fc.append(fcx)
        seen_fc.add(sig)
        added_fc += 1
    if added_fc:
        with open(EXTRA_FLOWS, 'w', encoding='utf-8') as f:
            json.dump(cur_fc, f, ensure_ascii=False, indent=2)

    print(f"Merged: +{added_q} questions, +{added_f} formulas, +{added_g} graphs, +{added_fc} flowcharts")
    res = subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'build-app.py')])
    sys.exit(res.returncode)

if __name__ == '__main__':
    main()
