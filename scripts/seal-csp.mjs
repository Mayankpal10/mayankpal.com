#!/usr/bin/env node
// Recomputes the Content-Security-Policy of a self-contained page.
// The policy lists the fingerprint (hash) of each inline script and style, so the browser
// runs exactly the code in the file and nothing that gets injected later.
//
//   node scripts/seal-csp.mjs <file.html>           rewrite the policy in place
//   node scripts/seal-csp.mjs --check <file.html>   exit 1 if the policy no longer matches
//
// Run it after every edit to the page. A stale policy makes the browser block the script.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const check = args.includes('--check');
const file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('usage: seal-csp.mjs [--check] <file.html>'); process.exit(2); }

const html = readFileSync(file, 'utf8');
const hash = text => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const blocks = tag => [...html.matchAll(new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'g'))];

// Data blocks such as JSON-LD are never run, so they need no entry.
const scripts = blocks('script')
  .filter(m => !/\bsrc\s*=/.test(m[1] || '') && !/type\s*=\s*["']?application\/(ld\+)?json/.test(m[1] || ''))
  .map(m => hash(m[2]));
const styles = blocks('style').map(m => hash(m[2]));

const policy = [
  "default-src 'none'",
  `script-src ${scripts.join(' ') || "'none'"}`,
  `style-src ${styles.join(' ') || "'none'"}`,
  "img-src 'self'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');

const tag = /<meta http-equiv="Content-Security-Policy" content="[^"]*">/;
if (!tag.test(html)) { console.error(`${file}: no Content-Security-Policy meta tag found`); process.exit(1); }
const sealed = html.replace(tag, `<meta http-equiv="Content-Security-Policy" content="${policy}">`);

if (check) {
  if (sealed !== html) { console.error(`${file}: the security policy is stale. Run: node scripts/seal-csp.mjs ${file}`); process.exit(1); }
  console.log(`${file}: security policy matches (${scripts.length} script, ${styles.length} style).`);
} else {
  writeFileSync(file, sealed);
  console.log(`${file}: security policy sealed (${scripts.length} script, ${styles.length} style).`);
}
