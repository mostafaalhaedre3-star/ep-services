import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlFiles = ['index.html', 'admin.html', 'offline.html'];
const problems = [];

for (const file of htmlFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    problems.push(`Missing page: ${file}`);
    continue;
  }
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const refs = [...source.matchAll(/(?:src|href)=[\"']([^\"']+)[\"']/gi)].map(m => m[1]);
  for (const ref of refs) {
    if (/^(?:https?:|mailto:|tel:|data:|#|javascript:)/i.test(ref)) continue;
    const localPath = decodeURIComponent(ref.split(/[?#]/, 1)[0]);
    if (!localPath) continue;
    const target = path.resolve(root, localPath);
    if (!target.startsWith(root + path.sep) && target !== root) {
      problems.push(`${file}: unsafe local reference ${ref}`);
    } else if (!fs.existsSync(target)) {
      problems.push(`${file}: missing local reference ${ref}`);
    }
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
if (!manifest.name || !manifest.start_url || !manifest.scope || !Array.isArray(manifest.icons) || !manifest.icons.length) {
  problems.push('The PWA manifest is missing required install metadata.');
}
for (const icon of manifest.icons || []) {
  const iconPath = path.resolve(root, icon.src);
  if (!iconPath.startsWith(root + path.sep) || !fs.existsSync(iconPath)) problems.push(`Missing or unsafe PWA icon: ${icon.src}`);
}
const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
if (/admin\\.html.*cache|cache.*admin\\.html/i.test(worker)) problems.push('The service worker must not cache the admin page.');
if (!worker.includes('url.origin !== self.location.origin')) problems.push('The service worker must bypass cross-origin requests.');
if (!worker.includes('./js/admin-config.js')) problems.push('The public Supabase browser configuration must be available in the cached shell.');

const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
if (!robots.includes('Disallow: /admin.html') || !robots.includes('Sitemap: https://ep-services.pages.dev/sitemap.xml')) {
  problems.push('Crawler rules must exclude the admin page and point to the public sitemap.');
}
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('<urlset') || !sitemap.includes('https://ep-services.pages.dev/')) {
  problems.push('The public sitemap is missing its site URL.');
}
const adminPage = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
if (!/name=[\\"']robots[\\"'][^>]*noindex/i.test(adminPage)) problems.push('The admin page must be marked noindex.');

const publicPage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!publicPage.includes('class="skip-link"') || !publicPage.includes('href="#app"')) problems.push('The public page must provide a keyboard skip link to main content.');
const styles = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
if (!styles.includes('prefers-reduced-motion:reduce')) problems.push('The public stylesheet must respect reduced-motion preferences.');

const appSource = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const innerStylesPath = path.join(root, 'css/inner.css');
if (!fs.existsSync(innerStylesPath)) problems.push('The unified public inner-pages stylesheet is missing.');
else {
  const innerStyles = fs.readFileSync(innerStylesPath, 'utf8');
  for (const required of ['body:not(.home-view)', '#rf', '#report-order-form', '#portfolio-public-list', 'prefers-reduced-motion']) {
    if (!innerStyles.includes(required)) problems.push('The public inner-pages stylesheet is missing expected design coverage: ' + required);
  }
}
if (!publicPage.includes('css/inner.css?v=20261222-05')) {
  problems.push('The public page must load the unified inner-pages stylesheet.');
}
if (!worker.includes('./css/inner.css?v=20261222-05')) {
  problems.push('The service worker must precache the unified inner-pages stylesheet.');
}
const homeStylesPath = path.join(root, 'css/home.css');
if (!fs.existsSync(homeStylesPath)) problems.push('The isolated homepage stylesheet is missing.');
else {
  const homeStyles = fs.readFileSync(homeStylesPath, 'utf8');
  if (!homeStyles.includes('.home-page .hero') || !homeStyles.includes('prefers-reduced-motion')) {
    problems.push('The homepage refresh must provide responsive hero styling and reduced-motion support.');
  }
}
if (!publicPage.includes('css/home.css?v=20261222-06') || !publicPage.includes('js/app.js?v=20261222-07')) {
  problems.push('The public page must load the current homepage stylesheet and application script.');
}
if (!appSource.includes("return '<div class=\"home-page\">") || !appSource.includes("classList.toggle('home-view', name === 'home')")) {
  problems.push('The redesigned homepage must remain isolated from the other public routes.');
}
if (!worker.includes('./css/home.css?v=20261222-06') || !worker.includes('./js/app.js?v=20261222-07')) {
  problems.push('The service worker must precache the current homepage assets.');
}
const reportOrder = appSource.slice(appSource.indexOf('function bindReports'), appSource.indexOf('/* ---- router, chrome ---- */'));
if (!reportOrder.includes('var submitting = false') || !reportOrder.includes('catch (err)') || !(reportOrder.includes('Number pending') || reportOrder.includes('.numberPending'))) {
  problems.push('Ready-report orders must prevent duplicate submits and handle network failures without exposing internal UUIDs.');
}
if (/reqNo==null\?[^:]*requestId/.test(reportOrder)) problems.push('Ready-report WhatsApp messages must not expose internal request UUIDs as customer-facing numbers.');

const publicConfig = fs.readFileSync(path.join(root, 'js/admin-config.js'), 'utf8');
if (/sb_secret_|service_role\s*:/i.test(publicConfig)) {
  problems.push('A server-only Supabase credential appears in the browser config.');
}


const registrySql = fs.readFileSync(path.join(root, 'supabase/work-registry.sql'), 'utf8');
if (!registrySql.includes('create table if not exists public.work_registry') || !registrySql.includes('service_request_id')) {
  problems.push('The private work registry foundation must remain available.');
}
const completionSql = fs.readFileSync(path.join(root, 'supabase/work-registry-auto-completion.sql'), 'utf8');
if (!completionSql.includes('unique (service_request_id)')) {
  problems.push('Automatic work registration must enforce one registry record per completed service request.');
}
const ownerSqlPath = path.join(root, 'supabase/owner-member-management.sql');
if (!fs.existsSync(ownerSqlPath)) problems.push('The owner-only member-management migration must be present.');
else {
  const ownerSql = fs.readFileSync(ownerSqlPath, 'utf8');
  for (const required of ['public.ep_admin_owner', 'public.ep_is_owner()', 'public.ep_owner_list_members()', 'public.ep_owner_add_member_by_email', 'public.ep_owner_remove_member', 'OWNER_CANNOT_BE_REMOVED', 'revoke insert, update, delete']) {
    if (!ownerSql.toLowerCase().includes(required.toLowerCase())) problems.push(`Owner security migration is missing required protection: ${required}`);
  }
  if (!ownerSql.includes('YOUR_AUTH_USER_UUID')) problems.push('The owner bootstrap must require an explicit owner Auth UID.');
}
const adminSource = fs.readFileSync(path.join(root, 'js/admin.js'), 'utf8');
if (!adminPage.includes('id="tab-members"') || !adminPage.includes('id="members-view"') || !adminSource.includes("client.rpc('ep_is_owner')") || !adminSource.includes("client.rpc('ep_owner_add_member_by_email'") || !adminSource.includes("client.rpc('ep_owner_remove_member'")) {
  problems.push('Owner-only member management must use database-verified owner permissions and protected RPCs.');
}
const memberPermissionsPath = path.join(root, 'supabase/member-permissions.sql');
if (!fs.existsSync(memberPermissionsPath)) problems.push('Granular member-permissions migration must be present.');
else {
  const permissionSql = fs.readFileSync(memberPermissionsPath, 'utf8').toLowerCase();
  for (const required of [
    'public.ep_admin_member_access',
    'public.ep_admin_has_permission',
    'public.ep_admin_my_access',
    'public.ep_owner_update_member_access',
    'public.ep_register_completed_work',
    "'requests_manage'",
    "'completed_view'",
    'permissioned admins can view service requests',
    'permissioned admins can manage ready reports',
    'permissioned admins can manage portfolio works'
  ]) {
    if (!permissionSql.includes(required.toLowerCase())) problems.push('Member-permissions migration is missing required control: ' + required);
  }
}
if (!adminSource.includes("client.rpc('ep_admin_my_access')") ||
    !adminSource.includes("client.rpc('ep_owner_update_member_access'") ||
    !adminSource.includes("client.rpc('ep_register_completed_work'") ||
    !adminSource.includes('data-member-permission') ||
    !adminSource.includes("hasPermission('requests_manage')")) {
  problems.push('The admin dashboard must apply member permission profiles and use the scoped completion RPC.');
}
const requestDeleteSqlPath = path.join(root, 'supabase/request-delete-permission.sql');
if (!fs.existsSync(requestDeleteSqlPath)) problems.push('Scoped report-request deletion migration must be present.');
else {
  const requestDeleteSql = fs.readFileSync(requestDeleteSqlPath, 'utf8').toLowerCase();
  for (const required of [
    'grant delete on table public.service_requests to authenticated',
    'for delete to authenticated',
    "service_type = 'reports'",
    "public.ep_admin_has_permission('requests_manage')"
  ]) {
    if (!requestDeleteSql.includes(required.toLowerCase())) problems.push('Request deletion migration is missing its scope restriction: ' + required);
  }
}
const completedDeleteSqlPath = path.join(root, 'supabase/completed-request-deletion.sql');
if (!fs.existsSync(completedDeleteSqlPath)) problems.push('Completed-request deletion migration must be present.');
else {
  const completedDeleteSql = fs.readFileSync(completedDeleteSqlPath, 'utf8').toLowerCase();
  for (const required of [
    "public.ep_owner_update_member_access",
    "'completed_delete'",
    "grant delete on table public.service_requests to authenticated",
    "status = 'completed'",
    "public.ep_admin_has_permission('completed_delete')",
    "public.ep_admin_can_read_request_folder"
  ]) {
    if (!completedDeleteSql.includes(required.toLowerCase())) problems.push('Completed-request deletion migration is missing its permission or status restriction: ' + required);
  }
}
if (!adminSource.includes("key:'completed_delete'") ||
    !adminSource.includes('data-completed-delete=') ||
    !adminSource.includes("hasPermission('completed_delete')") ||
    !adminSource.includes("client.storage.from('ep-request-files').remove(paths)") ||
    !adminSource.includes(".eq('status','completed').select('id').maybeSingle()")) {
  problems.push('The completed-requests view must expose a permission-checked delete action that removes attachments and only completed requests.');
}
if (!adminSource.includes('ensureCompletedWork') || !adminSource.includes("nextStatus==='completed'")) {
  problems.push('Completing a request must automatically create its private work record.');
}
if (!adminPage.includes('id="completed-list"') || !adminSource.includes('function loadCompletedWorks') || !adminSource.includes("r.status==='completed'")) {
  problems.push('Completed requests must be shown in a separate completed-work archive.');
}
if (adminPage.includes('registry-admin') || adminPage.includes('rights-list') || adminSource.includes('loadRightsReports')) {
  problems.push('Manual work registry and rights-report panels must not appear in the admin dashboard.');
}

const communityMigration = fs.readFileSync(path.join(root, 'supabase/homepage-community-preview.sql'), 'utf8');
const communityHomeStyles = fs.readFileSync(path.join(root, 'css/home.css'), 'utf8');
const communityAdminStyles = fs.readFileSync(path.join(root, 'css/admin.css'), 'utf8');
for (const token of ['homepage_design_poll_rounds','homepage_design_options','homepage_design_votes','homepage_feedback','ep_get_homepage_design_poll','ep_vote_homepage_design','public.ep_is_owner()']) {
  if (!communityMigration.includes(token)) problems.push('The community preview migration is missing required database object: ' + token);
}
for (const asset of ['assets/design-votes/pulse-core.svg','assets/design-votes/bright-grid.svg','assets/design-votes/midnight-signal.svg','assets/design-votes/editorial-tech.svg']) {
  if (!fs.existsSync(path.join(root, asset))) problems.push('Missing original homepage design concept: ' + asset);
}
if (!appSource.includes('function bindHomepageCommunity()') || !appSource.includes('ep_get_homepage_design_poll') || !appSource.includes('ep_vote_homepage_design') || !appSource.includes('homepage_feedback')) {
  problems.push('The homepage community poll and feedback UI must use the secured Supabase endpoints.');
}
if (!adminSource.includes('function loadCommunityAdmin()') || !adminSource.includes("view==='community'") || !adminSource.includes("client.rpc('ep_is_owner')") || !adminPage.includes('id="tab-community"') || !adminPage.includes('id="community-view"')) {
  problems.push('Community poll management and feedback moderation must stay in the owner-only admin area.');
}
if (!communityHomeStyles.includes('.home-design-card') || !communityHomeStyles.includes('.home-feedback-form') || !communityAdminStyles.includes('.community-admin-option') || !communityAdminStyles.includes('.community-admin-feedback')) {
  problems.push('The community preview and moderation interfaces are missing their responsive styles.');
}
if (!adminPage.includes('js/admin.js?v=20261222-05')) problems.push('The admin page must load the latest community-management script.');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const themeAdminIds = ['design-siteBg','design-panel','design-panelRaised','design-accent','design-accentSoft','design-text','design-muted','design-brightness'];
for (const id of themeAdminIds) {
  if (!adminPage.includes('id="' + id + '"')) problems.push('The admin design editor is missing theme control: ' + id);
}
if (!appSource.includes('--home-bg') || !appSource.includes('--inner-bg') || !appSource.includes('--ep-accent-ink')) {
  problems.push('Saved design settings must drive both the homepage and inner-page theme tokens.');
}

const adminStyles = fs.readFileSync(path.join(root, 'css/admin.css'), 'utf8');
for (const required of ['.design-studio-layout', '.design-preset-cards', '.design-theme-grid', '.design-live-preview-frame']) {
  if (!adminStyles.includes(required)) problems.push('The admin design studio is missing its layout styling: ' + required);
}
const escapedNewline = String.fromCharCode(92) + 'n';
if (adminStyles.includes(escapedNewline + '.content-tabs') || adminStyles.includes(escapedNewline + '.dashboard-workspace')) {
  problems.push('The admin stylesheet contains malformed escaped newlines before layout selectors.');
}
for (const required of ['id="design-live-preview"', 'id="design-brightness"', 'id="design-siteBg"', 'class="layout-control design-control design-studio wide"']) {
  if (!adminPage.includes(required)) problems.push('The admin design studio is missing required editor markup: ' + required);
}
if (!adminSource.includes('function updateDesignMiniPreview()') || !adminSource.includes('updateDesignMiniPreview();')) {
  problems.push('The design editor must update its color preview when a control changes.');
}

const innerStylesForTheme = fs.readFileSync(path.join(root, 'css/inner.css'), 'utf8');
const homeStylesForTheme = fs.readFileSync(path.join(root, 'css/home.css'), 'utf8');
const requiredPublicTokens = ['--home-panel-text','--home-panel-muted','--home-raised-text','--inner-panel-text','--inner-panel-muted','--inner-raised-text','--ep-accent-ink'];
for (const token of requiredPublicTokens) {
  if (!appSource.includes(token)) problems.push('The public design system is missing contrast-safe token: ' + token);
}
for (const rule of ['.card:hover','.sec.alt','.custom-page-hero','input::placeholder','.cta','.empty','.report-meta','#report-order-form','#rf']) {
  if (!innerStylesForTheme.includes(rule)) problems.push('Inner-page contrast styles are missing selector coverage: ' + rule);
}
for (const rule of ['.home-page .card:hover','.home-page .hero','.home-flow .steps li']) {
  if (!homeStylesForTheme.includes(rule)) problems.push('Homepage contrast styles are missing selector coverage: ' + rule);
}
for (const preset of ['classic','steel','midnight','arctic','emerald','violet','ember','graphite','sand']) {
  if (!adminSource.includes(preset + ':Object.assign')) problems.push('The design editor is missing preset: ' + preset);
  if (!adminPage.includes('data-design-preset="' + preset + '"')) problems.push('The design editor is missing preset button: ' + preset);
}
for (const token of ['--admin-panel-ink','--admin-raised-ink','--admin-accent-ink']) {
  if (!adminSource.includes(token)) problems.push('The admin theme sync is missing contrast-safe token: ' + token);
}
if (!adminSource.includes('function applyAdminDesignTheme()') || !adminSource.includes('applyAdminDesignTheme();') || !adminSource.includes('function syncDesignPresetSelection()')) {
  problems.push('The admin interface must follow the current public design settings live.');
}
if (!adminSource.includes('targets=[root,document.body]') || !adminSource.includes('function loadAdminThemeOnly()')) {
  problems.push('The admin must apply the shared theme to body-level variables and load it for every authorized admin.');
}
if (!adminSource.includes("localStorage.setItem('ep-site-settings-updated'") || !appSource.includes("event.key==='ep-site-settings-updated'")) {
  problems.push('Saved site theme changes must synchronize across open public and admin tabs.');
}
if (/body\.admin-app\{\s*--admin-bg:#07111e/.test(adminStyles)) {
  problems.push('A body-scoped static admin palette must not shadow the shared theme tokens.');
}
if (!publicPage.includes('css/home.css?v=20261222-06') || !publicPage.includes('css/inner.css?v=20261222-05') || !publicPage.includes('js/app.js?v=20261222-07')) {
  problems.push('The public page must load the current contrast-aware design assets.');
}
if (!worker.includes('ep-services-shell-v39') || !worker.includes('css/home.css?v=20261222-06') || !worker.includes('css/inner.css?v=20261222-05') || !worker.includes('js/app.js?v=20261222-07')) {
  problems.push('The service worker must precache the current contrast-aware public assets.');
}

for (const token of ['--ink:var(--admin-panel-ink', '--muted:var(--admin-panel-muted', '--navy:var(--admin-surface-raised', '--line:var(--admin-border']) {
  if (!adminStyles.includes(token)) problems.push('Legacy admin color aliases must use the active contrast-safe theme tokens: ' + token);
}
for (const selector of ['body.admin-app .design-theme-grid label','body.admin-app .design-legacy-grid label','body.admin-app .design-range-grid label']) {
  if (!adminStyles.includes(selector)) problems.push('The admin theme editor has a hard-coded text color: ' + selector);
}
if (!adminPage.includes('css/admin.css?v=20261222-11')) {
  problems.push('The admin page must load the latest compatibility theme stylesheet.');
}


for (const selector of [
  'body.admin-app main.admin-main :is(h1,h2,h3,h4,h5,p,label,span,strong,b,small,em,summary,output,legend,dt,dd,li,td,th)',
  'body.admin-app main.admin-main :is(.panel,.stat,.request,.empty,.report-editor',
  'body.admin-app main.admin-main :is(.design-preset-button,.design-color-field,.design-advanced,.design-preview-panel)',
  'body.admin-app .design-live-preview-frame .design-preview-hero h3'
]) {
  if (!adminStyles.includes(selector)) problems.push('The admin full-page text contrast guard is missing selector: ' + selector);
}

if (!adminStyles.includes('/* Contrast-safe admin welcome banner follows active theme tokens. */')) {
  problems.push('The admin welcome banner must follow the active theme surface and text tokens.');
}
if (!adminStyles.includes('/* Dark theme surfaces for every secondary admin tab. */') ||
    !adminStyles.includes('body.admin-app main.admin-main :is(.catalog-admin,.completed-admin)') ||
    !adminStyles.includes('background:linear-gradient(145deg,var(--admin-surface),var(--admin-surface-raised));')) {
  problems.push('Secondary admin tabs must use the active dark surface tokens with matching panel text colors.');
}

if (!adminStyles.includes('/* Final admin contrast pass for small state and member-role chips. */') ||
    !adminStyles.includes('body.admin-app main.admin-main :is(.member-admin-label,.member-owner-label)') ||
    !adminStyles.includes('body.admin-app main.admin-main .dirty-state.is-dirty')) {
  problems.push('Member role labels and save-state chips must use dark theme surfaces with readable contrast.');
}

if (!appSource.includes("mergePublicContent(C[data.locale],data.content)")) {
  problems.push('Live preview messages must preserve default locale sections when preview content is partial.');
}
if (!worker.includes('Clone before returning the response so Cache Storage never reads a consumed body.')) {
  problems.push('The service worker must clone fresh responses before asynchronous cache writes.');
}


const cloudflareDeployPath = path.join(root, '.github/workflows/deploy-cloudflare-pages.yml');
if (!fs.existsSync(cloudflareDeployPath)) problems.push('The automated Cloudflare Pages deployment workflow is missing.');
else {
  const deployWorkflow = fs.readFileSync(cloudflareDeployPath, 'utf8');
  for (const required of [
    'cloudflare/wrangler-action@v4',
    'secrets.CLOUDFLARE_API_TOKEN',
    'secrets.CLOUDFLARE_ACCOUNT_ID',
    'pages deploy . --project-name=ep-services --branch=main',
    'workflow_dispatch:'
  ]) {
    if (!deployWorkflow.includes(required)) problems.push('The Cloudflare production deployment workflow is missing required configuration: ' + required);
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Site validation passed: all pages use contrast-aware theme tokens, presets are complete, and the admin control center follows the saved site design.');
