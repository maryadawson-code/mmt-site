// expired-checkout-report: expired Premium checkouts reach Mary once each,
// members and later payers are left out, and an empty run sends nothing.
// Fixtures are pinned to 2026-12-18 (never clock-derived).

import { describe, it, expect, beforeEach } from "vitest";
import { fakeSupabase, rowsOf } from "./helpers/fake-supabase.js";
import { makeHandler } from "../../netlify/functions/expired-checkout-report.js";
import { collectExpiredCheckouts, isPremiumSession, paymentFailure, windowStart, FLOOR_ISO } from "../../netlify/functions/lib/expired-checkouts.js";
import PREMIUM from "../../netlify/functions/data/premium-payment-link.json";

const NOW = () => new Date("2026-12-18T13:40:00Z");
const FOUNDING = ["price_founding_test"];
const ts = (iso) => Math.floor(Date.parse(iso) / 1000);

function session(overrides = {}) {
  const created = overrides.created || ts("2026-12-17T10:00:00Z");
  return {
    id: overrides.id || "cs_test_1", status: "expired", created, expires_at: created + 86400,
    payment_link: PREMIUM.payment_link, customer_details: { email: "lead@example.com" },
    line_items: { data: [{ price: { id: "price_founding_test" } }] }, payment_intent: null, ...overrides,
  };
}

/** A scripted Stripe: expired sessions, complete sessions by customer, customers by email (case-insensitive, as search is), subscriptions and charges by customer. */
function fakeStripe({ expired = [], complete = [], customers = [], subscriptions = {}, charges = {} } = {}) {
  const calls = [];
  const emailIn = (q) => q.match(/^email:'(.*)'$/)[1].toLowerCase();
  return {
    calls,
    checkout: { sessions: { list: async (p) => {
      calls.push(["sessions.list", p]);
      if (p.status === "expired") {
        // two pages so pagination is exercised
        const since = p.created.gte;
        const all = expired.filter((s) => s.created >= since);
        if (!p.starting_after) return { data: all.slice(0, 1), has_more: all.length > 1 };
        const i = all.findIndex((s) => s.id === p.starting_after);
        return { data: all.slice(i + 1), has_more: false };
      }
      return { data: complete.filter((s) => s.customer === p.customer), has_more: false };
    } } },
    customers: {
      search: async (p) => { calls.push(["customers.search", p]); return { data: customers.filter((c) => c.email.toLowerCase() === emailIn(p.query)) }; },
      list: async () => { throw new Error("customers.list is case-sensitive; the lib must use search"); },
    },
    subscriptions: { list: async (p) => { calls.push(["subscriptions.list", p]); return { data: subscriptions[p.customer] || [] }; } },
    charges: { list: async (p) => { calls.push(["charges.list", p]); return { data: (charges[p.customer] || []).filter((c) => c.created >= p.created.gte && c.created <= p.created.lte) }; } },
  };
}

function memLedger(seed = {}) {
  const m = new Map(Object.entries(seed));
  return { m, get: async (k) => m.get(k) || null, set: async (k, v) => { m.set(k, v); } };
}

describe("lib/expired-checkouts", () => {
  it("keeps a session from the Premium link or on a founding price, and nothing else", () => {
    expect(isPremiumSession(session(), FOUNDING)).toBe(true);
    expect(isPremiumSession(session({ payment_link: "plink_other", line_items: { data: [{ price: { id: "price_founding_test" } }] } }), FOUNDING)).toBe(true);
    expect(isPremiumSession(session({ payment_link: null, line_items: { data: [{ price: "price_marketpulse" }] } }), FOUNDING)).toBe(false);
    expect(isPremiumSession(session({ payment_link: { id: PREMIUM.payment_link }, line_items: null }), FOUNDING)).toBe(true);
  });
  it("reads the decline from the session's payment intent when it has one", async () => {
    const stripe = fakeStripe();
    expect(await paymentFailure(stripe, session({ payment_intent: { last_payment_error: { decline_code: "insufficient_funds", code: "card_declined" } } }))).toBe("payment declined (insufficient_funds, card_declined)");
    expect(await paymentFailure(stripe, session({ customer: null, payment_intent: "pi_unexpanded" }))).toBe("no payment attempt recorded (customer never completed authentication)");
  });
  it("a subscription-mode session carries no intent: the failed charge on its customer inside the session window tells the story", async () => {
    const created = ts("2026-12-15T18:56:40Z");
    const stripe = fakeStripe({ charges: {
      cus_declined: [{ id: "ch_1", status: "failed", created: created + 113, failure_code: "card_declined", outcome: { reason: "insufficient_funds" }, payment_method_details: { type: "card" } },
        { id: "ch_old", status: "failed", created: created - 86400, failure_code: "card_declined", outcome: { reason: "lost_card" }, payment_method_details: { type: "card" } }],
      cus_amazon: [{ id: "py_1", status: "failed", created: created + 60, failure_code: "payment_intent_payment_attempt_expired", outcome: { reason: "generic_decline" }, payment_method_details: { type: "amazon_pay" } }],
      cus_quiet: [{ id: "ch_ok", status: "succeeded", created: created + 60 }],
    } });
    expect(await paymentFailure(stripe, session({ created, customer: "cus_declined" }))).toBe("card declined (insufficient_funds)");
    expect(await paymentFailure(stripe, session({ created, customer: { id: "cus_amazon" } }))).toBe("amazon_pay attempt expired before it was completed (customer never finished authentication)");
    expect(await paymentFailure(stripe, session({ created, customer: "cus_quiet" }))).toBe("no payment attempt recorded (customer never completed authentication)");
    expect(stripe.calls.find((c) => c[0] === "charges.list")[1].created).toEqual({ gte: created, lte: created + 86400 });
  });
  it("bounds the lookback with a floor", () => {
    expect(windowStart(NOW(), 3).toISOString()).toBe("2026-12-15T13:40:00.000Z");
    expect(windowStart(NOW(), 3650).toISOString()).toBe(new Date(FLOOR_ISO).toISOString());
    expect(windowStart(NOW(), "nonsense").toISOString()).toBe("2026-12-15T13:40:00.000Z");
  });
  it("paginates, filters to Premium, skips members and later payers, and dedupes by ledger", async () => {
    // the Dec 15 shape: a decline under one customer record, a paid session three minutes later under a second one, both with capitals in the email
    const declined = session({ id: "cs_declined", created: ts("2026-12-15T15:00:00Z"), customer: "cus_try1", customer_details: { email: "Second.Try@example.com" } });
    const paidAfter = session({ id: "cs_paid_after", status: "complete", payment_status: "paid", created: ts("2026-12-15T15:03:00Z"), customer: "cus_try2", customer_details: { email: "Second.Try@example.com" } });
    const stripe = fakeStripe({
      expired: [
        session({ id: "cs_lead", created: ts("2026-12-16T09:00:00Z"), customer: "cus_lead", customer_details: { email: "lead@example.com" }, payment_intent: null }),
        session({ id: "cs_other_product", created: ts("2026-12-16T10:00:00Z"), payment_link: "plink_marketpulse", line_items: { data: [{ price: { id: "price_mp" } }] }, customer_details: { email: "mp@example.com" } }),
        session({ id: "cs_member", created: ts("2026-12-16T11:00:00Z"), customer_details: { email: "member@example.com" } }),
        declined,
        session({ id: "cs_already", created: ts("2026-12-17T08:00:00Z"), customer_details: { email: "already@example.com" } }),
        session({ id: "cs_old", created: ts("2026-12-10T08:00:00Z"), customer_details: { email: "old@example.com" } }),
      ],
      complete: [paidAfter],
      customers: [{ id: "cus_member", email: "member@example.com" }, { id: "cus_lead", email: "lead@example.com" }, { id: "cus_try1", email: "Second.Try@example.com" }, { id: "cus_try2", email: "Second.Try@example.com" }],
      subscriptions: { cus_member: [{ id: "sub_m", status: "active" }], cus_lead: [{ id: "sub_old", status: "canceled" }], cus_try2: [{ id: "sub_t", status: "incomplete" }] },
      charges: { cus_lead: [{ id: "ch_l", status: "failed", created: ts("2026-12-16T09:01:00Z"), failure_code: "card_declined", outcome: { reason: "do_not_honor" }, payment_method_details: { type: "card" } }] },
    });
    const ledger = memLedger({ "expired-checkout-report/cs_already": { reported_at: "2026-12-17T13:40:00Z" } });
    const r = await collectExpiredCheckouts({ stripe, ledger, now: NOW(), foundingPriceIds: FOUNDING });
    expect(r.scanned).toBe(5); // cs_old is outside the 3-day window
    expect(r.premium).toBe(4);
    expect(r.report.map((x) => x.id)).toEqual(["cs_lead"]);
    expect(r.report[0]).toEqual(expect.objectContaining({
      email: "lead@example.com", expired_at: "2026-12-17T09:00:00.000Z",
      failure: "card declined (do_not_honor)",
      follow_up: `${PREMIUM.buy_url}?prefilled_email=lead%40example.com`,
    }));
    expect(r.skipped.map((x) => [x.id, x.reason])).toEqual([["cs_member", "active_subscription"], ["cs_declined", "paid_later"], ["cs_already", "already_reported"]]);
    // customers are found through search, with the email as the buyer typed it
    expect(stripe.calls.find((c) => c[0] === "customers.search" && c[1].query === "email:'Second.Try@example.com'")).toBeTruthy();
    // the ledger-skipped session cost no Stripe lookups
    expect(stripe.calls.filter((c) => c[0] === "customers.search")).toHaveLength(3);
  });
});

describe("expired-checkout-report handler", () => {
  let store;
  beforeEach(() => { store = []; });
  const db = () => fakeSupabase(store, { clock: NOW });

  it("claims the day first, emails Mary once, records the ledger only after the send is accepted, and finishes the ops_events row", async () => {
    const sent = [];
    const stripe = fakeStripe({ expired: [
      session({ id: "cs_a", created: ts("2026-12-16T09:00:00Z"), customer_details: { email: "a@example.com" }, payment_intent: { last_payment_error: { decline_code: "do_not_honor", code: "card_declined" } } }),
      session({ id: "cs_b", created: ts("2026-12-17T09:00:00Z"), customer: null, customer_details: { email: "b@example.com" } }),
    ] });
    const ledger = memLedger();
    const res = await makeHandler({ now: NOW, supabase: db(), stripe, ledger, foundingPriceIds: FOUNDING, sendEmail: async (m) => { sent.push(m); return { success: true, id: "re_1" }; } })({});
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body).toEqual(expect.objectContaining({ run_date: "2026-12-18", status: "ok", reported: 2, emailed: true, session_ids: ["cs_a", "cs_b"] }));
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("mary@missionmeetstech.com");
    expect(sent[0].subject).toBe("2 Premium checkouts expired unpaid");
    expect(sent[0].html).toContain("a@example.com");
    expect(sent[0].html).toContain("payment declined (do_not_honor, card_declined)");
    expect(sent[0].html).toContain(`${PREMIUM.buy_url}?prefilled_email=b%40example.com`);
    expect(sent[0].html.replace(/<[^>]+>/g, "")).not.toMatch(/[—!]/); // voice: no em dashes, no exclamation points
    expect([...ledger.m.keys()].sort()).toEqual(["expired-checkout-report/cs_a", "expired-checkout-report/cs_b"]);
    const rows = rowsOf(store, "ops_events", "expired_checkout_report");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual(expect.objectContaining({ source_function: "expired-checkout-report", severity: "info" }));
    expect(rows[0].details).toEqual(expect.objectContaining({ run_date: "2026-12-18", reported: 2, emailed: true }));
    expect(Object.keys(rows[0])).not.toEqual(expect.arrayContaining(["payload", "signature", "affected_entity"]));
  });
  it("sends nothing and writes no ledger when the list is empty", async () => {
    const sent = [];
    const ledger = memLedger();
    const res = await makeHandler({ now: NOW, supabase: db(), stripe: fakeStripe(), ledger, foundingPriceIds: FOUNDING, sendEmail: async (m) => { sent.push(m); return { success: true }; } })({});
    expect(JSON.parse(res.body)).toEqual(expect.objectContaining({ status: "ok", scanned: 0, reported: 0, emailed: false }));
    expect(sent).toEqual([]);
    expect(ledger.m.size).toBe(0);
  });
  it("a rejected send leaves the ledger alone so tomorrow's run reports the same session again", async () => {
    const ledger = memLedger();
    const stripe = fakeStripe({ expired: [session({ id: "cs_a", created: ts("2026-12-17T09:00:00Z"), customer: null })] });
    const res = await makeHandler({ now: NOW, supabase: db(), stripe, ledger, foundingPriceIds: FOUNDING, sendEmail: async () => ({ success: false, error: "resend 500" }) })({});
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body)).toEqual(expect.objectContaining({ status: "email_failed", reported: 1, emailed: false, error: "resend 500" }));
    expect(ledger.m.size).toBe(0);
    expect(rowsOf(store, "ops_events", "expired_checkout_report")[0].severity).toBe("warning");
  });
  it("a second firing on the same day loses the claim and never touches Stripe", async () => {
    store.push({ __table: "ops_events", id: "ev-0", created_at: "2026-12-18T13:40:00.000Z", event_type: "expired_checkout_report", source_function: "expired-checkout-report", details: { run_date: "2026-12-18", status: "claimed" } });
    const stripe = fakeStripe({ expired: [session()] });
    const res = await makeHandler({ now: NOW, supabase: db(), stripe, ledger: memLedger(), foundingPriceIds: FOUNDING, sendEmail: async () => { throw new Error("must not send"); } })({});
    expect(JSON.parse(res.body).skipped).toBe("lost_claim_race");
    expect(stripe.calls).toEqual([]);
  });
  it("a Stripe failure is recorded on the claimed row and returns a 5xx", async () => {
    const stripe = { checkout: { sessions: { list: async () => { throw new Error("stripe down"); } } } };
    const res = await makeHandler({ now: NOW, supabase: db(), stripe, ledger: memLedger(), foundingPriceIds: FOUNDING })({});
    expect(res.statusCode).toBe(500);
    const row = rowsOf(store, "ops_events", "expired_checkout_report_failed")[0];
    expect(row.severity).toBe("error");
    expect(row.details.error).toBe("stripe down");
  });
});
