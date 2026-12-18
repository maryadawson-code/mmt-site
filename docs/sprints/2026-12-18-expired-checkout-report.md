# 2026-12-18: expired Premium checkouts reach Mary

## Why

Two MMT Premium Checkout sessions from the $199/year payment link expired unpaid in a month (Nov 22, an Amazon Pay attempt that was never completed; Dec 15, a card declined for insufficient funds, though that buyer paid three minutes later under a second customer record). Nobody knew until Mary read the Stripe dashboard. `stripe-webhook.js` handles `invoice.payment_failed` only; nothing listened for an expired session.

## What shipped

- `netlify/functions/expired-checkout-report.js`, daily at 13:40 UTC. Claims the day through `lib/cron-claim.js` before any Stripe call. One email to Mary only when something is new; the Blobs ledger (`lib/fetch-cache.js`) is written only after `sendEmail()` returned `success: true`, so a rejected send is retried the next day. One `ops_events` row per run, `event_type: expired_checkout_report`, with counts and skip reasons.
- `netlify/functions/lib/expired-checkouts.js`: the logic. Premium means the session's `payment_link` is the published link (`netlify/functions/data/premium-payment-link.json`) or a line item is on a founding price (`lib/stripe-price-classification.js`). Skips a session whose email already holds an active or trialing subscription or completed a paid session later. Three-day lookback with a floor of 2026-11-20.
- `scripts/expired-checkout-dry-run.js`: reads the live account, prints reportable and skipped, writes nothing. `netlify dev:exec -- node scripts/expired-checkout-dry-run.js --days 30`.
- `tests/unit/expired-checkout-report.test.js`, fixtures pinned to 2026-12-18.

## What the live account taught

- `customers.list({ email })` and the Checkout `customer_details.email` filter are case-sensitive. The Dec 15 buyer's records carry capitals and the lowercase lookup found nothing, so the first dry run reported a paying member. `customers.search` with `email:'...'` ignores case and found both of her customer records.
- An expired subscription-mode Checkout session has `payment_intent: null`. The attempt lives on the session's customer: a failed charge inside the session window, `failure_code` and `outcome.reason` (`card_declined` / `insufficient_funds` for Dec 15; `payment_intent_payment_attempt_expired` on an `amazon_pay` charge for Nov 22).

## Dry run, 2026-12-18

30-day window: 6 expired sessions, 4 Premium. Reportable: the Nov 22 session (Amazon Pay attempt expired). Skipped: the Dec 15 session (active subscription) and two sessions with no email. Default 3-day window: only the Dec 15 session, skipped.
