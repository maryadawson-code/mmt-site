// lib/cso-reverify.js: the daily CSO registry check.
//
// 2026-12-04: every CSO in data/cso-aois.json read "no SAM.gov notice for
// <number> posted in the last 364 days" in the Friday report. Two causes,
// both structural: the SAM.gov client filtered a solicitation-number lookup
// to active notice types, which excludes the Special Notice a CSO
// announcement is posted as (see compliance-sam-sidecar.test.js); and the
// PEO DHMS CSO, whose window closed 2026-07-01, spent one of the day's
// twelve scheduled calls on a notice the one-year search window cannot see.
import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const cjsRequire = createRequire(import.meta.url);
const cso = cjsRequire("../../netlify/functions/lib/cso-reverify.js");

const HEX = "cd16b90540b7407fb4de1e028cea74d4";
const TODAY = "2026-12-04";

const open = { parent_slug: "dha-enterprise-wide-cso-ht003826sc005", cso_number: "HT003826SC005", active_through: "2027-08-06", aois: [{ aoi_id: "HT003826SC005-AOI0001", status: "closed" }] };
const archived = { parent_slug: "peo-dhms-cso-competitive-solutions-opening", cso_number: "HT0038-25-S-0001 / HT003825SC001", active_through: "2026-07-01", aois: [{ aoi_id: "1b", status: "closed" }, { aoi_id: "2", status: "awarded" }] };
const undated = { parent_slug: "dha-paratus-cso-ht003826sc004", cso_number: "HT003826SC004", active_through: null, aois: [{ aoi_id: "1", status: "closed" }] };

function deps(onSam) {
  const calls = [];
  return { calls, searchSAM: async (args) => { calls.push(args); return onSam(args); } };
}

describe("csoWindowClosed", () => {
  it("is false inside the 90-day grace, true past it, false with no active_through", () => {
    expect(cso.csoWindowClosed(open, TODAY)).toBe(false);
    expect(cso.csoWindowClosed(archived, TODAY)).toBe(true);
    expect(cso.csoWindowClosed(archived, "2026-09-01")).toBe(false); // 62 days past
    expect(cso.csoWindowClosed(undated, TODAY)).toBe(false);
    expect(cso.CLOSED_WINDOW_GRACE_DAYS).toBe(90);
  });

  it("csoNeedsSam needs a solicitation number and an open or recently closed window", () => {
    expect(cso.csoNeedsSam(open, TODAY)).toBe(true);
    expect(cso.csoNeedsSam(undated, TODAY)).toBe(true);
    expect(cso.csoNeedsSam(archived, TODAY)).toBe(false);
    expect(cso.csoNeedsSam({ cso_number: "" }, TODAY)).toBe(false);
  });
});

describe("checkCso", () => {
  it("spends no SAM.gov call on a CSO whose window closed more than 90 days ago and names the session as owner", async () => {
    const d = deps(() => ({ opportunities: [] }));
    const r = await cso.checkCso(archived, d, { today: TODAY, allowSam: true });
    expect(d.calls).toEqual([]);
    expect(r.samCalls).toBe(0);
    expect(r.checked).toBe(false);
    expect(r.needs).toBe("session");
    expect(r.reason).toMatch(/CSO window closed 2026-07-01/);
    expect(r.reason).not.toMatch(/364 days/);
  });

  it("still looks an open CSO up by solicitation number over the full year and bumps on an active notice", async () => {
    const d = deps(() => ({ opportunities: [{ notice_id: HEX, solicitation_number: "HT003826SC005", type: "Special Notice", response_deadline: "2027-08-06T16:00:00-04:00", active: "Yes", url: `https://sam.gov/opp/${HEX}/view` }] }));
    const r = await cso.checkCso(open, d, { today: TODAY, allowSam: true });
    expect(d.calls).toEqual([{ solnum: "HT003826SC005", limit: 10, daysBack: 364, priority: "scheduled" }]);
    expect(r.checked).toBe(true);
    expect(r.signal).toBe(true);
    expect(r.deadline_changed).toBe(false);
    const registry = { csos: [JSON.parse(JSON.stringify(open))] };
    const applied = cso.applyCsoResults(registry, [r], TODAY);
    expect(applied.applied).toBe(2); // the CSO and its closed (non-terminal) AoI
    expect(registry.csos[0].last_verified).toBe(TODAY);
    expect(registry.csos[0].verified_by).toBe("sam:solnum");
  });

  it("a CSO inside the grace period that SAM.gov no longer lists keeps the honest 'no notice' reason", async () => {
    const d = deps(() => ({ opportunities: [] }));
    const r = await cso.checkCso({ ...archived, active_through: "2026-11-01" }, d, { today: TODAY, allowSam: true });
    expect(d.calls.length).toBe(2); // both numbers tried
    expect(r.checked).toBe(true);
    expect(r.signal).toBe(false);
    expect(r.reason).toMatch(/no SAM.gov notice for HT0038-25-S-0001 \/ HT003825SC001 posted in the last 364 days/);
  });
});
