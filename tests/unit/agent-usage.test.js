// lib/agent-usage.js: the monthly allowance, overage pricing, the statement's
// per-client_ref split and the two alerts (platform spec section 2).

import { describe, it, expect } from "vitest";
import {
  monthKey, monthWindow, allowanceState, alertsCrossed, summarizeRows, isProtocolRow, isBillableRow, sendAllowanceAlerts, alertCopy, ownerPauseNotice, ALERT_FROM, statement, isMissingColumn,
} from "../../netlify/functions/lib/agent-usage.js";

const rowsFor = (n, refOf) => Array.from({ length: n }, (_, i) => ({
  created_at: new Date(Date.UTC(2026, 8, 1, 0, 0, i)).toISOString(), status_code: 200, tool: i % 2 ? "mmt_list_vehicles" : "/api/v1/agencies",
  client_ref: refOf(i), records_returned: 2, cost_usd: 0, response_bytes: 100,
}));

describe("month math", () => {
  it("monthKey and monthWindow agree and reject junk", () => {
    expect(monthKey("2026-09-20T10:00:00Z")).toBe("2026-09");
    expect(monthWindow("2026-09")).toEqual({ month: "2026-09", start: "2026-09-01T00:00:00.000Z", end: "2026-10-01T00:00:00.000Z" });
    expect(monthWindow("2026-13")).toBeNull();
    expect(monthWindow("nope")).toBeNull();
  });
});

describe("allowance and overage", () => {
  it("prices overage at the published rate and never cuts off", () => {
    expect(allowanceState(4000, 5000, 0.01)).toEqual(expect.objectContaining({ calls: 4000, remaining: 1000, pct_used: 80, overage_calls: 0, overage_usd: 0 }));
    expect(allowanceState(5100, 5000, 0.01)).toEqual(expect.objectContaining({ remaining: 0, overage_calls: 100, overage_usd: 1, overage_usd_per_call: 0.01 }));
  });
  it("alerts fire on the exact crossing: 80 percent once, first overage once", () => {
    expect(alertsCrossed(3999, 4000, 5000)).toEqual(["allowance_80pct"]);
    expect(alertsCrossed(4000, 4001, 5000)).toEqual([]);
    expect(alertsCrossed(5000, 5001, 5000)).toEqual(["first_overage"]);
    expect(alertsCrossed(5001, 5002, 5000)).toEqual([]);
    expect(alertsCrossed(0, 1, 5000)).toEqual([]);
    // a jump across both thresholds fires both
    expect(alertsCrossed(3000, 6000, 5000)).toEqual(["allowance_80pct", "first_overage"]);
  });
});

describe("statement", () => {
  it("splits 100 calls across two client_ref values and attributes overage in call order", () => {
    const rows = rowsFor(100, (i) => (i < 60 ? "acme" : "beta"));
    const s = summarizeRows(rows, { month: "2026-09", allowance: 90, rate: 0.01 });
    expect(s.calls).toBe(100);
    expect(s.overage_calls).toBe(10);
    expect(s.overage_usd).toBe(0.1);
    const acme = s.by_client_ref.find((x) => x.client_ref === "acme");
    const beta = s.by_client_ref.find((x) => x.client_ref === "beta");
    expect(acme.calls).toBe(60);
    expect(beta.calls).toBe(40);
    expect(beta.overage_calls).toBe(10);   // the last ten calls were beta's
    expect(acme.overage_calls).toBe(0);
    expect(s.by_tool.map((t) => t.tool).sort()).toEqual(["/api/v1/agencies", "mmt_list_vehicles"]);
  });
  it("only calls that returned data use up the allowance; errors and rejections are listed and never billed", () => {
    // 6 good calls and 6 failures against an allowance of 4: overage is 2, not 8.
    const rows = [200, 401, 200, 429, 200, 403, 200, 500, 200, 409, 200, 404].map((status_code, i) => ({
      created_at: new Date(Date.UTC(2026, 9, 1, 0, 0, i)).toISOString(), status_code, tool: "mmt_list_vehicles", client_ref: i < 8 ? "early" : "late",
    }));
    const s = summarizeRows(rows, { month: "2026-10", allowance: 4, rate: 0.01 });
    expect(s).toEqual(expect.objectContaining({ calls: 12, billable_calls: 6, error_calls: 6, overage_calls: 2, overage_usd: 0.02, remaining: 0 }));
    // Call order over billable rows only: the 5th and 6th good calls are the overage, both made by "late".
    expect(s.by_client_ref.find((x) => x.client_ref === "late").overage_calls).toBe(2);
    expect(s.by_client_ref.find((x) => x.client_ref === "early").overage_calls).toBe(0);
    expect(s.note).toMatch(/never billed/);
    // A month of nothing but rejected calls costs nothing, however many there are.
    const hammer = Array.from({ length: 50 }, (_, i) => ({ created_at: new Date(Date.UTC(2026, 9, 2, 0, 0, i)).toISOString(), status_code: 401 }));
    expect(summarizeRows(hammer, { month: "2026-10", allowance: 4, rate: 0.01 })).toEqual(expect.objectContaining({ calls: 50, billable_calls: 0, overage_calls: 0, overage_usd: 0 }));
  });
  it("the overage limit: nothing past it is ever priced, and the statement says the agent is paused", () => {
    const mk = (n) => Array.from({ length: n }, (_, i) => ({ created_at: new Date(Date.UTC(2026, 9, 1, 0, 0, i)).toISOString(), status_code: 200, client_ref: i < 12 ? "early" : "late" }));
    // allowance 10, limit 5: 18 good calls = 5 billed over, 3 that slipped past the gate and are free.
    const s = summarizeRows(mk(18), { month: "2026-10", allowance: 10, rate: 0.01, limit: 5 });
    expect(s).toEqual(expect.objectContaining({ billable_calls: 18, overage_calls: 5, overage_usd: 0.05, overage_limit_calls: 5, paused: true }));
    expect(s.by_client_ref.reduce((n, x) => n + x.overage_calls, 0)).toBe(5); // the per-client split adds up to what is billed
    expect(summarizeRows(mk(14), { month: "2026-10", allowance: 10, rate: 0.01, limit: 5 })).toEqual(expect.objectContaining({ overage_calls: 4, paused: false }));
    // limit 0: an agent nobody can bill. It pauses at the allowance and owes nothing.
    expect(summarizeRows(mk(12), { month: "2026-10", allowance: 10, rate: 0.01, limit: 0 })).toEqual(expect.objectContaining({ overage_calls: 0, overage_usd: 0, overage_limit_calls: 0, paused: true }));
    // limit null: no ceiling, never paused.
    expect(summarizeRows(mk(18), { month: "2026-10", allowance: 10, rate: 0.01, limit: null })).toEqual(expect.objectContaining({ overage_calls: 8, overage_limit_calls: null, paused: false }));
  });
  it("groups calls with no client_ref as unattributed and counts errors", () => {
    const rows = rowsFor(4, () => null);
    rows[1].status_code = 404;
    const s = summarizeRows(rows, { month: "2026-09", allowance: 100, rate: 0.01 });
    expect(s.by_client_ref).toEqual([expect.objectContaining({ client_ref: null, calls: 4, errors: 1, overage_calls: 0 })]);
    expect(s.error_calls).toBe(1);
  });
  it("reads a month in 1000-row pages and falls back to legacy columns when the metering migration is not applied", async () => {
    const calls = [];
    const legacyOnly = { from: () => {
      const b = { _select: null, select(cols) { b._select = cols; return b; }, eq() { return b; }, gte() { return b; }, lt() { return b; }, order() { return b; },
        range(from) { calls.push({ cols: b._select, from }); return Promise.resolve(b._select.includes("client_ref") ? { data: null, error: { code: "PGRST204", message: "Could not find the 'client_ref' column" } } : { data: from === 0 ? rowsFor(3, () => null) : [], error: null }); } };
      return b;
    } };
    const s = await statement(legacyOnly, { tokenId: "tok-1", userId: "u-1", month: "2026-09", now: new Date("2026-09-20T00:00:00Z") });
    expect(s.calls).toBe(3);
    expect(calls[0].cols).toMatch(/client_ref/);
    expect(calls[1].cols).not.toMatch(/client_ref/);
    expect(isMissingColumn({ code: "PGRST204" })).toBe(true);
    expect(isMissingColumn({ code: "23505", message: "duplicate key" })).toBe(false);
  });
});

describe("alerts", () => {
  const deps = () => {
    const store = new Map(); const sent = [];
    return {
      sent, store,
      sendEmail: async (m) => { sent.push(m); return { success: true }; },
      cacheGet: async (k) => store.get(k) || null,
      cacheSet: async (k, v) => { store.set(k, v); },
      cacheKey: (...p) => p.join(":"),
    };
  };
  it("sends each alert once per agent and month, and the copy names the connection and the rate", async () => {
    const d = deps();
    const base = { email: "m@x.com", tokenId: "tok-1", tokenName: "My ChatGPT", month: "2026-09", alerts: ["allowance_80pct"], calls: 4000, pricingConfirmed: true, ...d };
    expect(await sendAllowanceAlerts(base)).toEqual(["allowance_80pct"]);
    expect(await sendAllowanceAlerts(base)).toEqual([]); // marker set: at-least-once callers cannot double-send
    expect(d.sent).toHaveLength(1);
    expect(d.sent[0].to).toBe("m@x.com");
    expect(d.sent[0].subject).toMatch(/My ChatGPT/);
    expect(d.sent[0].html).toMatch(/\$0\.01/);
    // Resend's tag schema: objects with a name and a value of letters, digits, _ or -. A bare string is rejected.
    expect(d.sent[0].tags).toEqual([{ name: "stream", value: "agent-allowance" }, { name: "alert", value: "allowance_80pct" }]);
    for (const t of d.sent[0].tags) expect(t.value).toMatch(/^[A-Za-z0-9_-]+$/);
    const over = alertCopy("first_overage", { tokenName: "Bot", state: allowanceState(5001, 5000, 0.01), month: "2026-09" });
    expect(over.subject).toMatch(/past this month's API allowance/);
    // The promise used to be "nothing is cut off". With a limit that is false, so the email says where it pauses.
    const overCapped = alertCopy("first_overage", { tokenName: "Bot", state: allowanceState(5001, 5000, 0.01), month: "2026-09", limit: 5000 });
    expect(overCapped.html).not.toMatch(/Nothing is cut off/i);
    expect(overCapped.html).toMatch(/up to 5,000 more, then pauses until next month/);
    expect(overCapped.html).toMatch(/Without the add-on it pauses at 5,000/);
    expect(over.html).not.toMatch(/then pauses until next month/); // no limit configured, none claimed
    expect(over.html).not.toMatch(/provisional/i); // only ever sent with confirmed pricing
  });
  it("sends nothing and sets no marker until the pricing is confirmed", async () => {
    // The allowance and the rate are Mary's to set. An email cannot be recalled,
    // so a crossing before AGENT_ALLOWANCE_CONFIRMED=true emails no one.
    const d = deps();
    const base = { email: "m@x.com", tokenId: "tok-3", tokenName: "My ChatGPT", month: "2026-09", alerts: ["allowance_80pct", "first_overage"], calls: 5001, ...d };
    expect(await sendAllowanceAlerts({ ...base, pricingConfirmed: false })).toEqual([]);
    expect(d.sent).toHaveLength(0);
    expect(d.store.size).toBe(0); // no marker, so the first crossing after confirmation still sends
    expect(await sendAllowanceAlerts({ ...base, pricingConfirmed: true })).toEqual(["allowance_80pct", "first_overage"]);
  });
  it("an email the provider did not accept leaves no marker, so the next crossing can retry", async () => {
    const d = deps();
    d.sendEmail = async () => ({ success: false, error: "provider down" });
    const out = await sendAllowanceAlerts({ email: "m@x.com", tokenId: "tok-2", month: "2026-09", alerts: ["first_overage"], calls: 5001, pricingConfirmed: true, ...d });
    expect(out).toEqual([]);
    expect(d.store.size).toBe(0);
  });
  it("copy has no em dashes or exclamation points", () => {
    for (const kind of ["allowance_80pct", "first_overage", "paused"]) {
      for (const pause of [{ code: "OVERAGE_LIMIT_REACHED", limit: 5000, resumes: "October 1" }, { code: "ALLOWANCE_REACHED", limit: 0, resumes: "October 1" }]) {
        const c = alertCopy(kind, { tokenName: "Bot", state: allowanceState(4000, 5000, 0.01), month: "2026-09", limit: 5000, pause });
        expect(c.subject + c.html).not.toMatch(/[—!]/);
      }
    }
    const note = ownerPauseNotice({ email: "m@x.com", tokenId: "agent-1", tokenName: "Bot", month: "2026-09", calls: 10000, pause: { code: "OVERAGE_LIMIT_REACHED", limit: 5000, resumes: "October 1" } });
    expect(note.subject + note.html).not.toMatch(/[—!]/);
  });
  it("a pause emails the member once and Mary once, from an address a person can reply to", async () => {
    const d = deps();
    const base = { email: "m@x.com", tokenId: "tok-p", tokenName: "Echelon sync", month: "2026-10", alerts: ["paused"], calls: 10000, pricingConfirmed: true, notifyOwner: true, pause: { code: "OVERAGE_LIMIT_REACHED", limit: 5000, resumes: "November 1" }, ...d };
    expect(await sendAllowanceAlerts(base)).toEqual(["paused"]);
    expect(await sendAllowanceAlerts(base)).toEqual([]); // every refused call after the first is silent
    expect(d.sent.map((m) => m.to)).toEqual(["m@x.com", "mary@missionmeetstech.com"]);
    expect(d.sent.every((m) => m.from === ALERT_FROM)).toBe(true);
    expect(ALERT_FROM).toMatch(/<mary@missionmeetstech\.com>/);
    expect(d.sent[0].subject).toBe("Echelon sync is paused until November 1");
    expect(d.sent[0].html).toMatch(/5,000 included calls and its 5,000 extra calls/);
    expect(d.sent[0].html).toMatch(/Nothing past that limit is billed/);
    expect(d.sent[1].html).toMatch(/overage_limit_overrides/); // Mary is told exactly how to raise it
    expect(d.sent[1].html).toMatch(/agent id <code>tok-p<\/code>/);
    // An agent nobody can bill: a different reason, and a way to keep going.
    const d2 = deps();
    await sendAllowanceAlerts({ ...base, ...d2, tokenId: "tok-q", calls: 5000, pause: { code: "ALLOWANCE_REACHED", limit: 0, resumes: "November 1" } });
    expect(d2.sent[0].html).toMatch(/no Agent Access add-on on your account/);
    expect(d2.sent[0].html).toMatch(/picks back up within the hour/);
    expect(d2.sent[1].html).toMatch(/instead of running for free/);
  });
  it("a pause notice that Mary's inbox refuses never blocks or repeats the member's email", async () => {
    const d = deps();
    d.sendEmail = async (m) => { d.sent.push(m); return m.to === "m@x.com" ? { success: true } : { success: false, error: "bounced" }; };
    const out = await sendAllowanceAlerts({ email: "m@x.com", tokenId: "tok-r", month: "2026-10", alerts: ["paused"], calls: 10000, pricingConfirmed: true, notifyOwner: true, pause: { code: "OVERAGE_LIMIT_REACHED", limit: 5000, resumes: "November 1" }, ...d });
    expect(out).toEqual(["paused"]);
    expect(d.store.size).toBe(1);
  });
});

describe("MCP protocol rows", () => {
  const row = (tool, status = 200, i = 0) => ({
    created_at: `2026-12-01T00:00:${String(i).padStart(2, "0")}Z`, status_code: status,
    endpoint: tool.startsWith("/api/mcp:") ? tool : "/api/mcp:tools/call", tool, client_ref: null, records_returned: 1,
  });
  it("a handshake row is a protocol row; a tool call and a REST row are not", () => {
    expect(isProtocolRow(row("/api/mcp:initialize"))).toBe(true);
    expect(isProtocolRow(row("/api/mcp:notifications/initialized"))).toBe(true);
    expect(isProtocolRow(row("/api/mcp:tools/list"))).toBe(true);
    expect(isProtocolRow(row("/api/mcp:server/discover"))).toBe(true);
    expect(isProtocolRow(row("mmt_list_contracts"))).toBe(false);
    expect(isProtocolRow({ endpoint: "/api/v1/opportunities", tool: null, status_code: 200 })).toBe(false);
    expect(isBillableRow(row("/api/mcp:initialize"))).toBe(false);
    expect(isBillableRow(row("mmt_list_contracts"))).toBe(true);
    expect(isBillableRow(row("mmt_list_contracts", 409))).toBe(false);
  });
  it("the statement lists handshakes as calls and never as billable or overage", () => {
    // Codex's pattern: three handshake rows before every real call.
    const kinds = ["/api/mcp:initialize", "/api/mcp:notifications/initialized", "/api/mcp:server/discover", "mmt_list_contracts"];
    const rows = Array.from({ length: 12 }, (_, i) => row(kinds[i % 4], 200, i));
    const s = summarizeRows(rows, { month: "2026-12", allowance: 2, rate: 0.01, limit: 10 });
    expect(s.calls).toBe(12);
    expect(s.billable_calls).toBe(3);
    expect(s.overage_calls).toBe(1);
    expect(s.overage_usd).toBe(0.01);
    expect(s.by_tool.find((t) => t.tool === "/api/mcp:initialize").calls).toBe(3);
  });
});
