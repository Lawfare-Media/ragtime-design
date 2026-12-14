# RAGtime's auth mail

The accounts project sends two mails through its SMTP sender: the sign-in link (Supabase's
"magic link") and the sign-up confirmation. These files are their templates, in the family's
email look (`docs/email.md`). Supabase fills in `{{ .ConfirmationURL }}` and `{{ .SiteURL }}`.

| Mail | Subject | Template |
|---|---|---|
| Sign-in link | Your RAGtime sign-in link | `magic-link.html` |
| Sign-up confirmation | Confirm your RAGtime account | `confirm-signup.html` |

## Applying them

Nothing applies these on merge. A person with the project's Management API token runs, from the
repo root, with the token injected rather than typed:

```sh
node scripts/auth-templates.mjs | curl -sS -X PATCH \
  "https://api.supabase.com/v1/projects/$PROJECT_REF/config/auth" \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H "Content-Type: application/json" --data-binary @-
```

Then send yourself a sign-in link and read it in Gmail and Apple Mail before anyone else gets one.
Before the first PATCH, save what is there now (`GET` on the same address returns the four keys),
so the change can be undone with the saved values.
