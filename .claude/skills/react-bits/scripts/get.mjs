#!/usr/bin/env node
// Fetch one React Bits component from its public GitHub repository into a project.
// Usage: node get.mjs <Name> <target-folder> [JS-CSS|JS-TW|TS-CSS|TS-TW]
// Writes the component's files and the licence notice, then prints the npm packages it needs.
// Installs nothing and never overwrites an existing file.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [name, target, variant = 'JS-CSS'] = process.argv.slice(2);
if (!/^[A-Za-z0-9]+$/.test(name ?? '') || !target || !/^(JS|TS)-(CSS|TW)$/.test(variant)) {
  console.error('Usage: node get.mjs <Name> <target-folder> [JS-CSS|JS-TW|TS-CSS|TS-TW]');
  process.exit(2);
}
const repo = mkdtempSync(path.join(tmpdir(), 'react-bits-'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
try {
  git('clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', 'https://github.com/DavidHDev/react-bits', repo);
  const show = file => git('-C', repo, 'show', 'HEAD:' + file);
  let item;
  try { item = JSON.parse(show(`public/r/${name}-${variant}.json`)); }
  catch { throw Error(`No ${name} in ${variant}. Check catalog.md for the exact name.`); }
  const root = path.resolve(target);
  const files = item.files.map(f => {
    const out = path.resolve(root, f.path);
    if (!out.startsWith(root + path.sep)) throw Error('Unsafe path: ' + f.path);
    if (typeof f.content !== 'string') throw Error('No content for ' + f.path);
    return [out, f.content];
  });
  const clash = files.find(([out]) => existsSync(out));
  if (clash) throw Error('Already exists, not overwritten: ' + clash[0]);
  const licence = path.join(root, 'REACT-BITS-LICENSE.md');
  if (!existsSync(licence)) files.push([licence, show('LICENSE.md')]);
  for (const [out, text] of files) {
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, text);
    console.log('wrote ' + out);
  }
  console.log('commit ' + git('-C', repo, 'rev-parse', '--short', 'HEAD').trim());
  console.log('npm packages: ' + ((item.dependencies ?? []).join(' ') || 'none'));
  if (item.registryDependencies?.length) console.log('also needs: ' + item.registryDependencies.join(' '));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rmSync(repo, { recursive: true, force: true });
}
