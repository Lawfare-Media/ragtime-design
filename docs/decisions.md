# Design decisions

Newest first. A decision made in a Claude Design chat or a meeting is recorded here, because those
are not kept.

## 2026-12-14 — icon vocabulary, v0.6.0

The elementals map (the console's map of what a person and an agent can do on Recordbench and
Lace) needs icons for its research steps, its surfaces, its states, its makers and its reach, and
an icon for each elemental and app. Each product drew its own until now. The family now ships one
vocabulary: `icons.json` and `icons.svg`, built from `icons/vocabulary.json`. The contact sheet is
`design/cards/icon-vocabulary.html`.

- **One style.** Stroked line icons on a 24-unit grid, stroke 2, round caps and joins, drawn in
  `currentColor` with no fill. The drawings are vendored from Lucide (ISC, with the MIT notice
  for its Feather-derived icons) by `scripts/vendor-icons.mjs`; the licence ships as
  `icons-LICENSE.txt`. An icon of our own is drawn on the same grid, in the same weight.
- **One icon per meaning, and one meaning per icon.** No two names share a drawing, and no icon
  appears in two places. The build refuses a vocabulary that breaks either rule.
- **The semantic maps are fixed by the package.** `steps` (the ten research steps), `surfaces`
  (the seven ways in), `status` (the five derived statuses, keyed by the id the map computes:
  `exists`, `half-built`, `specified`, `wanted`, `retiring`), `makers` (`recordbench`, `lace`,
  `other`) and `reach` (`both`, `person-only`, `agent-only`, `program-only`, `nobody`). A product
  does not choose these.
- **An elemental or app picks an act.** Its registry entry names one icon from the package's
  `acts` list in an `icon` field, in kebab-case. The acts are named for what the elemental does,
  in plain words: `search`, `capture`, `quote`, `verdict`, `export`, `session` and so on. The list
  was drawn from the two registries so that every elemental and app has an apt act; most acts
  cover one to six of them.
- **An unknown name falls back to the step icon.** An entry with no `icon`, or one that names an
  icon not in `acts`, shows the icon of its step. The map flags the unknown name; it never fails
  to draw.
- **An icon never carries meaning alone.** It always stands beside its words, or carries an
  accessible label (`aria-label`, or `<title>` in the sprite) with the full words. Each icon's
  `title` in the data is that one-line meaning, so a legend can teach it.
- **No colour inside an icon.** An icon takes the colour of its text. State colour, where a view
  uses it, goes on the element around the icon, never in it.
- **Adding an act** is a change to this package: a name, a one-line meaning and a drawing, then a
  minor release. A product never ships an act icon of its own.
- `family-actions.css` draws a 24-unit icon at stroke 2 inside `.rt-ctx-action`, so a contextual
  action can use the family set beside the older 16-unit drawings.

## 2026-12-14 — how the family sends mail

Thomas, the same day, on the plan for transactional mail: *ok great then lets do it*. Written up
in `docs/email.md`, *Sending* and *Each repository checks the rules*.

- **Every template in git, rendered by the sender's code, sent through Resend's API.** RAGtime's
  sign-in mail moves off the accounts project's SMTP send onto the Worker, through the project's
  Send Email hook (ragtime-worker decision 0002). So `email/ragtime/` and
  `scripts/auth-templates.mjs`, the hand-applied templates of v0.4.0, are removed; the card's
  samples are rendered from the Worker.
- **Delivery comes back to the watcher** (ragtime-watch decision 0030): every send is tagged with
  its system and stream, and Resend's bounces, complaints, failures and delays reach the
  watcher, where a burst pages.
- **A sending subdomain and a key per system;** Resend's suppression list left alone.
- **DMARC:** both sending subdomains take the organisation's `p=quarantine` with no reports. A
  record per subdomain with a reporting address is proposed in `docs/email.md`; it is a DNS
  change, not yet made.
- **No shared mail service.** Each sender checks the rules in its own CI.

## 2026-12-14 — email ruled, v0.5.0

Thomas, the same day, on the three questions the v0.4.0 entry left open:

- **Signals are family colours.** `signal-fail`, `signal-warn` and `signal-ok`, each with a
  `-soft` ground, move from `email` into `color.light` and `color.dark`, for state in any product.
  Dark values, chosen to pass 5.7:1 or better on dark raised: fail `#e58a74`, warn `#dcaa52`, ok
  `#7fc59c`, on soft `#3a221d`, `#342a19`, `#1b3125`. The accent stays the one colour for links,
  focus and the current place. Recordbench's own tone colours stay product-local, as before.
- **Agents of Interest keeps its own look in mail** (newsprint, vermilion, Caslon), as on its site.
- **Faint ink is darker everywhere.** `color.light.ink-faint` goes from `#767a7f` (3.9:1 on paper)
  to `#676b70`, and `email.ink-faint` is removed. Following the same ruling, `color.dark.ink-faint`
  goes from `#85837d` (4.1:1 on dark raised) to `#918f89`, which passes on dark paper, raised and
  sunk.

Every product that imports `family.css` gets the darker faint ink on its next bump.

## 2026-12-14 — email, v0.4.0 (proposed, ruled the same day; see above)

Thomas, the same day: the watch mails are plain, unformatted Markdown; *uplevel them, and develop
branding within the design system for the mail each system sends.* The rules are `docs/email.md`;
the card is `design/cards/email.html`.

**Proposed:**

- **One anatomy for every mail.** A 600px raised sheet on paper with a 3px accent rule on top;
  the system's wordmark and label; sections on soft rules; one teal primary action; a footer on
  paper that says who sent it, why you got it, and how to stop. HTML beside a complete text part,
  inline styles and tables only, drawn light, everything escaped.
- **Voices.** RAGtime: the Garamond wordmark and headline. RAGtime watch: the same wordmark with a
  mono `WATCH` label; counts before words. Recordbench, when it first mails: Didot and Iowan.
- **A new token group, `email`** (no CSS output): the mail font stacks (Inter named, never loaded),
  the 600px width, a darker faint ink (`#676b70`, because `ink-faint` is 3.9:1 on paper) and three
  signal colours with soft grounds, for the watcher's mail only.
- **RAGtime's auth mail** gets templates in the family look, `email/ragtime/`, applied by hand
  with `scripts/auth-templates.mjs`.

**Open:** the signals; whether the blog's mailing keeps its own look (newsprint, vermilion,
Caslon) or moves onto the family colours; whether the darker faint ink is for mail only or for
the whole family.

## 2026-12-14 — contextual actions (decided by Thomas), v0.3.0

Thomas, the same day: *communicate that things have contextual actions, without being verbose on
the page.* Even a "comment or ask" link can be an icon that shows only on hover. This is a family
rule, written here and in each product.

- **A per-row or per-card secondary action is an icon-only button.** It stays hidden until its row
  or card is hovered or holds keyboard focus (`:hover`, `:focus-within`), and fades in over
  `--rt-motion-reveal` (120ms). Under `prefers-reduced-motion` it appears with no fade.
- **The row says it is actionable.** On hover or focus its surface moves to `--rt-sunk` and any
  border to `--rt-ink-faint`.
- **Touch shows them always.** Where there is no hover (`@media (hover: none)`), the icons show at
  rest at `--rt-opacity-rest` (0.6).
- **The words are kept, not shown.** Each icon has an accessible name (`aria-label`) and a tooltip
  with the same full words, and a visible focus ring.
- **Not for:** a page's one primary action, which stays a visible, labelled button. A destructive
  action still goes through its confirmation. A hidden icon is never the only way to do something
  on touch.
- **Shipped as** `family-actions.css`, a class contract (`.rt-ctx`, `.rt-ctx-actions`,
  `.rt-ctx-action`) built from the family tokens. Two tokens are new: `--rt-motion-reveal` and
  `--rt-opacity-rest`. The card is `design/cards/contextual-actions.html`.

## 2026-10-15 — round 2: synced to the Recordbench cuts (decision #250)

Recordbench cut its front-page variants and the Press's single field (Recordbench decision #250,
`press-page` branch). The cards follow the app; no family token changes.

- **The Press is a page of plates.** Each investigation draws its own plate at rest, in the page's
  flow: no camera, pan, zoom, dive, open state, focus lens or light pool. Hover traces a chain;
  the draw-in plays once a session over `--motion-settle` × 2.5. The descent into an investigation
  is the page change, and the plate grows into the overview's header. `recordbench-press` is
  re-ported from `PressPlate.svelte`, with `buildField` still verbatim.
- **Press tokens retired** (not family tokens, so no release): `--press-ink-3`, `--press-shade`,
  `--press-plate-bg`, `--press-plate-clear`, `--press-toner-solid`, `--press-c-lit`, `--press-pool`,
  `--press-pool-a`, `--press-grain-*`, `--press-night`, the `--press-k/-p/-arr/-cen` axes, and
  `--motion-live`. `--rt-press`, `--rt-accent` and `--rt-font-didot` stay.
- **One front page.** Cards, Desk and Cabinet, the dev design switch and every `--desk-*` token are
  gone. This settles the bench-design half of the round-1 open call; the four alternate looks are
  still open.
- **Bench root:** the find bar, the per-row hues, the PlateArt cards and the Plates dials in settings
  are gone. The inventory card drops the Cards/Desk/Cabinet row and Cabinet's sub-11px label.

## 2026-10-15 — v0.2.1

Inter italic now ships beside the upright, so sans italics stop rendering as a slanted imitation of the upright face. The licence path in `family-fonts.css` is also corrected. No token values change.

## 2026-10-15 — round 1 rulings (ratified by Thomas in Claude Design), v0.2.0

Source: `design/index.html`, `design/cards/type.html` and `design/cards/colour.html`, pulled the same
day.

- **Type roles are ratified.** All chrome uses Inter and the system mono in every product. Display
  and reading faces stay per product. The eight-step type scale, with nothing below 11px, is shared.
- **Recordbench keeps Iowan** as its reading face. Reading is per product.
- **The family palette is ratified**, light and dark, as in v0.1.0.
- **Inter now ships in the package** (v0.2.0) as `family-fonts.css` plus `fonts/InterVariable.woff2`,
  under the SIL Open Font License. Each consumer imports it once, so that "Inter for all chrome"
  holds without a separate font dependency in each product.
- **Mockups use fixture names only.** `design/fixtures.json` lists them, and `task check` rejects any
  other name.

**Still open:** whether Recordbench keeps its four looks as alternates. Breakpoints and spacing
remain a proposal.

## 2026-10-15 — Recordbench shell: Proposal C (ratified by Thomas in Claude Design)

Source: `cards/recordbench-shell.html`, pulled from the Claude Design project the same day.

- **No separate shell bar on the Press page.** The account avatar sits in the masthead row, to
  the right of the title, at every width.
- **Desktop:** agent, settings and account sit in one cluster at the right of the title row, in
  that order.
- **Phone (below the phone breakpoint):** the dock holds icon-only slots, agent on the left and
  settings on the right. Back and Find join the dock only on inner pages. Labels survive only as
  accessible names. The dock pads by `env(safe-area-inset-bottom)` when the app runs without
  browser chrome.
- **The agent icon is a robot with two states.** Connected: teal, with a green dot. Not
  connected: dashed and grey, with a pulsing amber dot that opens the connect flow when tapped.
- **Inner pages (the card was silent on these; this is the agent's default, which Thomas
  accepted):** with no Press masthead, the avatar sits at the right end of the crumb row. The
  phone dock has four slots: Back, Find, agent, settings.
- This supersedes Proposals A and B, and the interim two-slot Back/Find dock fix.

## 2026-10-15 — v0.1.0, round 1

**Decided (Thomas):**

- One family design system for RAGtime, The Ledger, Recordbench and Investigations, and not one
  system per product.
- The tokens live in this repo, which is public. Each consumer installs it as a dependency pinned to a release tag (`github:Lawfare-Media/ragtime-design#vX.Y.Z`). An earlier draft had each consumer keep a copy of `dist/`, guarded by a hash check, and that was dropped on the same day.
- The first pass wires all four products onto the tokens.

**Proposed, not yet ruled.** These are the v0.1.0 values. Each can change in a later version.

- **Palette:** Lawfare teal `#006a72` is the single accent. Warm paper `#f5f3ee` is the page, and
  `#fbfaf7` is for raised surfaces. Hairlines are warm (`#d8d4cb`). Dark mode follows the Ledger's
  dark values.
- **Type:** the chrome uses Inter and the system mono in every product. Each product keeps its own
  display and reading face: Garamond for RAGtime, Schola for the Ledger, and Iowan and Didot for
  Recordbench.
- **Scale:** there are eight type steps in rem, and nothing is smaller than 11px. There are eight
  spacing steps.
- **Radius:** 3px by default, 0 for press surfaces, and pill for search fields and avatars.
- **Breakpoints:** two shared widths, phone below 40rem and tablet from 40rem to 64rem. They
  replace the eleven breakpoints the products use today.

**Open:**

- Whether Recordbench's four looks remain as alternates.

**Ruled after review (Thomas, same day):** dark `sunk` is `#111416`, darker than dark paper, so sunk means recessed in both modes. The Ledger's dark wells get slightly darker as a result.
