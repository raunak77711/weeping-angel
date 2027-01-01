// Shared by sync, setup and the tests.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const FRAMEWORK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MARK = { md: ['<!-- weeping-angel:start -->', '<!-- weeping-angel:end -->'], hash: ['# weeping-angel:start', '# weeping-angel:end'] };

const SKIP = /(^|\/)(__pycache__|scripts\/tests|\.DS_Store)(\/|$)/;

/** Every file under dir as sorted forward-slash relative paths, following links. */
export function walk(dir, base = dir) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (SKIP.test(rel)) continue;
    if (fs.statSync(full).isDirectory()) out.push(...walk(full, base)); else out.push(rel);
  }
  return out;
}

/** Hash that ignores line-ending conversion, so Git on Windows does not look like an edit. */
export function hash(buf) {
  const data = buf.subarray(0, 8000).includes(0) ? buf : Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
  return createHash('sha256').update(data).digest('hex');
}
export const hashFile = (f) => { try { return hash(fs.readFileSync(f)); } catch { return null; } };
export const hashTree = (dir) => createHash('sha256').update(walk(dir).map((f) => `${f}\0${hashFile(path.join(dir, f))}\n`).join('')).digest('hex');

export const isLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };
/** Remove only the link itself, never what it points at. */
export function unlink(p) { try { fs.unlinkSync(p); } catch { fs.rmdirSync(p); } }

export const hasBlock = (text, [s, e]) => text.includes(s) && text.indexOf(e) > text.indexOf(s);
export function setBlock(text, body, [s, e]) {
  const block = `${s}\n${body.trim()}\n${e}`;
  if (hasBlock(text, [s, e])) return text.slice(0, text.indexOf(s)) + block + text.slice(text.indexOf(e) + e.length);
  return text.trim() ? `${text.trimEnd()}\n\n${block}\n` : `${block}\n`;
}
export function dropBlock(text, [s, e]) {
  if (!hasBlock(text, [s, e])) return text;
  const rest = `${text.slice(0, text.indexOf(s)).trimEnd()}\n${text.slice(text.indexOf(e) + e.length).trimStart()}`;
  return rest.trim() ? `${rest.trim()}\n` : '';
}

export const manifest = () => JSON.parse(fs.readFileSync(path.join(FRAMEWORK, 'skills.manifest.json'), 'utf8'));
