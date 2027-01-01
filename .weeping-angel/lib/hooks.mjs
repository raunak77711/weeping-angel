// Hook entry points shared by Claude Code and Codex. Rules for this file:
// fast, no network, no model calls, never force a turn to continue, and a bug
// here must never block the user's work.
import fs from 'node:fs';
import path from 'node:path';
import { git, intelDir, loadConfig, readJson, stateDir, writeJson, writeText } from './util.mjs';
import { isEnvFile, scanText } from './secrets.mjs';
import { snapshot, statusLines } from './status.mjs';

const readStdin = () => { try { return JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { return {}; } };
const emit = (o) => process.stdout.write(JSON.stringify(o));

/** Text being written, minus anything that is going into an ignored .env file. */
export function writtenText(input = {}) {
  if (input.file_path && isEnvFile(input.file_path)) return '';
  if (typeof input.command === 'string') { // Codex apply_patch
    return input.command.split(/^(?=\*\*\* (?:Add|Update|Delete) File: )/m)
      .filter((s) => !isEnvFile((/^\*\*\* \w+ File: (.+)$/m.exec(s)?.[1] || '').trim()))
      .join('').split('\n').filter((l) => !l.startsWith('-')).join('\n');
  }
  return [input.content, input.new_string, ...(Array.isArray(input.edits) ? input.edits.map((e) => e.new_string) : [])].filter((s) => typeof s === 'string').join('\n');
}

const handlers = {
  'session-start'(ev, cfg) {
    if (!cfg.hooks.sessionStart || !fs.existsSync(intelDir())) return;
    const lines = ['[Weeping Angel] Project state, generated from intel/:', ...statusLines()];
    if (['compact', 'resume'].includes(ev.source)) lines.push('Context was restored: re-read intel/HANDOFF.md and your task row before continuing.');
    emit({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: lines.join('\n').slice(0, 2400) } });
  },
  'pre-write'(ev, cfg) {
    if (!cfg.hooks.secretGuard) return;
    const hits = scanText(writtenText(ev.tool_input));
    if (hits.length) emit({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `Weeping Angel: this edit contains what looks like a real credential (${[...new Set(hits.map((h) => h.rule))].join(', ')}). Put the value in .env, read it from the environment, and add only the variable name to .env.example.` } });
  },
  'pre-compact'(ev, cfg) {
    if (cfg.hooks.compactSnapshot && fs.existsSync(intelDir())) writeText(path.join(stateDir(), 'snapshot.md'), `${snapshot()}\n`);
  },
  // A reminder for the human only. It never blocks the stop, so it cannot loop.
  stop(ev, cfg) {
    const every = cfg.hooks.progressNudgeMinutes;
    if (!every || ev.stop_hook_active || !fs.existsSync(path.join(intelDir(), 'clock.json'))) return;
    const file = path.join(stateDir(), 'nudge.json');
    const now = Date.now();
    const age = (t) => (now - t) / 60000;
    if (age(readJson(file, { at: 0 }).at) < every) return;
    let touched = 0;
    try { touched = fs.statSync(path.join(intelDir(), 'PROGRESS.md')).mtimeMs; } catch { /* never written */ }
    if (age(touched) < every || !git(['status', '--porcelain']).out) return;
    writeJson(file, { at: now });
    emit({ systemMessage: `Weeping Angel: uncommitted work and no PROGRESS.md entry for over ${every} min. Commit, then run: node .weeping-angel/wa.mjs handoff` });
  },
};

export function hookCommand([name]) {
  if (process.env.WA_HOOKS === 'off') return 0;
  try { handlers[name]?.(readStdin(), loadConfig()); } catch (e) { process.stderr.write(`weeping-angel hook ${name}: ${e.message}\n`); }
  return 0;
}
