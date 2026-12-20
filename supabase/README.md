# EP Services — Supabase setup

This folder contains the Supabase backend schema and the live website intake integration.

## What this migration creates
- `service_requests`: customer requests and their workflow status.
- `request_files`: private file metadata linked to a request.
- `admin_users`: explicit allow-list for dashboard access.
- Private Storage bucket `ep-request-files`, limited to 20 MiB per object and the documented file types.
- Row Level Security: visitors can submit but cannot read requests or download files. Only explicitly allow-listed authenticated admins can view/manage request data. Upload policies bind files to a newly created request UUID.

## Setup sequence
1. Create a Supabase project in your own account.
2. Open **SQL Editor → New query**.
3. Copy and run `schema.sql`.
4. In **Project Settings → API**, copy the Project URL and the publishable (or legacy anon) key. These are intended for browser use; never use the `service_role` / secret key in the website.
5. Create your own user in **Authentication → Users**.
6. Copy that user's UUID and run the one-time INSERT comment at the bottom of `schema.sql` after replacing the placeholder.
7. Add the Project URL and publishable key to `js/admin-config.js` (already configured on the feature branch for the current project).
8. Open `admin.html` to use the admin dashboard. Sign-in succeeds only for an Auth user whose UUID is present in `public.admin_users`.
9. Run `intake-hardening.sql` in SQL Editor to tighten public upload policies (the initial schema includes the same hardened rules for new installations).

## Important before going live
- Keep the feature branch unmerged until the validation workflow and a real end-to-end test are successful.
- The dashboard must use Supabase Auth and the `admin_users` allow-list. Hiding an admin link or using a secret URL is not security.
- Public visitors can submit new requests, but cannot read or list them. File objects are private.
- Add CAPTCHA / rate limiting before advertising the public request form widely.
- The public request form now saves each request, uploads selected files to the private `ep-request-files` bucket, records file metadata, then opens WhatsApp with the request reference. If an upload fails, the WhatsApp message lists the files that need manual sending.
- A browser upload can fail or be abandoned; the form reports database errors and file upload failures rather than claiming success.

## Credentials checklist
- Supabase Project URL: configured on `feature/whatsapp-first-flow`
- Supabase publishable key: configured on `feature/whatsapp-first-flow`
- Admin Auth user: created and allow-listed by the project owner
- Service role key: must never be added to this repository
