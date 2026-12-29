// tests/unit/failed-renewal.test.js
//
// A Premium member's renewal decline (invoice.payment_failed) used to be
// dropped by the webhook as a foreign event, because Payment-Link
// subscriptions carry no metadata. Two declines on 2026-12-25 and
// 2026-12-28 were never recorded or reported. These tests pin:
//   1. isMmtEvent accepts an invoice whose only MMT signal is a line price id
//      (old `price.id` and new `pricing.price_details.price` shapes), and
//      still rejects foreign metadata and no-signal invoices.
//   2. handleFailedRenewal emails the member once per invoice on the first
//      attempt, alerts Mary on the first and final attempts, writes an ops
//      row every time, and records a refused send instead of claiming it.
//
// Dates are pinned (2026-12-25), never clock-derived.

import { describe, it, expect, beforeAll } from "vitest";
import { createRequire } from "node:module";

const cjsRequire = createRequire(import.meta.url);

const PREMIUM_MONTHLY = "price_test_premium_monthly";
const FOUNDING_YEARLY = "price_test_founding_yearly";

let webhook;
let lib;

beforeAll(() => {
  process.env.STRIPE_PRICE_FOUNDING_YEARLY = FOUNDING_YEARLY;
  process.env.STRIPE_PRICE_PREMIUM_MONTHLY = PREMIUM_MONTHLY;
  process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_placeholder";
  process.env.STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_placeholder";
  process.env.SUPABASE_URL = process.env.SUPABASE_URL || "https://placeholder.supabase.co";
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || "placeholder";
  webhook = cjsRequire("../../netlify/functions/stripe-webhook.js");
  lib = cjsRequire("../../netlify/functions/lib/failed-renewal.js");
});

// Dec 25, 2026 13:52:23 EST = 18:52:23Z; Dec 30, 2026 14:52:30 EST = 19:52:30Z
const FAILED_AT = Math.floor(Date.parse("2026-12-25T18:52:23Z") / 1000);
const NEXT_AT = Math.floor(Date.parse("2026-12-30T19:52:30Z") / 1000);
const NOW = new Date("2026-12-25T18:52:25Z");

function invoice(overrides = {}) {
  return {
    id: "in_test_0009",
    object: "invoice",
    number: "QBL77ZRQ-0009",
    status: "open",
    amount_due: 2999,
    attempt_count: 1,
    next_payment_attempt: NEXT_AT,
    created: FAILED_AT,
    customer: "cus_test_member",
    customer_email: "member@example.com",
    customer_name: "Pat Example",
    hosted_invoice_url: "https://invoice.stripe.com/i/acct_test/live_test?s=ap",
    payment_intent: "pi_test_declined",
    metadata: {},
    lines: { data: [{ price: { id: PREMIUM_MONTHLY, lookup_key: null }, amount: 2999, description: "1 × MMT Premium (at $29.99 / month)" }] },
    ...overrides,
  };
}

function event(type, object) {
  return { id: `evt_${type}`, type, data: { object } };
}

function mockStripe({ declineCode = "do_not_honor", brand = "amex", last4 = "3008" } = {}) {
  return {
    paymentIntents: {
      retrieve: async (id) => ({
        id,
        last_payment_error: {
          code: "card_declined",
          decline_code: declineCode,
          message: "Your card was declined.",
          payment_method: { card: { brand, last4 } },
        },
      }),
    },
    customers: { retrieve: async () => ({ email: "fromcustomer@example.com", name: "Pat Example" }) },
  };
}

function mockSupabase({ priorRows = [], insertError = null } = {}) {
  const inserted = [];
  return {
    inserted,
    from(table) {
      if (table !== "ops_events") throw new Error(`unexpected table ${table}`);
      const filters = [];
      const chain = {
        select() { return chain; },
        eq(k, v) { filters.push([k, v]); return chain; },
        limit() { return chain; },
        then(resolve) {
          const rows = priorRows.filter((r) => filters.every(([k, v]) => {
            if (k === "event_type") return r.event_type === v;
            if (k === "details->>invoice_id") return r.details.invoice_id === v;
            if (k === "details->>member_emailed") return String(r.details.member_emailed) === v;
            return true;
          }));
          return resolve({ data: rows, error: null });
        },
        insert(row) {
          inserted.push(row);
          return Promise.resolve({ error: insertError });
        },
      };
      return chain;
    },
  };
}

function mockSender(result = { success: true, id: "re_test" }) {
  const sent = [];
  const send = async (opts) => { sent.push(opts); return typeof result === "function" ? result(opts) : result; };
  send.sent = sent;
  return send;
}

describe("isMmtEvent accepts Premium invoices by line price", () => {
  it("accepts invoice.payment_failed whose only signal is a Premium line price (old price.id shape)", () => {
    const res = webhook._isMmtEvent(event("invoice.payment_failed", invoice()));
    expect(res.mmt).toBe(true);
    expect(res.reason).toBe(`invoice_line_price:${PREMIUM_MONTHLY}`);
  });

  it("accepts the new pricing.price_details.price line shape", () => {
    const inv = invoice({ lines: { data: [{ pricing: { price_details: { price: FOUNDING_YEARLY } }, amount: 19900 }] } });
    const res = webhook._isMmtEvent(event("invoice.payment_failed", inv));
    expect(res.mmt).toBe(true);
    expect(res.reason).toBe(`invoice_line_price:${FOUNDING_YEARLY}`);
  });

  it("still rejects an invoice whose subscription metadata names another app", () => {
    const inv = invoice({ subscription_details: { metadata: { app: "missionpulse" } } });
    const res = webhook._isMmtEvent(event("invoice.payment_failed", inv));
    expect(res.mmt).toBe(false);
    expect(res.reason).toBe("invoice_metadata_app_missionpulse");
  });

  it("still rejects an invoice with no MMT signal", () => {
    const inv = invoice({ lines: { data: [{ price: { id: "price_someone_elses" } }] } });
    const res = webhook._isMmtEvent(event("invoice.payment_failed", inv));
    expect(res.mmt).toBe(false);
    expect(res.reason).toBe("no_mmt_signal");
  });
});

describe("handleFailedRenewal", () => {
  it("first attempt: emails the member from Mary with the hosted invoice link, alerts Mary, writes the ops row", async () => {
    const send = mockSender();
    const sb = mockSupabase();
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice(), sendEmail: send, now: NOW });

    expect(out).toMatchObject({ invoice_id: "in_test_0009", member_email: "member@example.com", attempt: 1, final: false, member_emailed: true, mary_alerted: true, ops_logged: true });
    expect(send.sent).toHaveLength(2);

    const toMember = send.sent.find((m) => m.to === "member@example.com");
    expect(toMember.from).toBe("Mary Womack <mary@missionmeetstech.com>");
    expect(toMember.replyTo).toBe("mary@missionmeetstech.com");
    expect(toMember.subject).toBe("Your MMT Premium payment didn't go through");
    expect(toMember.html).toContain("https://invoice.stripe.com/i/acct_test/live_test?s=ap");
    expect(toMember.html).toContain("Hi Pat,");
    expect(toMember.html).toContain("American Express declined the card ending in 3008");
    expect(toMember.html).toContain("do not honor");
    expect(toMember.html).toContain("December 30 at 2:52 PM ET");
    expect(toMember.html).toContain("premium/settings.html");
    // Plaintext copy of the link, and no em dashes or exclamation points.
    expect(toMember.html).toContain("paste this into your browser");
    expect(toMember.html.replace("<!doctype html>", "")).not.toMatch(/—|!/);

    const toMary = send.sent.find((m) => m.to === "mary@missionmeetstech.com");
    expect(toMary.subject).toBe("Premium renewal failed: $29.99 from member@example.com");
    expect(toMary.html).toContain("https://dashboard.stripe.com/invoices/in_test_0009");
    expect(toMary.html).toContain("https://dashboard.stripe.com/customers/cus_test_member");
    expect(toMary.html).toContain("yes, from mary@");

    expect(sb.inserted).toHaveLength(1);
    const row = sb.inserted[0];
    expect(row.event_type).toBe("stripe_payment_failed");
    expect(row.source_function).toBe("stripe-webhook");
    expect(row.user_email).toBe("member@example.com");
    expect(row.severity).toBe("warning");
    expect(row.error_signature).toBe("do_not_honor");
    expect(row.details).toMatchObject({ invoice_id: "in_test_0009", attempt_count: 1, decline_code: "do_not_honor", card_last4: "3008", member_emailed: true, mary_alerted: true, next_payment_attempt: "2026-12-30T19:52:30.000Z" });
    expect(Object.keys(row)).toEqual(expect.not.arrayContaining(["payload", "signature", "affected_entity"]));
  });

  it("second attempt with a retry still scheduled: ops row only, nobody emailed", async () => {
    const send = mockSender();
    const sb = mockSupabase();
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice({ attempt_count: 2 }), sendEmail: send, now: NOW });
    expect(send.sent).toHaveLength(0);
    expect(out.member_emailed).toBeNull();
    expect(out.mary_alerted).toBeNull();
    expect(sb.inserted).toHaveLength(1);
    expect(sb.inserted[0].details.attempt_count).toBe(2);
  });

  it("final attempt (no retry scheduled): Mary is told Stripe gave up, the member is not emailed again", async () => {
    const send = mockSender();
    const sb = mockSupabase();
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice({ attempt_count: 4, next_payment_attempt: null }), sendEmail: send, now: NOW });
    expect(send.sent).toHaveLength(1);
    expect(send.sent[0].to).toBe("mary@missionmeetstech.com");
    expect(send.sent[0].subject).toBe("Premium renewal: Stripe gave up on $29.99 from member@example.com");
    expect(out.final).toBe(true);
    expect(sb.inserted[0].severity).toBe("error");
  });

  it("a Stripe redelivery of the first attempt does not email the member twice", async () => {
    const send = mockSender();
    const sb = mockSupabase({ priorRows: [{ event_type: "stripe_payment_failed", details: { invoice_id: "in_test_0009", member_emailed: true } }] });
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice(), sendEmail: send, now: NOW });
    expect(send.sent.map((m) => m.to)).toEqual(["mary@missionmeetstech.com"]);
    expect(out.member_emailed).toBeNull();
    expect(sb.inserted[0].details.member_email_error).toBe("already emailed for this invoice");
  });

  it("a refused send is recorded as not emailed, never as sent", async () => {
    const send = mockSender((opts) => (opts.to === "member@example.com" ? { success: false, error: "RESEND_API_KEY not configured" } : { success: true }));
    const sb = mockSupabase();
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice(), sendEmail: send, now: NOW });
    expect(out.member_emailed).toBe(false);
    expect(sb.inserted[0].details.member_emailed).toBe(false);
    expect(sb.inserted[0].details.member_email_error).toBe("RESEND_API_KEY not configured");
    const toMary = send.sent.find((m) => m.to === "mary@missionmeetstech.com");
    expect(toMary.html).toContain("no (RESEND_API_KEY not configured)");
  });

  it("falls back to the Stripe customer's email when the invoice carries none, and reports an ops insert error", async () => {
    const send = mockSender();
    const sb = mockSupabase({ insertError: { message: "column nope does not exist" } });
    const out = await lib.handleFailedRenewal({ stripe: mockStripe(), supabase: sb, invoice: invoice({ customer_email: null }), sendEmail: send, now: NOW });
    expect(out.member_email).toBe("fromcustomer@example.com");
    expect(out.ops_logged).toBe(false);
  });

  it("without a decline code or card the member copy still reads cleanly", () => {
    const mail = lib.buildMemberEmail({ first_name: null, amount_due: 19900, hosted_invoice_url: "https://invoice.stripe.com/i/x", next_attempt: null, decline_code: null, card_brand: null, card_last4: null, failed_on: "December 25" });
    expect(mail.text).toContain("Hi there,");
    expect(mail.text).toContain("Your bank declined the card on file on December 25 and gave no reason.");
    expect(mail.text).toContain("Stripe has no more automatic retries scheduled on this card.");
    expect(mail.text).toContain("$199.00");
    expect(mail.text).not.toMatch(/—|!/);
  });
});
