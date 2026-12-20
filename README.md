# EP Services

A bilingual Arabic/English academic and engineering services website. It is a static HTML/CSS/JavaScript application hosted on GitHub Pages and uses Supabase for request intake, private file storage, authentication, and the admin dashboard.

## Live website
- Public website: https://mostafaalhaedre3-star.github.io/ep-services/
- Request form: https://mostafaalhaedre3-star.github.io/ep-services/#/request
- Admin center: https://mostafaalhaedre3-star.github.io/ep-services/admin.html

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

## Work registry and rights verification
- The design for a private work registry, version history, consent-controlled public verification, and reviewed infringement reports is documented in [docs/RIGHTS-REGISTRY-SPEC.md](docs/RIGHTS-REGISTRY-SPEC.md).
- The security specification is in [docs/RIGHTS-REGISTRY-SPEC.md](docs/RIGHTS-REGISTRY-SPEC.md). A private admin-only database foundation is prepared in `supabase/work-registry.sql`. The admin dashboard now includes internal work registration, registration approval, private version uploads with SHA-256 metadata, signed version access, consent records, and consent revocation. The migration has not been applied to Supabase yet, so these controls remain inactive until the project owner runs it. No public verification endpoint is active.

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
- `js/admin.js`: authenticated request dashboard, ready-report catalogue management, and private work-registry administration.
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
