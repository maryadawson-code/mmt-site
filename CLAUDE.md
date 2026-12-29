# Mission Meets Tech - Developer & Content Governance

This file is loaded into every session, so it holds only standing rules.
**Sprint narratives do not go here.** Full history through 2026-09-14 is in
`docs/sprints/CLAUDE-history-through-2026-09-14.md` (grep it for a date,
file name, or incident). A new sprint writes `docs/sprints/YYYY-MM-DD-slug.md`
and adds at most one rule line below. Keep this file under 40KB.

## Read before acting

- Architecture: `ARCHITECTURE_SPEC.md` (final word on structure and wireframes).
- Federal-data APIs: `docs/api-integration-roadmap.md`. Platform spec: `docs/MMT-Technical-Spec.md`.
- IDIQ Tracker: `docs/idiq-tracker-v2-spec.md`; data `data/idiq-vehicles.json` from `data/research-agent/idiq-vehicles.csv` (`scripts/csv-to-idiq-json.js`).
- Paywall: `PAYWALL_SPEC.md`, `ADDON_FEATURES_SPEC.md`, `AUTO_INTELLIGENCE_SPEC.md`. Entitlements: `docs/entitlement-spec.md`.
- Ask MMT eval runbook: `docs/ask-mmt-eval.md`. Loops: `docs/MMT-Loop-System.md`.
- Site help widget: `docs/support-widget-spec.md` (the floating help button on every page; `support-agent.js`).
- Agent platform: `docs/agent-platform-spec.md` (authoritative; data-layer detail in `docs/market-entry-coverage-spec.md`). Reference data in `data/reference/` is dated per record with gaps in `pending`, never filled; every agent-facing record carries the record contract (`lib/record-contract.js`: source_url, retrieved_at, confidence, as_of, gap); a state not covered for an entity returns 409 COVERAGE_GAP, never an empty list; every audit row carries request_id, tool, scope and the opaque client_ref; scopes are `reference:read`, `states:read`, `orgcharts:read`, `signals:read` beside the original three; `scripts/validate-reference-data.js` gates the build.
- Repo: missionmeetstech.com, Netlify site `curious-pony-0dec76`, Supabase ref `djuviwarqdvlbgcfuupa` (named "missionpulse-prod" in the dashboard; it IS this site's `SUPABASE_URL`). missionpulse.ai is a separate repo, Netlify site, and Stripe account.

## Twice-weekly issue drop (standing authorization, do not wait for Mary)

Mary durably authorized end-to-end publish (2026-06-26). A "get this up / stage for Tuesday / go up and out" handoff runs the `/publish-issue` skill (`~/.claude/skills/publish-issue/SKILL.md`) verbatim. Do not read build.js, netlify.toml, send functions, or prior issues to relearn it.

1. `node scripts/stage-newsletter.js --draft <date>` prefills the manifest from ~/Downloads.
2. Fill the TODOs (alt text, anchors, gated bullets, CC gate and deep-dive copy). Mary's stated date beats the filename date.
3. `node scripts/stage-newsletter.js <manifest>` stages article, Capture Corner, images, `/capture-corner/latest`, corpus.
4. `node scripts/verify-issue.js <date>` (build, validators, unit tests, one line per step).
5. Commit, push, ready PR, squash-merge when build-check/test/lint are green. The red "Header rules" check is pre-existing; ignore it.

Release is automatic. Both publish gates read America/New_York (`scripts/lib/publish-gate.js`), so merge any time before midnight ET on the date. `rebuild-trigger` (every 4h) publishes both pieces; `capture-corner-autosend` (13:00 UTC daily, 3-day lookback, floor 2026-08-25) emails the premium preview; `newsletter-send` (Tue/Fri 23:30 UTC) sends the free Buttondown issue. No per-issue send scripts, no `data/<release>/` folders.

Rules: the CC email is a preview plus paywall link, never the full body. Free-facing CC surfaces tease and link /pricing. This authorization covers issue drops only; code and infra PRs follow normal review unless Mary says otherwise.

## Verification before "done"

- `node build.js` exits 0; `node scripts/validate-dist.js`; `node scripts/validate-routes.js`; `npx vitest run tests/unit`. The canonical build chain is the `command` in `netlify.toml`, not package.json.
- After a production change: `node integrity-audit.js` returns SUCCESS/SYNCED (40 routes).
- Voice-check every changed line of copy. Zero dark-mode colors and zero frontmatter leaks in dist.
- Never report done on a check you did not run. A validator no build invokes is inert.

## MMT voice (all user-facing text)

Mary's voice: warm but fierce, story-first, conversational, technical but accessible, first person. She is NOT a veteran. No third-person bios. Test: would Mary say this out loud to someone she respects.

- Banned words: pivotal, comprehensive, robust, transformative, delve, leverage, synergy, paradigm, holistic, streamline, actionable, ecosystem.
- Banned transitions/openers: Furthermore, Moreover, In conclusion, Additionally, I understand, Certainly, That's a great question.
- Banned structures: "not just X, but Y" and inversions; "at the intersection of"; trusted advisor / thought leader; triple-adjective sentences; "built for" more than once a page; "delivered to your inbox"; consultant vocabulary ("intelligence layer", "market dynamics", "competitive edge", "procurement intelligence").
- No em dashes, no exclamation points in copy you write. Leave Mary's submitted prose alone, including her `— Mary` signoff.
- Canonical strings: "every Tuesday and Friday" (never "twice a week"); "Newswire" (one word).
- Never expand an unfamiliar acronym into a program name; resolve it against the issuing office.

## Design system

- Colors: white `#FFFFFF`, soft `#F3F4F6`, navy text `#0A192F`, teal `#457B9D`, red `#E63946` for alert/risk only. Inter only, no Google Fonts CDN. Sentence case.
- No dark mode. `#00E5FA`, `#00FF85`, `#00050F`, `#0D1117`, `#0A1628`, Space Grotesk, `nav-glass`, `nav-apple`, `--mmt-cyan/-dark/-slate` in source is a regression (`scripts/clean-source-theme.js`).
- Nav: Intelligence, ProposalPulse, MarketPulse, Resources, Podcast, About; utility Search | Sign In | ★ Premium | Choose a Tool. Footer: premium band + Brand, Read, Tools, Reference, Trust, ★ Premium.
- ProposalPulse and MarketPulse are revenue. Never remove or demote them from nav, homepage, or footer.
- A page in `build.js dashPageMap` is content-only; `injectDashShell()` owns the shell. Never ship an inline `dash-shell`/`dash-nav`/`dash-main`.
- Premium pages are flat `premium/<feature>.html` (grouped only under `premium/{agencies,policy,updates,org-charts}/`), gated with the inline `mmt_premium` check copied from `calendar.html`. Register every marketed clean URL in `docs/member-features.json`.

## Paywall and entitlements

- CSS-first: `[data-access="premium"] { display:none !important }` in `styles/tokens.css`; JS adds `.access-granted` after `getSubscriberStatus()`. Premium values ship base64 in `data-premium-fields`, `data-contract-premium`, `data-premium-text`, `data-agency-intel`, `data-full-note`; decoded in `js/mmt-paywall.js` (loaded site-wide via `siteScriptTag`). No `████` redactions.
- Every paid tool calls `loadEntitlement(supabase, email)` from `lib/entitlement.js`. Column is `founding_member`, never `is_founding_member`.
- Ask MMT authorizes on the subscriber token (`resolveCaller`), never a body email. Member endpoints derive the email from the HMAC token.
- Public HTML names offices, never people, in a premium page's meta description; the public corpus (`publicView()` in `build-content-corpus.js`) carries nothing `contract-fields.js` or `idiq-fields.js` gates; the Ask MMT IP salt is `ipSalt()` (a dedicated secret or an HMAC over the whole service key), never a key prefix (2026-11-15).
- Numbers in copy come from code: caps via `BUILD:ASK_MMT_CAP_*` markers from `ask-mmt-access.js`, sources from `ask-mmt-sources.js`, stats via `BUILD:STAT_*`. A `BUILD:` marker without an injection is decoration; dist must contain zero raw markers.
- Stripe customer email is upstream of `mp_users`; change it first (`lib/email-migration.js`). `stripe-subscriber-sync` (hourly) backstops a silent webhook.
- No placeholder text ("TBD", "Coming soon", "Mary will edit") in anything that ships to dist.

## Data truth rules

- Never fabricate: no invented numbers, sources, names, dates, or sprint definitions. An unverified source is not a source; say so and leave the gap visible (`source_pending`, "not yet covered", "pending official confirmation").
- A SAM.gov opportunity link is real only if its `/opp/` id is 32-hex (`isMalformedSamPermalink`). `https://sam.gov` is not a source. Fix a bad URL in every field that carries it (`link`, `source`, `source_urls`).
- `contracts.json` status and `last_verified`, and `data/cso-aois.json` `last_verified`, are written to main daily by `contract-tracker-reverify` from SAM.gov and USASpending (`lib/tracker-reverify.js`, `lib/cso-reverify.js`); a listing with no solicitation number, award vendor or signal term is the Friday `MMT intel quality` Routine's to source. Key people, forecasts, CR deadlines are hand-maintained; no cron writes them. By hand, bump `last_verified` only with a current source that survives a contradiction check. Register every hand-maintained file in `lib/data-freshness.js`.
- The Friday intel-quality report assigns nothing to Mary (2026-10-09): every section names its owner (a daily function or the Friday Routine) and its last run. A GitHub Action that needs a secret proves the secret works in its log (the re-verify Action answered 401 for seven weeks and exited green; retired). Orphan `contract_intel` rows reconcile in the daily refresh (`lib/orphan-intel.js`); radar hygiene archives in the daily URL sweep (`lib/radar-rows.js`); an awarded or cancelled AoI does not age; a Supabase scan reads `.range()` pages, never one `.limit()` above 1000.
- One official fact, every dataset: when a vehicle's status changes, grep the repo and fix every file that states it.
- Renaming or removing a `contracts.json` entry: rename or delete its `contract_intel` row in the same change, and regenerate the committed `data/graph-snapshot.json`.
- A CSO is a framework: no NAICS, ceiling, or due date unless the announcement has one. `status:"open"` with a past `response_due` is a bug. A CSO announcement is a Special Notice: a SAM.gov lookup by solicitation number carries no `ptype` filter, and a CSO whose window closed more than 90 days ago spends no scheduled SAM budget (`csoNeedsSam`, 2026-12-04).
- "No rows" and "never pulled" are different facts; record a checked-and-empty agency with date and source.
- A forecast row traces to the agency's own published forecast, at the precision it published. Never carry POC PII from exports. DHA org-chart nodes are Mary-vetted; never change them from public sources.
- Org charts update without waiting for Mary (authorized 2026-10-05): the Monday `leadership-roster-snapshot` Action commits each official page's text to `data/leadership-snapshots/` (the only way a session, whose egress cannot reach .gov, sees the page) and opens a `[MMT Watch]` PR when lines changed; the session that picks it up edits the chart, `key-people.json` and the agency profile from that text, annotates anything the page does not state as pending official confirmation, and merges when green. One target list, `lib/org-chart-targets.js`, feeds both the Action and `org-chart-monitor`; a page that was not reached is "not reached", never "unchanged". A 403 is a bot block, not a moved page (`classifyAttempts`): the Action reads nih.gov through Chromium and hhs.gov through the Internet Archive's dated capture (`via:"archive"`, cite `as_of`, never today), and the monitor email says which reader last saw a blocked page; only a 404 on every URL means fix the target. DHA nodes still change only from health.mil or dha.mil, never from press. The same Monday session reads the `[MMT Watch] award signals` issue (`award-signal-scan`, seven public feeds) and applies to `contracts.json` only what a named release or article supports, dated and cited; a tip from a reader is a lead, never a source.
- MMT's own published briefs are an in-repo source for correcting tracker status.
- Frontmatter titles containing a colon must be quoted (gray-matter silently skips them).
- A GAO Sustain entry's `decision_url` is the gao.gov permalink of a sustained decision; trade press is not the decision and a denial never goes in the tracker (`scripts/validate-gao-sustain.js` gates the build). A partial forecast re-pull records `_schema.reverified` so the corpus dates each row by its own pull. Every date gate, validators included, reads `scripts/lib/publish-gate.js`.
- A passed deadline in `data/cr-deadlines.json` carries an `outcome` (as_of, source_url, text) within five days, `appropriations_status.fy27_status_as_of` is never older than a passed cliff, and the next cliff is always listed; `scripts/validate-cr-deadlines.js` gates the build (2026-12-17: the December 11 CR cliff sat six days unrecorded under a red freshness warning).
- `state-medicaid.json` fields fill only through `scripts/merge-state-medicaid-research.js` (https source, retrieved date, `As of` suffix, out of `pending`); a field no source supports stays null and says not yet covered.

## Platform rules (do not regress)

- SAM.gov personal key: 10 requests/day until the account has a role. Every SAM call goes through `lib/sam-quota.js`; crons never spend the subscriber reserve. SAM Contract Data API is dead (2026-02-24); award data comes from USASpending v2. Update `SAM_KEY_EXPIRES_UTC` in `sam-key-expiration-reminder.js` on every key rotation.
- Netlify function env is capped at 4KB by AWS Lambda. Check `netlify env:list --json` before adding a var; move large non-secret values to bundled files. Caches and ledgers use Netlify Blobs via `lib/fetch-cache.js`; handlers call `connectEvent(event)` first. An env var change reaches a function only when that function's bundle changes: after `netlify env:set`, change a shared lib the affected functions require and deploy that, then verify from the function's behavior (a code-free rebuild reused the Lambdas with the old SAM key on 2026-09-14).
- Every static asset a function reads at runtime is in `[functions].included_files`. A `// schedule =` comment is not a schedule; the `netlify.toml` block is.
- Netlify crons are at-least-once: every scheduled sender claims through `lib/cron-claim.js` before the work (the soft-launch note went to all 70 Premium members twice on 2026-09-14 because the marker came after the loop). A PostPeer or Buttondown 2xx is acceptance, not delivery: read the platform's own status before recording "sent". Never `adminCopy` inside a bulk-send loop.
- A once-a-day consumer of dated content walks a bounded catch-up window with a floor.
- A returned 5xx is a failure. A helper that resolves with `{ error }` is not a check; silence from an upstream is reported as not reached, never as a negative result.
- A document parser's return type is part of its contract: `officeparser.parseOffice()` resolves with an object, not a string. Any extraction path asserts `typeof === "string"` in a test, and a dependency bump is verified against the code path that uses it.
- Supabase inserts return `{ error }`, they do not throw: check it. PostgREST caps one request at 1000 rows: paginate with `.range()`. A column referenced in code ships with its migration. Migrations are gated on Mary; apply via the Management API (`apply-pending-migrations.js` does not work).
- `ops_events` columns: event_type, source_function, scoring_id, order_id, user_email, severity, auto_resolved, resolution, details, error_signature, failure_class, cost_estimate, duration_ms, tokens_used. No payload/signature/affected_entity. An event recording a failure count keeps the first reason.
- `mp_users` uses `full_name`. `marketpulse_orders` has `company`, not `company_name`.
- Buttondown: send-now is `status:'about_to_send'` plus header `X-Buttondown-Live-Dangerously: true`. Look up subscribers with `buttondownGet()` (detail route); the `?email=` filter returns strangers. Replace only your own tag namespace.
- `sendEmail()` returns `{success:false}`, it does not throw; auth and transactional sends check it.
- Transient upstream statuses (408/429/5xx/520-524) retry and warn; only broken keys and config alert Mary.
- Ask MMT: a question is not a keyword (`extractSearchTerms`); agency mappings live only in `lib/federal-agencies.js`; filter sub-agency then widen; route optional systems via `lib/question-shape.js`; cite only relevant rows (`filterRelevant`); acronyms expand only from the glossary or `lib/acronyms.js`; the model never writes links or totals; CHPL is searched by product or vendor name (`searchTermFor`), one call every two seconds per key, cached a day; every fan-out sub-call has its own timeout; USASpending searches go through `usaGuarded()` (same-day cache, late answers saved, dated last-good copy) and slow ones hand off to `usaspending-prewarm-background`; the eval (`scripts/ask-mmt-eval.js --trials 3`) runs before any Ask MMT deploy; kill switch `ASK_MMT_DISABLED=true` before a launch-day redeploy.
- Loops stage data only, never a publishable directory; loop `registry.js` uses static `require`; `LOOPS_ENABLED` must be lowercase `true`.
- LinkedIn autopost is publish-only forever: no engagement automation, no auto-posted media. One approved post per date; placeholder assets ship `approved:false`. Every fact in autopilot copy traces to a dated repo record, and a post dated after a deadline whose outcome is unknown at write time is written outcome-neutral (2026-12-03, `docs/sprints/2026-12-03-linkedin-q1-fy27-campaign.md`).
- Agent Access pricing is Mary's and lives in `netlify/functions/data/agent-pricing.json`, never env: a billable call returned data (status below 400), one definition for the statement, the alert counter and the bill; `agent-overage-report` (daily) sends Stripe the difference between the member's statement and Stripe's own meter summary, fails closed when the Stripe price and the published rate disagree, and never bills a month before `billing_starts_month`; after a rate change run `scripts/stripe-setup-agent-overage.js --apply`; `api_audit_log.request_id` is a uuid, so only a UUID `X-Request-Id` is echoed. Agent Access makes money, it never loses it: `lib/agent-allowance-gate.js` serves nothing that cannot be billed (past the allowance an agent runs only while its owner's Stripe add-on can bill it, only to the overage limit, then pauses with a 429); never reintroduce "nothing is cut off" copy, and never raise the scoring batch ceiling above one seat's price.
- `/api/v1` discovery stays config-derived from `lib/agent-config`. Every comp grant (premium trial, agent seats) ships with a dated revoke path.
- Team plan (2026-10-27, `docs/team-plan-spec.md`): one product, seat price only in `netlify/functions/data/team-pricing.json`, seats live only after Stripe holds a paid invoice (`lib/team-plan.js` is the only writer of seat rows), every team starts with `scripts/team-invoice.js`; a deleted subscription never downgrades a row that is live on another subscription; an AP inbox is `metadata.ap_email` (our code emails each finalized invoice there, Stripe's API cannot add recipients); money that arrives outside Stripe is recorded with `scripts/team-mark-paid.js`, never by editing `mp_users`.
- Date-pinned test fixtures, not clock-derived; mutation-test a guard before trusting it.
- A freshness signal reflects when the source was last touched, not whether rows are in-window.
- Anthropic web_search is unreliable from serverless; MarketPulse research uses Perplexity `sonar-pro`.
- The local harness `ANTHROPIC_API_KEY` is a JWT that 401s; local scripts read the real key from `.env`.
- A scheduled trigger reaches its background worker only through `lib/trigger-background.js` (two bounded attempts, 202 is the only success); a bare `fetch` in a trigger is a regression (one connect timeout failed award-tracker on 2026-09-21).
- A background loop time-boxes every item through `lib/run-budget.js` (`planSlot`, `withDeadline`) and writes a start event before its first item: a budget check between items let one slow contract run past the 15-minute kill, and the refresh died silently for ten days (2026-11-17 to 2026-11-27). A worker that shares a daily SAM budget across two passes reserves the second pass's calls before the first pass spends them.
- Node.js has one security floor, `lib/node-floor.js` (2026-10-23): `.nvmrc`, `netlify.toml` NODE_VERSION, `package.json` engines and every workflow (`node-version-file`) carry that exact patch, `scripts/validate-node-version.js` gates the build, and `health.js` reports the Lambda's own `process.version` as `node_runtime` (degraded below the floor). On a Node.js security release, raise the floor, never a bare major; a vendor telemetry email about the Node version is read against `/health`, and rolling keys is Mary's call, not a repo change.
- `SUPABASE_SERVICE_KEY` is also the HMAC seed for member tokens, admin tokens, OAuth refresh blobs and the Ask MMT IP salt (2026-12-05): rotating it signs every member out and resets free-tier counts, so in a key sweep after a third-party breach it goes last, at a quiet hour, and `/health` confirms it; a new env value reaches a function only when that function's bundle changes. Runbook: `docs/sprints/2026-12-05-pipedream-incident.md`.
- A Stripe Customer Portal session is created with `configuration` from `lib/billing-portal-config.js` (cancel at period end, payment method, invoices), never the dashboard default, which shipped with cancellation off (2026-12-21); `scripts/stripe-setup-billing-portal.js --apply` repairs it, `scripts/stripe-cancel-member.js <email> --apply` cancels for a member who asks by email.
- Stripe lookups by email: `customers.list({email})` and the Checkout `customer_details.email` filter are case-sensitive and miss a record typed with capitals; find people with `customers.search` (`email:'...'`). An expired subscription-mode Checkout session has no `payment_intent`: the decline is the failed charge on its customer inside the session window (`lib/expired-checkouts.js`, 2026-12-18).
- A Premium renewal decline is an MMT event: `isMmtEvent` accepts an invoice by its line price ids (Payment-Link subscriptions carry no metadata), and `lib/failed-renewal.js` emails the member once per invoice from Mary with the hosted invoice link, alerts Mary on the first and final attempts, and deduplicates through `ops_events`, not the Stripe event id (2026-12-28: two declines went unseen as `FOREIGN_EVENT_IGNORED`).
- A function whose `schedule` is commented out is a public URL: wrap it with `lib/scheduled-only.js` or delete it, and delete a fired one-shot sender rather than leave it scheduled. Admin actions authorize on the signed subscriber token via `lib/admin-auth.js`, never on an `x-admin-email` header (four bulk-send and reconcile functions trusted that header until 2026-09-30).
- Site help widget (2026-11-13, `docs/support-widget-spec.md`): `dist/` is the definition of public, not the corpus. A signed-out reader is answered only from the `public_text` of the page index `build.js` writes from `dist/` (`scripts/build-site-index.js`); the corpus is read for members only, because it marks tracker rows, glossary entries and every article `premium: false` while carrying fields the pages withhold. A page that hides content with script alone goes in `SCRIPT_GATED_PAGES`, and `scripts/validate-site-index.js` stops the build when one is missing or a leak probe fires; its golden questions (`scripts/lib/support-goldens.js`) are ranking, so they warn in the build and fail only under `--strict` (the `help-widget-answers` CI job, which never holds a deploy or an issue drop: fix the ranking in a follow-up). Links come from retrieved records and the model never writes one; a person is offered for a billing or account question by code, not by the model; and "sent to a person" is said only when `sendEmail()` returned `success: true` (the agent it replaced promised a follow-up after a send that resolved false, and told a reader to check DHA's website for an org chart the site sells).
- An MCP handshake (initialize, tools/list, notifications) is logged, never a call (2026-12-28): `usage.isProtocolRow` and the matching PostgREST filter in `lib/agent-auth.js` keep it out of the allowance, the statement, the bill and the per-minute limit, because Codex sends three handshakes per real call and the first paying member tripped the 60/min limit on them. A list tool that returns zero rows for a filter says which values are on file; an empty list is a dead end for an agent. `docs/sprints/2026-12-28-agent-access-protocol-rows.md`.

## Operations

- Verify `pwd` is `/Users/marywomack/Projects/mmt-site` and the branch before git or deploy. Never `netlify deploy` from a worktree; never also CLI-deploy after a git-triggered deploy.
- No force push to main, no `--no-verify`, no secrets in output.
- Prod env scripts: `netlify dev:exec -- node <script>` (use `--` or the CLI eats flags; set `NODE_PATH` to the repo `node_modules` for scratchpad scripts).
- Content corpus: `node scripts/build-content-corpus.js` after any article, brief, contract, or vehicle change. On a merge conflict in the corpus JSONs, regenerate rather than hand-merge.
- PRs never park on Mary (2026-12-10, `docs/sprints/2026-12-10-pr-keeper.md`): a session that opens a PR finishes it: when `test` is green, mark it ready and squash-merge, and merge `main` into any open owner PR that `main` has left behind (branch protection is strict on `test`). A session also sweeps open PRs at start: a superseded one closes with the superseding PR named, a `needs-session` one gets finished. `pr-keeper` (on push to main and every 2h) merges ready, green, owner-authored PRs and brings behind ones up to date, starting their CI by `workflow_dispatch` (the one trigger a GITHUB_TOKEN action can fire; every workflow it dispatches declares it). Draft means unfinished, `hold` means hands off, and a dependabot bump is verified by a session against the code path before it merges.
- MissionPulse health-sweeps /newswire, /newsletter, /about, /glossary, /contract-tracker, /podcast, /resources, /topics every 30 minutes and triggers a rebuild on recovery. Shared learnings: `~/Projects/mmt-ops-exec/learnings.md`.

## Agent contract

Inherit `~/.claude/agents/core/operating-standard.md` (editorial primary, technical architect secondary). Deliverable first, truth contract, no fabricated anecdotes. No empty catch blocks, no mock rewrites outside tests, no service keys in client code, cyclomatic complexity under 15, schema validation at external boundaries, idempotent retryable writes.
