#!/usr/bin/env node
// Weeping Angel command line. Humans, agents and hooks all use this entry point.
const HELP = `Weeping Angel: think faster, build smarter, ship before time runs out.

  wa status                     where are we: time, tasks, blockers, last check
  wa clock [start --hours 48]   schedule, time left, suggested feature cuts
  wa task list|next|add|claim|done|set|lint
  wa check [secrets lint typecheck test build]
  wa handoff                    refresh intel/HANDOFF.md
  wa worktree add|remove|list   isolated checkout per parallel task
  wa secrets [--staged]         scan for leaked credentials
  wa mcp list|enable|disable    manage MCP servers for both platforms
  wa intel                      create missing intel/ files
  wa doctor [--json]            diagnose the installation

Run as: node .weeping-angel/wa.mjs <command>`;

const commands = {
  status: async () => { console.log((await import('./lib/status.mjs')).statusLines().join('\n')); return 0; },
  clock: async (a) => (await import('./lib/clock.mjs')).clockCommand(a),
  task: async (a) => (await import('./lib/tasks.mjs')).taskCommand(a),
  check: async (a) => (await import('./lib/check.mjs')).checkCommand(a),
  'pre-commit': async () => (await import('./lib/check.mjs')).preCommitCommand(),
  handoff: async () => (await import('./lib/status.mjs')).handoffCommand(),
  worktree: async (a) => (await import('./lib/worktree.mjs')).worktreeCommand(a),
  secrets: async (a) => (await import('./lib/secrets.mjs')).secretsCommand(a),
  mcp: async (a) => (await import('./lib/mcp.mjs')).mcpCommand(a),
  intel: async () => (await import('./lib/status.mjs')).intelCommand(),
  hook: async (a) => (await import('./lib/hooks.mjs')).hookCommand(a),
  doctor: async (a) => (await import('./lib/doctor.mjs')).doctorCommand(a),
};

// Codex loads this file through `node -e`, where argv has no script slot.
const argv = process.argv.slice(/wa\.mjs$/.test(process.argv[1] || '') ? 2 : 1);
const [name, ...rest] = argv;
if (!name || ['help', '--help', '-h'].includes(name)) console.log(HELP);
else if (!commands[name]) { console.error(`Unknown command: ${name}\n\n${HELP}`); process.exitCode = 2; } else {
  try { process.exitCode = await commands[name](rest); } catch (e) {
    console.error(e.constructor.name === 'UserError' ? e.message : e.stack);
    process.exitCode = 1;
  }
}
