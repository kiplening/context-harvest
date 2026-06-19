// Shared helpers for the context-harvest scripts. Node built-ins only, zero deps.
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_DIR = 'docs/decisions';
export const REQUIRED_FIELDS = ['id', 'title', 'status', 'date', 'reversibility'];
export const REVERSIBILITY = ['one-way', 'two-way'];

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function pad(n) {
  return String(n).padStart(4, '0');
}

// Minimal `--key value` / positional parser. A flag with no following value is `true`.
export function parseArgs(argv) {
  const opts = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) opts[a.slice(2)] = true;
      else opts[a.slice(2)] = argv[++i];
    } else {
      pos.push(a);
    }
  }
  return { opts, pos };
}

// Minimal YAML frontmatter parser. Records use only simple `key: value` lines,
// so we deliberately do NOT pull in a YAML dependency.
export function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).replace(/\s+#.*$/, '').trim(); // strip inline comment
    if (val === '' || val === 'null' || val === '~') data[key] = null;
    else if (/^-?\d+$/.test(val)) data[key] = Number(val);
    else data[key] = val.replace(/^["']|["']$/g, '');
    data[key] = data[key];
  }
  return { data, body: text.slice(m[0].length) };
}

export function listRecords(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => /^\d{4}-.*\.md$/.test(f) && f !== '0000-template.md')
    .sort()
    .map((f) => {
      const full = path.join(dir, f);
      const text = fs.readFileSync(full, 'utf8');
      const { data, body } = parseFrontmatter(text);
      return { file: f, path: full, text, data, body };
    });
}

export function nextId(dir) {
  const max = listRecords(dir).reduce((m, r) => Math.max(m, Number(r.data.id) || 0), 0);
  return max + 1;
}
