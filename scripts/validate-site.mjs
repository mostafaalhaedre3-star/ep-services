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
if (!robots.includes('Disallow: /admin.html') || !robots.includes('Sitemap: https://mostafaalhaedre3-star.github.io/ep-services/sitemap.xml')) {
  problems.push('Crawler rules must exclude the admin page and point to the public sitemap.');
}
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
if (!sitemap.includes('<urlset') || !sitemap.includes('https://mostafaalhaedre3-star.github.io/ep-services/')) {
  problems.push('The public sitemap is missing its site URL.');
}
const adminPage = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
if (!/name=[\\"']robots[\\"'][^>]*noindex/i.test(adminPage)) problems.push('The admin page must be marked noindex.');

const publicPage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
if (!publicPage.includes('class="skip-link"') || !publicPage.includes('href="#app"')) problems.push('The public page must provide a keyboard skip link to main content.');
const styles = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
if (!styles.includes('prefers-reduced-motion:reduce')) problems.push('The public stylesheet must respect reduced-motion preferences.');

const appSource = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const reportOrder = appSource.slice(appSource.indexOf('function bindReports'), appSource.indexOf('/* ---- router, chrome ---- */'));
if (!reportOrder.includes('var submitting = false') || !reportOrder.includes('catch (err)') || !reportOrder.includes('Number pending')) {
  problems.push('Ready-report orders must prevent duplicate submits and handle network failures without exposing internal UUIDs.');
}
if (/reqNo==null\?[^:]*requestId/.test(reportOrder)) problems.push('Ready-report WhatsApp messages must not expose internal request UUIDs as customer-facing numbers.');

const publicConfig = fs.readFileSync(path.join(root, 'js/admin-config.js'), 'utf8');
if (/sb_secret_|service_role\s*:/i.test(publicConfig)) {
  problems.push('A server-only Supabase credential appears in the browser config.');
}


const registrySql = fs.readFileSync(path.join(root, 'supabase/work-registry.sql'), 'utf8');
for (const table of ['work_registry','work_registry_versions','work_registry_events','work_registry_consents','rights_reports']) {
  if (!registrySql.includes(`create table if not exists public.${table}`)) problems.push(`Missing registry table: ${table}`);
}
if (!registrySql.includes('revoke all on public.work_registry') || /create policy[^;]+to anon/i.test(registrySql)) {
  problems.push('Work registry tables must remain private with no anonymous policies.');
}
const adminSource = fs.readFileSync(path.join(root, 'js/admin.js'), 'utf8');
for (const feature of ['work_registry_versions','work_registry_consents','ep-registry-files','SHA-256','consent_revoked','appendRegistryEvent','registryActor']) {
  if (!adminSource.includes(feature)) problems.push(`Missing registry admin feature: ${feature}`);
}
if (!adminPage.includes('id="work-form"') || !adminPage.includes('id="version-form"') || !adminPage.includes('id="consent-form"')) {
  problems.push('Admin dashboard must include the private work registry, version, and consent forms.');
}
if (!adminPage.includes('id="rights-list"') || !adminSource.includes('loadRightsReports') || !adminSource.includes("from('rights_reports')")) {
  problems.push('Admin dashboard must include private rights-report moderation.');
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log('Site validation passed: local assets, PWA manifest/icon, service-worker boundaries, and public Supabase configuration are valid.');
