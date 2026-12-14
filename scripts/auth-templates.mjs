#!/usr/bin/env node
// Prints the body of a Supabase Management API auth-config PATCH that sets RAGtime's sign-in
// and sign-up confirmation mails from email/ragtime/. It sends nothing: pipe it to the call in
// email/ragtime/README.md.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../email/ragtime/', import.meta.url).pathname;
const read = (f) => readFileSync(join(dir, f), 'utf8');

process.stdout.write(JSON.stringify({
  mailer_subjects_magic_link: 'Your RAGtime sign-in link',
  mailer_templates_magic_link_content: read('magic-link.html'),
  mailer_subjects_confirmation: 'Confirm your RAGtime account',
  mailer_templates_confirmation_content: read('confirm-signup.html'),
}) + '\n');
