// ============================================================================
// expired-checkout-report.js — daily: tell Mary about MMT Premium checkouts
// that expired unpaid, once each, so she can follow up while the lead is warm.
// Scheduled in netlify.toml. Logic lives in lib/expired-checkouts.js.
//
// Order of operations, because Netlify crons are at-least-once:
//   1. connectEvent(event) so the Blobs ledger is reachable;
//   2. claim the day through lib/cron-claim.js BEFORE any Stripe call;
//   3. list expired sessions in the lookback window, keep Premium ones, drop
//      anything the ledger already reported or that belongs to a member;
//   4. one email to Mary only when something is new; the ledger is written
//      only after sendEmail() says success, so a rejected send is retried
//      tomorrow instead of lost;
//   5. finish the claimed ops_events row (event_type expired_checkout_report)
//      with the counts.
// ============================================================================

const Stripe = require("stripe");
const { createClient } = require("@supabase/supabase-js");
const { withOpsLogging } = require("./lib/scheduled-fn-wrapper");
const { claimOnce, finalizeClaim } = require("./lib/cron-claim");
const { connectEvent, cacheGet, cacheSet } = require("./lib/fetch-cache");
const { sendEmail } = require("./lib/send-email");
const { collectExpiredCheckouts, recordReported, reportEmail } = require("./lib/expired-checkouts");

const SOURCE = "expired-checkout-report";
const RUN_EVENT = "expired_checkout_report";
const MARY = "mary@missionmeetstech.com";

function makeHandler(deps = {}) {
  return async function handler(event) {
    if (!deps.ledger) connectEvent(event);
    const now = deps.now ? deps.now() : new Date();
    const day = now.toISOString().slice(0, 10);
    const supabase = deps.supabase || createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const stripe = deps.stripe || new Stripe(process.env.STRIPE_SECRET_KEY);
    const ledger = deps.ledger || { get: cacheGet, set: cacheSet };
    const send = deps.sendEmail || sendEmail;

    const claim = await claimOnce(supabase, { eventType: RUN_EVENT, sourceFunction: SOURCE, keyField: "run_date", key: day });
    if (!claim.ok) {
      const lost = claim.reason === "lost_claim_race";
      return { statusCode: lost ? 200 : 500, body: JSON.stringify({ skipped: claim.reason, day, ...(claim.error ? { error: claim.error } : {}) }) };
    }

    let result;
    try {
      result = await collectExpiredCheckouts({ stripe, ledger, now, lookbackDays: deps.lookbackDays, foundingPriceIds: deps.foundingPriceIds });
    } catch (e) {
      await finalizeClaim(supabase, claim.claimId, { event_type: `${RUN_EVENT}_failed`, severity: "error", details: { run_date: day, status: "failed", error: String(e.message).slice(0, 500) } });
      return { statusCode: 500, body: JSON.stringify({ error: "expired_checkout_report_failed", detail: e.message, day }) };
    }

    let emailed = false;
    let emailError = null;
    if (result.report.length) {
      const mail = reportEmail(result.report, day);
      const res = await send({ to: MARY, subject: mail.subject, html: mail.html, tags: [{ name: "stream", value: SOURCE }] });
      emailed = !!(res && res.success === true);
      if (emailed) await recordReported(ledger, result.report, now);
      else emailError = (res && res.error) || "send not accepted";
    }

    const details = {
      run_date: day, status: emailError ? "email_failed" : "ok", window_start: result.window_start,
      scanned: result.scanned, premium: result.premium, reported: result.report.length, emailed,
      skipped: result.skipped.length, skip_reasons: result.skipped.reduce((acc, s) => ({ ...acc, [s.reason]: (acc[s.reason] || 0) + 1 }), {}),
      session_ids: result.report.map((r) => r.id), ...(emailError ? { error: String(emailError).slice(0, 300) } : {}),
    };
    await finalizeClaim(supabase, claim.claimId, { severity: emailError ? "warning" : "info", details });
    return { statusCode: 200, body: JSON.stringify(details) };
  };
}

exports.handler = withOpsLogging("expired_checkout_report", makeHandler());
exports.makeHandler = makeHandler;
