#!/usr/bin/env node
// ============================================================================
// scripts/stripe-setup-billing-portal.js — make sure the Stripe Customer
// Portal members land in lets them cancel. Idempotent. Dry run by default.
//
//   netlify dev:exec -- node scripts/stripe-setup-billing-portal.js          # report
//   netlify dev:exec -- node scripts/stripe-setup-billing-portal.js --apply  # create or repair
//
// The member portal configuration is code (netlify/functions/lib/
// billing-portal-config.js); billing-portal.js and create-premium-checkout.js
// create every session with it, so a redeploy self-heals. This script exists
// so the fix can be applied and checked without waiting for a member to open
// the portal, and it also reports the account's dashboard DEFAULT
// configuration, which is what any session created without `configuration`
// would still get.
//
// Prints ids and feature flags. Never prints a key, an email or a name.
// ============================================================================

const Stripe = require("stripe");
const portal = require("../netlify/functions/lib/billing-portal-config");

const APPLY = process.argv.includes("--apply");

function describe(label, cfg) {
  if (!cfg) { console.log(`${label}: none`); return; }
  const f = cfg.features || {};
  const cancel = f.subscription_cancel || {};
  console.log(`${label}: ${cfg.id} active=${cfg.active !== false} default=${cfg.is_default === true}`);
  console.log(`  cancel=${cancel.enabled === true} mode=${cancel.mode || "-"} payment_method_update=${!!(f.payment_method_update && f.payment_method_update.enabled)} invoice_history=${!!(f.invoice_history && f.invoice_history.enabled)}`);
  const missing = portal.missingFeatures(cfg);
  console.log(`  missing: ${missing.length ? missing.join(", ") : "nothing"}`);
}

async function main() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { console.error("STRIPE_SECRET_KEY is not set (run under netlify dev:exec)."); process.exit(2); }
  const stripe = new Stripe(key);
  const siteUrl = process.env.URL || "https://missionmeetstech.com";

  const page = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const rows = page.data || [];
  describe("Dashboard default configuration", rows.find((c) => c.is_default === true) || null);
  describe("MMT member portal configuration", rows.find((c) => c.metadata && c.metadata.mmt_key === portal.PORTAL_KEY) || null);

  const result = await portal.ensurePortalConfiguration(stripe, { siteUrl, apply: APPLY });
  console.log(`${APPLY ? "Result" : "Plan"}: ${result.action}${result.id ? ` ${result.id}` : ""}${result.missing.length ? ` (missing: ${result.missing.join(", ")})` : ""}`);
  if (!APPLY && result.action.startsWith("would_")) console.log("Re-run with --apply to make the change.");
  if (APPLY) {
    const after = await portal.findPortalConfiguration(stripe);
    describe("After", after);
    if (!portal.hasRequiredFeatures(after)) { console.error("Configuration still lacks required features."); process.exit(1); }
  }
}

main().catch((err) => { console.error("stripe-setup-billing-portal failed:", err.message); process.exit(1); });
