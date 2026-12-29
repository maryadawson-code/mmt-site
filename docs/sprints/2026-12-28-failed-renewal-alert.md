# 2026-12-28: failed Premium renewals recover themselves

## What happened

A monthly Premium member's American Express returned `do_not_honor` on the
December 25 renewal and again on Stripe's December 28 retry. Nobody heard.
Mary found it in the Stripe dashboard and pasted the page into a session,
which retried the charge (same decline) and emailed the member by hand from
mary@missionmeetstech.com with the hosted invoice link.

## Why nobody heard

`isMmtEvent()` in `netlify/functions/stripe-webhook.js` accepted an invoice
only when its subscription metadata said `app: mmt`, `product: mmt_premium`
or the team product. Premium subscriptions created through Stripe Payment
Links carry no metadata, so every `invoice.payment_failed` for a monthly or
annual member was logged as `FOREIGN_EVENT_IGNORED` (`no_mmt_signal`) and
the `stripe_payment_failed` branch never ran. `ops_events` holds zero
`stripe_payment_failed` rows from before this change.

## What changed

- `isMmtEvent()` also accepts an invoice when a line's price id is in the
  Premium or Agent Access whitelist (old `price.id` and new
  `pricing.price_details.price` shapes), or a line's `lookup_key` is the
  team seat key. The hard reject on a foreign `metadata.app` stays first.
- `netlify/functions/lib/failed-renewal.js` owns the `invoice.payment_failed`
  branch. First failed attempt: one email to the member, from Mary, with the
  hosted invoice link (pays with any card) and the settings page for
  changing the card on file, plus an alert to Mary with decline code, card,
  Stripe's next retry in ET and dashboard links. Later attempts: ops row
  only. Final attempt (no retry scheduled): Mary is told Stripe gave up.
- Dedupe is per invoice through `ops_events` (`details.invoice_id` and
  `details.member_emailed`), because Stripe redelivers and the event ledger
  row lands only after the handler returns. A refused `sendEmail()` is
  recorded as `member_emailed: false` with the reason, never as sent.
- Tests: `tests/unit/failed-renewal.test.js`, dates pinned to 2026-12-25.

## Left as is

`past_due` still drops the member to free in `mp_users` the moment the
first charge fails, while Stripe keeps retrying for weeks. Keeping Premium
open during the retry window is Mary's product call and was asked
separately; the member email says the pages stay locked until payment
clears, which is true today.
