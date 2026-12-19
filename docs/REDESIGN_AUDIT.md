# VORTEX FACEIT redesign audit — standalone app base

Date: 2026-12-19
Working branch: `redesign/vortex-platform-standalone-2026-12`
Base branch: `standalone-app-migration`

## Base selection and safety
- This redesign is based on `standalone-app-migration`, not the older `main`.
- Preserve `standalone-auth.js`, its cookie-backed session flow, login, registration, logout, and Telegram compatibility shim.
- Do not restore Telegram-only redirects. The standalone application must remain accessible from an ordinary browser.
- Preserve the existing API base, user IDs, PostgreSQL database, ELO, match history, and all server-owned permissions.
- Do not deploy this branch or merge it until all UI and API regression tests pass.

## Existing architecture
- Static HTML/CSS/JavaScript frontend.
- `standalone-auth.js` is loaded before the application and verifies the cookie session through `/api/v1/auth/session`.
- Standalone login and registration use `/api/v1/auth/login` and `/api/v1/auth/register`; the session cookie is HTTP-only and requests to the API include credentials.
- The standalone Telegram compatibility shim uses the `vortex_standalone` initData sentinel. The backend accepts it only when a valid `vortex_session` cookie or supported bearer session is present; the sentinel alone never authenticates a request.
- The existing API base remains configured in `api-config.js`.
- The main application remains a large legacy JavaScript bundle. New UI work should use readable, isolated modules and avoid rewriting the legacy bundle.
- Profile, match history, rating switcher, news, community, lobby, shop, and admin modules already exist and should be extended rather than replaced.

## Changes in this initial redesign pass
- Add a readable shared violet-glass design foundation, loaded after existing feature styles.
- Restyle the lobby mode picker and live lobby cards with translucent violet surfaces.
- Restrict queue selection and the active rating selector to Compact 1×1, Bomb 4×4, Bomb 5×5, and Melee 2×2. New accounts receive only these four active rating rows; retired Melee 1×1 rows on existing accounts remain in storage and are hidden from the active selector only. Historical match labels are preserved.
- Remove the unnecessary document-wide observer from match history; retain the observer scoped to profile visibility.
- Fix a self-triggering MutationObserver in the rating switcher: it now writes ELO, win-rate text, and ring progress only when values actually change. This prevents its observer from endlessly observing its own writes.
- Throttle repeated match-report status requests to at most once per match per 15 seconds while the lobby refreshes more frequently.
- Keep Profile, Lobby, News, and Settings visible in primary navigation; move other destinations into More.
- Apply the same violet design language to store wallet surfaces and the existing admin control center.
- Add Playwright regression tests for lobby selection and navigation, and check local external JavaScript syntax in CI.

## Backend protection
- Backend work remains based on `render-postgresql`.
- Do not create or reset databases, rewrite account IDs, migrate existing players, or change ELO/history calculations.
- Preserve the existing PostgreSQL compatibility layer and idempotent schema initialization.
- Review the open matchmaking/result-safety PR before changing queue concurrency, team assignment, or report idempotency.
- Keep API changes additive and backward-compatible.

## Next stages
1. Finish profile and rating hierarchy and verify historical match details.
2. Redesign match center and lobby states without changing server-authoritative team assignments, ready checks, room passwords, or reports.
3. Refine shop/settings and the admin interface while preserving all existing actions and permission checks.
4. Add auth/session, report, and API compatibility tests.
5. Validate mobile behavior and performance before any production release.

## Current regression coverage
- Playwright verifies the standalone session cookie is forwarded to API requests and the compatibility sentinel is installed only as a client hint.
- Playwright verifies the lobby and active rating selector expose the four approved modes, while retired rating data remains untouched in storage; the selected queue mode is submitted to the existing endpoint. It also checks that rating DOM mutations settle instead of looping. It also opens a lobby player's real profile modal.
- Playwright verifies report status is not fetched on every three-second lobby refresh.
- Playwright verifies Profile, Lobby, News, and Settings remain in primary navigation.
- Backend tests verify that a valid standalone session cookie authenticates legacy API dependencies and that the sentinel alone is rejected; the public player profile response includes rank metadata without changing ELO values.
