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

mkdirSync(join(out, 'fonts'), { recursive: true });
copyFileSync(join(root, 'fonts/inter/InterVariable.woff2'), join(out, 'fonts/InterVariable.woff2'));
copyFileSync(join(root, 'fonts/inter/InterVariable-Italic.woff2'), join(out, 'fonts/InterVariable-Italic.woff2'));
copyFileSync(join(root, 'fonts/inter/OFL.txt'), join(out, 'fonts/Inter-OFL.txt'));

const files = {
  'family-fonts.css': `/*${header('')} */\n${fonts()}`,
  'family.css': `/*${header('')} */\n${css()}`,
  'family.tailwind.css': `/*${header('')} */\n${tailwind()}`,
  'family-actions.css': `/*${header('')} */\n${actions()}`,
  'family.json': JSON.stringify(src, null, 2) + '\n',
};

for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
console.log(`built dist/ for v${src.version}: ${Object.keys(files).join(', ')}`);
