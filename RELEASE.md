# One Vizion release procedure

## Build and verify

Use Node 22, npm ci and npx --no-install playwright install --with-deps chromium. Run npm run verify:release against an isolated build with no live credentials. The command runs type checks, CMS fixtures, offline and browser checks, the production build, a temporary loopback server with smoke tests, and full lint. A failure blocks release. The preview stays out of the search index. The health endpoint at /api/health checks the server process only.

## Full launch

Run npm run check:production in the deployment environment with production settings supplied securely through the process environment. The check prints only missing or invalid setting names. It does not load local dotenv files or make network calls. Do not paste credential values into reports.

- SITE_URL must be the canonical HTTPS origin. Confirm its DNS, sitemap host and production robots policy.
- DATABASE_URL connects the server to PostgreSQL. Apply and verify the label schema in staging, check backups and exercise a test application, musician listing and chart vote. Public Supabase client settings alone do not configure this server.
- ADMIN_PASSWORD and ADMIN_SESSION_SECRET protect the label dashboard. Use a distinct MEMBERS_SESSION_SECRET and issued MEMBERS_ACCESS_CODES. Verify sign-in, sign-out and denial of anonymous setlist requests.
- MEMBERS_MEDIA_URL and MEMBERS_MEDIA_TOKEN enable private playback. Check range requests and test authorized playback with cleared media.
- OPEN_NOTEBOOK_URL and OPEN_NOTEBOOK_PASSWORD supply the notebook catalog and track voting. Verify the upstream connection with a test catalog.
- For optional Webflow cards see webflow/README.md. Leave CLUB_TIPS_ENABLED unset until the owner verifies the account, amount, receipts and all four payment links.
- Test Safari installation on iPhone, Chrome on Android and desktop installation. Confirm keyboard navigation, reduced motion, offline fallback and the seizure acknowledgement in the existing game.

## Approval and rollback

Record the last known good deployment, database backup, candidate commit and test results. Require human approval before promotion. After promotion verify /api/health, /, /sitemap.xml, login boundaries and media. For a regression restore the previous deployment, check the same endpoints again and investigate data changes separately. A code rollback does not restore a database.
