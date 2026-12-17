// cr-deadlines: the contract behind the CR & Appropriations Exposure Map.
//
// On 2026-12-17 the page still told members the December 11 CR cliff was
// ahead, six days after a second stopgap had been signed. The file's own
// freshness line had been red for two weeks. These tests pin the rule that
// replaced the warning: a passed deadline says what happened, dated and
// sourced, or the build fails after a five-day grace window; the status
// paragraph is never older than a passed cliff; the next cliff is always
// listed. Fixtures are date-pinned, never clock-derived, and the validator's
// teeth are asserted by mutation.

import { describe, it, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { check, GRACE_DAYS } = require("../../scripts/lib/cr-deadlines-check.js");

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..");
const SCRIPT = join(REPO, "scripts", "validate-cr-deadlines.js");
const REAL = JSON.parse(readFileSync(join(REPO, "data", "cr-deadlines.json"), "utf8"));

const TODAY = "2026-12-17";
const SRC = "https://www.example.gov/enacted-text";

function deadline(date, extra = {}) {
  return {
    date,
    label: `Cliff ${date}`,
    headline: "A headline that says what the date means for capture",
    fy_impact: "What the date does to appropriations and to the new-start bar.",
    capture_read: "What a capture lead should do about it this quarter.",
    agencies_affected: ["HHS"],
    source_url: SRC,
    ...extra,
  };
}
const outcome = (as_of) => ({ as_of, source_url: SRC, text: "Congress passed a further continuing resolution and it was signed before any lapse." });

function fixture(mutate) {
  const d = {
    _schema: { version: "t", last_verified: "2026-12-17" },
    appropriations_status: { fy26_status: "Expired.", fy27_status: "Funded by CR.", fy27_status_as_of: "2026-12-17" },
    deadlines: [
      deadline("2026-10-01", { outcome: outcome("2026-10-19") }),
      deadline("2026-12-11", { outcome: outcome("2026-12-17") }),
      deadline("2027-03-19"),
    ],
  };
  if (mutate) mutate(d);
  return d;
}

describe("cr-deadlines-check: a clean file passes", () => {
  it("has no failures or warnings", () => {
    const r = check(fixture(), { today: TODAY });
    expect(r.failures).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("refuses a clock: today must be given", () => {
    expect(() => check(fixture(), {})).toThrow(/today/);
  });
});

describe("cr-deadlines-check: a passed deadline must say what happened", () => {
  it("fails when a deadline older than the grace window has no outcome (the 2026-12-17 incident)", () => {
    const r = check(fixture((d) => { delete d.deadlines[1].outcome; }), { today: TODAY });
    expect(r.failures.some((f) => /2026-12-11.*no outcome/.test(f))).toBe(true);
  });

  it("only warns inside the grace window, so a Friday cliff does not break Saturday's rebuild", () => {
    const r = check(fixture((d) => { delete d.deadlines[1].outcome; d._schema.last_verified = "2026-12-14"; d.appropriations_status.fy27_status_as_of = "2026-12-14"; }), { today: "2026-12-14" });
    expect(r.failures).toEqual([]);
    expect(r.warnings.some((w) => /2026-12-11.*no outcome/.test(w))).toBe(true);
  });

  it(`fails on day ${GRACE_DAYS + 1} after the deadline`, () => {
    const day = new Date(Date.parse("2026-12-11T00:00:00Z") + (GRACE_DAYS + 1) * 86400000).toISOString().slice(0, 10);
    const r = check(fixture((d) => { delete d.deadlines[1].outcome; }), { today: day });
    expect(r.failures.length).toBeGreaterThan(0);
  });

  it("an outcome needs a date on or after the deadline, an https source and real text", () => {
    const bad = [
      (d) => { d.deadlines[1].outcome.as_of = "2026-12-01"; },
      (d) => { d.deadlines[1].outcome.as_of = "2027-01-01"; },
      (d) => { d.deadlines[1].outcome.as_of = "soon"; },
      (d) => { d.deadlines[1].outcome.source_url = "http://example.gov/x"; },
      (d) => { d.deadlines[1].outcome.source_url = "https://sam.gov"; d.deadlines[1].outcome.text = "short"; },
    ];
    for (const m of bad) {
      const r = check(fixture(m), { today: TODAY });
      expect(r.failures.length, JSON.stringify(m.toString())).toBeGreaterThan(0);
    }
  });

  it("a future deadline needs no outcome", () => {
    const r = check(fixture(), { today: TODAY });
    expect(r.failures.filter((f) => /2027-03-19/.test(f))).toEqual([]);
  });
});

describe("cr-deadlines-check: the status paragraph and the next cliff", () => {
  it("fails when fy27_status_as_of predates a cliff that passed more than the grace window ago", () => {
    const r = check(fixture((d) => { d.appropriations_status.fy27_status_as_of = "2026-12-04"; }), { today: TODAY });
    expect(r.failures.some((f) => /fy27_status_as_of 2026-12-04 predates the 2026-12-11/.test(f))).toBe(true);
  });

  it("warns, not fails, on a status older than a cliff still inside the grace window", () => {
    const r = check(fixture((d) => { d.appropriations_status.fy27_status_as_of = "2026-12-04"; d._schema.last_verified = "2026-12-13"; d.deadlines[1].outcome = outcome("2026-12-13"); }), { today: "2026-12-13" });
    expect(r.failures).toEqual([]);
    expect(r.warnings.some((w) => /fy27_status_as_of/.test(w))).toBe(true);
  });

  it("fails when fy27_status_as_of is missing or in the future", () => {
    expect(check(fixture((d) => { delete d.appropriations_status.fy27_status_as_of; }), { today: TODAY }).failures.some((f) => /fy27_status_as_of is missing/.test(f))).toBe(true);
    expect(check(fixture((d) => { d.appropriations_status.fy27_status_as_of = "2027-01-01"; }), { today: TODAY }).failures.some((f) => /in the future/.test(f))).toBe(true);
  });

  it("fails when no deadline is dated today or later", () => {
    const r = check(fixture((d) => { d.deadlines.pop(); }), { today: TODAY });
    expect(r.failures.some((f) => /next cliff must be on the list/.test(f))).toBe(true);
  });

  it("a deadline dated today counts as upcoming", () => {
    const r = check(fixture((d) => { d.deadlines[2].date = TODAY; }), { today: TODAY });
    expect(r.failures).toEqual([]);
  });
});

describe("cr-deadlines-check: shape and copy", () => {
  it("fails on a missing field, a non-https source, a bad date or a future last_verified", () => {
    const bad = [
      (d) => { delete d.deadlines[2].capture_read; },
      (d) => { d.deadlines[2].source_url = "http://example.gov"; },
      (d) => { d.deadlines[2].date = "March 19"; },
      (d) => { d._schema.last_verified = "2027-01-01"; },
      (d) => { d.deadlines = []; },
    ];
    for (const m of bad) expect(check(fixture(m), { today: TODAY }).failures.length).toBeGreaterThan(0);
  });

  it("fails on placeholder copy anywhere in the file", () => {
    const r = check(fixture((d) => { d.deadlines[2].capture_read = "TBD"; }), { today: TODAY });
    expect(r.failures.some((f) => /placeholder/.test(f))).toBe(true);
  });
});

describe("the committed data/cr-deadlines.json", () => {
  it("passes the contract on the day it was verified", () => {
    const r = check(REAL, { today: REAL._schema.last_verified });
    expect(r.failures).toEqual([]);
  });

  it("records the December 11 outcome and lists the March 19 cliff", () => {
    const dec = REAL.deadlines.find((d) => d.date === "2026-12-11");
    expect(dec && dec.outcome && dec.outcome.as_of >= "2026-12-12").toBe(true);
    expect(REAL.deadlines.some((d) => d.date === "2027-03-19")).toBe(true);
    expect(REAL.appropriations_status.fy27_status_as_of >= "2026-12-12").toBe(true);
  });
});

describe("scripts/validate-cr-deadlines.js", () => {
  const run = (file, today) => spawnSync(process.execPath, [SCRIPT], { env: { ...process.env, CR_DEADLINES_FILE: file, CR_DEADLINES_TODAY: today }, encoding: "utf8" });

  it("exits 0 on the committed file at its verified date and 1 on a mutated copy", () => {
    const dir = mkdtempSync(join(tmpdir(), "cr-deadlines-"));
    try {
      const ok = run(join(REPO, "data", "cr-deadlines.json"), REAL._schema.last_verified);
      expect(ok.status, ok.stderr).toBe(0);
      expect(ok.stdout).toMatch(/validate-cr-deadlines: OK/);

      const mutated = JSON.parse(JSON.stringify(REAL));
      delete mutated.deadlines.find((d) => d.date === "2026-12-11").outcome;
      const f = join(dir, "cr-deadlines.json");
      writeFileSync(f, JSON.stringify(mutated));
      const bad = run(f, REAL._schema.last_verified);
      expect(bad.status).toBe(1);
      expect(bad.stderr).toMatch(/2026-12-11.*no outcome/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("is in the Netlify build command", () => {
    const toml = readFileSync(join(REPO, "netlify.toml"), "utf8");
    expect(toml).toMatch(/node scripts\/validate-cr-deadlines\.js/);
  });
});
