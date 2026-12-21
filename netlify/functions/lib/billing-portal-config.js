// ============================================================================
// billing-portal-config.js — the Stripe Customer Portal configuration every
// member portal session is created with.
//
// Why this exists (2026-12-21): a member wrote in that the portal "has no
// option to cancel". Both portal callers (billing-portal.js and the
// already-subscribed branch of create-premium-checkout.js) created sessions
// with no `configuration`, so Stripe used the dashboard default, and that
// default had "Cancel subscriptions" switched off. A dashboard toggle is not
// code: nothing in the repo could see it, test it, or stop it regressing.
//
// So the portal features MMT promises ("Manage your subscription, update
// billing, or cancel") live here, as code. `ensurePortalConfiguration()`
// finds the MMT-owned configuration by metadata, creates it when it is
// missing, re-enables anything that drifted, and returns its id. Callers pass
// that id as `configuration` on every sessions.create.
//
// One Stripe list call per cold Lambda; the id is cached in module scope.
// ============================================================================

const PORTAL_KEY = "member_portal";
const PORTAL_VERSION = "2026-12-21";

const CANCELLATION_REASONS = [
  "too_expensive",
  "missing_features",
  "unused",
  "switched_service",
  "too_complex",
  "low_quality",
  "other",
];

/** The features every member portal session must expose. */
function desiredFeatures() {
  return {
    subscription_cancel: {
      enabled: true,
      mode: "at_period_end",
      proration_behavior: "none",
      cancellation_reason: { enabled: true, options: CANCELLATION_REASONS },
    },
    payment_method_update: { enabled: true },
    invoice_history: { enabled: true },
    customer_update: { enabled: true, allowed_updates: ["email", "name", "address"] },
  };
}

function desiredBusinessProfile(siteUrl) {
  return {
    headline: "Mission Meets Tech Premium",
    privacy_policy_url: `${siteUrl}/privacy`,
    terms_of_service_url: `${siteUrl}/terms`,
  };
}

/** True when a configuration already exposes every feature we require. */
function hasRequiredFeatures(config) {
  const f = (config && config.features) || {};
  const cancel = f.subscription_cancel || {};
  return Boolean(
    config && config.active !== false &&
    cancel.enabled === true &&
    cancel.mode === "at_period_end" &&
    f.payment_method_update && f.payment_method_update.enabled === true &&
    f.invoice_history && f.invoice_history.enabled === true
  );
}

/** A human list of what a configuration is missing (for the setup script and ops events). */
function missingFeatures(config) {
  const f = (config && config.features) || {};
  const out = [];
  if (!config || config.active === false) out.push("active");
  if (!f.subscription_cancel || f.subscription_cancel.enabled !== true) out.push("subscription_cancel");
  else if (f.subscription_cancel.mode !== "at_period_end") out.push("subscription_cancel.mode=at_period_end");
  if (!f.payment_method_update || f.payment_method_update.enabled !== true) out.push("payment_method_update");
  if (!f.invoice_history || f.invoice_history.enabled !== true) out.push("invoice_history");
  return out;
}

function isMmtPortal(config) {
  return Boolean(config && config.metadata && config.metadata.mmt_key === PORTAL_KEY);
}

/** Find the MMT-owned configuration among the account's active ones, or null. */
async function findPortalConfiguration(stripe) {
  const page = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const rows = (page && page.data) || [];
  return rows.find(isMmtPortal) || null;
}

let cachedId = null;

/**
 * Return the id of a portal configuration that exposes cancel, payment method
 * and invoice history. Creates or repairs the MMT-owned configuration as needed.
 *
 * @param {object} stripe  Stripe client
 * @param {{ siteUrl?: string, apply?: boolean }} [opts]  apply:false only reports (setup script dry run)
 * @returns {Promise<{ id: string|null, action: "reused"|"updated"|"created"|"would_update"|"would_create", missing: string[] }>}
 */
async function ensurePortalConfiguration(stripe, opts = {}) {
  const siteUrl = opts.siteUrl || process.env.URL || "https://missionmeetstech.com";
  const apply = opts.apply !== false;
  if (apply && cachedId) return { id: cachedId, action: "reused", missing: [] };

  const existing = await findPortalConfiguration(stripe);
  const params = {
    features: desiredFeatures(),
    business_profile: desiredBusinessProfile(siteUrl),
    default_return_url: `${siteUrl}/premium/dashboard.html`,
    metadata: { mmt_key: PORTAL_KEY, mmt_version: PORTAL_VERSION },
  };

  if (existing && hasRequiredFeatures(existing)) {
    cachedId = existing.id;
    return { id: existing.id, action: "reused", missing: [] };
  }
  if (existing) {
    const missing = missingFeatures(existing);
    if (!apply) return { id: existing.id, action: "would_update", missing };
    const updated = await stripe.billingPortal.configurations.update(existing.id, { ...params, active: true });
    cachedId = updated.id;
    return { id: updated.id, action: "updated", missing };
  }
  if (!apply) return { id: null, action: "would_create", missing: ["configuration"] };
  const created = await stripe.billingPortal.configurations.create(params);
  cachedId = created.id;
  return { id: created.id, action: "created", missing: [] };
}

/** Test seam: forget the warm-Lambda cache. */
function resetPortalConfigurationCache() {
  cachedId = null;
}

module.exports = {
  PORTAL_KEY,
  PORTAL_VERSION,
  CANCELLATION_REASONS,
  desiredFeatures,
  hasRequiredFeatures,
  missingFeatures,
  findPortalConfiguration,
  ensurePortalConfiguration,
  resetPortalConfigurationCache,
};
