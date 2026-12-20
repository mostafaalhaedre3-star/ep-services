import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlFiles = ['index.html', 'admin.html'];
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

const publicConfig = fs.readFileSync(path.join(root, 'js/admin-config.js'), 'utf8');
if (/sb_secret_|service_role\s*:/i.test(publicConfig)) {
  problems.push('A server-only Supabase credential appears in the browser config.');
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log('Site validation passed: local page assets exist and browser config contains no server-only Supabase key.');
