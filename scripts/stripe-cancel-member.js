#!/usr/bin/env node
// ============================================================================
// scripts/stripe-cancel-member.js — look up a member's Stripe subscription by
// email, report the plan (monthly or annual, amount, period end), and on
// --apply cancel it at the end of the paid period. Dry run by default.
//
//   netlify dev:exec -- node scripts/stripe-cancel-member.js <email>            # report only
//   netlify dev:exec -- node scripts/stripe-cancel-member.js <email> --apply    # cancel at period end
//   netlify dev:exec -- node scripts/stripe-cancel-member.js <email> --apply --now   # cancel immediately
//
// Lookup goes through customers.search (case-insensitive); customers.list
// with {email} misses a record typed with capitals (CLAUDE.md, 2026-12-18).
// The webhook and the hourly stripe-subscriber-sync bring mp_users along.
// Prints ids, plan and dates. Never prints a key or the address it was given.
// ============================================================================

const Stripe = require("stripe");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const NOW = args.includes("--now");
const email = (args.find((a) => !a.startsWith("--")) || "").trim().toLowerCase();

const ACTIVE = ["active", "trialing", "past_due", "unpaid", "paused"];

function intervalLabel(price) {
  const r = (price && price.recurring) || {};
  if (r.interval === "year" && (r.interval_count || 1) === 1) return "annual";
  if (r.interval === "month" && (r.interval_count || 1) === 1) return "monthly";
  return r.interval ? `every ${r.interval_count || 1} ${r.interval}(s)` : "one-time";
}

function day(ts) { return ts ? new Date(ts * 1000).toISOString().slice(0, 10) : "-"; }

async function main() {
  if (!email || !email.includes("@")) { console.error("Usage: stripe-cancel-member.js <email> [--apply] [--now]"); process.exit(2); }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { console.error("STRIPE_SECRET_KEY is not set (run under netlify dev:exec)."); process.exit(2); }
  const stripe = new Stripe(key);

  const safe = email.replace(/['\\]/g, "");
  const found = await stripe.customers.search({ query: `email:'${safe}'`, limit: 10 });
  const customers = found.data || [];
  if (customers.length === 0) { console.log("No Stripe customer matches that email."); process.exit(1); }

  let acted = 0;
  for (const c of customers) {
    console.log(`Customer ${c.id} created ${day(c.created)}`);
    const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: 20 });
    for (const s of subs.data || []) {
      const item = (s.items && s.items.data && s.items.data[0]) || {};
      const price = item.price || {};
      const amount = typeof price.unit_amount === "number" ? `${(price.unit_amount / 100).toFixed(2)} ${String(price.currency || "").toUpperCase()}` : "-";
      console.log(`  Subscription ${s.id} status=${s.status} plan=${intervalLabel(price)} amount=${amount} period_end=${day(s.current_period_end)} cancel_at_period_end=${s.cancel_at_period_end === true}${s.canceled_at ? ` canceled_at=${day(s.canceled_at)}` : ""}`);
      if (!ACTIVE.includes(s.status) || s.cancel_at_period_end) continue;
      if (!APPLY) { console.log(`    would cancel ${NOW ? "immediately" : "at period end"} (re-run with --apply)`); continue; }
      const updated = NOW
        ? await stripe.subscriptions.cancel(s.id, { cancellation_details: { comment: "Cancelled by MMT support at the member's request" } })
        : await stripe.subscriptions.update(s.id, { cancel_at_period_end: true, cancellation_details: { comment: "Cancelled by MMT support at the member's request" } });
      acted += 1;
      console.log(`    cancelled: status=${updated.status} cancel_at_period_end=${updated.cancel_at_period_end === true} access_until=${day(updated.cancel_at || updated.current_period_end)}`);
    }
  }
  if (APPLY && acted === 0) console.log("Nothing to cancel: no active subscription without a pending cancellation.");
}

main().catch((err) => { console.error("stripe-cancel-member failed:", err.message); process.exit(1); });
