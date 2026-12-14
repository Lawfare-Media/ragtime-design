#!/usr/bin/env node
// Generates dist/ from tokens/family.json. No dependencies.
//
// dist/ is committed: consumers install this repo by git tag (no registry), so what the tag
// holds is what they get. The build refuses to run if package.json and the token source
// disagree on the version, because the tag, the package and the header must all say one thing.

import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = JSON.parse(readFileSync(join(root, 'tokens/family.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.version !== src.version) {
  console.error(`version mismatch: package.json ${pkg.version}, tokens/family.json ${src.version}`);
  process.exit(1);
}
const out = join(root, 'dist');
mkdirSync(out, { recursive: true });

const P = '--rt-';

/** Flatten one token group into [name, value, note] rows. */
const rows = (group, prefix) =>
  Object.entries(group).map(([k, v]) => [`${P}${prefix}${k}`, v.value, v.note]);

const decl = ([name, value, note]) => `  ${name}: ${value};${note ? ` /* ${note} */` : ''}`;

/** The dark selectors each consumer already writes: Ledger data-scheme, Recordbench data-mode, Tailwind .dark. */
const DARK = ':root[data-scheme="dark"],\n:root[data-mode="dark"],\n.dark';

function css() {
  const light = [
    ...rows(src.color.light, ''),
    ...rows(src.font, 'font-'),
    ...rows(src.text, 'text-'),
    ...rows(src.space, 'space-'),
    ...rows(src.radius, 'radius-'),
    ...rows(src.chrome, ''),
    ...rows(src.motion, 'motion-'),
    ...rows(src.opacity, 'opacity-'),
  ];
  const dark = rows(src.color.dark, '');
  const bps = Object.entries(src.breakpoint)
    .map(([k, v]) => ` *   ${k.padEnd(7)} ${v.value}  ${v.note}`)
    .join('\n');
  return [
    '/*',
    ' * RAGtime family tokens. Generated from tokens/family.json in Lawfare-Media/ragtime-design.',
    ' * Do not edit: change the source, run `task build`, re-vendor.',
    ' *',
    ' * Breakpoints (media queries cannot read custom properties, so write the literal):',
    bps,
    ' */',
    '',
    ':root {',
    ...light.map(decl),
    '}',
    '',
    `${DARK} {`,
    ...dark.map(decl),
    '}',
    '',
  ].join('\n');
}

function tailwind() {
  // Tailwind v4: utilities named after the family (bg-rt-paper, text-rt-ink, font-rt-ui …),
  // resolved at runtime through the custom properties, so dark mode follows family.css.
  const color = Object.keys(src.color.light).map((k) => `  --color-rt-${k}: var(${P}${k});`);
  const font = Object.keys(src.font).map((k) => `  --font-rt-${k}: var(${P}font-${k});`);
  const text = Object.keys(src.text).map((k) => `  --text-rt-${k}: var(${P}text-${k});`);
  const radius = Object.keys(src.radius).map((k) => `  --radius-rt-${k}: var(${P}radius-${k});`);
  const bp = Object.entries(src.breakpoint).map(([k, v]) => `  --breakpoint-rt-${k}: ${v.value};`);
  return [
    '/*',
    ' * RAGtime family tokens as a Tailwind v4 theme. Import after family.css.',
    ' * Generated from tokens/family.json in Lawfare-Media/ragtime-design. Do not edit.',
    ' */',
    '',
    '@theme inline {',
    ...color,
    ...font,
    ...text,
    ...radius,
    ...bp,
    '}',
    '',
  ].join('\n');
}

const header = (c) => `${c} @lawfare/ragtime-design v${src.version} · generated from tokens/family.json · do not edit`;

// The faces the family ships rather than names: today only Inter, the chrome face every
// product shares (ruled 2026-10-15). A product that wants it imports family-fonts.css; the
// woff2 sits beside it under dist/fonts/, so the relative url resolves from the package.
function fonts() {
  const face = (style, file) => [
    '@font-face {',
    "  font-family: 'Inter';",
    `  font-style: ${style};`,
    '  font-weight: 100 900;',
    '  font-display: swap;',
    `  src: url('./fonts/${file}') format('woff2');`,
    '}',
  ];
  return [
    '/* Inter (SIL Open Font License 1.1, ./fonts/Inter-OFL.txt). One variable file per style covers 100-900. */',
    ...face('normal', 'InterVariable.woff2'),
    ...face('italic', 'InterVariable-Italic.woff2'),
    '',
  ].join('\n');
}

// Contextual actions (ruled 2026-12-14): a row's or card's secondary actions are icon-only
// buttons, hidden until the row is hovered or holds focus. Built from family.css's properties
// only, so it needs family.css loaded first. Every token it reads must exist in the source.
function actions() {
  const v = (name) => {
    const [group, key] = { 'motion-reveal': ['motion', 'reveal'], 'opacity-rest': ['opacity', 'rest'],
      'sunk': ['color', 'sunk'], 'ink-faint': ['color', 'ink-faint'], 'ink-soft': ['color', 'ink-soft'],
      'accent': ['color', 'accent'], 'accent-soft': ['color', 'accent-soft'], 'ink': ['color', 'ink'],
      'paper': ['color', 'paper'], 'target': ['chrome', 'target'], 'target-phone': ['chrome', 'target-phone'],
      'icon-stroke': ['chrome', 'icon-stroke'], 'space-1': ['space', '1'], 'radius-default': ['radius', 'default'],
      'font-ui': ['font', 'ui'], 'text-xs': ['text', 'xs'] }[name] ?? [];
    const node = group === 'color' ? src.color.light[key] : src[group]?.[key];
    if (!node) throw new Error(`family-actions.css reads --rt-${name}, which tokens/family.json does not define`);
    return `var(${P}${name})`;
  };
  return `/*
 * Contextual actions. Import after family.css.
 *
 * A row's or card's secondary actions are icon-only buttons, shown when the row is hovered or
 * holds keyboard focus. Where there is no hover (touch), they show always, at reduced emphasis.
 * Each button carries its full words in aria-label; the tooltip draws from the same attribute.
 *
 *   .rt-ctx          the row or card that has actions
 *   .rt-ctx-actions  the group of buttons inside it
 *   .rt-ctx-action   one icon-only <button aria-label="Full words"><svg …/></button>
 *
 * Not for a page's one primary action (keep it a visible, labelled button), and never the only
 * way to do something on touch. A destructive action still goes through its confirmation.
 */

.rt-ctx {
  transition: background-color ${v('motion-reveal')} ease, border-color ${v('motion-reveal')} ease;
}
.rt-ctx:focus-within {
  background-color: ${v('sunk')};
}
@media (hover: hover) {
  .rt-ctx:hover {
    background-color: ${v('sunk')};
    border-color: ${v('ink-faint')};
  }
}

.rt-ctx-actions {
  display: inline-flex;
  align-items: center;
  gap: ${v('space-1')};
  opacity: 0;
  transition: opacity ${v('motion-reveal')} ease;
}
.rt-ctx:hover .rt-ctx-actions,
.rt-ctx:focus-within .rt-ctx-actions {
  opacity: 1;
}
@media (hover: none) {
  .rt-ctx-actions {
    opacity: ${v('opacity-rest')};
  }
}

.rt-ctx-action {
  position: relative;
  display: inline-grid;
  place-items: center;
  inline-size: ${v('target')};
  block-size: ${v('target')};
  padding: 0;
  border: 0;
  border-radius: ${v('radius-default')};
  background: transparent;
  color: ${v('ink-soft')};
  font: inherit;
  cursor: pointer;
}
.rt-ctx-action svg {
  inline-size: 1rem;
  block-size: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: ${v('icon-stroke')};
  stroke-linecap: round;
  stroke-linejoin: round;
}
.rt-ctx-action svg[viewBox="0 0 24 24"] {
  stroke-width: 2; /* the family icon set (icons.svg, icons.json) is drawn at 2 on a 24-unit grid */
}
.rt-ctx-action:hover {
  color: ${v('accent')};
  background: ${v('accent-soft')};
}
.rt-ctx-action:focus-visible {
  outline: 2px solid ${v('accent')};
  outline-offset: 2px;
}

/* The tooltip: the button's aria-label, above it, on hover or keyboard focus. */
.rt-ctx-action[aria-label]::after {
  content: attr(aria-label);
  position: absolute;
  inset-block-end: calc(100% + ${v('space-1')});
  inset-inline-start: 50%;
  translate: -50% 0;
  padding: 2px 6px;
  border-radius: ${v('radius-default')};
  background: ${v('ink')};
  color: ${v('paper')};
  font: 500 ${v('text-xs')}/1.4 ${v('font-ui')};
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity ${v('motion-reveal')} ease;
  z-index: 1;
}
.rt-ctx-action[aria-label]:hover::after,
.rt-ctx-action[aria-label]:focus-visible::after {
  opacity: 1;
}

@media (max-width: 40rem) {
  .rt-ctx-action {
    inline-size: ${v('target-phone')};
    block-size: ${v('target-phone')};
  }
}

@media (prefers-reduced-motion: reduce) {
  .rt-ctx,
  .rt-ctx-actions,
  .rt-ctx-action[aria-label]::after {
    transition: none;
  }
}
`;
}

// The icon vocabulary (ruled 2026-12-14, docs/decisions.md). icons/vocabulary.json names each
// icon, its one-line meaning and its drawing; icons/lucide-nodes.json holds the vendored Lucide
// drawings. The build refuses a vocabulary that breaks the rules it can check: kebab-case names,
// a meaning for every icon, maps that point at icons that exist and cover their whole list, every
// icon used exactly once across the maps and the act list, and no two icons with the same drawing.
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ICON_GROUPS = {
  steps: ['find', 'read', 'capture', 'claim', 'organize', 'review', 'write', 'share', 'agents', 'set-up'],
  surfaces: ['web', 'window', 'cli', 'task', 'api', 'mcp', 'channel'],
  status: ['exists', 'half-built', 'specified', 'wanted', 'retiring'],
  makers: ['recordbench', 'lace', 'other'],
  reach: ['both', 'person-only', 'agent-only', 'program-only', 'nobody'],
};
const ICON_ATTRS = { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

function iconData() {
  const vocab = JSON.parse(readFileSync(join(root, 'icons/vocabulary.json'), 'utf8'));
  const lucide = JSON.parse(readFileSync(join(root, 'icons/lucide-nodes.json'), 'utf8'));
  const bad = [];
  const icons = {};
  for (const [name, def] of Object.entries(vocab.icons)) {
    if (!KEBAB.test(name)) bad.push(`icon ${name}: names are kebab-case`);
    if (typeof def.title !== 'string' || !def.title.trim()) bad.push(`icon ${name}: needs a title, its one-line meaning`);
    const nodes = def.lucide ? lucide.icons[def.lucide] : def.nodes;
    if (!Array.isArray(nodes) || !nodes.length) {
      bad.push(`icon ${name}: no drawing (lucide ${def.lucide ?? '-'} is not vendored; run scripts/vendor-icons.mjs)`);
      continue;
    }
    // A solid dot (fill="currentColor") is still the ink's own colour; any other paint is not.
    for (const [, attrs] of nodes)
      for (const [k, v] of Object.entries(attrs))
        if (/^(fill|stroke|color|style|class)/.test(k) && v !== 'currentColor')
          bad.push(`icon ${name}: an element sets ${k}="${v}"; icons carry no colour or style of their own`);
    icons[name] = { title: def.title.trim(), nodes, source: def.lucide ? `lucide:${def.lucide}` : def.source ?? 'ragtime-design' };
  }
  const uses = {};
  const use = (name, where) => {
    if (!icons[name] && !vocab.icons[name]) bad.push(`${where}: ${name} is not an icon`);
    (uses[name] ??= []).push(where);
  };
  const maps = {};
  for (const [group, keys] of Object.entries(ICON_GROUPS)) {
    const m = vocab[group] ?? {};
    for (const k of keys) if (!m[k]) bad.push(`${group}: ${k} has no icon`);
    for (const k of Object.keys(m)) if (!keys.includes(k)) bad.push(`${group}: ${k} is not one of ${keys.join(', ')}`);
    for (const [k, name] of Object.entries(m)) use(name, `${group}.${k}`);
    maps[group] = Object.fromEntries(keys.map((k) => [k, m[k]]));
  }
  for (const name of vocab.acts ?? []) use(name, 'acts');
  for (const [name, where] of Object.entries(uses)) if (where.length > 1) bad.push(`icon ${name} is used twice (${where.join(', ')}): one icon, one meaning`);
  for (const name of Object.keys(icons)) if (!uses[name]) bad.push(`icon ${name} is in no map and not an act`);
  const drawn = {};
  for (const [name, { nodes }] of Object.entries(icons)) {
    const key = JSON.stringify(nodes);
    if (drawn[key]) bad.push(`icons ${drawn[key]} and ${name} have the same drawing`);
    drawn[key] = name;
  }
  if (bad.length) throw new Error(`icons/vocabulary.json:\n  ${bad.join('\n  ')}`);
  return {
    $description: 'RAGtime family icon vocabulary. Generated from icons/vocabulary.json in Lawfare-Media/ragtime-design; do not edit. Each icon is a list of SVG elements [tag, attributes] on a 24-unit grid, drawn with the attributes below. Rules: docs/decisions.md, Icon vocabulary.',
    version: src.version,
    viewBox: '0 0 24 24',
    attributes: ICON_ATTRS,
    license: `Drawings marked lucide:* are from Lucide ${lucide.version} (ISC licence; Feather-derived icons MIT), see icons-LICENSE.txt.`,
    ...maps,
    acts: vocab.acts,
    fallback: 'An elemental or app whose icon is absent or not in acts shows its step icon.',
    icons,
  };
}

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const element = ([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`;

function iconSprite(data) {
  const g = Object.entries(data.attributes).map(([k, v]) => `${k}="${v}"`).join(' ');
  const symbols = Object.entries(data.icons).map(
    ([name, icon]) => `  <symbol id="rt-icon-${name}" viewBox="${data.viewBox}"><title>${esc(icon.title)}</title><g ${g}>${icon.nodes.map(element).join('')}</g></symbol>`,
  );
  return [
    `<!--${header('')}; icons from icons/vocabulary.json; Lucide drawings ISC, see icons-LICENSE.txt -->`,
    '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">',
    ...symbols,
    '</svg>',
    '',
  ].join('\n');
}

const icons = iconData();

// The contact sheet: every icon with its name and meaning, grouped. Generated with dist/, so it
// can never show a vocabulary the package does not ship; `task check` diffs it too.
function iconSheet(data) {
  const svg = (name, size) =>
    `<svg viewBox="${data.viewBox}" width="${size}" height="${size}" aria-hidden="true" ${Object.entries(data.attributes).map(([k, v]) => `${k}="${v}"`).join(' ')}>${data.icons[name].nodes.map(element).join('')}</svg>`;
  const tile = (name, key) => `<li><span class="g">${svg(name, 24)}${svg(name, 16)}</span><span class="t"><code>${esc(key ?? name)}</code>${key ? ` <small>${esc(name)}</small>` : ''}<span>${esc(data.icons[name].title)}</span></span></li>`;
  const groups = [
    ['Research steps', 'steps', 'The ten steps of the plain map, in order. An elemental with no act icon of its own shows its step icon.'],
    ['Surfaces', 'surfaces', 'The ways in: one per surface an affordance sits on.'],
    ['Status', 'status', "An elemental's derived status, keyed by the id the map computes."],
    ['Makers', 'makers', 'The system whose code makes the elemental true.'],
    ['Reach', 'reach', 'Who can reach the elemental through a finished affordance.'],
  ];
  const section = ([label, key, lede]) =>
    `<h2>${label} <small>${Object.keys(data[key]).length}</small></h2>\n<p class="lede">${lede}</p>\n<ul class="sheet">${Object.entries(data[key]).map(([k, name]) => tile(name, k)).join('')}</ul>`;
  return `<!-- @dsCard group="Components" -->
<!-- Generated by scripts/build.mjs from icons/vocabulary.json. Do not edit; change the vocabulary and run task build. -->
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Icon vocabulary</title>
<style>
  :root{--rt-accent:#006a72;--rt-ink:#1d2125;--rt-ink-soft:#4a4f55;--rt-ink-faint:#676b70;--rt-rule:#d8d4cb;--rt-rule-soft:#e9e5dc;--rt-raised:#fbfaf7;--rt-font-ui:Inter,ui-sans-serif,system-ui,sans-serif}
  *{box-sizing:border-box}
  body{margin:0;padding:28px;background:var(--rt-raised);color:var(--rt-ink);font:14px/1.45 var(--rt-font-ui)}
  h1{font-size:15px;margin:0 0 3px;font-weight:650}
  .lede{color:var(--rt-ink-soft);font-size:12.5px;margin:0 0 12px;max-width:86ch}
  h2{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;color:var(--rt-ink-faint);font-weight:650;margin:26px 0 6px;padding-bottom:6px;border-bottom:1px solid var(--rt-rule)}
  h2 small{font-weight:500;letter-spacing:0;margin-left:4px}
  ul.sheet{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:0 18px}
  ul.sheet li{display:flex;align-items:flex-start;gap:10px;padding:8px 2px;border-bottom:1px solid var(--rt-rule-soft)}
  .g{display:inline-flex;align-items:center;gap:8px;flex:none;color:var(--rt-ink);min-width:50px}
  .t{display:flex;flex-direction:column;min-width:0}
  .t code{font:600 12px ui-monospace,Menlo,monospace;color:var(--rt-ink)}
  .t small{font:11px ui-monospace,Menlo,monospace;color:var(--rt-ink-faint)}
  .t span{font-size:12px;color:var(--rt-ink-soft)}
  ol{font-size:12.5px;color:var(--rt-ink-soft);max-width:86ch;padding-left:18px;margin:6px 0 0}
</style></head><body>
<h1>Icon vocabulary <small style="font-weight:500;color:var(--rt-ink-faint)">v${data.version} · ${Object.keys(data.icons).length} icons</small></h1>
<p class="lede">Stroked line icons on a 24-unit grid, stroke 2, round caps and joins, in <code>currentColor</code>. Each is shown at 24px and at 16px. Most drawings are Lucide's (ISC). Ships as <code>icons.json</code> and <code>icons.svg</code>; rules in <code>docs/decisions.md</code>, <i>Icon vocabulary</i>.</p>
<ol>
  <li>One icon per meaning, and one meaning per icon.</li>
  <li>The steps, surfaces, status, makers and reach are fixed here. An elemental or app picks an act by name in its registry's <code>icon</code> field; a name not in the act list falls back to its step icon.</li>
  <li>An icon never carries meaning alone: it always stands beside its words or carries an accessible label. No colour inside an icon.</li>
</ol>
${groups.map(section).join('\n')}
<h2>Acts <small>${data.acts.length}</small></h2>
<p class="lede">What an elemental or app does, named in plain words. Pick one with <code>"icon": "name"</code>.</p>
<ul class="sheet">${data.acts.map((name) => tile(name)).join('')}</ul>
</body></html>
`;
}

mkdirSync(join(out, 'fonts'), { recursive: true });
copyFileSync(join(root, 'fonts/inter/InterVariable.woff2'), join(out, 'fonts/InterVariable.woff2'));
copyFileSync(join(root, 'fonts/inter/InterVariable-Italic.woff2'), join(out, 'fonts/InterVariable-Italic.woff2'));
copyFileSync(join(root, 'fonts/inter/OFL.txt'), join(out, 'fonts/Inter-OFL.txt'));
copyFileSync(join(root, 'icons/LICENSE-lucide.txt'), join(out, 'icons-LICENSE.txt'));

const files = {
  'family-fonts.css': `/*${header('')} */\n${fonts()}`,
  'family.css': `/*${header('')} */\n${css()}`,
  'family.tailwind.css': `/*${header('')} */\n${tailwind()}`,
  'family-actions.css': `/*${header('')} */\n${actions()}`,
  'family.json': JSON.stringify(src, null, 2) + '\n',
  'icons.json': JSON.stringify(icons, null, 1) + '\n',
  'icons.svg': iconSprite(icons),
};

for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
writeFileSync(join(root, 'design/cards/icon-vocabulary.html'), iconSheet(icons));
console.log(`built dist/ for v${src.version}: ${Object.keys(files).join(', ')}`);
