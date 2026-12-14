# Email in the RAGtime family

Every system in the family that mails a person follows this page. It is the family's chrome rule
applied to mail: the anatomy and the foundations are shared, and each system keeps its own voice.
The card is `design/cards/email.html`; the tokens are `email` in `tokens/family.json`.

Ruled 2026-12-14 (see `decisions.md`).

## Who sends what

| System | Sends | From | Built in |
|---|---|---|---|
| **RAGtime** | the sign-in link, the sign-up confirmation, an invitation, an account recovery | `RAGtime <ragtime@ragtime.lawfaremedia.org>` | `ragtime-worker`, `worker/auth-mail.js`, called by the accounts project's Send Email hook (its decision 0002) |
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
| Ink | `#1d2125`; secondary `#4a4f55`; faint `#676b70` | `color.light.ink`, `ink-soft`, `ink-faint` |
| Rules | `#d8d4cb` around the sheet; `#e9e5dc` between rows | `color.light.rule`, `rule-soft` |
| Accent | `#006a72` teal for links, the button, the top rule; `#dcebea` behind a chip | `color.light.accent`, `accent-soft` |
| Sans | the system sans, Inter named but never loaded | `email.font-ui` |
| Mono | ids, times, job and event names | `email.font-mono` |
| Sizes | 11px labels (the floor), 12px meta, 14–15px body, 22–28px headline and counts | `text.*`, rounded to px |
| Radius | 3px on the sheet, chips and the button | `radius.default` |

**Faint ink passes 4.5:1.** Mail sets 11–12px text a reader cannot zoom, which is how the old
`ink-faint` (#767a7f, 3.9:1 on paper) was caught. The ruling darkened it for the whole family:
`#676b70` now passes on raised, paper and sunk.

**Signals mark state.** `color.signal-fail`, `-warn` and `-ok`, each with a soft ground, are family
colours (light and dark). In mail they mark a failed job, a ticket, a job that ran; the watcher's
mail is their first use. They never stand in for the accent, which stays teal.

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
What it does not share is the family's colours or the sans, and that is ruled (2026-12-14): its
mail matches its site.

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

## Sending

How every family system sends, so that a mail arrives and a mail that does not is noticed.
Ruled 2026-12-14.

- **One provider, through its API.** Resend, by HTTPS, from the system's own code. Never a
  provider's SMTP send with a template held in a dashboard: that has no review, no history and
  no test. RAGtime's sign-in mail left SMTP for this reason (ragtime-worker decision 0002).
- **Templates in git, rendered by the system's own code**, in its own language, against these
  rules. There is no shared mail service: at this volume it would be one more thing to run and
  page on.
- **A sending subdomain per product, never the bare `lawfaremedia.org`:**
  `ragtime.lawfaremedia.org` (RAGtime's sign-in mail, the blog) and `watch.lawfaremedia.org` (the
  watcher). Each carries Resend's SPF (`send.`) and DKIM (`resend._domainkey.`) records.
- **A key per system**, sending access only, limited to its domain. One leak exposes one sender,
  and one key can be revoked alone.
- **Tags on every send:** `system` (`ragtime`), `stream` (`auth`, `watch`, `blog`) and, where it
  helps, `action`. Resend sends them back on its delivery webhooks, and the watcher files a
  bounce or complaint under its stream (ragtime-watch decision 0030). A tag value is letters,
  digits, `_` and `-` only, and never an address.
- **An idempotency key on every send**, from the thing that caused it (the hook's webhook id, a
  mailing and its recipient), so a retry is never a second mail.
- **Delivery comes back to the watcher.** Bounces, complaints, failures and delays reach
  `POST /v1/mail-events`. A bounce opens a ticket on its stream; a burst pages (5 bounces or
  failures in an hour; 3 failed sign-in sends in 15 minutes).
- **Leave Resend's suppression list alone.** An address that bounced hard or complained is
  suppressed, and a send to it does not go. Take one off only when its owner asks.

**DMARC.** Checked 2026-12-14: neither subdomain has its own `_dmarc` record, so both take the
organisation's policy (`lawfaremedia.org`: `p=quarantine`). Mail passes, because Resend's DKIM
signature aligns with the organisation domain, but no report is sent anywhere, so a failing or
spoofed sender goes unseen. Add one record per subdomain, with a reporting address the team
reads:

```
_dmarc.ragtime.lawfaremedia.org  TXT  "v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:<reports address>"
_dmarc.watch.lawfaremedia.org    TXT  "v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:<reports address>"
```

## Each repository checks the rules

A mail client breaks these rules silently, so each sender has a check in its own CI:

| Sender | Check |
|---|---|
| RAGtime sign-in mail | `ragtime-worker` `worker/auth-mail.test.js`: every kind of mail is light only, has its text part, and has no remote content; signature, idempotency and escaping |
| RAGtime watch | `ragtime-watch` `reasoner/tests/test_mail.py`: the HTML part beside the unchanged text, light only, no remote content, escaped, tagged `watch` |
| Agents of Interest | `lawfare-web` `scripts/check-mail-rules.mjs`: light only, HTML and text, no remote content, tagged `blog` |

## RAGtime's sign-in mail

The words of the sign-in link, the sign-up confirmation, an invitation and an account recovery
are in `ragtime-worker`, `worker/auth-mail.js`. The card's samples are rendered from it. A change
to them is a pull request there.
