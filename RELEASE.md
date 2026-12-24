# One Vizion release procedure

## Build and verify

Use Node 22, npm ci and npx --no-install playwright install --with-deps chromium. Run npm run verify:release against an isolated build with no live credentials. The command runs type checks, CMS fixtures, offline and browser checks, the production build, a temporary loopback server with smoke tests, and full lint. A failure blocks release. The preview stays out of the search index. The health endpoint at /api/health checks the server process only.

## Full launch

Run npm run check:production in the deployment environment with production settings supplied securely through the process environment. The check prints only missing or invalid setting names. It does not load local dotenv files or make network calls. Do not paste credential values into reports.

- SITE_URL must be the canonical HTTPS origin. Confirm its DNS, sitemap host and production robots policy.
- DATABASE_URL connects the server to PostgreSQL. Run the label migration once per project and verify the separate review schema, check backups and exercise a test application, musician listing and chart vote. Public Supabase client settings alone do not configure this server.
- ADMIN_PASSWORD and ADMIN_SESSION_SECRET protect the label dashboard. Use a distinct MEMBERS_SESSION_SECRET and issued MEMBERS_ACCESS_CODES. Verify sign-in, sign-out and denial of anonymous setlist requests.
- MEMBERS_MEDIA_URL and MEMBERS_MEDIA_TOKEN enable private playback. Check range requests and test authorized playback with cleared media.
- Set OVR_CATALOG_STORE=postgres to use the database catalog. Set OVR_DB_SCHEMA=ovr_review on the review branch and ovr_label in production. The migration creates matching restricted roles with login disabled. Set each login separately and keep credentials only in the corresponding server environment. Verify /api/ready and /api/listen before enabling features. This mode starts with an empty catalog. Retain and export any existing upstream catalog before switching. The alternate Open Notebook integration requires OPEN_NOTEBOOK_URL and OPEN_NOTEBOOK_PASSWORD.
- For optional Webflow cards see webflow/README.md. Leave CLUB_TIPS_ENABLED unset until the owner verifies the account, amount, receipts and all four payment links.
- Test Safari installation on iPhone, Chrome on Android and desktop installation. Confirm keyboard navigation, reduced motion, offline fallback and the seizure acknowledgement in the existing game.

## Approval and rollback

Record the last known good deployment, database backup, candidate commit and test results. Require human approval before promotion. After promotion verify /api/health, /, /sitemap.xml, login boundaries and media. For a regression restore the previous deployment, check the same endpoints again and investigate data changes separately. A code rollback does not restore a database.
