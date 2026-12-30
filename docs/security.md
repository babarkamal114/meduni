# Signing in, and limits

## A code at every sign-in

1. Someone gives their email and password. The password is checked, but nobody is signed in yet.
2. A six-digit code goes to their email. It works for 10 minutes and allows five tries.
3. The right code opens the session, and also confirms the address if it was not confirmed before.

The sessions that got past step 3 are listed in `approved_sessions`. The site ignores any other session, so a password on its own is not enough, even for someone who talks to Supabase directly.

**Nobody can sign in if emails do not send.** Keep both Microsoft and Resend set up, and send yourself a test from Emails in admin after changing either one. On your own computer, with no email service set up, the code is written in the terminal.

### Putting it live

Run `supabase/migrations/20261231100000_sign_in_codes_and_rate_limits.sql` as soon as this version is live. Until then the code page works, but the list of approved sessions is not checked. People who are signed in when you run it stay signed in.

### Locked out?

There is no back door on purpose. If email is down, fix the email settings, or put the previous version live again.

## Limits

All in `src/lib/security/limits.ts`. Change a number there and deploy.

They are counted in the `rate_limits` table in your own database, so they cost nothing extra and hold across every server. Addresses are scrambled before they are stored. If the table is missing, each server counts for itself.

There is also a wide limit on every page (1,000 a minute from one address) and on `/api` (300 a minute). Stripe and the reminder timer are left out.

Limits stop guessing, spam and runaway scripts. They do not stop a DDoS, because the requests still arrive. Vercel's firewall does that part, on every plan.
