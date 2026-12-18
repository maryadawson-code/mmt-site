#!/usr/bin/env node
// ============================================================================
// scripts/expired-checkout-dry-run.js — read the live Stripe account the way
// expired-checkout-report does and print what it would report and what it
// would skip. Sends nothing, writes nothing (no ledger, no ops_events).
//
//   netlify dev:exec -- node scripts/expired-checkout-dry-run.js            # 3-day window
//   netlify dev:exec -- node scripts/expired-checkout-dry-run.js --days 30  # wider (floor still applies)
//
// Prints session ids, emails and the failure note: that is the point of the
// report, so run it where the output stays with Mary.
// ============================================================================

const Stripe = require("stripe");
const { collectExpiredCheckouts, FLOOR_ISO } = require("../netlify/functions/lib/expired-checkouts");

const daysArg = process.argv.indexOf("--days");
const lookbackDays = daysArg > -1 ? Number(process.argv[daysArg + 1]) : undefined;

(async () => {
  if (!process.env.STRIPE_SECRET_KEY) { console.error("STRIPE_SECRET_KEY is not set; run under netlify dev:exec"); process.exit(2); }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const now = new Date();
  const readOnlyLedger = { get: async () => null, set: async () => {} };
  const r = await collectExpiredCheckouts({ stripe, ledger: readOnlyLedger, now, lookbackDays });
  console.log(`window ${r.window_start} to ${now.toISOString()} (floor ${FLOOR_ISO}); expired sessions scanned: ${r.scanned}; premium: ${r.premium}`);
  console.log(`\nREPORTABLE (${r.report.length})`);
  for (const x of r.report) console.log(`  ${x.id}  ${x.email}  expired ${x.expired_at}  ${x.failure}\n    ${x.follow_up}`);
  console.log(`\nSKIPPED (${r.skipped.length})`);
  for (const x of r.skipped) console.log(`  ${x.id}  ${x.email || "(no email)"}  expired ${x.expired_at}  ${x.reason}`);
  console.log("\nDry run: no email sent, no ledger or ops_events written.");
})().catch((e) => { console.error(e.message); process.exit(1); });
