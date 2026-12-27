# Palla Site (`setabprinting-hub/quiz-chorcha`) — Permanent Agent Workflow

All future changes in `~/Projects/palla-site` must run **directly on the `main` branch**. Do **not** create feature branches or Pull Requests, and do **not** create manual zip files.

## Permanent Rules

1. **Sync before editing:** Always start with `git checkout main && git pull`.
2. **Local-first build pipeline (no Node required):** Edit source files under `src/` (`src/palla.source.html`, `src/store.js`, `src/compute-worker.js`, `src/qb-engine.js`, `src/qb-topic-classifier.js`, `src/qbank-upgrade.js`, `src/default-qbank.json`) and rebuild output via `python3 scripts/build-app.py` (pre-renders KaTeX `0.16.11` `output:'html'` via `jsc`, emits content-hashed `assets/` & `data/` chunks, lean `palla.html` shell, and full-precache `sw.js` with `<= 2.5s` HTML Network-First timeout + instant offline cache fallback). Rollback tags: `pre-local-first-v1`, `pre-qb-v3-master`. **Zero secrets:** NEVER commit API keys or tokens into this public repo (`Gemini API Key` lives strictly in browser `localStorage`).
3. **Verify locally before pushing (Visible Mobile + Desktop + 4× CPU Throttle):**
   - Run inline JS syntax checks across all `<script>` tags in `palla.html`.
   - Always launch a **VISIBLE (`headless: false`)** Chromium mobile window (`360x800`, `deviceScaleFactor: 2`, `isMobile: true`, `hasTouch: true`) alongside desktop (`1280x800`) in **both dark and light modes** — keep the window visible for a few seconds per step (Dashboard → Formula Sheet → Fullscreen → Breadcrumb jump → Drawer swipe) so the user can watch it live.
   - Apply **`4x` CPU throttling** (CDP `Emulation.setCPUThrottlingRate({ rate: 4 })`) during mobile lag profiling so real phone slowdowns show up on MacBook.
   - Verify:
     - Dashboard layout & cold-load orientation (no FOUC / vertical wrap / horizontal overflow)
     - `≡` menu button (`#desktop-expand-sidebar-btn`) clearance against the first chip and `ক্রম` column
     - Latest fixes & breadcrumb jumper (`Subject › Paper › Chapter › Topic`) visible on mobile (`360px`) with zero overflow/clipping, plus real jumps landing cleanly on target row/chapter
     - Drawer swipe 1:1 and zero JS console/page errors
3. **Bump cache & push directly to `main`:**
   - Once local checks pass, bump `CACHE_NAME` in `sw.js` by one version (e.g. `palla-pwa-v41` → `palla-pwa-v42`) for app/asset changes.
   - Commit with a clear message and push directly via `git push origin main` (**never** use `--force`).
4. **Wait for GitHub Pages deploy:**
   - Poll `gh api repos/setabprinting-hub/quiz-chorcha/pages/builds/latest` (use `/opt/homebrew/bin/gh` if `gh` is not in `PATH`) until `status` is `"built"`.
5. **Re-verify the live site in a fresh visible window:**
   - Open `https://setabprinting-hub.github.io/quiz-chorcha/palla.html?cb=$(date +%s)` in a fresh **visible (`headless: false`)** Chromium mobile window (`360x800`, `2x`, `isMobile: true`, `hasTouch: true`, cache disabled, fresh SW) alongside desktop (`1280x800`).
   - Check live `sw.js` `CACHE_NAME`, dashboard text/orientation, mobile breadcrumb visibility, real jumper clicks, and console errors across dark & light modes.
   - Provide a **Before vs After** report with screenshots.
6. **Auto-fix or rollback regressions:**
   - If the live check catches a regression or critical bug, fix it directly and re-push to `main`.
   - If a quick safe fix isn't immediately clear, rollback cleanly with `git revert HEAD --no-edit && git push origin main` and report immediately.

## Preserved Product Requirements

- Keep `v26` menu drawer portal (`#sidebar` `z-index: 9995`, `#sidebar-overlay` `z-index: 9990`) and `PallaResetOverlays()`.
- Keep `shanto-mode` and `prefers-reduced-motion: reduce` support.
- Keep dark/light themes, Bengali fonts (`Hind Siliguri` / `Noto Sans Bengali`), KaTeX equations, and scoring rules (`+1 / -0.25 / 0`).

## Question Bank, Parser & Anti-Spoiler Contracts (Mandatory)

1. **Single Canonical Question Schema (`src/qb-engine.js`):** Every question from offline paste, AI cleanup, JSON import, or storage load must pass through `normalizeQuestion(raw)`:
   - `stem` contains ONLY the pure question prompt (never `72. [...]`, `টপিক:`, `কনসেপ্ট:`, `সূত্র:`, `প্রশ্ন:`, `উত্তর:`, or another question's `ব্যাখ্যা:`).
   - `options` holds **4 items by default** (`key: 'A'..'D', label: 'ক'..'ঘ'`), and optionally **5 items** (`'E'` / `'ঙ'`) **per question only** when that specific question has 5 options (never force 5 options on 4-option MCQs!). `correctIndex` must satisfy `0 <= correctIndex < options.length` (`4` valid ONLY when `options.length === 5`; never silently default invalid/missing answers to `0` — flag `status: 'needsReview'`).
   - Supports `type: 'mcq' | 'written'`; written records carry `marks`, `solutionSteps[]`, and `finalAnswer` (synced with `writtenSteps`/`writtenAnswer`).
   - Separate media strictly:
     - `questionMedia: { svg, imageUrl, alt }` — genuine pre-answer stem diagrams ONLY (explicit `প্রশ্নচিত্রSVG:` or `isQuestionDiagram: true`).
     - `explanationMedia: { svg, imageUrl, alt }` — solution/explanation diagrams (default destination for ALL imported `চিত্রSVG:`, shown **strictly AFTER answering**).
2. **Deterministic Parser Contract:** Split pasted question banks strictly via state machine keyed on `^([০-৯0-9]+)\.\s*\[` (never split on `উত্তর:`, `ব্যাখ্যা:`, or blank lines). Assert `stem` fails `detectStemBleed()` on validation.
3. **Safe Media & SVG Rendering Contract:** NEVER pass a raw `<svg>...</svg>` string into `<img src="...">`. Always render via `PallaQBEngine.renderQuestionMediaHtml()` (inline sanitized SVG with click-to-zoom lightbox, or validated `https://`/`http://`/`/`/`data:image/` URL with `onerror` auto-hide; preserve numeric `width`/`height` whenever generating `data:image/svg+xml;base64,...`). Render nothing if media is absent.
4. **Live Battle / Quiz Anti-Spoiler Rule:** Pre-answer cards show ONLY compact metadata, clean `stem`, optional `questionMedia`, and 2×2 options. `explanation`, option rationales, `explanationMedia`, shortcuts, and twists render strictly post-answer.
5. **KaTeX & Markdown Safety:** `$...$` inline (`displayMode: false`), standalone `$$...$$` block (`displayMode: true`), auto-downgrade legacy inline `$$...$$` to `displayMode: false`, HTML-escape before `**bold**`.
6. **Zero Filter-Chip Pollution:** Never slice `সূত্র:` or `কনসেপ্ট:` into truncated filter chips. Filter bar exposes only clean canonical dropdowns (`বিষয়`, `পত্র`, `অধ্যায়`, `পরীক্ষা`, `সাল`), active user chips, and Search.
7. **Safe Migration & Mandatory Backup:** Never silently wipe stored questions or Firestore. Always run dry-run `diagnoseCorruptedQuestions()` and offer JSON backup download before purging or repairing records; keep Pre-Save Staging Preview mandatory before saving imports.
