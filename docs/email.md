# Email in the RAGtime family

Every system in the family that mails a person follows this page. It is the family's chrome rule
applied to mail: the anatomy and the foundations are shared, and each system keeps its own voice.
The card is `design/cards/email.html`; the tokens are `email` in `tokens/family.json`.

Proposed 2026-12-14, not yet ruled (see `decisions.md`).

## Who sends what

| System | Sends | From | Built in |
|---|---|---|---|
| **RAGtime** | the sign-in link (and the sign-up confirmation) | `RAGtime <ragtime@ragtime.lawfaremedia.org>` | the accounts project's auth templates; source in `email/ragtime/` here |
| **RAGtime watch** | the daily digest; one mail per piece of feedback a person files | `RAGtime watch <watch@watch.lawfaremedia.org>` | `ragtime-watch`, `reasoner/watch/mailhtml.py` |
| **Agents of Interest** (the blog) | an editor's mailing: a note and the posts it points to | `Agents of Interest <agents-of-interest@ragtime.lawfaremedia.org>` | `lawfare-web`, `src/lib/mailing.ts` |
| **Recordbench**, **Investigations**, the console | nothing today | | a first mail follows this page |

## What every mail does

1. **Two parts.** HTML and a plain-text part with the same words. A client that drops the HTML
   shows the text, so the text is complete, not a stub.
2. **Built from what every client keeps.** Inline styles; tables for layout; no scripts, no
   stylesheet, no web fonts, no remote images. Every cell sets its own `font-family` and
   `background`: Outlook does not inherit a font into a table, and a client that darkens mail
   keeps text and ground apart only where a ground is set.
3. **Drawn light, and says so.** `<meta name="color-scheme" content="light only">` and
   `supported-color-schemes`. The family's dark palette is for pages, not mail.
4. **One sheet, 600px.** `max-width:600px` on the sheet, and a conditional `<!--[if mso]>` table
   that holds it at 600 in Outlook on Windows. Narrows on a phone with no media query.
5. **A preheader.** One hidden line after `<body>` that an inbox shows after the subject: the
   mail's gist in numbers or words ("7 open · 1 job failing · 0 resolved").
6. **Escaped.** Everything that comes from a database or a person is HTML-escaped. Links are
   absolute, `https:` or `mailto:` only.
7. **The footer says who sent it and why you got it**, and how to stop when a person can.

## Anatomy

```
paper ─────────────────────────────────────────────────────────────
  ┌ raised sheet, 1px rule, 3px radius ───────────────────────────┐
  │ 3px top rule in the system's accent                            │
  │ WORDMARK  label                              KIND · dateline   │
  │ ───────────────────────── rule ─────────────────────────────── │
  │ body: sections, each a 13px semibold title and a soft rule     │
  │ the one primary action, a teal button                          │
  ├──────────────────────────── rule ─────────────────────────────┤
  │ footer on paper, 12px, ink-soft: who, why, how to stop         │
  └────────────────────────────────────────────────────────────────┘
```

## Foundations

| Role | Value | Token |
|---|---|---|
| Ground | `#f5f3ee` paper; the sheet `#fbfaf7` raised; wells `#efece5` sunk | `color.light.*` |
| Ink | `#1d2125`; secondary `#4a4f55`; faint `#676b70` | `color.light.ink`, `ink-soft`, `email.ink-faint` |
| Rules | `#d8d4cb` around the sheet; `#e9e5dc` between rows | `color.light.rule`, `rule-soft` |
| Accent | `#006a72` teal for links, the button, the top rule; `#dcebea` behind a chip | `color.light.accent`, `accent-soft` |
| Sans | the system sans, Inter named but never loaded | `email.font-ui` |
| Mono | ids, times, job and event names | `email.font-mono` |
| Sizes | 11px labels (the floor), 12px meta, 14–15px body, 22–28px headline and counts | `text.*`, rounded to px |
| Radius | 3px on the sheet, chips and the button | `radius.default` |

**Faint ink is darker in mail.** The family's `ink-faint` is 4.1:1 on raised and 3.9:1 on paper.
Mail sets 11–12px text that a reader cannot zoom the way a page can, so mail uses `#676b70`,
which passes 4.5:1 on raised, paper and sunk.

**Signals are the watcher's.** `email.signal-fail`, `-warn` and `-ok`, each with a soft ground,
mark state in the watcher's mail: a failed job, a ticket, a job that ran. No other mail uses
them; the one live colour stays teal everywhere else.

## Voices

The anatomy is shared. What changes per system is the wordmark, the label beside it and the
headline face.

| System | Wordmark | Label | Headline | Primary action |
|---|---|---|---|---|
| **RAGtime** | "RAGtime" in Garamond, 26px | none | Garamond, 24px | "Sign in to RAGtime" |
| **RAGtime watch** | "RAGtime" in Garamond, 24px | `WATCH` in mono, teal, spaced | numbers, in the sans, 28px | "Open it in the console" |
| **Agents of Interest** | its own masthead in Caslon, 40px | "The log, from the blog" | Caslon | "Read it on the blog" |

**Agents of Interest keeps its own look in mail.** It is an editorial product with a look of its
own on the site (newsprint paper, one vermilion, Caslon and Georgia), and its mailing carries that
look already. It follows the rules above, and the footer rule in full (who, why, how to leave).
What it does not share is the family's colours or the sans. Whether it should move onto them is
an open question in `decisions.md`.

**Recordbench**, when it first mails, takes "Recordbench" in Didot as the wordmark and Iowan for a
headline, on the same anatomy.

## The watcher's voice

The watcher is an instrument, so its mail reads like one:

- **Counts before words.** The digest opens on a row of four numbers: open, jobs failing,
  resolved, reports. A non-zero failing count is in the fail colour.
- **What needs a look goes first.** A failed or missed job sits above the open items.
- **Repeated items fold.** Open items of one kind and state become one line with their short ids
  and the age of the oldest.
- **Times are local and relative.** "19d", then "24 Nov 19:28" in mono, in the site's time zone.
- **Plumbing goes last and small.** Event and notification counts close the mail at 12px.
- **A feedback mail leads with the person's words**, in Garamond, then the facts in a labelled
  list, then one button.

## RAGtime's sign-in mail

`email/ragtime/magic-link.html` and `email/ragtime/confirm-signup.html` are the accounts
project's auth templates, in Supabase's template language (`{{ .ConfirmationURL }}`). The
subjects are in `email/ragtime/README.md`, with the call that applies them.
