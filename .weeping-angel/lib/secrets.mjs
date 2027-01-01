// A small, fast secret scanner. It catches the keys people leak at hackathons;
// it is a seat belt, not a replacement for gitleaks or provider-side scanning.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, git, parseArgs } from './util.mjs';

const RULES = [
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['OpenAI key', /\bsk-(?!ant-)(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Stripe live key', /\b[sr]k_live_[A-Za-z0-9]{20,}/],
  ['Supabase secret', /\bsb_secret_[A-Za-z0-9_-]{20,}/],
  ['Private key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['Database URL with password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:@/'"]+:(?!\$|<|\{|password\b|postgres\b|example\b|secret\b|pass\b|x{3,})[^\s@'"]{6,}@(?!localhost|127\.0\.0\.1|db[:/]|postgres[:/])/i],
];
const GENERIC = /(?:api[_-]?key|secret|token|passw(?:or)?d|client[_-]?secret)["']?\s*[:=]\s*["']([^"'\s]{20,})["']/i;
const PLACEHOLDER = /your|example|placeholder|changeme|dummy|sample|test|xxx|\.\.\.|<|\$\{|process\.env|os\.environ/i;

const entropy = (s) => {
  const n = {}; for (const c of s) n[c] = (n[c] || 0) + 1;
  return -Object.values(n).reduce((h, k) => h + (k / s.length) * Math.log2(k / s.length), 0);
};

export function scanText(text) {
  const hits = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (line.length > 5000 || line.includes('wa:allow-secret')) return;
    const rule = RULES.find(([, re]) => re.test(line));
    if (rule) { hits.push({ line: i + 1, rule: rule[0] }); return; }
    const g = GENERIC.exec(line);
    if (g && !PLACEHOLDER.test(g[1]) && /\d/.test(g[1]) && entropy(g[1]) > 3.5) hits.push({ line: i + 1, rule: 'High-entropy credential' });
  });
  return hits;
}

/** .env, .env.local, .env.production ... but not the example files meant for Git. */
export const isEnvFile = (f) => /^\.env(\..+)?$/.test(path.basename(f)) && !/\.(example|sample|template)$/.test(f);

const isText = (buf) => buf.length < 1024 * 1024 && !buf.subarray(0, 8000).includes(0);

/** Never prints the matched value: output may end up in a transcript. */
export function scanRepo({ staged = false, cwd = ROOT } = {}) {
  const top = git(['rev-parse', '--show-toplevel'], cwd);
  const base = top.ok ? top.out : cwd;
  const list = git(staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'] : ['ls-files', '-co', '--exclude-standard', '-z'], base);
  if (!list.ok) throw new Error(`git could not list files: ${list.err}`);
  const files = list.out.split('\0').filter(Boolean);
  const findings = [];
  for (const f of files) {
    if (isEnvFile(f)) { findings.push({ file: f, line: 0, rule: 'Environment file is not ignored by Git' }); continue; }
    let text;
    if (staged) text = git(['show', `:${f}`], base).out;
    else {
      try { const buf = fs.readFileSync(path.join(base, f)); if (!isText(buf)) continue; text = buf.toString('utf8'); } catch { continue; }
    }
    if (text.slice(0, 8000).includes('\0')) continue;
    for (const h of scanText(text)) findings.push({ file: f, ...h });
  }
  return { files: files.length, findings };
}

export function secretsCommand(argv) {
  const { flags } = parseArgs(argv, ['staged']);
  const { files, findings } = scanRepo({ staged: Boolean(flags.staged), cwd: process.cwd() });
  if (!findings.length) { console.log(`secrets: clean (${files} ${flags.staged ? 'staged ' : ''}files scanned)`); return 0; }
  console.error(findings.map((f) => `x ${f.file}${f.line ? `:${f.line}` : ''}  ${f.rule}`).join('\n'));
  console.error('\nMove the value to .env and rotate it if it was ever pushed. For a false positive, add "wa:allow-secret" on that line.');
  return 1;
}
