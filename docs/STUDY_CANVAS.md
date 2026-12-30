# Palla Study Canvas (v104)

User direction: more icons, smooth spring motion, colorful study aesthetic, no old preset gallery, a larger question canvas, preserve existing quiz features.

## Product decisions
- One original template: Study Canvas. Seven legacy desktop presets and the separate four-preset schema were replaced. A legacy named preset migrates to Study Canvas; individually customized layouts are preserved. The studio still exposes manual list/grid, position, size, timer, explanation, dock, and other preference settings.
- Default quiz presentation is question-first: large adaptive question surface, compact top HUD, tinted score strip, icon controls, two-column choices for short text and full-width mobile choices when responses contain long words or media. After answering, question whitespace contracts to give feedback room.
- The study canvas temporarily uses the desktop's existing icon rail, without permanently overriding the user's saved mode. Expanded and hidden navigation are still available.
- Light mode uses soft lilac/white surfaces and mint/sky/amber learning accents; dark uses deep violet surfaces and accessible light tints. Before answering, option-letter colors are fixed by index and do not represent correctness. Post-answer feedback keeps actual correct/wrong semantics and explanations.
- Existing gear actions (layout, swap, theme, settings, sound, chat, mute, cursor modes and tints) use an original icon-tile menu with accessible names, Escape/outside dismissal and expanded state.
- Controls throughout vaults, saved quizzes, room lists, sidebar utilities and room creator use semantic SVGs rather than emoji/text-only actions. Labels remain accessible and the existing always-label preference is respected where applicable. Essential names, question content, counts and primary-action text are retained.
- Icons use short compositor-driven spring motion on touch/click/keyboard; reduced-motion and Shanto are honored. No infinite decorative animations introduced.
- Mobile QBank now exposes icon-sized live-room and exam settings controls which the old narrow layout hid.

## Safety and verification
- Question bank payload, canonical parser/classifier, IndexedDB and database rules are unchanged from v102.
- No live room creation, authenticated mutation, or real cloud history changes in testing. Browser contexts are isolated and network is disabled before sample quiz or room-creator interactions.
- Known v103 findings: mobile header remained hidden after fullscreen, poor zoom contrast and cramped score names: fixed and verified.
- v104 first pass: 69 checks, zero errors across desktop/360px action and offline quiz flow. Second pass: 69 checks, zero errors after adaptive long-text layout and gear redesign.
- Spring initial test found the animation was overridden; fixed and 6 fast desktop/mobile checks passed, including old preset migration, single template, custom options list/grid, nine gear operations present, spring, reduced motion, pre-answer spoiler protection and answer selection.
- Portable schema test: 7 checks. Data/parser contract: 14 checks.
- Full matrix and room-creator regression evidence are kept under `audit_artifacts/study-canvas-v104/`.

Commands: build as before; `scripts/verify-rebuild.cjs` supports PALLA_ACTIONS, PALLA_STUDY_TEST, PALLA_ROOM_CREATOR_TEST, PALLA_OFFLINE_TEST, PALLA_FAST, PALLA_WIDTHS and PALLA_SHOTS. The actual multiplayer, admin authorization and deployment remain unverified; do not claim they passed. No GitHub push without deployment authorization.

## Final verification
- Root-cause CSS minifier fix: preserve spaces before descendant pseudo-selectors instead of turning `html :is(...)` into `html:is(...)`. Added `scripts/test-build-css.py`.
- Fresh six-viewport light/dark and action matrix after minifier fix: 201 checks, zero issues.
- Direct mobile live-room creator at 320/360/390px: 6 checks, zero issues, no real room created.
- Narrow viewport matrix including header overflow/overlap, room creator and navigation: 105 checks, zero issues.
- Actual offline desktop/mobile written response and five-option MCQ: 8 checks, zero issues in dark mode. Light 390px targeted retest: 4 checks, zero issues, including real spring animation and reduced motion. The same-task sampling avoids timing false negatives on throttled phones.
- Written feedback and explanation contrast, answer-review spacing, header icon compaction and resource total label corrected. All default data, QB parser/classifier, store and database rules unchanged from v102.
- Local syntax and asset-precache checks pass. Real multi-person production rooms and authenticated admin mutations are not exercised by these fixture tests.
