// One registry (.weeping-angel/mcp.json) rendered into both platforms' formats.
import path from 'node:path';
import { ROOT, readJson, readText, writeJson, writeText, UserError } from './util.mjs';

export const registry = (root = ROOT) => readJson(path.join(root, '.weeping-angel', 'mcp.json'), {});

export function claudeEntry(s) {
  if (s.url) return { type: 'http', url: s.url, ...(s.bearerEnv ? { headers: { Authorization: `Bearer \${${s.bearerEnv}}` } } : {}) };
  return { command: s.command, args: s.args, ...(s.env ? { env: Object.fromEntries(s.env.map((v) => [v, `\${${v}}`])) } : {}) };
}

export function codexTable(name, s) {
  const q = JSON.stringify; // TOML basic strings accept JSON string escapes
  const lines = [`[mcp_servers.${name}]`];
  if (s.url) { lines.push(`url = ${q(s.url)}`); if (s.bearerEnv) lines.push(`bearer_token_env_var = ${q(s.bearerEnv)}`); } else {
    lines.push(`command = ${q(s.command)}`, `args = [${s.args.map(q).join(', ')}]`);
    if (s.env) lines.push(`env_vars = [${s.env.map(q).join(', ')}]`);
    lines.push('startup_timeout_sec = 60');
  }
  return lines.join('\n');
}

const tableRe = (name) => new RegExp(`^\\[mcp_servers\\.(?:"${name}"|${name})\\][^\\n]*\\n(?:(?!\\[)[^\\n]*(?:\\n|$))*`, 'm');
export const hasCodexServer = (toml, name) => tableRe(name).test(toml);

export function mcpCommand([sub = 'list', name]) {
  const all = registry();
  const cFile = path.join(ROOT, '.mcp.json'); const xFile = path.join(ROOT, '.codex', 'config.toml');
  const claude = readJson(cFile, { mcpServers: {} }); claude.mcpServers ??= {};
  const toml = readText(xFile, '');
  if (sub === 'list') {
    for (const [n, s] of Object.entries(all)) {
      const on = [claude.mcpServers[n] && 'Claude Code', hasCodexServer(toml, n) && 'Codex'].filter(Boolean);
      const env = [s.bearerEnv, ...(s.env || [])].filter(Boolean);
      console.log(`${on.length ? 'on ' : 'off'}  ${n.padEnd(11)} ${s.purpose}${env.length ? `\n     needs ${env.map((v) => `${v} (${process.env[v] ? 'set' : 'not set'})`).join(', ')}` : ''}`);
    }
    return 0;
  }
  if (!['enable', 'disable'].includes(sub) || !all[name]) throw new UserError(`Usage: wa mcp list | enable <name> | disable <name>\nServers: ${Object.keys(all).join(', ')}`);
  if (sub === 'enable') {
    claude.mcpServers[name] ??= claudeEntry(all[name]);
    if (!hasCodexServer(toml, name)) writeText(xFile, `${toml.trimEnd()}\n\n${codexTable(name, all[name])}\n`);
  } else {
    delete claude.mcpServers[name];
    if (toml) writeText(xFile, toml.replace(tableRe(name), '').replace(/\n{3,}/g, '\n\n'));
  }
  writeJson(cFile, claude);
  console.log(`${name} ${sub}d for Claude Code and Codex. Restart the session to apply.`);
  return 0;
}
