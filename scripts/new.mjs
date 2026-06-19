#!/usr/bin/env node
// Scaffold the next dated, numbered record from the template.
//   node scripts/new.mjs "Partition events by tenant" --reversibility one-way --feature event-bus
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEFAULT_DIR, REVERSIBILITY, slugify, pad, nextId, parseArgs } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Inline fallback so the script works even when copied without the templates/ dir.
const FALLBACK_TEMPLATE = `---
id: {{id}}
title: {{title}}
status: proposed            # proposed | accepted | superseded-by-NNNN | deprecated
date: {{date}}
reversibility: {{reversibility}}   # one-way (load-bearing, costly to reverse) | two-way (cheap to undo)
feature: {{feature}}
supersedes: null           # NNNN if this replaces an earlier record
superseded_by: null        # set only by the record that later replaces this one
---

## Constraint
<!-- The invariant that must stay true however the code is rewritten. The durable thing. -->

## Decision
<!-- The answer in 1-2 sentences. The code already shows THIS; you record it for the why below. -->

## Why
<!-- The reasoning that does NOT live in the code. "None evaluated" is a valid, honest answer. -->

## Reversibility & blast radius
<!-- one-way: why it is costly to reverse and WHAT now assumes it (the load-bearing parts). -->

## Alternatives
<!-- Optional. "None evaluated" is fine and is itself signal. -->

## Consequences
<!-- What this commits you to, including the bad parts you accepted. -->
`;

function loadTemplate() {
  const p = path.join(HERE, '..', 'templates', '0000-template.md');
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : FALLBACK_TEMPLATE;
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function main() {
  const { opts, pos } = parseArgs(process.argv.slice(2));
  const title = (pos.join(' ') || opts.title || '').trim();
  if (!title || title === 'true') {
    console.error('usage: node scripts/new.mjs "<title>" [--reversibility one-way|two-way] [--feature <area>] [--dir <path>]');
    process.exit(2);
  }
  const dir = opts.dir || DEFAULT_DIR;
  const reversibility = opts.reversibility || 'one-way';
  if (!REVERSIBILITY.includes(reversibility)) {
    console.error(`✗ --reversibility must be one of: ${REVERSIBILITY.join(', ')}`);
    process.exit(2);
  }
  fs.mkdirSync(dir, { recursive: true });

  const id = nextId(dir);
  const file = `${pad(id)}-${slugify(title)}.md`;
  const full = path.join(dir, file);
  if (fs.existsSync(full)) {
    console.error(`✗ already exists: ${full}`);
    process.exit(1);
  }

  const out = loadTemplate()
    .replace(/{{id}}/g, pad(id))
    .replace(/{{title}}/g, title)
    .replace(/{{date}}/g, today())
    .replace(/{{reversibility}}/g, reversibility)
    .replace(/{{feature}}/g, opts.feature && opts.feature !== true ? opts.feature : '');

  fs.writeFileSync(full, out);
  console.log(`✓ created ${full}`);
  console.log('  fill it in (constraint-first), then: node scripts/index.mjs --dir ' + dir);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
