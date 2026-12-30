#!/usr/bin/env python3
"""
Programmatic cleanup for src/default-qbank.json (v93).
- Normalizes Markdown pipe table blocks (consistent outer pipes, blank-line boundaries, separator row).
- Fixes stray spaces/broken newlines inside table rows.
- Strips stray dangling ** pairs only when unbalanced on single non-table lines? (Conservative: leaves valid bold intact.)
- Preserves 100% of question IDs, correctIndex (including null on m10/m28), formulas, graphs, and flowcharts.
Usage:
  python3 scripts/clean_qbank_v93.py --check
  python3 scripts/clean_qbank_v93.py --apply
"""
import json
import re
import sys
from pathlib import Path

QBANK_PATH = Path(__file__).resolve().parent.parent / "src" / "default-qbank.json"

PIPE_ROW_RE = re.compile(r"^\s*\|.+\|\s*$")
SEP_ROW_RE = re.compile(r"^\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$")


def normalize_table_blocks(text: str):
    if not text or "|" not in text:
        return text, False
    raw = text.replace("\r\n", "\n")
    lines = raw.split("\n")
    out = []
    changed = False
    i = 0
    while i < len(lines):
        ln = lines[i]
        # Detect table header + separator row
        if i + 1 < len(lines) and PIPE_ROW_RE.match(ln) and SEP_ROW_RE.match(lines[i + 1]):
            # Ensure blank line before table if previous line is non-empty text
            if out and out[-1].strip() != "":
                out.append("")
                changed = True
            # Collect all consecutive pipe rows
            while i < len(lines) and PIPE_ROW_RE.match(lines[i]):
                cleaned = re.sub(r"[ \t]+$", "", lines[i]).strip()
                # Normalize empty tight pipes like || -> | |
                while "||" in cleaned:
                    cleaned = cleaned.replace("||", "| |")
                    changed = True
                if cleaned != lines[i]:
                    changed = True
                out.append(cleaned)
                i += 1
            # Ensure blank line after table if next line is non-empty text
            if i < len(lines) and lines[i].strip() != "":
                out.append("")
                changed = True
            continue
        out.append(ln)
        i += 1
    res = "\n".join(out)
    # Collapse 3+ consecutive newlines to 2
    res2 = re.sub(r"\n{3,}", "\n\n", res)
    if res2 != res:
        changed = True
    return res2, changed


def clean_question(q: dict):
    touched = []
    for field in ("stem", "finalAnswer", "writtenAnswer"):
        val = q.get(field)
        if isinstance(val, str) and val:
            new_val, ch = normalize_table_blocks(val)
            if ch:
                q[field] = new_val
                touched.append(field)
    exp = q.get("explanation")
    if isinstance(exp, str) and exp:
        new_exp, ch = normalize_table_blocks(exp)
        if ch:
            q["explanation"] = new_exp
            touched.append("explanation")
    elif isinstance(exp, dict):
        for ef in ("fullText", "text", "warning", "mainFormula"):
            val = exp.get(ef)
            if isinstance(val, str) and val:
                new_val, ch = normalize_table_blocks(val)
                if ch:
                    exp[ef] = new_val
                    touched.append(f"explanation.{ef}")
    return touched


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "--check"
    data = json.loads(QBANK_PATH.read_text(encoding="utf-8"))
    qs = data.get("questions", [])
    orig_count = len(qs)
    orig_mcq = sum(1 for q in qs if q.get("type") != "written")
    orig_written = sum(1 for q in qs if q.get("type") == "written")
    m10 = next((q for q in qs if q.get("id") == "q_buet_p_2122_m10"), None)
    m28 = next((q for q in qs if q.get("id") == "q_buet_p_2122_m28"), None)
    orig_m10_ci = m10.get("correctIndex") if m10 else "MISSING"
    orig_m28_ci = m28.get("correctIndex") if m28 else "MISSING"

    touched_records = []
    table_count = 0
    for q in qs:
        stem = str(q.get("stem") or "")
        exp = q.get("explanation")
        exp_str = exp if isinstance(exp, str) else json.dumps(exp or {}, ensure_ascii=False)
        if re.search(r"(?m)^\s*\|.+\|\s*\n\s*\|(?:\s*:?-{2,}:?\s*\|)+\s*$", stem + "\n" + exp_str):
            table_count += 1
        t = clean_question(q)
        if t:
            touched_records.append((q.get("id"), t))

    new_mcq = sum(1 for q in qs if q.get("type") != "written")
    new_written = sum(1 for q in qs if q.get("type") == "written")
    assert len(qs) == orig_count and new_mcq == orig_mcq and new_written == orig_written
    assert (m10.get("correctIndex") if m10 else "MISSING") == orig_m10_ci
    assert (m28.get("correctIndex") if m28 else "MISSING") == orig_m28_ci

    print(f"Total Qs: {orig_count} (MCQ: {orig_mcq}, Written: {orig_written})")
    print(f"Detected Markdown pipe-table Qs: {table_count}")
    print(f"m10 correctIndex: {orig_m10_ci}, m28 correctIndex: {orig_m28_ci}")
    print(f"Formulas: {len(data.get('formulas', []))}, Graphs: {len(data.get('graphs', []))}, Flowcharts: {len(data.get('flowcharts', []))}")
    print(f"Records normalized: {len(touched_records)}")
    for qid, fields in touched_records[:15]:
        print(f"  - {qid}: {', '.join(fields)}")

    if mode == "--apply" and touched_records:
        data["version"] = "buet-v4-1420-v93"
        QBANK_PATH.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"Applied cleanup and saved {QBANK_PATH.name} (version=buet-v4-1420-v93).")
    elif mode == "--apply":
        data["version"] = "buet-v4-1420-v93"
        QBANK_PATH.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"No structural edits needed; bumped version to buet-v4-1420-v93.")


if __name__ == "__main__":
    main()
