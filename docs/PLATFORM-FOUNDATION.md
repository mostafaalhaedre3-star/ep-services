# EP Services — Platform Foundation

## Product direction

EP Services is an independent academic and engineering services platform connected to The Electric Pulse educational channel. The website should grow as a set of clear, secure modules rather than a collection of disconnected pages.

## Current foundation

- Public bilingual website: HTML, CSS, and JavaScript.
- Hosting: GitHub Pages.
- Backend: Supabase Auth, Postgres with row-level security, and private object storage.
- Primary intake channel: WhatsApp.
- Administration: authenticated dashboard with an explicit `public.admin_users` allow-list.
- Ready reports: public catalogue metadata; private student orders and source files.
- Mobile experience: installable PWA shell with limited offline support for public static assets.

## Security boundaries

1. The browser may contain only the Supabase publishable/anon key. A service-role or secret key must never be committed or sent to the browser.
2. Anonymous visitors may submit a request and upload files only into the request-specific private folder. They must not read requests, file metadata, or private files.
3. Only authenticated users listed in `public.admin_users` may read and manage requests and catalogue entries.
4. Public catalogue reads must be restricted to published rows. Student order details and report source files remain private.
5. The service worker must not cache the admin page, Supabase API responses, authentication tokens, request records, or private files.
6. Admin routes are excluded from search indexing. This is an indexing safeguard, not an authentication control; Supabase RLS remains the actual access boundary.

## Development sequence

### Foundation and reliability
- Keep the existing service scope and brand identity stable.
- Validate JavaScript syntax, local assets, PWA metadata, crawler rules, and key accessibility safeguards on every push.
- Review every public form for validation, privacy disclosure, file limits, error handling, and clear confirmation states.
- Review database policies before adding any new table or public write operation.

### Knowledge library
- Expand ready reports only with genuine, reviewed material and accurate academic metadata.
- Add structured categories and filters after real catalogue data demonstrates what students need.
- Keep the distinction between a topic listing, a licensed/approved preview, and a private student deliverable explicit.

### Student and educator workspaces
- Design account roles and data ownership before implementing profiles.
- Give each student access only to their own requests and deliverables.
- Give educators/partners explicit publishing permissions and attribution controls.
- Add audit history for material changes and publication events.

### Work registry and rights verification
- Keep registration records private by default and separate from public verification.
- Capture explicit, scoped consent before publishing attribution or work metadata.
- Maintain append-only audit events and per-version history; never expose student identifiers or private deliverables.
- Treat timestamps and hashes as supporting evidence, not as legal registration or conclusive proof of authorship.
- Require reviewed RLS, private storage, abuse controls, and a human dispute-review process before release. See [RIGHTS-REGISTRY-SPEC.md](RIGHTS-REGISTRY-SPEC.md).

### Engineering learning tools
- Prioritize tools with clear educational value: calculators, reference sheets, guided simulations, and explainers.
- Label assumptions, units, limitations, and source references.
- Never present a simplified educational model as a validated engineering design.

## Release gates

A feature is not considered ready merely because it renders. Before public release, verify:

- Mobile layout and keyboard navigation.
- Arabic and English content and directionality.
- Empty, loading, success, and failure states.
- Unauthorized and signed-out access behavior.
- RLS and storage policy behavior.
- File type and size enforcement.
- No sensitive data in public responses, logs, or static caches.
- A complete test order through submission, administration, and follow-up.
- No invented sample reports, lecturer names, testimonials, or portfolio entries.

## Operating principle

Build in small, reversible increments. Keep changes documented, run automated checks, and test user-facing flows before promoting a feature as complete. No launch date is required; quality and trust take priority.
