# Palla v103 local rebuild checkpoint

## Implemented
- A new responsive visual design system with original outline icons, restrained interaction motion, accessible focus states and reduced-motion support; shared dark/light tokens, dashboard layout, sidebar, navigation, vault, form, management and battle surfaces.
- All 14 view sections extracted into individually maintainable `src/views/*.html` templates; the source shell is composed by the build script. Extraction verified to recreate the exact previously built HTML byte-for-byte before per-view component styling.
- Dashboard reordered in DOM and visual reading order; metrics and study actions grouped, mobile subtitle wraps rather than truncates, light date contrast fixed.
- Question bank action glyphs replaced with recognizable SVG controls; selected and review states retained. Educational SVGs and math are not touched by UI icon replacements.
- Local-first build now emits hashed rebuild CSS/JS; service worker cache version v103 and precache list include new files.
- Portable regression harness in `scripts/verify-rebuild.cjs` (fresh visible Chrome, local HTTP, no production CRUD) and fixture-free `scripts/test-rebuild-contract.js`.
- Offline sample battle revealed two visual issues: light-mode zoom controls had poor contrast and the narrow scoreboard squeezed the player name/mic. Both were addressed in the battle-specific layout/style.

## Verified
- Original bundled question data, canonical question engine/classifier, storage engine, Firestore and database rules are byte-for-byte identical to HEAD.
- 1,420 default QBank questions, 1,024 canonical formula records, 75 QBank-bundled formula records, 313 bundled graphs and 26 bundled flowcharts retained.
- The portable 14-check parser/data test passes; generated JS syntax and service-worker asset paths checked.
- First redesigned six-size browser sweep: 186 checks, zero issues; subsequent desktop/mobile action sweep: 67 checks, zero issues, including search/reset, fullscreen, topic mount, drawer open/close.
- Offline sample quiz in isolated browser: start, four answers, pre-answer explanation hidden, and answer submission tested with network disabled before fixture actions.
- Screenshot and JSON evidence (local, ignored by Git): `audit_artifacts/rebuild-v103/`.
- Expanded six-size action and geometry sweep: 200 checks passed, one failure at 390px (menu button off-screen after returning from formula fullscreen). Fixed by clearing scroll-hidden chrome on route reset. Targeted 390px retest: 35 checks, zero errors, including drawer open/close and offline battle. Battle contrast and name spacing separately rechecked at 360px: 32 checks, zero errors.
- The 390px rerun covers the known header regression; a completely fresh full-matrix rerun after that final fix is still advisable before deployment.

## Scope and remaining work
This is a substantial local UI/architecture rebuild foundation, not a claim that every legacy template, icon and animation has been reauthored from scratch. The remaining compatibility CSS and logic must be migrated against per-view functional tests rather than removed blindly. Authenticated admin, actual multi-person live room/voice, Firestore mutation workflows, persistence migration and live GitHub Pages deployment have not been verified in a real authenticated test setup. The original 100-question parser test requires a missing private uploaded fixture, and the previous UI audit's private scratch dependencies are absent; the new portable tests do not substitute for that missing dataset. Do not claim those workflows passed.

No production data altered. Local checkpoint commit only; no GitHub push or deployment. Run:
- `python3 scripts/build-app.py`
- `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc scripts/test-rebuild-contract.js`
- `PALLA_PLAYWRIGHT_PATH=<installed playwright module> PALLA_ACTIONS=1 PALLA_WIDTHS=1440,1280,768,390,360,320 node scripts/verify-rebuild.cjs`
- `PALLA_OFFLINE_TEST=1 PALLA_WIDTHS=360 node scripts/verify-rebuild.cjs`
