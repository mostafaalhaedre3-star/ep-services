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
6. `work-registry.sql` — creates the private work-record table and supporting internal audit structures (legacy foundation).\n7. `work-registry-auto-completion.sql` — adds one-record-per-request protection for automatic documentation when an administrator completes a request.

Then:
1. Create an Auth user for the administrator in **Authentication → Users**.
2. Copy that user's UUID and add it to `public.admin_users` using the admin allow-list SQL shown in `schema.sql`.
3. Put the project URL and browser-safe publishable key in `js/admin-config.js`.
4. Open `admin.html` and sign in with the allow-listed Auth user.

## Owner-only administration members

The owner-only member-management migration is `owner-member-management.sql`.
Apply it in Supabase SQL Editor only after the existing `public.admin_users`
table is present. Then run the one-time owner bootstrap block at the bottom
of that migration with the project owner's own Auth user UUID.

The owner bootstrap is intentionally not exposed as a browser function. The
owner is stored separately from the admin allow-list; website clients cannot
read or mutate that owner record. The member-management RPCs verify the
authenticated owner on the database side. Members are existing Supabase Auth
accounts: create the account in Authentication → Users first, then add its
email from the owner-only dashboard section. Removing a member revokes their
admin allow-list membership but does not delete the Auth account.

## Member roles and granular permissions

After the owner-only member-management migration and the existing feature migrations have been applied, run `member-permissions.sql` once in Supabase SQL Editor.

This migration adds the owner-controlled member title and section-permission settings. Existing administrator accounts retain their current full section access initially, to avoid disrupting the live workflow. Members added after this migration start with all section permissions disabled until the owner assigns them in the dashboard.

Titles such as `مساعد مالك`, `مسؤول`, `مساعد مدير`, `مساعد`, `عضو مميز`, and `عضو عادي` are descriptive labels only. They never grant owner authority. The actual permissions are the independent switches in the owner dashboard.

The migration also applies the permission checks to the database policies, not only the visible tabs. A member cannot regain a removed section by manually opening its URL or calling the Supabase API. The owner account remains exempt from the section restrictions and cannot be edited or removed through member-management RPCs.

## Report-request deletion permission

The owner-controlled permission model intentionally restricts request deletion. To support the dashboard's existing workflow for rejecting and deleting report requests, run `request-delete-permission.sql` once after `member-permissions.sql`. It grants the authenticated role the SQL DELETE privilege but the RLS policy permits deletion only for rows with `service_type = 'reports'` and only when the current user has the `requests_manage` permission (or is the owner). It does not grant delete access for other request types.

## Completed customer-request deletion

To let the owner grant a separate `completed_delete` permission, run `completed-request-deletion.sql` once after `member-permissions.sql` and `request-delete-permission.sql`.

The permission is disabled for existing members until the owner explicitly grants it. Enabling it also grants visibility of the completed-requests tab. The owner always retains this capability. The dashboard asks for confirmation, removes the request's private uploaded files, then deletes only a request whose status is `completed`. The request's linked `work_registry` record is intentionally preserved; its `service_request_id` becomes null through the existing foreign-key behavior.

## Homepage design preview and community feedback

The owner-only community workspace uses supabase/homepage-community-preview.sql.
Apply this migration once **after** owner-member-management.sql has created
public.ep_is_owner(). It creates temporary homepage design-poll rounds, original
preview options, anonymous browser-token voting, and a permanent visitor-feedback
inbox. The public site exposes only approved feedback; only the owner can create
or close rounds, manage design options, and moderate submissions. Existing
requests, private attachments, work records, and member permissions are unchanged.

The initial migration seeds four original homepage directions and opens a seven-day
voting round. The owner can close the round, preserve its results, and start another
round from the dashboard; active options are copied into the new round automatically.
Voting uses a persistent per-browser random token as best-effort duplicate reduction,
not identity verification.

## Current website behavior
- Visitors can submit new requests but cannot list or read customer requests.
- The form validates fields and attachments before submission.
- Attachments are uploaded to the private bucket and linked to their request.
- The admin dashboard retrieves requests only after authentication and allow-list verification.
- Admin attachment links use short-lived signed URLs.
- WhatsApp receives the request summary and simple sequential number. WhatsApp itself cannot automatically attach local files; the files remain available in the admin center.
- The report library displays published topics only. Each student order stores their full name, university ID, stage/section, study type, and custom requirements with the selected topic. The report topic price is a base price; the final quote is confirmed after review.
- Full report files are not publicly downloadable. The public catalogue exposes only topic metadata and an optional HTTPS preview image.
- When an administrator marks a request as completed, the dashboard automatically creates a private work record linked to that request. The database migration adds a unique constraint so repeated saves do not create duplicate records. No manual registry interface or public verification page is exposed.

## Security rules
- The Supabase publishable key is designed for browser use; it is not an admin credential.
- Never put a `service_role` or `sb_secret_` key in HTML, JavaScript, GitHub, or a public repository.
- Keep RLS enabled. Do not add anonymous SELECT permissions to customer requests or file metadata.
- Admin access must remain protected by Supabase Auth and the `admin_users` allow-list.
- Review upload limits and add CAPTCHA/rate limiting before broad advertising.

## Existing project
For the already-configured EP Services project, do not rerun setup scripts unnecessarily. Use the SQL Editor only when applying a missing migration or fixing a confirmed database issue. The sequential-number migration is `request-numbering.sql`.
