# 2026-12-21: the Stripe portal had no cancel button

## What happened

A Premium member emailed mary@ asking to cancel: the Stripe page the dashboard
sent her to showed no cancel option. Both callers that open the Stripe Customer
Portal (`netlify/functions/billing-portal.js` and the already-subscribed branch
of `create-premium-checkout.js`) created sessions without a `configuration`, so
Stripe used the dashboard's default portal configuration, and that default had
"Cancel subscriptions" switched off. The dashboard copy promised "Manage your
subscription, update billing, or cancel." A dashboard toggle is not code:
nothing in the repo could see it, test it, or keep it from regressing.

## What changed

- `netlify/functions/lib/billing-portal-config.js`: the member portal
  configuration as code. `ensurePortalConfiguration(stripe)` finds the
  MMT-owned configuration by `metadata.mmt_key = member_portal`, creates it when
  missing, repairs it when a required feature drifted off, caches the id per
  Lambda, and returns it. Required features: cancel at period end with a reason
  prompt, payment method update, invoice history, customer email/name/address.
- Both portal callers pass `configuration: portal.id` on every
  `billingPortal.sessions.create`. `tests/unit/billing-portal-config.test.js`
  pins the feature contract and fails if either caller drops the parameter.
- `scripts/stripe-setup-billing-portal.js [--apply]`: reports the dashboard
  default and the MMT configuration, creates or repairs the MMT one on
  `--apply`. The first deploy self-heals on the first portal open; the script
  exists so the fix can be applied and checked without waiting for a member.
- `scripts/stripe-cancel-member.js <email> [--apply] [--now]`: finds the
  customer through `customers.search` (case-insensitive), prints plan interval,
  amount and period end, and cancels at period end on `--apply`. This is how
  support cancels for someone who asks by email.

## Still open at the time of writing

The session that wrote this had no Stripe credential, so the member's
subscription was not cancelled from here and her plan interval was not read.
Run `scripts/stripe-cancel-member.js` for her address (report first, then
`--apply`), then reply to her email.

## Rule

A Stripe Customer Portal session is created with the configuration in
`lib/billing-portal-config.js`, never with the dashboard default.
