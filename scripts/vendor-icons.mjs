#!/usr/bin/env node
// Copies the drawings of the Lucide icons that icons/vocabulary.json names into
// icons/lucide-nodes.json, with Lucide's licence beside them. No dependencies, and nothing runs
// from the Lucide package: it is read as data.
//
//   npm pack lucide-static@<version>   (in an empty directory), then tar xzf the tarball
//   node scripts/vendor-icons.mjs <path to the unpacked package/ directory>
//
// Run it only to add an icon or move to another Lucide version. `task build` reads the vendored
// file, so the build needs neither the network nor the package.

import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: node scripts/vendor-icons.mjs <lucide-static package directory>');
  process.exit(2);
}
const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
if (pkg.name !== 'lucide-static') {
  console.error(`${dir} holds ${pkg.name}, not lucide-static`);
  process.exit(1);
}
const all = JSON.parse(readFileSync(join(dir, 'icon-nodes.json'), 'utf8'));
const vocab = JSON.parse(readFileSync(join(root, 'icons/vocabulary.json'), 'utf8'));

const names = [...new Set(Object.values(vocab.icons).map((i) => i.lucide).filter(Boolean))].sort();
const missing = names.filter((n) => !all[n]);
if (missing.length) {
  console.error(`lucide-static ${pkg.version} has no icon named: ${missing.join(', ')}`);
  process.exit(1);
}
const out = {
  $description: `Drawings vendored from lucide-static ${pkg.version} (ISC; see LICENSE-lucide.txt) by scripts/vendor-icons.mjs. Do not edit by hand.`,
  version: pkg.version,
  icons: Object.fromEntries(names.map((n) => [n, all[n]])),
};
writeFileSync(join(root, 'icons/lucide-nodes.json'), JSON.stringify(out, null, 1) + '\n');
copyFileSync(join(dir, 'LICENSE'), join(root, 'icons/LICENSE-lucide.txt'));
console.log(`vendored ${names.length} icons from lucide-static ${pkg.version}`);
