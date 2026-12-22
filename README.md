# EP Services

A bilingual Arabic/English academic and engineering services website. It is a static HTML/CSS/JavaScript application hosted on Cloudflare Pages and uses Supabase for request intake, private file storage, authentication, and the admin dashboard.

## Live website
- Public website: https://ep-services.pages.dev/
- Request form: https://ep-services.pages.dev/#/request
- Admin center: https://ep-services.pages.dev/admin.html

## Automatic Cloudflare Pages deployment

The existing `ep-services` Pages project uses Direct Upload, so production deployment
is automated through GitHub Actions and Wrangler without changing the project name
or public URL. The workflow deploys the `main` branch after validating the site,
and can also be started manually from the GitHub Actions tab.

One-time GitHub configuration:
1. In the Cloudflare dashboard, create an API token with **Account → Cloudflare Pages → Edit** permission.
2. In the repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add `CLOUDFLARE_API_TOKEN` with the token value.
4. Add `CLOUDFLARE_ACCOUNT_ID` with the Cloudflare account ID.

Never commit the token or paste it into chat, source files, or workflow logs.
After both secrets are configured, run **Deploy EP Services to Cloudflare Pages**
once from GitHub Actions; future pushes to `main` deploy automatically.

## Homepage design poll and visitor feedback
- The homepage includes a temporary design poll with four initial visual directions. Visitors can change their vote while a round is open; results are revealed after the round closes.
- A permanent visitor-feedback form accepts opinions, suggestions, and change requests. Submissions remain hidden until an administrator reviews them.
- The admin center includes a moderation tab for managing poll rounds, design options, and feedback.
- Apply `supabase/homepage-community-preview.sql` once to the existing Supabase project to create the community tables, security policies, and initial seven-day poll round.

## Services and scope
- Academic reports and research: all academic disciplines. Customers should provide source material, course files, and assignment instructions before the scope is confirmed.
- Graduation and practical projects: Electrical and Electronics Engineering only, under specialist engineer supervision.
- Engineering simulation and design.
- Educational and technical training.

## Customer request flow
1. The customer completes the bilingual request form.
2. The browser validates required fields, phone number, attachment types, count, and total size.
3. The request is saved to Supabase and receives a simple sequential request number.
4. Selected files are uploaded to the private `ep-request-files` bucket; their metadata is linked to the request.
5. WhatsApp opens with the request details and reference number. WhatsApp links cannot attach files automatically; files are securely available in the admin center. If an upload fails, the message identifies files that need manual follow-up.

## Ready reports library
- Students browse published report topics and see their academic metadata, outline, base price, language, and estimated preparation time.
- Each student orders a separately prepared version and provides their full four-part name, university ID, study type, stage/section, and optional custom requirements or lecturer instructions.
- Orders are stored as private service requests and appear in the admin dashboard with the student-specific fields and attachments.
- Admins can add, edit, publish/unpublish, and delete catalogue topics from the admin center. The displayed price is a base price; final pricing is confirmed after review.
- Apply `supabase/ready-reports.sql` once to the existing Supabase project before using the new catalogue.

## Automatic work documentation
- Manual registry, version-management, consent, and rights-report panels are intentionally not exposed in the admin dashboard.
- When an administrator marks a service request as completed, the system automatically creates one private work record linked to that request, with its sequential internal reference and completion timestamp.
- The database enforces one registry record per service request, so saving an already-completed request cannot create duplicates.
- The registry is internal documentation only; it does not claim to be formal legal copyright registration or prevent copying by itself.
- Apply `supabase/work-registry-auto-completion.sql` once to the existing Supabase project to enable the automatic link and duplicate protection.


## Installable mobile experience
- The public site includes a lightweight PWA manifest and app icon so supported mobile browsers can install it to the home screen.
- The service worker caches only the public static shell for faster repeat visits and a basic offline fallback. It deliberately bypasses the admin page and all cross-origin Supabase requests; request data, authentication, and private files are never cached.
- If an update appears delayed, close and reopen the site after the browser refreshes its service worker.

## Admin center
- Supabase Auth sign-in plus the `public.admin_users` allow-list.
- Search by sequential request number, customer name, phone, email, request title, or specialization. Manage ready-report topics in the catalogue editor.
- Filter by workflow status.
- View sequential request numbers and submitted details.
- Open private attachments through short-lived signed URLs.
- Update request status and internal admin notes.

## Repository map
- `index.html`: public site shell and metadata.
- `admin.html`: admin dashboard shell.
- `css/`: public and admin styling.
- `js/app.js`: routing, language switching, form validation, Supabase intake, uploads, and WhatsApp hand-off.
- `js/content.js`: Arabic and English website content.
- `js/config.js`: WhatsApp number, optional social links, and verified portfolio items.
- `js/admin-config.js`: Supabase URL and browser-safe publishable key only.
- `js/admin.js`: authenticated request dashboard, ready-report catalogue management, and automatic private work documentation.
- `supabase/`: database schema, security policies, grants, and request-number migration.
- `scripts/validate-site.mjs`: static asset and HTML reference checks.

## Local validation
Requires Node.js 22 or later:
```sh
node --check js/config.js
node --check js/content.js
node --check js/app.js
node --check js/admin-config.js
node --check js/admin.js
node scripts/validate-site.mjs
```

GitHub Actions runs these checks on pushes and pull requests.

## Supabase and security
- The website uses only the Supabase publishable (browser) key. Never add a `service_role` or `sb_secret_` key to the repository.
- Visitor policies permit request submission but do not grant visitors permission to list or read requests.
- Uploaded objects are stored in a private bucket; admin access is restricted by Supabase Auth and the `admin_users` allow-list.
- Database scripts are in `supabase/`. For a fresh project, follow `supabase/README.md` and run the scripts in the documented order.
- CAPTCHA/rate limiting should be considered before large-scale public advertising.

## Portfolio and social links
Only publish real, approved work samples. Add verified images under `assets/work/` and configure them in `js/config.js`. Empty social URLs remain hidden; do not add placeholder or invented accounts.
