# Vizionville release checks

Use a clean checkout and the project's CI version of Node (22). Run npm ci, then npx playwright install chromium once per Playwright upgrade. On a Linux test runner supply the required Chromium OS libraries. Set CHROMIUM_PATH only to use an existing compatible Chromium binary.

Run npm test for a fast offline-cache contract check. Run npm run test:browser for phone and laptop viewport checks. Run npm run verify:release to run both plus type checking and a full Next.js build. Use the existing CI environment for the build. Run npm run lint separately. Build off the live game host where possible.

The tests serve only static fixtures over localhost. The tip API is stubbed unavailable. No Stripe requests, production sessions or live room load are needed. Check actual checkout callbacks, installed Windows and Android behavior, and iOS Safari service worker upgrades separately. These tests do not cover real VIP access, billing or performance.

Keep npm and browser tooling in build/test environments. Do not deploy browser binaries or run a browser service in production. Review the dependency lockfile and the preview build before merging. Roll back to a known safe build with the warning gate intact.
