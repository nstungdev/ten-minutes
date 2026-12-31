# 0003. Use Supabase for the account and its data

- Date: 2026-12-31
- Issue: #57

## Context
Phrases and words should follow me between devices. The app is a static site with no server, I am its only user, and it must cost nothing to run.

## Decision
Supabase, on its Free plan. The browser can call its sign-in and Postgres database directly, so there is no backend to write. Turso and Cloudflare D1 would usually need one. Firestore can also be called from the browser, but it is not SQL and is harder to move away from.

I sign in with a password. An email link would open in Safari on an iPhone, and the Home Screen app does not share Safari's storage.

## Setup
1. Create a Supabase project. In its sign-in settings, turn off new sign-ups. Then add one user by hand.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `src/ten-minutes/.env.local` and in Netlify, then deploy again.

## Consequences
- The publishable key is visible to every visitor. Only turned-off sign-ups and row level security protect the project, so every table needs row level security. Never put the secret key in the app.
- A Free project can be paused after 7 days of low activity. It can be restored for 90 days.
- The library adds about 60 kB (gzip) to the app.
- Revisit this if the Free plan changes or pausing gets in the way.
