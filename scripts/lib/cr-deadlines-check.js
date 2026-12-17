// ============================================================
// cr-deadlines-check.js — the contract for data/cr-deadlines.json
//
// Why (2026-12-17): the continuing resolution expired 2026-12-11 and a
// second stopgap was signed 2026-12-12, and for six days the CR Exposure
// Map told paying members the December 11 cliff was still ahead. The
// list's own freshness line had been red since 2026-12-03, the Friday
// report had warned, and the page still read as current. A warning is
// not a gate. This module is the gate: a deadline that has passed must
// say what happened, dated and sourced, and the next cliff must always
// be on the list.
//
// Pure function over the parsed JSON so the validator, the unit tests and
// any report can share one definition. No clock inside: `today` is
// passed in (date-pinned fixtures, never clock-derived).
//
// Rules
//   HARD (failures):
//     - _schema.last_verified is a date and not in the future
//     - every deadline carries date, label, headline, fy_impact,
//       capture_read and an https source_url
//     - a deadline more than GRACE_DAYS in the past carries `outcome`
//       { as_of, source_url, text } with as_of between the deadline and
//       today and an https source_url
//     - appropriations_status.fy27_status_as_of is a date and is not
//       older than any deadline that passed more than GRACE_DAYS ago
//     - at least one deadline is dated today or later
//     - no placeholder copy anywhere in the file
//   SOFT (warnings): the same outcome and status rules inside the grace
//     window, so the build log names the gap before it breaks the build.
// ============================================================

const GRACE_DAYS = 5;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PLACEHOLDER_RE = /\b(TBD|TODO|Coming soon|Mary will edit|lorem ipsum)\b/i;
const REQUIRED = ["date", "label", "headline", "fy_impact", "capture_read", "source_url"];

function isDate(v) {
  return typeof v === "string" && DATE_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

function daysBetween(fromIso, toIso) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);
}

function isHttps(u) {
  return typeof u === "string" && /^https:\/\/[^\s]+$/.test(u);
}

function check(data, opts = {}) {
  const today = opts.today;
  if (!isDate(today)) throw new Error("cr-deadlines-check: today must be YYYY-MM-DD");
  const grace = Number.isFinite(opts.graceDays) ? opts.graceDays : GRACE_DAYS;
  const failures = [];
  const warnings = [];
  const fail = (m) => failures.push(m);
  const warn = (m) => warnings.push(m);

  if (!data || typeof data !== "object") {
    fail("file is not a JSON object");
    return { failures, warnings, today };
  }

  const lv = data._schema && data._schema.last_verified;
  if (!isDate(lv)) fail("_schema.last_verified is missing or not YYYY-MM-DD");
  else if (daysBetween(lv, today) < 0) fail(`_schema.last_verified ${lv} is in the future`);

  const raw = JSON.stringify(data);
  const ph = raw.match(PLACEHOLDER_RE);
  if (ph) fail(`placeholder copy "${ph[0]}" ships to members`);

  const deadlines = Array.isArray(data.deadlines) ? data.deadlines : null;
  if (!deadlines || deadlines.length === 0) {
    fail("deadlines is missing or empty");
    return { failures, warnings, today };
  }

  let latestOverduePassed = null;
  let hasUpcoming = false;

  deadlines.forEach((d, i) => {
    const name = `deadlines[${i}]${d && d.date ? ` ${d.date}` : ""}${d && d.label ? ` (${d.label})` : ""}`;
    for (const k of REQUIRED) {
      if (typeof d[k] !== "string" || !d[k].trim()) fail(`${name}: ${k} is missing`);
    }
    if (!isDate(d.date)) { fail(`${name}: date is not YYYY-MM-DD`); return; }
    if (d.source_url && !isHttps(d.source_url)) fail(`${name}: source_url is not https`);

    const age = daysBetween(d.date, today);
    if (age < 0 || age === 0) hasUpcoming = true;
    if (age <= 0) return;

    const overdue = age > grace;
    const o = d.outcome;
    if (!o || typeof o !== "object") {
      const msg = `${name}: passed ${age}d ago with no outcome recorded (what happened, as_of, source_url)`;
      if (overdue) fail(msg); else warn(msg);
    } else {
      if (!isDate(o.as_of)) fail(`${name}: outcome.as_of is not YYYY-MM-DD`);
      else {
        if (daysBetween(d.date, o.as_of) < 0) fail(`${name}: outcome.as_of ${o.as_of} predates the deadline`);
        if (daysBetween(o.as_of, today) < 0) fail(`${name}: outcome.as_of ${o.as_of} is in the future`);
      }
      if (!isHttps(o.source_url)) fail(`${name}: outcome.source_url is not https`);
      if (typeof o.text !== "string" || o.text.trim().length < 40) fail(`${name}: outcome.text must say what happened (40+ characters)`);
    }
    if (overdue && (!latestOverduePassed || d.date > latestOverduePassed)) latestOverduePassed = d.date;
  });

  if (!hasUpcoming) fail(`no deadline is dated ${today} or later; the next cliff must be on the list`);

  const ap = data.appropriations_status || {};
  const asOf = ap.fy27_status_as_of;
  if (!isDate(asOf)) fail("appropriations_status.fy27_status_as_of is missing or not YYYY-MM-DD");
  else {
    if (daysBetween(asOf, today) < 0) fail(`appropriations_status.fy27_status_as_of ${asOf} is in the future`);
    const passedAll = deadlines.filter((d) => isDate(d.date) && daysBetween(d.date, today) > 0).map((d) => d.date).sort();
    const newestPassed = passedAll[passedAll.length - 1];
    if (newestPassed && asOf < newestPassed) {
      const msg = `appropriations_status.fy27_status_as_of ${asOf} predates the ${newestPassed} deadline; the status paragraph was written before the cliff`;
      if (latestOverduePassed && asOf < latestOverduePassed) fail(msg); else warn(msg);
    }
  }

  return { failures, warnings, today };
}

module.exports = { check, GRACE_DAYS, isDate, daysBetween };
