#!/usr/bin/env node
// validate-cr-deadlines.js
//
// Build gate for data/cr-deadlines.json (the CR & Appropriations Exposure
// Map). The rules live in scripts/lib/cr-deadlines-check.js; this script
// only reads the file, pins "today", prints and exits.
//
// Why (2026-12-17): the December 11 CR cliff passed, a second stopgap was
// signed on the 12th, and the page kept telling members the cliff was
// ahead. Its freshness warning had been red for two weeks. From now on a
// passed deadline without a dated, sourced outcome fails the build after
// a five-day grace window, and the next cliff must always be listed.
//
//   CR_DEADLINES_TODAY=YYYY-MM-DD  pins today (tests only)
//   CR_DEADLINES_FILE=<path>       reads another file (tests only)

const fs = require("fs");
const path = require("path");
const { check } = require(path.join(__dirname, "lib", "cr-deadlines-check.js"));

const FILE = process.env.CR_DEADLINES_FILE || path.resolve(__dirname, "..", "data", "cr-deadlines.json");
const TODAY = process.env.CR_DEADLINES_TODAY || new Date().toISOString().slice(0, 10);

let data;
try {
  data = JSON.parse(fs.readFileSync(FILE, "utf8"));
} catch (e) {
  console.error(`validate-cr-deadlines: FAIL — cannot read ${FILE}: ${e.message}`);
  process.exit(1);
}

const res = check(data, { today: TODAY });
if (res.warnings.length) {
  console.warn(`validate-cr-deadlines: ⚠ ${res.warnings.length} warning(s) (today ${TODAY})\n${res.warnings.map((w) => `  ${w}`).join("\n")}`);
}
if (res.failures.length) {
  console.error(`validate-cr-deadlines: FAIL — ${res.failures.length} problem(s) (today ${TODAY})\n${res.failures.map((f) => `  ${f}`).join("\n")}`);
  console.error("  Record what happened in each passed deadline's `outcome` (as_of, source_url, text), refresh appropriations_status and fy27_status_as_of, and list the next cliff.");
  process.exit(1);
}
const n = (data.deadlines || []).length;
console.log(`validate-cr-deadlines: OK — ${n} deadlines, every passed one carries an outcome, next cliff listed (today ${TODAY})`);
