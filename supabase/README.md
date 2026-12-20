# EP Services — Supabase setup

The live website uses Supabase for request intake, private attachments, and authenticated administration.

## Database objects
- `public.service_requests`: customer requests, sequential display number, status, and internal notes.
- `public.request_files`: metadata for private uploaded attachments.
- `public.admin_users`: explicit allow-list of admin Auth user IDs.
- `public.ready_reports`: public published-topic catalogue; only authorized admins can manage drafts and pricing.
- Private Storage bucket: `ep-request-files`.

## Fresh-project setup
Run the SQL files from the Supabase SQL Editor in this order:

1. `schema.sql` — creates tables, indexes, RLS policies, storage bucket, and initial grants.
2. `intake-hardening.sql` — applies the hardened visitor upload/request policies.
3. `table-grants.sql` — ensures the required table privileges are present.
4. `request-numbering.sql` — adds the sequential customer-facing request number and the RPC used by the form.
5. `ready-reports.sql` — adds the published report-topic catalogue and personalized student-order fields. Run this migration for the ready-reports feature.
6. `work-registry.sql` — creates private admin-only work records, immutable version/event/consent records, rights-review cases, and a private storage bucket. Run only when ready to activate the admin registry controls. It does not publish a public verification endpoint.

Then:
1. Create an Auth user for the administrator in **Authentication → Users**.
2. Copy that user's UUID and add it to `public.admin_users` using the admin allow-list SQL shown in `schema.sql`.
3. Put the project URL and browser-safe publishable key in `js/admin-config.js`.
4. Open `admin.html` and sign in with the allow-listed Auth user.

## Current website behavior
- Visitors can submit new requests but cannot list or read customer requests.
- The form validates fields and attachments before submission.
- Attachments are uploaded to the private bucket and linked to their request.
- The admin dashboard retrieves requests only after authentication and allow-list verification.
- Admin attachment links use short-lived signed URLs.
- WhatsApp receives the request summary and simple sequential number. WhatsApp itself cannot automatically attach local files; the files remain available in the admin center.
- The report library displays published topics only. Each student order stores their full name, university ID, stage/section, study type, and custom requirements with the selected topic. The report topic price is a base price; the final quote is confirmed after review.
- Full report files are not publicly downloadable. The public catalogue exposes only topic metadata and an optional HTTPS preview image.
- The work-registry migration is separate and is not required for existing requests or ready-report orders. The admin registry UI supports work creation, registration approval, version uploads, consent recording/revocation, and private signed version access after the migration is applied. No public registry verification page is active.

## Security rules
- The Supabase publishable key is designed for browser use; it is not an admin credential.
- Never put a `service_role` or `sb_secret_` key in HTML, JavaScript, GitHub, or a public repository.
- Keep RLS enabled. Do not add anonymous SELECT permissions to customer requests or file metadata.
- Admin access must remain protected by Supabase Auth and the `admin_users` allow-list.
- Review upload limits and add CAPTCHA/rate limiting before broad advertising.

## Existing project
For the already-configured EP Services project, do not rerun setup scripts unnecessarily. Use the SQL Editor only when applying a missing migration or fixing a confirmed database issue. The sequential-number migration is `request-numbering.sql`.
