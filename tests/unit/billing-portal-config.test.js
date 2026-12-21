// The member portal configuration is code, not a Stripe dashboard toggle
// (2026-12-21: a member found no cancel button because the dashboard default
// had cancellation off). These tests pin the contract.
import { describe, it, expect, beforeEach } from "vitest";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const cjsRequire = createRequire(import.meta.url);
const REPO = path.resolve(__dirname, "../..");
const lib = cjsRequire("../../netlify/functions/lib/billing-portal-config");

function fakeStripe(existing = []) {
  const calls = { list: 0, create: [], update: [] };
  return {
    calls,
    billingPortal: {
      configurations: {
        list: async () => { calls.list += 1; return { data: existing }; },
        create: async (params) => { calls.create.push(params); return { id: "bpc_new", ...params, active: true }; },
        update: async (id, params) => { calls.update.push({ id, params }); return { id, ...params }; },
      },
    },
  };
}

const GOOD = {
  id: "bpc_good", active: true, metadata: { mmt_key: lib.PORTAL_KEY },
  features: {
    subscription_cancel: { enabled: true, mode: "at_period_end" },
    payment_method_update: { enabled: true },
    invoice_history: { enabled: true },
  },
};
const NO_CANCEL = {
  id: "bpc_nocancel", active: true, metadata: { mmt_key: lib.PORTAL_KEY },
  features: { subscription_cancel: { enabled: false }, payment_method_update: { enabled: true }, invoice_history: { enabled: true } },
};
const FOREIGN_DEFAULT = { id: "bpc_default", active: true, is_default: true, metadata: {}, features: { subscription_cancel: { enabled: false } } };

describe("billing-portal-config: desired features", () => {
  it("cancel is on, at period end, with a reason prompt", () => {
    const f = lib.desiredFeatures();
    expect(f.subscription_cancel.enabled).toBe(true);
    expect(f.subscription_cancel.mode).toBe("at_period_end");
    expect(f.subscription_cancel.cancellation_reason.enabled).toBe(true);
    expect(f.subscription_cancel.cancellation_reason.options).toContain("too_expensive");
    expect(f.payment_method_update.enabled).toBe(true);
    expect(f.invoice_history.enabled).toBe(true);
  });
  it("hasRequiredFeatures / missingFeatures agree", () => {
    expect(lib.hasRequiredFeatures(GOOD)).toBe(true);
    expect(lib.missingFeatures(GOOD)).toEqual([]);
    expect(lib.hasRequiredFeatures(NO_CANCEL)).toBe(false);
    expect(lib.missingFeatures(NO_CANCEL)).toEqual(["subscription_cancel"]);
    expect(lib.hasRequiredFeatures(null)).toBe(false);
    expect(lib.missingFeatures({ ...GOOD, features: { ...GOOD.features, subscription_cancel: { enabled: true, mode: "immediately" } } }))
      .toEqual(["subscription_cancel.mode=at_period_end"]);
  });
});

describe("billing-portal-config: ensurePortalConfiguration", () => {
  beforeEach(() => lib.resetPortalConfigurationCache());

  it("creates the MMT configuration when only the dashboard default exists", async () => {
    const stripe = fakeStripe([FOREIGN_DEFAULT]);
    const r = await lib.ensurePortalConfiguration(stripe, { siteUrl: "https://example.test" });
    expect(r.action).toBe("created");
    expect(r.id).toBe("bpc_new");
    const params = stripe.calls.create[0];
    expect(params.metadata.mmt_key).toBe(lib.PORTAL_KEY);
    expect(params.features.subscription_cancel.enabled).toBe(true);
    expect(params.default_return_url).toBe("https://example.test/premium/dashboard.html");
    expect(stripe.calls.update).toHaveLength(0);
  });

  it("reuses a healthy MMT configuration and never touches the foreign default", async () => {
    const stripe = fakeStripe([FOREIGN_DEFAULT, GOOD]);
    const r = await lib.ensurePortalConfiguration(stripe);
    expect(r).toEqual({ id: "bpc_good", action: "reused", missing: [] });
    expect(stripe.calls.create).toHaveLength(0);
    expect(stripe.calls.update).toHaveLength(0);
  });

  it("repairs an MMT configuration whose cancel feature drifted off", async () => {
    const stripe = fakeStripe([NO_CANCEL]);
    const r = await lib.ensurePortalConfiguration(stripe);
    expect(r.action).toBe("updated");
    expect(r.id).toBe("bpc_nocancel");
    expect(r.missing).toEqual(["subscription_cancel"]);
    expect(stripe.calls.update[0].id).toBe("bpc_nocancel");
    expect(stripe.calls.update[0].params.features.subscription_cancel.enabled).toBe(true);
    expect(stripe.calls.update[0].params.active).toBe(true);
  });

  it("dry run (apply:false) reports and writes nothing", async () => {
    const missing = fakeStripe([FOREIGN_DEFAULT]);
    expect((await lib.ensurePortalConfiguration(missing, { apply: false })).action).toBe("would_create");
    const drifted = fakeStripe([NO_CANCEL]);
    expect((await lib.ensurePortalConfiguration(drifted, { apply: false })).action).toBe("would_update");
    expect(missing.calls.create).toHaveLength(0);
    expect(drifted.calls.update).toHaveLength(0);
  });

  it("caches the id across calls on a warm Lambda", async () => {
    const stripe = fakeStripe([GOOD]);
    await lib.ensurePortalConfiguration(stripe);
    await lib.ensurePortalConfiguration(stripe);
    expect(stripe.calls.list).toBe(1);
  });
});

describe("billing-portal-config: every portal session carries the configuration", () => {
  for (const file of ["netlify/functions/billing-portal.js", "netlify/functions/create-premium-checkout.js"]) {
    it(`${file} passes configuration to billingPortal.sessions.create`, () => {
      const src = fs.readFileSync(path.join(REPO, file), "utf8");
      expect(src).toMatch(/require\(["']\.\/lib\/billing-portal-config["']\)/);
      const creates = src.match(/billingPortal\.sessions\.create\(\{[\s\S]*?\}\)/g) || [];
      expect(creates.length).toBeGreaterThan(0);
      for (const block of creates) expect(block).toMatch(/configuration:\s*portal\.id/);
    });
  }
});
