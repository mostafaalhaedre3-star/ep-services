# EP Services — Supabase setup

This folder prepares the backend foundation. It does not connect the live website yet.

## What this migration creates
- `service_requests`: customer requests and their workflow status.
- `request_files`: private file metadata linked to a request.
- `admin_users`: explicit allow-list for dashboard access.
- Private Storage bucket `ep-request-files`, limited to 20 MiB per object and the documented file types.
- Row Level Security: visitors can submit but cannot read requests or download files. Only explicitly allow-listed authenticated admins can view/manage request data.

## Setup sequence
1. Create a Supabase project in your own account.
2. Open **SQL Editor → New query**.
3. Copy and run `schema.sql`.
4. In **Project Settings → API**, copy the Project URL and the publishable (or legacy anon) key. These are intended for browser use; never use the `service_role` / secret key in the website.
5. Create your own user in **Authentication → Users**.
6. Copy that user's UUID and run the one-time INSERT comment at the bottom of `schema.sql` after replacing the placeholder.
7. Add the Project URL and publishable key to `js/admin-config.js` (the file contains empty placeholders).\n8. Open `admin.html` to use the admin dashboard. Sign-in succeeds only for an Auth user whose UUID is present in `public.admin_users`.

## Important before going live
- Do not merge this branch or publish until the frontend integration is completed and tested.
- The dashboard must use Supabase Auth and the `admin_users` allow-list. Hiding an admin link or using a secret URL is not security.
- Public visitors can submit new requests, but cannot read or list them. File objects are private.
- Add CAPTCHA / rate limiting before advertising the public request form widely.
- WhatsApp remains the primary contact channel. The planned flow is to save the request and files first, then open WhatsApp with the request reference; files still need to be sent in WhatsApp only if the customer chooses that fallback.
- A browser upload can fail or be abandoned, so the final UI must clearly report whether the database save and each file upload succeeded.

## Credentials checklist
- Supabase Project URL: not configured
- Supabase publishable/anon key: not configured
- Admin Auth user: not configured
- Service role key: must never be added to this repository
