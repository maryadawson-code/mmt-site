require("./stripe-ids"); // expand consolidated STRIPE_IDS into process.env (must load before Stripe ID reads)
// ============================================================================
// expired-checkouts.js — find MMT Premium checkouts that expired unpaid so
// Mary can follow up while the lead is warm.
//
// Why (2026-12-18): two Premium Checkout sessions expired unpaid in a month
// (Nov 22, Amazon Pay authentication never completed; Dec 15, card declined)
// and nobody knew until Mary read the Stripe dashboard. stripe-webhook.js
// handles invoice.payment_failed only; nothing listens for an expired session.
//
// This module is the logic; expired-checkout-report.js is the daily handler.
// Everything here is injectable (stripe client, ledger, clock) so the unit
// test runs on date-pinned fixtures and scripts/expired-checkout-dry-run.js
// can read the live account without writing anything.
//
// Rules:
//   - a session counts as Premium when its payment_link is the published link
//     (netlify/functions/data/premium-payment-link.json) or a line item is on
//     a founding price (lib/stripe-price-classification.js). Neither id is
//     written here.
//   - a session is skipped when a customer with the same email (found through
//     customers.search, which ignores case) already has
//     an active (or trialing) subscription, or a paid Checkout session created
//     after it. The Dec 15 buyer failed once and succeeded three minutes later
//     under a second customer record; that is a member, not a lead.
//   - a session is reported once: the ledger (Netlify Blobs through
//     lib/fetch-cache.js) remembers each reported id for LEDGER_TTL_MS.
//   - the lookback is bounded (default 3 days) with a floor, so a first run or
//     a widened dry run never walks the whole account.
// ============================================================================

const { getFoundingPriceIds } = require("./stripe-price-classification");

const PREMIUM_LINK = require("../data/premium-payment-link.json");

const DEFAULT_LOOKBACK_DAYS = 3;
// No session before this date is ever reported, whatever lookback a caller asks for.
const FLOOR_ISO = "2026-11-20T00:00:00Z";
const LEDGER_NAMESPACE = "expired-checkout-report";
const LEDGER_TTL_MS = 45 * 24 * 60 * 60 * 1000;
const PAGE = 100;

const DAY_MS = 24 * 60 * 60 * 1000;

function premiumLinkId() { return PREMIUM_LINK.payment_link; }
function buyUrl() { return PREMIUM_LINK.buy_url; }

/** The lookback window start: max(now - days, floor). */
function windowStart(now, lookbackDays = DEFAULT_LOOKBACK_DAYS) {
  const days = Number.isFinite(Number(lookbackDays)) && Number(lookbackDays) > 0 ? Number(lookbackDays) : DEFAULT_LOOKBACK_DAYS;
  const floor = Date.parse(FLOOR_ISO);
  return new Date(Math.max(now.getTime() - days * DAY_MS, floor));
}

const idOf = (ref) => (ref && typeof ref === "object" ? ref.id : ref) || null;

function lineItemPriceIds(session) {
  const items = session && session.line_items && Array.isArray(session.line_items.data) ? session.line_items.data : [];
  return items.map((li) => idOf(li.price)).filter(Boolean);
}

/** Premium when the session came from the published link or sells a founding price. */
function isPremiumSession(session, foundingPriceIds = getFoundingPriceIds()) {
  if (!session) return false;
  if (idOf(session.payment_link) === premiumLinkId()) return true;
  return lineItemPriceIds(session).some((pid) => foundingPriceIds.includes(pid));
}

function emailOf(session) {
  const e = session && session.customer_details && session.customer_details.email;
  return e ? String(e).trim() : null;
}

const describeError = (err) => {
  const parts = [err.decline_code, err.code].filter(Boolean);
  if (parts.length) return `payment declined (${parts.join(", ")})`;
  return err.message ? `payment failed: ${String(err.message).slice(0, 200)}` : "payment failed";
};

/**
 * What stopped the payment, in words Mary can act on. A subscription-mode
 * Checkout session carries no payment_intent after it expires (both live
 * cases, 2026-12-18): the attempt lives on the session's customer as a failed
 * charge inside the session's window, so that is read when the session's own
 * intent says nothing.
 */
async function paymentFailure(stripe, session) {
  const pi = session && session.payment_intent && typeof session.payment_intent === "object" ? session.payment_intent : null;
  if (pi && pi.last_payment_error) return describeError(pi.last_payment_error);
  const customer = idOf(session && session.customer);
  if (customer && stripe.charges) {
    const page = await stripe.charges.list({ customer, created: { gte: session.created, lte: session.expires_at || session.created + 86400 }, limit: 10 });
    const failed = ((page && page.data) || []).filter((c) => c.status === "failed").sort((a, b) => b.created - a.created)[0];
    if (failed) {
      const method = (failed.payment_method_details && failed.payment_method_details.type) || "payment";
      if (failed.failure_code === "payment_intent_payment_attempt_expired") return `${method} attempt expired before it was completed (customer never finished authentication)`;
      const reason = (failed.outcome && failed.outcome.reason) || failed.failure_code;
      return reason ? `${method} declined (${reason})` : `${method} failed`;
    }
  }
  return "no payment attempt recorded (customer never completed authentication)";
}

function followUpLink(email) {
  return `${buyUrl()}?prefilled_email=${encodeURIComponent(email)}`;
}

const ledgerKey = (sessionId) => `${LEDGER_NAMESPACE}/${sessionId}`;

/** Every expired session created on or after `since`, newest first as Stripe lists them. */
async function listExpiredSessions(stripe, since) {
  const out = [];
  let starting_after;
  for (;;) {
    const params = { status: "expired", created: { gte: Math.floor(since.getTime() / 1000) }, limit: PAGE, expand: ["data.payment_intent", "data.line_items"] };
    if (starting_after) params.starting_after = starting_after;
    const page = await stripe.checkout.sessions.list(params);
    const data = (page && page.data) || [];
    out.push(...data);
    if (!page || !page.has_more || !data.length) break;
    starting_after = data[data.length - 1].id;
  }
  return out;
}

/**
 * Every Stripe customer with this email. customers.search matches email
 * case-insensitively; customers.list does not (the Dec 15 buyer's records
 * carry capitals and the lowercase list lookup found nothing, 2026-12-18).
 */
async function findCustomers(stripe, email) {
  const safe = String(email).replace(/[\\']/g, "\\$&");
  const page = await stripe.customers.search({ query: `email:'${safe}'`, limit: PAGE });
  return (page && page.data) || [];
}

const LIVE_SUB_STATUSES = new Set(["active", "trialing"]);

/** True when any of these customers holds an active or trialing subscription. */
async function hasLiveSubscription(stripe, customers) {
  for (const c of customers) {
    const subs = await stripe.subscriptions.list({ customer: c.id, status: "all", limit: PAGE });
    if (((subs && subs.data) || []).some((s) => LIVE_SUB_STATUSES.has(s.status))) return true;
  }
  return false;
}

const isPaid = (s) => s.payment_status === "paid" || s.payment_status === "no_payment_required";

/** True when one of these customers completed a paid Checkout session after `session`. */
async function paidLater(stripe, customers, session) {
  for (const c of customers) {
    const page = await stripe.checkout.sessions.list({ customer: c.id, status: "complete", limit: PAGE });
    if (((page && page.data) || []).some((s) => s.created > session.created && isPaid(s))) return true;
  }
  return false;
}

/**
 * The run. Reads Stripe and the ledger; writes nothing (the handler records
 * the ledger after the email is accepted).
 * @returns {{ window_start:string, scanned:number, premium:number, report:Array, skipped:Array }}
 */
async function collectExpiredCheckouts({ stripe, ledger, now = new Date(), lookbackDays = DEFAULT_LOOKBACK_DAYS, foundingPriceIds = getFoundingPriceIds() }) {
  const since = windowStart(now, lookbackDays);
  const sessions = await listExpiredSessions(stripe, since);
  const premium = sessions.filter((s) => isPremiumSession(s, foundingPriceIds));
  const report = [];
  const skipped = [];
  for (const s of premium) {
    const email = emailOf(s);
    const base = { id: s.id, email, expired_at: new Date((s.expires_at || s.created) * 1000).toISOString() };
    if (!email) { skipped.push({ ...base, reason: "no_email" }); continue; }
    if (ledger && (await ledger.get(ledgerKey(s.id)))) { skipped.push({ ...base, reason: "already_reported" }); continue; }
    const customers = await findCustomers(stripe, email);
    if (await hasLiveSubscription(stripe, customers)) { skipped.push({ ...base, reason: "active_subscription" }); continue; }
    if (await paidLater(stripe, customers, s)) { skipped.push({ ...base, reason: "paid_later" }); continue; }
    report.push({ ...base, failure: await paymentFailure(stripe, s), follow_up: followUpLink(email) });
  }
  return { window_start: since.toISOString(), scanned: sessions.length, premium: premium.length, report, skipped };
}

/** Mark every reported session in the ledger. Called only after the email was accepted. */
async function recordReported(ledger, report, now = new Date()) {
  for (const r of report) await ledger.set(ledgerKey(r.id), { reported_at: now.toISOString(), email: r.email }, LEDGER_TTL_MS, now.getTime());
}

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function fmtWhen(iso) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " ET";
}

/** One email per run, only when something is new. */
function reportEmail(report, runDate) {
  const n = report.length;
  const rows = report.map((r) => `<li style="margin-bottom:14px;"><strong>${esc(r.email)}</strong><br>expired ${esc(fmtWhen(r.expired_at))}, ${esc(r.failure)}<br><a href="${esc(r.follow_up)}">Prefilled Premium checkout link</a> (forward this; the email is already filled in)</li>`);
  return {
    subject: n === 1 ? "One Premium checkout expired unpaid" : `${n} Premium checkouts expired unpaid`,
    html: `<!DOCTYPE html><html><body style="font-family:Inter,-apple-system,sans-serif;color:#0A192F;padding:24px;line-height:1.5;">
<p>${n === 1 ? "Someone started" : `${n} people started`} a Premium checkout and did not finish. Each one is listed once, so this is the only note you will get about ${n === 1 ? "it" : "them"}.</p>
<ul style="padding-left:18px;">${rows.join("")}</ul>
<p style="color:#457B9D;font-size:13px;">Run ${esc(runDate)}. Anyone who already has an active subscription, or who paid on a later try, is left out.</p>
</body></html>`,
  };
}

module.exports = {
  DEFAULT_LOOKBACK_DAYS, FLOOR_ISO, LEDGER_TTL_MS,
  premiumLinkId, buyUrl, windowStart, isPremiumSession, emailOf, paymentFailure, followUpLink, ledgerKey,
  listExpiredSessions, findCustomers, hasLiveSubscription, paidLater, collectExpiredCheckouts, recordReported, reportEmail,
};
