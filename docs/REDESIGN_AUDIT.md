# VORTEX FACEIT — frontend redesign audit

Date: 2026-12-19
Working branch: `redesign/vortex-platform-2026-12`
Base: `main` (`921b3916569a66d4158616494f842c8c3995e848`)

## Safety boundary
- This branch is isolated from `main`; do not merge or deploy until the redesign passes checks and receives explicit review.
- Keep the existing API base URL and API contracts unless a compatibility adapter is added and tested.
- Do not change account identity, auth/session behavior, PostgreSQL data, ELO, match history, or existing admin permissions from frontend-only work.
- Do not add minification, obfuscation, or generated replacement bundles.

## Initial architecture inventory
- Static HTML/CSS/JavaScript frontend; no framework build step in `package.json`.
- Main entry: `index.html`; API base is configured in `api-config.js`.
- Main shell styles are in `styles.css`; additional feature styles/scripts are split into VORTEX modules.
- Existing feature modules include match flow, news, player history, compact profile, profile dashboard, rating switcher, profile refinement, community sections, backgrounds, and admin control.
- Playwright tests exist for profile compact layout and profile match center.
- The current page references 22 script blocks/tags and 13 stylesheets. Several scripts are inline; the main `app.js` is a 1.6 MB single-line obfuscated file. Some other modules are also obfuscated. New work must remain readable and modular; legacy files should only be replaced after feature parity is proven.
- Existing theme already uses a dark violet palette and glass-like panels. Redesign should refine hierarchy, spacing, states, and responsive behavior rather than blindly replace the theme.

## Baseline findings and risks
1. `README.md` still documents GitHub Pages, while the requested deployment workflow is Render. Treat hosting documentation as stale until the active Render service configuration is verified.
2. `api-config.js` points to the existing Render API host. Preserve it during UI work.
3. The main branch's latest recorded GitHub checks on 2026-12-19 passed: deploy, report-build-status, build, and syntax-check. This is a baseline only, not validation of the redesign branch.
4. There are open frontend PRs: #16 (compact rating switcher), #9 (isolated lobby preview), #13 (Motion/Playwright tooling), #3 (syntax checks), and #2 (notification retry). Review their diffs before reimplementing overlapping behavior; do not merge them blindly.
5. `vortex-match-flow.js`, `vortex-news.js`, and `vortex-player-history.js` are readable modules with explicit API usage. Prefer extending these seams over editing the obfuscated monolith.
6. Avoid expensive startup work, repeated global polling, unbounded animation loops, and duplicate event listeners. Profile startup and route transitions before optimizing individual effects.

## Planned implementation sequence
1. Map all screens, navigation states, auth/registration gates, API calls, and current DOM ownership.
2. Establish a small shared design-token layer and responsive component primitives without changing API behavior.
3. Redesign profile/rating/history, then lobby/match flow, then news/shop/settings, then admin.
4. Add route-level loading/error/empty states, reduced-motion behavior, and safe lazy loading.
5. Add Playwright regression coverage for auth, navigation, profile, lobby, reports, shop, settings, and admin.
6. Validate API compatibility against the existing backend and run all checks on this branch.
7. Open a review PR; do not publish to production automatically.

## Required regression invariants
- Existing accounts continue to authenticate and load their existing player record.
- The existing API base and auth headers/session handling remain compatible.
- ELO, seasons, ratings, match results, and match history are read from existing endpoints and are never synthesized in the UI.
- Match team-side assignments and report workflow remain server-authoritative.
- Vortex Coins remain cosmetic/status currency and do not affect ELO.
- Settings, news, shop, and admin capabilities remain available.
