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
1. Finish the match center: report lifecycle, result state, history details, and edge cases around reconnecting to an active match.
2. Refine settings and admin actions without changing permissions, account data, ELO, or report approvals.
3. Validate all match modes, captain turns, room-password delivery, screenshot uploads, and report submission on Android.
4. Run the complete frontend/backend regression suite and package the change report before any production release.

## Current regression coverage
- Playwright verifies the standalone session cookie is forwarded to API requests and the compatibility sentinel is installed only as a client hint.
- Playwright verifies the lobby and active rating selector expose the four approved modes, while retired rating data remains untouched in storage; the selected queue mode is submitted to the existing endpoint. It also checks that rating DOM mutations settle instead of looping. It also opens a lobby player's real profile modal.
- Playwright verifies report status is not fetched on every three-second lobby refresh.
- Playwright verifies Profile, Lobby, News, and Settings remain in primary navigation.
- Backend tests verify that a valid standalone session cookie authenticates legacy API dependencies and that the sentinel alone is rejected; the public player profile response includes rank metadata without changing ELO values.


## FACEIT flow and Android follow-up — 2026-12-20
- The live queue now shows one unassigned roster. CT/T labels appear only after the server returns the actual match teams; the waiting list no longer implies a team assignment before match creation.
- Added the Mini App Map Veto screen for team modes. It reads the existing authenticated /api/v1/matches/{match_id}/veto state, exposes map bans only when the server says the current player is the captain for the active turn, and posts the server's expected ban order. Non-captains and already-banned maps are disabled.
- The Map Veto panel shows current turn, remaining seconds, ban history, and the selected map. The room password is refreshed from the existing match-offer endpoint once the final map creates the room.
- Kept 1×1 Compact on its fixed map; no redundant veto screen is shown.
- Prevent overlapping three-second lobby polls. When a queue ends, stop polling, clear stale room/report/veto state, and restore a working return-to-modes action.
- Shortened lobby copy and removed promotional filler. FACEIT status, roster, ready state, map choice, password, and screenshot report are the focus.
- Android WebView now opens https://vortex-faceit-mini-app.onrender.com/ instead of the retired control-center URL.
- Android WebView now implements onShowFileChooser so the screenshot report's multiple-image input can open the Android file picker. External HTTPS links open outside the app; the frontend and API hosts stay inside the WebView.
- Android app version bumped to 0.3.0 (versionCode 3). Added a custom violet adaptive launcher icon. APK CI now runs for this redesign branch.
- The Android debug APK build completed successfully from commit 182765f0; its workflow artifact is retained for 14 days at https://github.com/SleepingLuks/VFaceit-mini-app-render/actions/runs/50550074928/artifacts/17335150573. A later web-only lobby update does not change the wrapper APK because the WebView loads the remote FACEIT frontend.

## Additional regression coverage
- Playwright verifies a queue-ending state returns to the mode picker and does not leave the user stuck.
- Playwright verifies only the current captain can submit a map ban and that the UI disables map choices for the next team after a ban.
- Backend tests verify Map Veto timers do not expire during the 30-second match-acceptance window and begin after every player has accepted.


## Reconnect and report receipt — 2026-12-20
- Restoring an in-progress queue now restores its actual mode before rendering, so reopening the Mini App does not lose the queue screen.
- Restoring an active match now restores its mode before rendering room/report/Map Veto state. A resumed Compact 1×1 match does not show a redundant team Map Veto panel; a resumed team match restores the captain's current turn.
- After both screenshots are accepted by the API, the lobby preserves a clear receipt state while the match leaves the active queue. It tells the player the report is awaiting admin review and keeps the report button disabled to prevent accidental duplicate submission.
- The queue-exit action returns to the lobby home screen with the previous mode selected; the user can change mode or start a new search.
- Regression coverage now includes screenshot upload of both images, the visible report receipt, queue restoration, active 1×1 restoration, team Map Veto restoration, and return-to-mode behavior.
