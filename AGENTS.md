# Palla Site (`setabprinting-hub/quiz-chorcha`) — Permanent Agent Workflow

All future changes in `~/Projects/palla-site` must run **directly on the `main` branch**. Do **not** create feature branches or Pull Requests, and do **not** create manual zip files.

## Permanent Rules

1. **Sync before editing:** Always start with `git checkout main && git pull`.
2. **Verify locally before pushing:**
   - Run inline JS syntax checks across all `<script>` tags in `palla.html`.
   - Run a Headless Chrome audit (or `scripts/verify-palla.mjs --local` if present) at **`360x800` (mobile)** and **`1280x800` (desktop)** in **both dark and light modes**, verifying:
     - Dashboard layout & cold-load orientation (no FOUC / vertical wrap / horizontal overflow)
     - `≡` menu button (`#desktop-expand-sidebar-btn`) clearance against the first chip and `ক্রম` column
     - Real topic jumper chip clicks (Normal + Fullscreen modes) landing cleanly on the target chapter/formula
     - Zero JS console/page errors
3. **Bump cache & push directly to `main`:**
   - Once local checks pass, bump `CACHE_NAME` in `sw.js` by one version (e.g. `palla-pwa-v41` → `palla-pwa-v42`) for app/asset changes.
   - Commit with a clear message and push directly via `git push origin main` (**never** use `--force`).
4. **Wait for GitHub Pages deploy:**
   - Poll `gh api repos/setabprinting-hub/quiz-chorcha/pages/builds/latest` (use `/opt/homebrew/bin/gh` if `gh` is not in `PATH`) until `status` is `"built"`.
5. **Re-verify the live site in a fresh context:**
   - Open `https://setabprinting-hub.github.io/quiz-chorcha/palla.html?cb=$(date +%s)` in a fresh Headless Chrome context (cache disabled, Service Worker blocked/fresh).
   - Check live `sw.js` `CACHE_NAME`, dashboard text/orientation, real jumper clicks, and console errors across `360x800` and `1280x800` (dark & light modes).
   - Provide a **Before vs After** report with screenshots.
6. **Auto-fix or rollback regressions:**
   - If the live check catches a regression or critical bug, fix it directly and re-push to `main`.
   - If a quick safe fix isn't immediately clear, rollback cleanly with `git revert HEAD --no-edit && git push origin main` and report immediately.

## Preserved Product Requirements

- Keep `v26` menu drawer portal (`#sidebar` `z-index: 9995`, `#sidebar-overlay` `z-index: 9990`) and `PallaResetOverlays()`.
- Keep `shanto-mode` and `prefers-reduced-motion: reduce` support.
- Keep dark/light themes, Bengali fonts (`Hind Siliguri` / `Noto Sans Bengali`), KaTeX equations, and scoring rules (`+1 / -0.25 / 0`).
