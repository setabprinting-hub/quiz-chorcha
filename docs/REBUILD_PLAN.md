# Palla rebuild — feature-preserving migration

Baseline: main / v102. The user wants a ground-up visual and structural redesign, not a reduced-feature replacement. Keep the deployed build intact while implementing and testing locally. Do not delete or migrate anyone's stored data during UI work.

## Findings
- A 4.6 MB source monolith, 20+ enhancement scripts, and three overlapping CSS systems make visual changes fragile. Build output is hashed and offline precached.
- Existing screenshots show crowded controls, inconsistent icon colors/weights, excessive card glows and uneven content hierarchy, especially in Question Bank.
- Prior geometry ledger reported chip overlaps and covered controls; later scans reported zero. That is not evidence that workflows or usability are correct.
- The existing UI audit depends on an absolute scratch-directory import that is no longer present; replace it with a repository-owned runnable verification harness before claiming a pass.
- The old verifier silently exits successfully when Playwright isn't installed, and uses file:// for local testing. The old real-data parser test also depends on an absent uploaded text fixture; preserve it and add a portable synthetic contract test. Use an HTTP server and fail explicitly instead.

## Feature parity contract
| Surface | Must retain |
| --- | --- |
| Dashboard | Daily goal, match/accuracy/speed metrics, weak queue, shortcuts, recent activity |
| Create/host/join battle, lobby, rooms, battle, victory | Room settings and membership, timer, live state, scoring +1/-0.25/0, anti-spoiler, multiplayer result |
| Saved quizzes | List, edit, start, reuse |
| Question bank | 1,420 baseline questions, subject/paper/chapter/exam/year filters, search, import preview, AI tools, MCQ/written answers, explanations, diagrams, question CRUD, cross-vault actions |
| Formula vault | 1,024 canonical formulas + 75 QBank-bundled formulas (1,099 displayed), topic jump, fullscreen, book sheet, KaTeX, columns, editing, cross-links |
| Flowchart / graph vaults | Render educational media, quiz/hide/filter, search, edit, cross-vault, zoom |
| Profiles / history / admin | Profile selection and customization, match/incorrect answer history, admin authorization and existing data operations |
| Shared chrome | Desktop expanded/rail/hidden sidebar, mobile drawer swipe, bottom nav, shortcut/quick chat, search, settings, themes, accessible labels, reduced motion |
| Persistence / PWA | Existing IndexedDB and localStorage keys, Firestore access rules, local-first data, service worker offline/download; no secrets or destructive migrations |

## Design direction
- Figma's student-dashboard hierarchy: meaningful progress and primary actions first; restrained metrics, consistent grid, clear empty/error/loading states.
- Carbon icon and motion principles: one 24px geometric outline family, 20px visual footprint, restrained 140–200ms interaction motion; no repetitive glow/bounce.
- Modern learning workspace: ink/slate + soft indigo, true white/neutral light surfaces and deep ink dark surfaces. Use semantic green/amber/red only for status; accessible Bengali typography. Preserve readable math and charts.
- Original layout and visual assets; inspiration, not copied templates.
References: https://www.figma.com/resource-library/computer-science-project-ideas/ ; https://www.carbondesignsystem.com/building-blocks/foundations/icons/guidelines ; https://v10.carbondesignsystem.com/guidelines/motion/overview/

## Migration checkpoints
1. Establish runnable current-build baselines: 14 view IDs, navigation, dataset counts, console and geometry, desktop/mobile screenshots, parser tests. Back up via existing clean Git commit.
2. Replace chrome, dashboard visual components, cards, inputs, semantic icons and motion with a shared design system. Keep current IDs, action handlers and accessibility semantics as stable contracts.
3. Rebuild per-view templates against preserved engine APIs, beginning with dashboard then vaults, question bank, battle, management. Remove legacy CSS and scripts only after proving their replacement; do not rewrite tested data/security engines merely for aesthetics.
4. Exercise workflows: navigation, sidebar and drawer, formula topic jump, full screen, AI/import staging with synthetic data, question filters, live quiz anti-spoiler, profile and history, offline. Use isolated browser contexts and mock/sample data, never production mutations.
5. Validate 320/360/390/768/1280/1440 widths, both themes, mobile 4x throttling, keyboard and reduced motion. No clipping, stale icons, inaccessible controls, console errors or dataset loss. Keep before/after screenshots and report any limitation.
6. Run deterministic local build, increment cache once, review diff and test before commit or deploy. Verify live site separately after authorized deployment. Do not remove old data or publish unverified changes.

## Acceptance
The visual rebuild is not complete until all views have the new component language, existing actions work, feature/data parity is verified, and before/after screen evidence is available. Record untested workflows explicitly.
