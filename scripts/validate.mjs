#!/usr/bin/env node
// Validate decision records: structure, supersede integrity, index freshness, and
// — the point of the whole tool — IMMUTABILITY. Accepted records may not change except
// to be superseded. Run over one or more comma-separated dirs.
//   node scripts/validate.mjs --dir docs/decisions,examples/docs/decisions [--base origin/main]
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {
  DEFAULT_DIR, REQUIRED_FIELDS, REVERSIBILITY, listRecords, parseFrontmatter, parseArgs, pad,
} from './lib.mjs';
import { renderIndex } from './index.mjs';

const STATUS_RE = /^(proposed|accepted|deprecated|superseded-by-\d{4})$/;
let errors = 0;
let warns = 0;
const err = (m) => { errors++; console.error(`  ✗ ${m}`); };
const warn = (m) => { warns++; console.warn(`  ! ${m}`); };

function git(cmd) {
  return execSync(`git ${cmd}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
}
function tryGit(cmd) { try { return git(cmd); } catch { return null; } }

function resolveBase(explicit) {
  const candidates = [explicit, process.env.HARVEST_BASE, 'origin/main', 'origin/master', 'main', 'master', 'HEAD'].filter(Boolean);
  for (const ref of candidates) if (tryGit(`rev-parse --verify ${ref}^{commit}`)) return ref;
  return null;
}

function checkStructure(dir, recs) {
  const seen = new Map();
  for (const r of recs) {
    const d = r.data;
    const where = `${dir}/${r.file}`;
    for (const f of REQUIRED_FIELDS) if (d[f] == null) err(`${where}: missing frontmatter field "${f}"`);
    const num = Number((r.file.match(/^(\d{4})-/) || [])[1]);
    if (Number(d.id) !== num) err(`${where}: id (${d.id}) does not match filename number (${pad(num)})`);
    if (seen.has(num)) err(`${where}: duplicate id ${pad(num)} (also ${seen.get(num)})`);
    seen.set(num, r.file);
    if (d.date != null && !/^\d{4}-\d{2}-\d{2}$/.test(String(d.date))) err(`${where}: date must be YYYY-MM-DD (got "${d.date}")`);
    if (d.status != null && !STATUS_RE.test(String(d.status))) err(`${where}: invalid status "${d.status}"`);
    if (d.reversibility != null && !REVERSIBILITY.includes(String(d.reversibility))) err(`${where}: reversibility must be one-way|two-way (got "${d.reversibility}")`);
    for (const section of ['## Constraint', '## Why', '## Reversibility']) {
      if (!r.body.includes(section)) warn(`${where}: missing recommended section "${section}"`);
    }
  }
  // Supersede integrity (both directions).
  for (const r of recs) {
    const m = String(r.data.status || '').match(/^superseded-by-(\d{4})$/);
    if (m) {
      const target = recs.find((x) => Number(x.data.id) === Number(m[1]));
      if (!target) err(`${dir}/${r.file}: superseded-by ${m[1]} but no such record`);
      else if (Number(target.data.supersedes) !== Number(r.data.id)) err(`${dir}/${r.file}: ${target.file} does not declare "supersedes: ${pad(Number(r.data.id))}"`);
    }
    if (r.data.supersedes != null) {
      const target = recs.find((x) => Number(x.data.id) === Number(r.data.supersedes));
      if (!target) err(`${dir}/${r.file}: supersedes ${r.data.supersedes} but no such record`);
      else if (String(target.data.status) !== `superseded-by-${pad(Number(r.data.id))}`) err(`${dir}/${r.file}: ${target.file} must have status "superseded-by-${pad(Number(r.data.id))}"`);
    }
  }
}

// Strip the two mutable lines so we can compare everything else byte-for-byte.
const normalize = (t) => t.replace(/^status:.*$/m, '').replace(/^superseded_by:.*$/m, '').trimEnd();

function checkImmutability(recs, base, root) {
  for (const r of recs) {
    const rel = path.relative(root, path.resolve(r.path));
    const old = tryGit(`show ${base}:${rel}`);
    if (old == null) continue; // new record — exempt
    const oldStatus = String(parseFrontmatter(old).data.status || '');
    if (oldStatus === 'proposed') continue; // proposed records may still change freely
    if (normalize(old) !== normalize(r.text)) {
      err(`${rel}: an immutable record changed. Do not edit accepted records — write a new one and set this one's status to "superseded-by-NNNN".`);
      continue;
    }
    const newStatus = String(r.data.status || '');
    const ok = newStatus === oldStatus || /^superseded-by-\d{4}$/.test(newStatus) || newStatus === 'deprecated';
    if (!ok) err(`${rel}: illegal status change "${oldStatus}" → "${newStatus}" on an immutable record.`);
  }
}

function checkIndex(dir, recs) {
  const indexPath = path.join(dir, 'README.md');
  const current = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : '';
  if (current.trimEnd() !== renderIndex(recs).trimEnd()) err(`${indexPath}: index is stale — run \`node scripts/index.mjs --dir ${dir}\``);
}

function main() {
  const { opts } = parseArgs(process.argv.slice(2));
  const dirs = String(opts.dir || DEFAULT_DIR).split(',').map((s) => s.trim()).filter(Boolean);
  const haveGit = tryGit('rev-parse --show-toplevel');
  const base = haveGit ? resolveBase(typeof opts.base === 'string' ? opts.base : null) : null;
  const root = haveGit || process.cwd();

  if (!haveGit) warn('not a git repo — skipping the immutability check');
  else if (!base) warn('no base ref found — skipping the immutability check (pass --base <ref>)');
  else console.log(`immutability base: ${base}`);

  for (const dir of dirs) {
    console.log(`\nvalidating ${dir} …`);
    if (!fs.existsSync(dir)) { warn(`${dir}: directory not found — skipping`); continue; }
    const recs = listRecords(dir);
    checkStructure(dir, recs);
    checkIndex(dir, recs);
    if (base) checkImmutability(recs, base, root);
    console.log(`  ${recs.length} record(s) checked`);
  }

  console.log('');
  if (errors) { console.error(`✗ ${errors} error(s), ${warns} warning(s)`); process.exit(1); }
  console.log(`✓ all records valid${warns ? ` (${warns} warning(s))` : ''}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
