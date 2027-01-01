// Diagnoses an installation. Works in the framework repo and in any project it was installed into.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exec } from 'node:child_process';
import { ROOT, git, readJson, readText, loadConfig } from './util.mjs';
import { loadTasks, lint } from './tasks.mjs';
import { scanRepo } from './secrets.mjs';
import { registry } from './mcp.mjs';

// A shell is needed on Windows, where CLIs are often .cmd shims. The names are fixed below.
const version = (cmd) => new Promise((done) => { exec(`${cmd} --version`, { timeout: 15000, windowsHide: true }, (err, out) => done(err ? null : out.trim().split(/\r?\n/)[0])); });
const atLeast = (v, min) => { const a = (v?.match(/\d+(\.\d+)+/)?.[0] || '0').split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < b.length; i++) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };

export function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  if (!m) return null;
  const out = {}; let key;
  for (const l of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(l);
    if (kv) { key = kv[1]; out[key] = kv[2].replace(/^(["'])([\s\S]*)\1$/, '$2'); } else if (key && /^\s+\S/.test(l)) out[key] = `${out[key]} ${l.trim()}`.trim();
  }
  return out;
}

export async function diagnose() {
  const r = []; const add = (level, name, detail, fix) => r.push({ level, name, detail, fix });
  const at = (...p) => path.join(ROOT, ...p); const has = (...p) => fs.existsSync(at(...p));
  const dirs = (p) => (has(p) ? fs.readdirSync(at(p), { withFileTypes: true }).filter((d) => !d.isFile()).map((d) => d.name) : []);
  const manual = readJson(at('.weeping-angel', 'install.json'))?.mode === 'manual';

  // Tools
  const node = process.versions.node;
  add(atLeast(node, '18.0') ? 'ok' : 'fail', 'Node.js', `v${node}`, 'Install Node 18 or newer');
  const [gv, claude, codex, py] = await Promise.all(['git', 'claude', 'codex', process.platform === 'win32' ? 'python' : 'python3'].map(version));
  add(gv ? (atLeast(gv, '2.31') ? 'ok' : 'warn') : 'fail', 'Git', gv || 'not found', 'Install Git 2.31 or newer (worktree path support)');
  if (!manual) {
    add(claude ? 'ok' : 'info', 'Claude Code', claude || 'not on PATH');
    add(codex ? 'ok' : 'info', 'Codex CLI', codex || 'not on PATH (the IDE extension and desktop app carry their own copy)');
    if (!claude && !codex) add('warn', 'Agent CLI', 'neither Claude Code nor Codex is on PATH', 'Install one, or use its IDE extension or desktop app');
    add(py ? 'ok' : 'info', 'Python', py || 'not found: only the ui-ux-pro-max search script needs it');
  }

  // Repository
  const top = git(['rev-parse', '--show-toplevel']);
  const real = (p) => { const x = fs.realpathSync.native(p); return process.platform === 'win32' ? x.toLowerCase() : x; };
  if (!top.ok) add('warn', 'Git repository', 'this folder is not in a Git repository', 'Run: git init (worktrees, hooks and Codex project discovery need it)');
  else if (real(top.out) !== real(ROOT)) add('fail', 'Git repository', `Git root is ${top.out}, not this folder: agents would treat that whole folder as the project`, 'Run "git init" in this folder');
  else add('ok', 'Git repository', `${git(['branch', '--show-current']).out || 'detached'}${git(['rev-parse', 'HEAD']).ok ? '' : ', no commits yet (worktrees need one)'}`);
  if (/[\\/](OneDrive|Dropbox|iCloud|Google Drive)[^\\/]*[\\/]/i.test(ROOT)) add('warn', 'Folder location', 'inside a cloud-synced folder: installs are slow and files can lock mid-build', 'Work from a plain local folder such as C:\\dev or ~/dev');
  const hook = git(['rev-parse', '--path-format=absolute', '--git-path', 'hooks/pre-commit']);
  const hookText = hook.ok ? readText(hook.out, '') : '';
  add(hookText.includes('.weeping-angel') ? 'ok' : 'warn', 'Pre-commit secret scan', hookText ? (hookText.includes('.weeping-angel') ? 'installed' : 'another pre-commit hook is in place') : 'not installed', hookText ? 'Add to your hook: node .weeping-angel/wa.mjs pre-commit' : 'Run setup again');

  // Skills and agents
  if (!manual) {
    const a = dirs('.agents/skills'); const c = dirs('.claude/skills');
    const bad = [];
    for (const [base, names] of [['.agents/skills', a], ['.claude/skills', c]]) {
      for (const n of names) {
        let link; try { link = fs.readlinkSync(at(base, n)); } catch { /* a real folder */ }
        if (link && path.isAbsolute(link)) bad.push(`${base}/${n} is an absolute link and will break on another computer`);
        const fm = frontmatter(readText(at(base, n, 'SKILL.md')));
        if (!fm) bad.push(`${base}/${n} has no readable SKILL.md`);
        else if (!fm.name || !fm.description) bad.push(`${base}/${n} needs name and description`);
        else if (fm.name !== n) bad.push(`${base}/${n} is named "${fm.name}"`);
      }
    }
    for (const n of a.filter((x) => c.includes(x) && readText(at('.agents/skills', x, 'SKILL.md'))?.replace(/\r/g, '') !== readText(at('.claude/skills', x, 'SKILL.md'))?.replace(/\r/g, ''))) bad.push(`${n} differs between .agents and .claude`);
    add(bad.length ? 'fail' : 'ok', 'Skills', bad.length ? bad.join('; ') : `${a.length} for Codex, ${c.length} for Claude Code`, 'Run setup again');
    const ca = has('.claude/agents') ? fs.readdirSync(at('.claude/agents')).filter((f) => f.startsWith('wa-')).length : 0;
    const xa = has('.codex/agents') ? fs.readdirSync(at('.codex/agents')).filter((f) => f.startsWith('wa-')).length : 0;
    add(ca && ca === xa ? 'ok' : 'fail', 'Agents', `${ca} for Claude Code, ${xa} for Codex`, 'Run setup again');
    add(readText(at('AGENTS.md'), '').includes('weeping-angel:start') ? 'ok' : 'fail', 'Codex instructions', 'AGENTS.md', 'Run setup again');
    add(/@(AGENTS\.md|\.weeping-angel\/INSTRUCTIONS\.md)/.test(readText(at('CLAUDE.md'), '')) ? 'ok' : 'fail', 'Claude instructions', 'CLAUDE.md', 'Run setup again');
    const installed = has('.weeping-angel/install.json');
    for (const f of ['.claude/settings.json', '.codex/hooks.json', '.mcp.json']) {
      if (!installed && !has(f)) { add('info', f, 'not active here: setup creates it inside a project'); continue; }
      try { add(readJson(at(f)) ? 'ok' : 'warn', f, has(f) ? 'valid JSON' : 'missing', 'Run setup again'); } catch (e) { add('fail', f, `invalid JSON: ${e.message}`, `Fix ${f} by hand`); }
    }
    const on = readJson(at('.mcp.json'), {}) || {};
    for (const [n, s] of Object.entries(registry())) for (const v of [s.bearerEnv, ...(s.env || [])].filter(Boolean)) if (on.mcpServers?.[n] && !process.env[v]) add('warn', `MCP ${n}`, `${v} is not set`, `Export ${v} before starting the agent`);
  }

  // Project state
  try {
    loadConfig();
    const tasks = loadTasks();
    if (tasks === null) add('info', 'intel/', 'not created yet (normal inside the framework repo)');
    else { const p = lint(tasks); add(p.length ? 'warn' : 'ok', 'intel/TASKS.md', p.length ? p.join('; ') : `${tasks.length} task(s), graph OK`, 'Fix the rows listed above'); }
  } catch (e) { add('fail', 'Project state', e.message, 'Fix the file named above'); }
  if (top.ok) { const { files, findings } = scanRepo(); add(findings.length ? 'fail' : 'ok', 'Secrets', findings.length ? findings.slice(0, 5).map((f) => `${f.file}:${f.line} ${f.rule}`).join('; ') : `clean, ${files} files scanned`, 'Move values to .env, then rotate them'); }
  return r;
}

export async function doctorCommand(argv) {
  const r = await diagnose();
  if (argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    const mark = { ok: ' ok ', info: 'info', warn: 'WARN', fail: 'FAIL' };
    console.log(`Weeping Angel doctor: ${ROOT}\n${os.type()} ${os.release()} ${os.arch()}\n`);
    for (const x of r) console.log(`[${mark[x.level]}] ${x.name.padEnd(23)} ${x.detail}${['warn', 'fail'].includes(x.level) && x.fix ? `\n       fix: ${x.fix}` : ''}`);
    const n = (l) => r.filter((x) => x.level === l).length;
    console.log(`\n${n('fail') ? `${n('fail')} problem(s) to fix` : 'Ready'}${n('warn') ? `, ${n('warn')} warning(s)` : ''}.`);
  }
  return r.some((x) => x.level === 'fail') ? 1 : 0;
}
