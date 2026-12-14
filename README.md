# ragtime-design

Shared design tokens and design-system source for the RAGtime family:

| Product | Repo | Depends on it from |
|---|---|---|
| RAGtime | `benjaminwittes/ragtime` | `app/package.json` |
| The Ledger (blog reader) | `Lawfare-Media/lawfare-web` | `package.json` |
| Recordbench | `Lawfare-Media/recordbench` | `frontend/package.json` |
| Investigations | `Lawfare-Media/ragtime-investigations` | `packages/look/package.json` |

The products share foundations and chrome: colour, the UI and mono faces, the type and spacing
scales, radius, breakpoints and the shape of the top bar. Each product keeps its own voice in
display and reading type.

## Layout

```
tokens/family.json   the one source of truth
fonts/               faces the family ships (Inter, OFL), copied into dist/fonts/ by the build
icons/               the icon vocabulary's source (vocabulary.json) and the vendored Lucide drawings
dist/                generated and committed: family.css, family-fonts.css, family.tailwind.css,
                     family-actions.css, family.json, icons.json, icons.svg, fonts/
design/              mirror of the Claude Design project "RAGtime Family": index.html, cards/
design/fixtures.json the only investigation names a mockup may show (the repo is public)
docs/email.md        the rules for mail every family system sends, and how it is sent
docs/decisions.md    what was decided, when and why. Design chats are not a record
consumers.json       each consumer and the package.json that depends on this
```

## Installing

The package is installed straight from this public repo, pinned to a release tag. There is no
registry and no token.

```sh
npm install github:Lawfare-Media/ragtime-design#v0.1.0     # or: pnpm add …
```

The dependency appears in package.json as
`"@lawfare/ragtime-design": "github:Lawfare-Media/ragtime-design#v0.1.0"`, and the lockfile pins
the exact commit.

- **Plain CSS** (Recordbench, the Ledger, Investigations): `@import '@lawfare/ragtime-design/family.css';`.
  Then map the product's own token names onto `--rt-*` in the product's stylesheet. The mapping
  belongs to the product. This repo never names a product's internals.
- **Tailwind v4** (RAGtime): import `family.css`, then `family.tailwind.css`. This adds `rt-*`
  utilities such as `bg-rt-paper`, `text-rt-ink`, `font-rt-ui` and `rounded-rt-default`.
- **Dark mode** follows the attribute the product already writes: `data-scheme="dark"`,
  `data-mode="dark"` or the `.dark` class. Nothing here reads `prefers-color-scheme`. A product
  that follows the OS sets its own attribute.
- **Breakpoints** cannot be custom properties inside `@media`, so write the literal: phone `40rem`,
  tablet `64rem`.
- **Fonts:** Inter, the shared chrome face, ships in the package. Import
  `@lawfare/ragtime-design/family-fonts.css` once; the woff2 is resolved relative to it from
  `dist/fonts/`. Each product's voice faces (Garamond, Schola, Iowan, Didot) stay the product's to
  load. A build that inlines CSS must copy `dist/fonts/` alongside.

## Contextual actions

A row's or card's secondary actions (comment, ask, copy, open) are icon-only buttons that appear
when the row is hovered or holds keyboard focus. Where there is no hover, they show always at
reduced emphasis. Ruled 2026-12-14; see `docs/decisions.md`. Import the CSS once, after
`family.css`:

```css
@import '@lawfare/ragtime-design/family.css';
@import '@lawfare/ragtime-design/family-actions.css';
```

| Class | Goes on | Does |
|---|---|---|
| `.rt-ctx` | the row or card | reveals its actions on `:hover` and `:focus-within`; its surface moves to `--rt-sunk` |
| `.rt-ctx-actions` | the group of buttons | hidden at rest (opacity 0, still focusable); shown at `--rt-opacity-rest` under `hover: none` |
| `.rt-ctx-action` | each `<button>` | an icon-only target (32px, 44px below the phone breakpoint), focus ring, and a tooltip drawn from its `aria-label` |

Every `.rt-ctx-action` needs an `aria-label` with the full words. The tooltip reads the same
attribute, so the words are written once. The icon is an inline `<svg>` marked `aria-hidden`.

React:

```jsx
<li className="rt-ctx">
  <span>{item.title}</span>
  <span className="rt-ctx-actions">
    <button type="button" className="rt-ctx-action" aria-label="Comment or ask" onClick={onComment}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" /></svg>
    </button>
  </span>
</li>
```

Svelte:

```svelte
<li class="rt-ctx">
  <span>{item.title}</span>
  <span class="rt-ctx-actions">
    <button type="button" class="rt-ctx-action" aria-label="Comment or ask" onclick={onComment}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" /></svg>
    </button>
  </span>
</li>
```

Not for a page's one primary action, which stays a visible, labelled button. A destructive action
still goes through its confirmation, and a hidden icon is never the only way to do something on
touch.

## Icons

One vocabulary of stroked line icons for the family: 24-unit grid, stroke 2, round caps and
joins, `currentColor`. Ruled 2026-12-14; see `docs/decisions.md`, *icon vocabulary*. The contact
sheet `design/cards/icon-vocabulary.html` shows every icon with its name and meaning.

| File | Holds |
|---|---|
| `icons.json` | `icons` (name to `{title, nodes, source}`, each node an SVG element as `[tag, attributes]`), `viewBox`, the drawing `attributes`, the five maps `steps`, `surfaces`, `status`, `makers`, `reach`, and the `acts` list |
| `icons.svg` | a sprite: one `<symbol id="rt-icon-NAME">` per icon, with its `<title>` |
| `icons-LICENSE.txt` | Lucide's licence, which the drawings marked `lucide:*` are under |

The maps are fixed: a step, surface, status, maker or reach always shows its own icon. An
elemental or app names one act in its registry's `icon` field; a name that is missing or not in
`acts` falls back to its step's icon. Every icon stands beside its words or carries an
accessible label, and no colour goes inside an icon.

React:

```jsx
import icons from '@lawfare/ragtime-design/icons.json';

export function Icon({ name, label, size = 16 }) {
  const icon = icons.icons[name];
  if (!icon) return null;
  return (
    <svg viewBox={icons.viewBox} width={size} height={size} {...icons.attributes}
         role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {icon.nodes.map(([Tag, attrs], i) => <Tag key={i} {...attrs} />)}
    </svg>
  );
}

// An elemental's icon, falling back to its step's:
const iconOf = (el) => (icons.acts.includes(el.icon) ? el.icon : icons.steps[el.step]);
```

`attributes` uses SVG's own names (`stroke-width`); React accepts them in JSX spread as written,
or map them to camelCase if the linter asks.

Svelte:

```svelte
<script>
  import icons from '@lawfare/ragtime-design/icons.json';
  let { name, label = undefined, size = 16 } = $props();
  const icon = $derived(icons.icons[name]);
</script>

{#if icon}
  <svg viewBox={icons.viewBox} width={size} height={size} {...icons.attributes}
       role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
    {#each icon.nodes as [tag, attrs]}<svelte:element this={tag} {...attrs} />{/each}
  </svg>
{/if}
```

Or, with the sprite served once on the page: `<svg aria-hidden="true"><use href="#rt-icon-search"/></svg>`.

To add an act: add it to `icons/vocabulary.json` with its one-line `title` and either a `lucide`
name or `nodes` of its own on the 24-unit grid, add it to `acts`, and run
`node scripts/vendor-icons.mjs <unpacked lucide-static package>` if it names a Lucide icon not yet
vendored. `task build` refuses a name used twice, a drawing used twice, a missing title or any
colour inside an icon.

## Pulling from Claude Design

`design/` mirrors the Claude Design project file for file. To pull a round of changes, read the
changed cards and write them to the same paths. Replace any real investigation names with names
from `design/fixtures.json`, then log what was ratified in `docs/decisions.md`. `task check` fails
on any investigation name that is not a fixture. Push the scrubbed cards back to Claude Design so the
two copies stay the same.

## Changing a token

1. Edit `tokens/family.json`. Bump `version` there and in `package.json`. Use minor for a value
   change and major for a rename or removal. The build refuses to run if the two versions differ.
2. Run `task build`, then commit the source and `dist/` together. `task check` is the gate, and CI
   runs it. It fails if `dist/` is not exactly what the source generates.
3. Log the decision in `docs/decisions.md`.
4. After the merge, run `task release`. It tags the version on `main` once that commit's `check`
   run has passed, then opens one bump PR in each consumer that is behind, with your own `gh`
   login. Each PR moves the pin everywhere it appears and re-resolves the lockfile. The script
   refuses if the lockfile changes anything but this package. Try it first with
   `task release -- --dry-run`, and limit it with `-- --only RAGtime,Recordbench`. A consumer's
   own CI is its gate. To add a consumer, list it in `consumers.json` with its `lockDir` and
   `workspace`.
5. `task status` shows which tag each consumer is on, against the version on `main`.
