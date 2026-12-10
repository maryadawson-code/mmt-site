// intel-quality-report.js: when contract-intel-refresh's completion log is
// stale, the report names the failure the ledger supports, not the symptom
// (2026-11-27: "last ran 239h ago" with nothing else to go on).

import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { _diagnoseRefresh: diagnose } = require("../../netlify/functions/intel-quality-report.js");

const NOW = Date.parse("2026-11-27T10:00:00Z");
const COMPLETED = "2026-11-17T11:14:00Z";

describe("diagnoseRefresh", () => {
  it("says nothing when the completion log is recent", () => {
    expect(diagnose({ completed_at: "2026-11-26T11:12:00Z", triggered_at: "2026-11-27T11:00:00Z", started_at: "2026-11-27T11:00:00Z" }, NOW)).toBeNull();
  });

  it("a start with no completion is the platform kill", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-27T11:00:05Z", started_at: "2026-11-27T11:00:07Z", refused_at: null }, NOW);
    expect(out).toMatch(/started at 2026-11-27 11:00 UTC and never wrote its completion log/);
    expect(out).toMatch(/killed it mid-run/);
  });

  it("a trigger with no start is an accepted invocation that never ran", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-27T11:00:05Z", started_at: null, refused_at: null }, NOW);
    expect(out).toMatch(/schedule fired/);
    expect(out).toMatch(/never recorded a start/);
  });

  it("a recent refusal names the configuration fault", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-27T11:00:05Z", started_at: null, refused_at: "2026-11-27T11:00:06Z", refused_reason: "missing_env" }, NOW);
    expect(out).toMatch(/refused to run \(missing_env\)/);
  });

  it("no trigger in 48h points at the schedule, not the worker", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-17T11:00:05Z", started_at: null, refused_at: null }, NOW);
    expect(out).toMatch(/schedule itself has not fired/);
  });

  it("an old refusal before the last completion does not explain a new stall", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-27T11:00:05Z", started_at: "2026-11-27T11:00:07Z", refused_at: "2026-11-01T11:00:06Z", refused_reason: "kill_switch" }, NOW);
    expect(out).toMatch(/killed it mid-run/);
  });
});

// 2026-12-04: every owner writes ops_ledger first and ops_events best-effort,
// so a run whose legacy insert failed exists only in ops_ledger. The report
// used to read the start and completion events from ops_events alone.
const { _latestRun: latestRun } = require("../../netlify/functions/intel-quality-report.js");

function fakeSupabase(rowsByTable) {
  return {
    from(table) {
      const rows = rowsByTable[table];
      const q = {
        _filters: {},
        select() { return q; },
        eq(col, val) { q._filters[col] = val; return q; },
        order() { return q; },
        limit() {
          if (rows instanceof Error) return Promise.reject(rows);
          const hit = (rows || []).filter((r) => Object.entries(q._filters).every(([k, v]) => r[k] === v));
          return Promise.resolve({ data: hit });
        },
      };
      return q;
    },
  };
}

describe("latestRun reads the primary ledger and the legacy table", () => {
  const start = { event_type: "contract_data_refresh_started", source_function: "contract-intel-refresh", created_at: "2026-12-03T11:01:09Z", details: { force_contract: null } };

  it("finds a start row that exists only in ops_ledger", async () => {
    const sb = fakeSupabase({ ops_ledger: [start], ops_events: [] });
    const row = await latestRun(sb, "contract_data_refresh_started", "contract-intel-refresh");
    expect(row.created_at).toBe("2026-12-03T11:01:09Z");
    expect(row.table).toBe("ops_ledger");
  });

  it("takes the newer of the two tables and normalizes the signature column", async () => {
    const sb = fakeSupabase({
      ops_ledger: [{ ...start, created_at: "2026-12-02T11:01:00Z", signature: "ledger" }],
      ops_events: [{ ...start, created_at: "2026-12-03T11:01:00Z", error_signature: "legacy" }],
    });
    const row = await latestRun(sb, "contract_data_refresh_started", "contract-intel-refresh");
    expect(row.table).toBe("ops_events");
    expect(row.signature).toBe("legacy");
  });

  it("a table that errors does not hide the other", async () => {
    const sb = fakeSupabase({ ops_ledger: new Error("relation missing"), ops_events: [start] });
    const row = await latestRun(sb, "contract_data_refresh_started", "contract-intel-refresh");
    expect(row.table).toBe("ops_events");
  });

  it("returns null when neither table has the event", async () => {
    expect(await latestRun(fakeSupabase({ ops_ledger: [], ops_events: [] }), "x", "y")).toBeNull();
  });

  it("the no-start diagnosis names the Netlify request id when the trigger recorded one", () => {
    const out = diagnose({ completed_at: COMPLETED, triggered_at: "2026-11-27T11:00:05Z", trigger_request_id: "01JEXAMPLE", started_at: null, refused_at: null }, NOW);
    expect(out).toMatch(/Netlify request id 01JEXAMPLE/);
    expect(out).toMatch(/contract-intel-refresh-background function log/);
  });
});
