// One worktree per parallel task. Used on Codex and by humans; Claude Code
// subagents can use isolation: worktree instead.
import fs from 'node:fs';
import path from 'node:path';
import { git, mainRoot, parseArgs, UserError } from './util.mjs';

export function worktreeCommand(argv) {
  const { pos: [sub = 'list', id] } = parseArgs(argv);
  const root = mainRoot();
  if (sub === 'list') { console.log(git(['worktree', 'list'], root).out); return 0; }
  if (!/^[A-Za-z0-9][\w-]*$/.test(id || '')) throw new UserError('Usage: wa worktree add T3 | remove T3 | list');
  const dir = path.join(root, '.worktrees', id); const branch = `wa/${id}`;
  if (sub === 'add') {
    if (!git(['rev-parse', 'HEAD'], root).ok) throw new UserError('Commit once before creating a worktree.');
    if (!git(['check-ignore', '-q', '.worktrees/x'], root).ok) throw new UserError('.worktrees/ is not ignored by Git. Add it to .gitignore first.');
    const exists = git(['rev-parse', '--verify', '-q', `refs/heads/${branch}`], root).ok;
    const r = git(['worktree', 'add', dir, ...(exists ? [branch] : ['-b', branch])], root);
    if (!r.ok) throw new UserError(r.err);
    if (git(['status', '--porcelain'], root).out) console.log('Note: uncommitted changes in the main checkout are not in this worktree.');
    console.log(`Worktree ready: ${dir} (branch ${branch})\nInstall dependencies there, then commit on that branch. .env files are not copied.`);
    return 0;
  }
  if (sub === 'remove') {
    if (!fs.existsSync(dir)) throw new UserError(`No worktree at ${dir}`);
    const r = git(['worktree', 'remove', dir], root); // refuses when there is uncommitted work
    if (!r.ok) throw new UserError(r.err);
    const d = git(['branch', '-d', branch], root); // refuses when unmerged
    console.log(`Removed ${dir}. ${d.ok ? `Deleted merged branch ${branch}.` : `Kept ${branch}: it has commits that are not merged.`}`);
    return 0;
  }
  throw new UserError('Usage: wa worktree add T3 | remove T3 | list');
}
