// lib/failed-renewal.js — what happens when a Premium member's renewal
// charge is declined (Stripe `invoice.payment_failed`).
//
// Until 2026-12-28 the webhook dropped every one of these as a foreign
// event: Payment-Link subscriptions carry no metadata, so the invoice never
// passed isMmtEvent(), the `stripe_payment_failed` ops row was never
// written, and Mary learned of a decline only by opening the Stripe
// dashboard. A monthly member's Amex returned do_not_honor on Dec 25 and
// Dec 28 and nobody heard until she pasted the Stripe page into a session.
//
// This module owns the recovery:
//   1. first failed attempt on an invoice → email the member once, from
//      Mary, with the hosted invoice link (pay with any card) and the
//      settings page for changing the card on file; alert Mary once.
//   2. a later attempt → ops row only, no email.
//   3. the final attempt (Stripe schedules no further retry) → alert Mary
//      again so she knows the card never recovered.
//
// Dedupe is per invoice through ops_events (details.invoice_id +
// details.member_emailed), not per Stripe event id, because Stripe
// webhooks are at-least-once and the event ledger row is written only
// after the handler returns.
//
// Pure helpers are exported for tests; `handleFailedRenewal` takes its
// dependencies as arguments so the test never touches Stripe or Supabase.

const MARY = "mary@missionmeetstech.com";
const FROM = "Mary Womack <mary@missionmeetstech.com>";
const SITE_URL = "https://missionmeetstech.com";
const SETTINGS_URL = `${SITE_URL}/premium/settings.html`;
const SOURCE = "stripe-webhook";
const EVENT_TYPE = "stripe_payment_failed";

/** Price ids on an invoice's lines, across the old (`price.id`) and new
 * (`pricing.price_details.price`) Stripe line shapes. */
function invoiceLinePriceIds(invoice) {
  const lines = (invoice && invoice.lines && Array.isArray(invoice.lines.data)) ? invoice.lines.data : [];
  const ids = [];
  for (const line of lines) {
    if (!line) continue;
    if (line.price && line.price.id) ids.push(line.price.id);
    else if (typeof line.price === "string") ids.push(line.price);
    const pd = line.pricing && line.pricing.price_details;
    if (pd && pd.price) ids.push(typeof pd.price === "string" ? pd.price : pd.price.id);
  }
  return ids.filter(Boolean);
}

/** Lookup keys on an invoice's lines (only present when the line carries
 * an expanded price object). */
function invoiceLineLookupKeys(invoice) {
  const lines = (invoice && invoice.lines && Array.isArray(invoice.lines.data)) ? invoice.lines.data : [];
  return lines.map((l) => l && l.price && l.price.lookup_key).filter(Boolean);
}

function money(cents) {
  const n = Number(cents || 0) / 100;
  return `$${n.toFixed(2)}`;
}

/** A Stripe unix timestamp as a sentence-ready time in America/New_York. */
function fmtEt(unixSeconds) {
  if (typeof unixSeconds !== "number") return null;
  const d = new Date(unixSeconds * 1000);
  const date = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", day: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }).format(d);
  return `${date} at ${time} ET`;
}

function fmtEtDate(unixSeconds) {
  if (typeof unixSeconds !== "number") return null;
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", day: "numeric" }).format(new Date(unixSeconds * 1000));
}

function humanDecline(code) {
  if (!code) return null;
  return String(code).replace(/_/g, " ");
}

function firstName(name) {
  if (!name || typeof name !== "string") return null;
  const first = name.trim().split(/\s+/)[0];
  return first || null;
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Which attempt this is and what Stripe plans next. */
function classifyAttempt(invoice) {
  const attempt = Number(invoice && invoice.attempt_count) || 0;
  const next = (invoice && typeof invoice.next_payment_attempt === "number") ? invoice.next_payment_attempt : null;
  return {
    attempt,
    next_payment_attempt: next,
    first: attempt <= 1,
    final: attempt > 1 && next === null,
  };
}

/** The member hears from us once, on the first failed attempt of an open
 * invoice that still owes money. */
function shouldEmailMember(invoice) {
  if (!invoice || invoice.status !== "open") return false;
  if (!(Number(invoice.amount_due) > 0)) return false;
  return classifyAttempt(invoice).first;
}

/** Mary hears on the first attempt and again when Stripe gives up. */
function shouldAlertMary(invoice) {
  const c = classifyAttempt(invoice);
  return c.first || c.final;
}

/** Best-effort decline detail from the invoice's payment intent. Resolves
 * with nulls, never throws. */
async function declineInfo(stripe, invoice) {
  const empty = { decline_code: null, failure_code: null, failure_message: null, card_brand: null, card_last4: null };
  try {
    let piId = null;
    if (invoice && invoice.payment_intent) piId = typeof invoice.payment_intent === "string" ? invoice.payment_intent : invoice.payment_intent.id;
    if (!piId && invoice && invoice.payments && Array.isArray(invoice.payments.data)) {
      const p = invoice.payments.data.find((x) => x && x.payment && x.payment.payment_intent);
      if (p) piId = typeof p.payment.payment_intent === "string" ? p.payment.payment_intent : p.payment.payment_intent.id;
    }
    if (!piId || !stripe || !stripe.paymentIntents) return empty;
    const pi = await stripe.paymentIntents.retrieve(piId);
    const err = pi && pi.last_payment_error;
    if (!err) return empty;
    const card = err.payment_method && err.payment_method.card;
    return {
      decline_code: err.decline_code || null,
      failure_code: err.code || null,
      failure_message: err.message || null,
      card_brand: card && card.brand ? card.brand : null,
      card_last4: card && card.last4 ? card.last4 : null,
    };
  } catch (_) {
    return empty;
  }
}

/** The member's address: the invoice carries it; otherwise the customer. */
async function resolveMemberEmail(stripe, invoice) {
  if (invoice && invoice.customer_email) return String(invoice.customer_email).toLowerCase().trim();
  const custId = invoice && (typeof invoice.customer === "string" ? invoice.customer : invoice.customer && invoice.customer.id);
  if (!custId || !stripe || !stripe.customers) return null;
  try {
    const c = await stripe.customers.retrieve(custId);
    return c && c.email ? String(c.email).toLowerCase().trim() : null;
  } catch (_) {
    return null;
  }
}

function brandName(brand) {
  const map = { amex: "American Express", visa: "Visa", mastercard: "Mastercard", discover: "Discover" };
  return brand ? (map[String(brand).toLowerCase()] || String(brand)) : null;
}

/**
 * The email the member gets. Mary's voice, first person. The hosted invoice
 * page takes any card; the settings page changes the card on file.
 */
function buildMemberEmail(f) {
  const hi = f.first_name ? `Hi ${f.first_name},` : "Hi there,";
  const brand = brandName(f.card_brand);
  const cardPhrase = brand && f.card_last4 ? `${brand} declined the card ending in ${f.card_last4}` : brand ? `${brand} declined your card` : "Your bank declined the card on file";
  const when = f.failed_on ? ` on ${f.failed_on}` : "";
  const reason = f.decline_code
    ? `with a "${humanDecline(f.decline_code)}" code and no other detail`
    : "and gave no reason";
  const retry = f.next_attempt
    ? `Or call ${brand || "your bank"}, ask them to clear the block, and Stripe will try the same card again on ${f.next_attempt}.`
    : `Or call ${brand || "your bank"} and ask them to clear the block, then pay the invoice at the link above. Stripe has no more automatic retries scheduled on this card.`;
  const amount = money(f.amount_due);
  const url = f.hosted_invoice_url;

  const subject = "Your MMT Premium payment didn't go through";
  const text = [
    hi,
    "",
    `Your MMT Premium renewal didn't go through. ${cardPhrase}${when} ${reason}. That answer comes from the bank, not from us, and it usually clears with a quick call to them.`,
    "",
    "Two ways to get this sorted:",
    `1. Pay the open invoice (${amount}) with any card here: ${url}`,
    `   To change the card on file for next month, sign in at ${SETTINGS_URL} and choose Manage in Stripe.`,
    `2. ${retry}`,
    "",
    "The Premium pages stay locked until the payment clears, then they open right back up. Nothing else changes on your account. If anything looks off on my end, reply here and I'll fix it.",
    "",
    "Mary",
    "",
    "Mary Womack",
    "Founder, Mission Meets Tech",
    MARY,
  ].join("\n");

  const html = `<!doctype html><html><body style="font-family:Inter,Arial,sans-serif;color:#0A192F;font-size:16px;line-height:1.55;max-width:600px;margin:0 auto;padding:24px;">
<p>${escapeHtml(hi)}</p>
<p>Your MMT Premium renewal didn't go through. ${escapeHtml(cardPhrase)}${escapeHtml(when)} ${escapeHtml(reason)}. That answer comes from the bank, not from us, and it usually clears with a quick call to them.</p>
<p>Two ways to get this sorted:</p>
<ol>
<li style="margin-bottom:10px;">Pay the open invoice (${escapeHtml(amount)}) with any card here: <a href="${escapeHtml(url)}" style="color:#457B9D;">Pay the invoice</a>. To change the card on file for next month, sign in at <a href="${SETTINGS_URL}" style="color:#457B9D;">missionmeetstech.com/premium/settings</a> and choose Manage in Stripe.</li>
<li>${escapeHtml(retry)}</li>
</ol>
<p>The Premium pages stay locked until the payment clears, then they open right back up. Nothing else changes on your account. If anything looks off on my end, reply here and I'll fix it.</p>
<p>Mary</p>
<p style="color:#6b7280;font-size:13px;">Mary Womack<br>Founder, Mission Meets Tech<br>${MARY}</p>
<p style="color:#6b7280;font-size:12px;">If the link above doesn't open, paste this into your browser:<br>${escapeHtml(url)}</p>
</body></html>`;
  return { subject, html, text };
}

/** The alert Mary gets. Facts only, every link also in plaintext. */
function buildMaryEmail(f) {
  const amount = money(f.amount_due);
  const who = f.member_email || "unknown member";
  const stage = f.final ? "gave up" : f.first ? "failed" : `failed again (attempt ${f.attempt})`;
  const subject = f.final
    ? `Premium renewal: Stripe gave up on ${amount} from ${who}`
    : `Premium renewal ${stage}: ${amount} from ${who}`;
  const invoiceDash = `https://dashboard.stripe.com/invoices/${f.invoice_id}`;
  const customerDash = f.customer_id ? `https://dashboard.stripe.com/customers/${f.customer_id}` : null;
  const card = f.card_brand || f.card_last4 ? `${brandName(f.card_brand) || "card"}${f.card_last4 ? ` ending ${f.card_last4}` : ""}` : "card on file";
  const rows = [
    ["Member", who],
    ["Amount", `${amount} (invoice ${f.invoice_number || f.invoice_id})`],
    ["Attempt", f.final ? `${f.attempt}, no further retry scheduled` : String(f.attempt)],
    ["Decline", f.decline_code ? `${f.decline_code}${f.failure_message ? `: ${f.failure_message}` : ""}` : (f.failure_message || "no code returned")],
    ["Card", card],
    ["Stripe's next retry", f.next_attempt || "none"],
    ["Member emailed", f.member_emailed === true ? "yes, from mary@ with the hosted invoice link" : f.member_emailed === false ? `no (${f.member_email_error || "send failed"})` : "not this attempt"],
    ["Access", "past_due drops the member to free in mp_users at once; the webhook restores premium when the invoice pays"],
  ];
  const text = [
    `A Premium renewal ${stage}.`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Hosted invoice (member pays here): ${f.hosted_invoice_url || "none"}`,
    `Stripe invoice: ${invoiceDash}`,
    customerDash ? `Stripe customer: ${customerDash}` : null,
  ].filter((l) => l !== null).join("\n");
  const html = `<!doctype html><html><body style="font-family:Inter,Arial,sans-serif;color:#0A192F;font-size:15px;line-height:1.5;max-width:640px;margin:0 auto;padding:20px;">
<p>A Premium renewal ${escapeHtml(stage)}.</p>
<table style="border-collapse:collapse;">${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#6b7280;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:4px 0;">${escapeHtml(v)}</td></tr>`).join("")}</table>
<p>${f.hosted_invoice_url ? `<a href="${escapeHtml(f.hosted_invoice_url)}" style="color:#457B9D;">Hosted invoice</a> (the member pays here)<br>` : ""}<a href="${invoiceDash}" style="color:#457B9D;">Invoice in Stripe</a>${customerDash ? `<br><a href="${customerDash}" style="color:#457B9D;">Customer in Stripe</a>` : ""}</p>
<p style="color:#6b7280;font-size:12px;">Plaintext links:<br>${f.hosted_invoice_url ? `${escapeHtml(f.hosted_invoice_url)}<br>` : ""}${invoiceDash}${customerDash ? `<br>${customerDash}` : ""}</p>
</body></html>`;
  return { subject, html, text };
}

/** Has this invoice's member already been emailed? Reads ops_events. */
async function memberAlreadyEmailed(supabase, invoiceId) {
  try {
    const { data, error } = await supabase
      .from("ops_events")
      .select("id")
      .eq("event_type", EVENT_TYPE)
      .eq("details->>invoice_id", invoiceId)
      .eq("details->>member_emailed", "true")
      .limit(1);
    if (error) return { known: false, error: error.message };
    return { known: Array.isArray(data) && data.length > 0, error: null };
  } catch (e) {
    return { known: false, error: e.message };
  }
}

/**
 * Handle one `invoice.payment_failed`. Returns a summary the webhook echoes
 * in its 200 body. Never throws: every failure lands in the ops row.
 */
async function handleFailedRenewal({ stripe, supabase, invoice, sendEmail, now = new Date() }) {
  const attempt = classifyAttempt(invoice);
  const memberEmail = await resolveMemberEmail(stripe, invoice);
  const decline = await declineInfo(stripe, invoice);
  const customerId = invoice && (typeof invoice.customer === "string" ? invoice.customer : invoice.customer && invoice.customer.id) || null;
  const customerName = invoice && (invoice.customer_name || (invoice.customer && invoice.customer.name)) || null;

  const facts = {
    invoice_id: invoice.id,
    invoice_number: invoice.number || null,
    customer_id: customerId,
    member_email: memberEmail,
    first_name: firstName(customerName),
    amount_due: invoice.amount_due,
    attempt: attempt.attempt,
    first: attempt.first,
    final: attempt.final,
    next_payment_attempt: attempt.next_payment_attempt,
    next_attempt: fmtEt(attempt.next_payment_attempt),
    failed_on: fmtEtDate(Math.floor(now.getTime() / 1000)),
    hosted_invoice_url: invoice.hosted_invoice_url || null,
    ...decline,
    member_emailed: null,
    member_email_error: null,
    mary_alerted: null,
    mary_alert_error: null,
  };

  // 1. Member, once per invoice.
  let wantMember = shouldEmailMember(invoice) && !!memberEmail && !!facts.hosted_invoice_url;
  let dedupe = { known: false, error: null };
  if (wantMember) {
    dedupe = await memberAlreadyEmailed(supabase, invoice.id);
    if (dedupe.known) wantMember = false;
  }
  if (wantMember) {
    const mail = buildMemberEmail(facts);
    try {
      const res = await sendEmail({
        to: memberEmail,
        from: FROM,
        replyTo: MARY,
        subject: mail.subject,
        html: mail.html,
        tags: [{ name: "app", value: "mmt" }, { name: "stream", value: "billing_recovery" }],
      });
      facts.member_emailed = !!(res && res.success);
      if (!facts.member_emailed) facts.member_email_error = (res && res.error) || "send returned success:false";
    } catch (e) {
      facts.member_emailed = false;
      facts.member_email_error = e.message;
    }
  } else if (shouldEmailMember(invoice)) {
    facts.member_email_error = dedupe.known ? "already emailed for this invoice" : !memberEmail ? "no member email on invoice or customer" : "invoice has no hosted_invoice_url";
  }

  // 2. Mary, on the first attempt and when Stripe gives up.
  if (shouldAlertMary(invoice)) {
    const mail = buildMaryEmail(facts);
    try {
      const res = await sendEmail({
        to: MARY,
        subject: mail.subject,
        html: mail.html,
        tags: [{ name: "app", value: "mmt" }, { name: "stream", value: "billing_recovery_alert" }],
      });
      facts.mary_alerted = !!(res && res.success);
      if (!facts.mary_alerted) facts.mary_alert_error = (res && res.error) || "send returned success:false";
    } catch (e) {
      facts.mary_alerted = false;
      facts.mary_alert_error = e.message;
    }
  }

  // 3. One ops row per attempt, carrying what happened. Real columns only.
  const details = {
    invoice_id: facts.invoice_id,
    invoice_number: facts.invoice_number,
    customer: facts.customer_id,
    amount_due: facts.amount_due,
    attempt_count: facts.attempt,
    next_payment_attempt: facts.next_payment_attempt ? new Date(facts.next_payment_attempt * 1000).toISOString() : null,
    final_attempt: facts.final,
    decline_code: facts.decline_code,
    failure_code: facts.failure_code,
    failure_message: facts.failure_message,
    card_brand: facts.card_brand,
    card_last4: facts.card_last4,
    hosted_invoice_url: facts.hosted_invoice_url,
    member_emailed: facts.member_emailed,
    member_email_error: facts.member_email_error,
    mary_alerted: facts.mary_alerted,
    mary_alert_error: facts.mary_alert_error,
    dedupe_error: dedupe.error,
  };
  let opsError = null;
  try {
    const { error } = await supabase.from("ops_events").insert({
      event_type: EVENT_TYPE,
      source_function: SOURCE,
      severity: facts.final ? "error" : "warning",
      user_email: memberEmail,
      error_signature: facts.decline_code || facts.failure_code || "card_declined",
      failure_class: "payment_declined",
      details,
    });
    if (error) opsError = error.message;
  } catch (e) {
    opsError = e.message;
  }
  if (opsError) console.error(`stripe-webhook: ops_events insert failed (${EVENT_TYPE}):`, opsError);

  return {
    invoice_id: facts.invoice_id,
    member_email: memberEmail,
    attempt: facts.attempt,
    final: facts.final,
    member_emailed: facts.member_emailed,
    mary_alerted: facts.mary_alerted,
    ops_logged: !opsError,
  };
}

module.exports = {
  MARY,
  FROM,
  EVENT_TYPE,
  invoiceLinePriceIds,
  invoiceLineLookupKeys,
  classifyAttempt,
  shouldEmailMember,
  shouldAlertMary,
  declineInfo,
  resolveMemberEmail,
  buildMemberEmail,
  buildMaryEmail,
  memberAlreadyEmailed,
  handleFailedRenewal,
  fmtEt,
  money,
};
