# 2026-12-17: CR Exposure Map caught six days behind the cliff

## What happened

The first FY2027 continuing resolution (P.L. 119-103) expired 2026-12-11.
Congress passed H.R. 1520, the Further Continuing Appropriations,
Legislative Branch, Military Construction and Veterans Affairs, and
Extensions Act, 2027 (House 344 to 74 on 12-09, Senate 82 to 14 on 12-11),
and it was signed 2026-12-12. It funds the other ten bills at FY2026 rates
through 2027-03-19 under the terms of P.L. 119-103 (so the section 104
new-start bar continues), enacts full-year FY2027 Legislative Branch and
MilCon-VA as Divisions B and C, and carries the community health center,
National Health Service Corps, Medicare physician fee schedule and clinical
lab extenders to 2027-03-31.

Until 2026-12-17 `data/cr-deadlines.json` still said the December 11 cliff
was ahead and that the status had last been checked 2026-12-04. The page's
own freshness line had been red ("re-verification against CRFB is due")
since 2026-12-03, the Friday intel report had listed the file as stale, and
the 12-11 Friday run left no commit. A warning nobody acts on is not a gate.

## What changed

- `data/cr-deadlines.json` v1.3: the 12-11 entry reads as what happened,
  `appropriations_status` is rewritten as of 2026-12-17 with a dated
  `status_checks` row, the MilCon-VA bill is marked enacted (public law
  number pending official confirmation; congress.gov answered 403 to this
  pass), and the next cliffs are listed: 2027-03-19 (CR) and 2027-03-31
  (health extenders). Every passed deadline carries an `outcome`
  `{ as_of, source_url, text }`.
- `scripts/validate-cr-deadlines.js` (rules in `scripts/lib/cr-deadlines-check.js`)
  gates the build: a deadline more than five days past without an outcome
  fails, a `fy27_status_as_of` older than a passed cliff fails, and the
  list must always carry a deadline dated today or later.
- `premium/cr-exposure.html` renders each outcome under its card and marks
  a passed deadline with no outcome "Outcome not yet recorded" in red, so a
  stale read is never shown as current even inside the grace window.
- The tracked `node_modules` symlink (a cloud path committed in #299) is
  removed from git; it blocked branch switches on every Mac session.

## Rule added to CLAUDE.md

A passed deadline in `data/cr-deadlines.json` carries an `outcome` within
five days and the next cliff is always listed; `validate-cr-deadlines.js`
gates the build.
