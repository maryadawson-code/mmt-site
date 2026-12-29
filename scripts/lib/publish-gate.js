// Publish-date gate shared by build.js.
//
// One clock for every date-gated file: America/New_York. build.js holds a
// future-dated newsletter article and a future-dated Capture Corner brief
// until their date arrives, and both must read the SAME clock. Until
// 2026-09-13 the article gate compared Date.now() against the frontmatter
// date parsed as UTC midnight, while the brief gate compared the filename
// date against todayET(). An issue staged ahead of its date therefore went
// live in two halves: the public article at 00:00 UTC (8 PM Eastern the
// evening before, in EDT) and the companion brief four hours later, with
// /capture-corner/latest 302ing to a 404 in between. This helper is the
// article gate's compare; it is pure so the rule can be unit-tested with
// pinned dates instead of the real clock.

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// Returns "YYYY-MM-DD" for `at` (default: now) in America/New_York.
function todayET(at = new Date()) {
  return at.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

// True when `isoDate` (YYYY-MM-DD) is later than `todayEt` (YYYY-MM-DD).
// A missing or malformed publish date is never held: an undated article is
// treated as already published, which is what build.js did before this
// helper existed (it only ever held dates it could parse).
function isFutureDated(isoDate, todayEt) {
  if (typeof isoDate !== "string" || !ISO_DAY.test(isoDate)) return false;
  if (typeof todayEt !== "string" || !ISO_DAY.test(todayEt)) {
    throw new Error(`isFutureDated: todayEt must be YYYY-MM-DD, got ${JSON.stringify(todayEt)}`);
  }
  return isoDate > todayEt;
}

// Whole ET calendar days from a publish date to `at` (default: now). This is
// the age build.js gates an article's body on (premium for 90 days) and the
// age scripts/validate-site-index.js uses to decide which bodies to probe,
// so both open on the same tick. Until 2026-12-28 build.js floored
// (Date.now() - UTC midnight of the date) and the validator counted ET
// calendar days: from 00:00 to 05:00 UTC on an article's 91st day the build
// had opened the body while the validator still expected it gated, and the
// production rebuild failed. Accepts "YYYY-MM-DD" or a Date (gray-matter
// hands build.js a UTC-midnight Date). NaN for anything unparseable, which
// every `<= N` comparison treats as "not recent", the pre-helper behavior.
function ageDaysET(publishDate, at = new Date()) {
  let iso = publishDate;
  if (publishDate instanceof Date) {
    if (Number.isNaN(publishDate.getTime())) return NaN;
    iso = publishDate.toISOString().slice(0, 10);
  }
  if (typeof iso !== "string") return NaN;
  iso = iso.slice(0, 10);
  if (!ISO_DAY.test(iso)) return NaN;
  const published = Date.parse(`${iso}T00:00:00Z`);
  const today = Date.parse(`${todayET(at)}T00:00:00Z`);
  if (Number.isNaN(published) || Number.isNaN(today)) return NaN;
  return Math.floor((today - published) / 86400000);
}

module.exports = { isFutureDated, todayET, ageDaysET };
