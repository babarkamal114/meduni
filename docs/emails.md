# Emails

Preview every email, send yourself a test and see what was sent at `/admin/emails`.

## 1. Database

Run `supabase/migrations/20261227120000_emails_and_invoices.sql` in the Supabase SQL editor. It adds the email log and invoices. Without it, tickets still arrive, but there are no invoices or reminders.

## 2. Microsoft

Put these in `.env.local`, and on the live server:

```
MICROSOFT_TENANT_ID=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=   # the secret's Value, not its ID
MICROSOFT_SENDER=          # a real mailbox, such as info@meduni.co.uk
```

The app needs the **Mail.Send application** permission, with admin consent or limited to that mailbox in Exchange Online. Restart, open `/admin/emails` and choose **Send me a test**. If it fails, the page says why.

Keep `RESEND_API_KEY`. Resend sends the news emails, and takes over if Microsoft fails.

## 3. Stripe

The webhook at `/api/webhooks/stripe` needs two events: `payment_intent.succeeded` and `charge.refunded`.

Anyone can buy a ticket or a paid course without an account. Once Stripe confirms the payment, the site makes the account and emails the ticket or course with a **Choose a password** button. The webhook does this even if the buyer closes the page, so it has to be working on the live site.

## 4. Reminders

Something has to call the site every 10 minutes. Supabase can do it, whatever host you use.

1. Make a long random secret and set it as `CRON_SECRET` on the live server.
2. In Supabase, turn on the `pg_cron` and `pg_net` extensions.
3. Run this with your own secret in it:

```sql
select cron.schedule('meduni-emails', '*/10 * * * *', $$
  select net.http_get(
    url := 'https://www.meduni.co.uk/api/cron/emails',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET'),
    timeout_milliseconds := 60000
  );
$$);
```

To stop it: `select cron.unschedule('meduni-emails');`

## 5. Supabase

Under Authentication, keep **Confirm email** off. The site sends its own code.

## VAT

Invoices show no VAT until `COMPANY_VAT_NUMBER` is set. Then they show 20% VAT as part of the price. Only set it if the company is registered for VAT.

## Changing the wording

All the emails are in `src/lib/email/templates/emails.tsx`. The layout is in `kit.tsx` beside it.
