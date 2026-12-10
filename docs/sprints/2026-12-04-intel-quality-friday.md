# 2026-12-04: Friday intel quality, the CSO blind spot and the December reads

The 2026-12-04 report arrived with contract-intel-refresh "407h, trigger
accepted 2026-12-03 11:01 UTC, no start event", 62 of 70 tracker listings past
45 days (8 session-only, 40 on the SAM budget), three CSOs reading "no SAM.gov
notice posted in the last 364 days", AoI 1b at 109 days, four hand-maintained
datasets past cadence, the October Forecast Delta 46 days overdue, the
pipeline 85 days with 103 rows past date, "unresolved 1" on orphan intel, and
five past-deadline radar rows. This session reaches GitHub and web-search
snippets only; .gov, sam.gov, gao.gov and the forecast portals returned no
connection, as on 2026-11-27. It fixed what code and dated sources support and
left the rest named.

## Found

1. **The CSO check could not see a CSO.** `searchSAMOpportunities` sends
   `ptype=o,r,p,k` on every query. A Commercial Solutions Opening announcement
   is posted as a Special Notice (type `s`), so the solicitation-number lookup
   the 2026-11-27 reserve finally funded was asking SAM.gov for a record the
   filter excluded. "No SAM.gov notice posted in the last 364 days" was true of
   the query and false of the registry; HT003826SC001's window (responses
   through 2027-01-28) is on the notice the filter hid.
2. **The archived PEO DHMS CSO spent a daily SAM call.** HT003825SC001's window
   closed 2026-07-16; the reserve held one of twelve scheduled calls for it
   every day to confirm a framework that cannot bump.
3. **The refresh non-run has no in-repo cause.** The 2026-11-27 deploy added
   `contract_data_refresh_started` on worker entry and `_refused` on early exit.
   The ledger since then shows the trigger's `_RUN_OK` (a 202 from the
   background endpoint) on each day and neither worker event, so the worker
   either never started or died before its first Supabase write. Netlify's
   function log for `contract-intel-refresh-background` around 11:01 UTC on
   December 3 is the only place that settles it (a bundle error, a cold-start
   timeout, or a 202 that was never dispatched). This session cannot read that
   log. Every refresh line in the report that says "never wrote its completion
   log" is this one fact.
4. **"Unresolved 1" is a stale count.** The orphan row is the Data Governance
   rename aliased on 2026-11-27; the reconcile runs inside the daily refresh, so
   it resolves on the first refresh that actually runs.
5. **Appropriations status is a press check.** No FY2027 bill and no second CR
   is enacted as of December 4; press summaries put a stopgap vote around
   December 8 with the length unsettled. congress.gov was not reachable, so
   `cr-deadlines.json` records a dated status check and keeps its
   `last_verified`.

## Done

- `lib/federal-data-apis.js`: a `solnum` lookup deletes `ptype` (exact match by
  number; the type filter only hides records). Test: solnum query carries no
  `ptype`, title query keeps `o,r,p,k`.
- `lib/cso-reverify.js`: `csoWindowClosed` / `csoNeedsSam` (90-day grace past
  `active_through`); `checkCso` on a closed framework spends nothing and
  returns `needs:"session"` with the reason; the reverify worker's
  `csoSamReserve` counts only CSOs that need a call (12-call budget on
  2026-12-04 reserves 2, not 3). New `tests/unit/cso-reverify.test.js`.
- `lib/trigger-background.js`: the trigger handler's body now carries
  `worker` and SAM/Netlify's `x-nf-request-id` as `request_id`; the ops wrapper
  copies that body into `*_RUN_OK`, so the next silent non-run can be matched
  to a Netlify invocation by id instead of by the clock.
- `content/gao-sustain/2026-12.md`: GAO's FY2026 annual report
  (GAO-26-900695: 1,500 protests, 43 of 412 sustained, 10 percent) and the
  November 9 VA unequal-discussions sustain (B-424389.2, B-424389.3). The $43M
  figure is labeled trade commentary. Denials stay out.
- `content/forecast-delta/2026-12.md`: no portal re-pull was possible, so the
  read names the 103 passed rows (41 VA, 24 IHS, 17 CMS, 14 FDA, 7 GSA), the 35
  rows dated Dec 1 to Feb 26, and the section 104 effect. The pipeline's
  `last_verified` is not bumped; the CMS Nov 1 workbook exists and is cited but
  not re-pulled.
- `capture-intelligence.json`: December sheet, 30 signals, 13 linked to tracker
  rows, every source https, validator and unit tests green. The RMADA 3 and
  SPARC lines ride in s19 so the awarded-vehicle test still has a subject.
- `contracts.json`: dated notes (no `last_verified` bump) on EHRM (Nextgov Oct
  and Nov, GAO-27-109529) and the ambient scribe IDIQ (no B-424447 decision
  found; $775.72M ceiling is a secondary source).
- `data/cr-deadlines.json`: `appropriations_status.status_checks` (press
  summary, secondary) and a Dec 11 `fy_impact` note.
- `data/reference/state-procurement.json`: `research_method` records the Dec 4
  NASPO ValuePoint pass (no new participating addenda found; portals not
  reached; no row changed).

## Left visible, and why

- **AoI 1b (HT003825SC001, 109d).** Closed, award expected December 2026, no
  official award or cancellation found. The grace rule now stops the daily
  worker from spending a call on it; it moves when an award is published.
- **Forecast pipeline (85d).** Needs a live portal read. The December Forecast
  Delta says so in its first paragraph.
- **40 listings on the SAM budget.** Twelve scheduled calls a day cannot reach
  40 rows in a week; the CSO fix returns one call a day to the listing pass.
  The eight session-only rows stay session-only for the reasons in the Nov 27
  doc.
- **Capture sheet and state procurement.** The sheet is new today; the state
  file has a dated method note and an unchanged `last_verified` because no row
  gained a source.
- **The refresh.** If the next report still shows a 202 with no start event,
  the answer is in the Netlify function log, not the repo.

## Follow-up the same day

Mary asked for the open items to be closed. From this session: no Netlify,
Supabase or site egress and no platform credentials, so the function log is
still hers to read. What could be fixed in the repo:

- `intel-quality-report.js` read the worker's start, refused and completion
  events from `ops_events` alone, while `lib/ops-ledger.js` writes `ops_ledger`
  first and the legacy table best-effort. A run whose legacy insert failed
  would print "never ran" and "no start event". `latestRun` now reads both
  tables and takes the newer row, for every automation line and the refresh
  trace, and the no-start diagnosis prints the Netlify request id the trigger
  recorded. Unit-tested with a ledger-only row, a newer legacy row, an erroring
  table and the request-id sentence.
- The two session branches (`claude/upbeat-carson-ixgz73`,
  `claude/intel-quality-2026-12-04-*`) hold only merged history. Branch
  deletion is refused by this session's GitHub proxy; delete them from the
  GitHub branches page.
