# 2026-12-05 Pipedream connector breach: key sweep

Perplexity emailed Mary on 2026-12-05 00:53 UTC ("Security notice: Rotate your Pipedream-connected API keys now"). Pipedream, the vendor behind some Perplexity Computer connectors, saw malicious activity against static API keys stored on its platform. Perplexity disabled those connectors; Pipedream paused its service. Perplexity says OAuth tokens show no sign of compromise so far. Live updates: https://status.perplexity.com/incidents/01M915PACNW98P5015NZ4NTQHE (not reachable from a cloud session; read it in a browser).

## What this repo could and could not establish

Checked from the repo and GitHub on 2026-12-05:

- Zero references to Pipedream in source, config, workflows or docs. No Pipedream webhook URLs. The site never calls Pipedream and Pipedream never calls the site.
- GitHub activity for the last two weeks (non-bot) is Mary's own pushes and PRs. Webhook, deploy-key and collaborator listings are blocked by the session proxy, so those three are unchecked.
- Gmail holds only the Perplexity notice itself. No connector-confirmation mail names which services were wired through Pipedream.

Not knowable from here: **which services Mary connected in Perplexity Computer, and whether each used a pasted key or OAuth.** That list lives only in the Perplexity Computer connector settings. Open it first; it decides the scope of everything below.

## Decision rule

- A service Pipedream held as a **pasted key or token**: assume the key is in someone else's hands. Rotate it today.
- A service connected by **OAuth**: revoke Pipedream in that provider's connected-apps page. Rotation is optional.
- A service never connected to Perplexity: leave it alone. Do not rotate everything on principle; each rotation here has a blast radius listed below.

## Static keys this business holds, by blast radius

Names are the Netlify env vars `netlify/functions` and `lib` read. Only the ones that were pasted into Pipedream need action, but the whole list is here so the scope check is one pass.

### Tier 1: money, members, member data

| Key | Why it is tier 1 | Rotation gotchas in this repo |
|---|---|---|
| `STRIPE_SECRET_KEY` | Refunds, payouts, customer PII, subscription changes | Stripe rolls keys with an overlap window. Roll in Dashboard, `netlify env:set`, redeploy (see mechanics), then expire the old key. `STRIPE_WEBHOOK_SECRET`, `STRIPE_TB_WEBHOOK_SECRET`, `STRIPE_DEEPDIVE_WEBHOOK_SECRET` are inbound signing secrets and do not need rotating unless Stripe's own dashboard was exposed. |
| `SUPABASE_SERVICE_KEY` | Full read and write on `mp_users`, orders, audit logs | **This key is also the HMAC seed** for member tokens (`subscriber-token.js`), admin tokens (`admin-auth.js`), OAuth codes and refresh blobs (`oauth-core.js`) and the Ask MMT free-tier IP salt (`ask-mmt-access.js`). Rotating it signs every member out, forces agent refresh re-auth and resets free-tier counts. Rotate it last in the sweep, at a quiet hour, and verify `/health` after. |
| `BUTTONDOWN_API_KEY` | Exports the whole free list; can send as MMT | Rotate in Buttondown settings. Check the sends and exports log for anything not ours. |
| `RESEND_API_KEY` | Sends mail as missionmeetstech.com | Rotate at resend.com. `RESEND_WEBHOOK_SECRET` is inbound; leave it. |
| HubSpot private app token (if one exists) | Contact PII | Not read by this repo. Rotate in HubSpot Settings, Integrations, Private apps. |

### Tier 2: spend

`ANTHROPIC_API_KEY`, `PERPLEXITY_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_AI_API_KEY`, `SERPAPI_KEY`. A stolen key here is a bill, not a breach. Rotate in each console, then check the usage page for the last 48 hours. `ANTHROPIC_API_KEY` and `SERPAPI_KEY` also live in GitHub Actions secrets (`nightly-eval`, `mmt-seo-agent`): update both places or the nightly eval fails.

### Tier 3: infrastructure

`NETLIFY_AUTH_TOKEN` and `NETLIFY_BUILD_HOOK_URL` (a build hook is a bearer URL; anyone holding it can trigger deploys), `SENTRY_AUTH_TOKEN`, any GitHub personal access token used outside Actions. Netlify: User settings, Applications. GitHub: Settings, Developer settings, Tokens. Check the Netlify audit log and GitHub security log for sessions you do not recognize.

### Tier 4: federal data keys

`SAM_GOV_API_KEY`, `SAM_SYSTEM_ACCOUNT_API_KEY`, `NVD_API_KEY`, `CONGRESS_API_KEY`, `GSA_API_KEY`, `REGULATIONS_GOV_API_KEY`, `USAJOBS_API_KEY`, `CHPL_API_KEY`, `BLS_API_KEY`, `NCBI_API_KEY`, `PLAUSIBLE_API_KEY`. Public data; the only loss is quota burned by someone else. The SAM key already expires 2026-12-13, so regenerate it now and update `SAM_KEY_EXPIRES_UTC` in `sam-key-expiration-reminder.js` in the same change.

### Internal shared secrets

`AGENT_BRIDGE_KEY`, `COMMAND_CENTER_KEY`, `OPS_DASHBOARD_TOKEN`, `MARKETPULSE_INTERNAL_SECRET`, `LOOP_RUNNER_SECRET`, `REPORT_VIEWER_SECRET`, `MIGRATION_APPLY_TOKEN`, `OAUTH_SIGNING_SECRET`. These were never issued by a third party, so Pipedream only had one if Mary typed it into a connector. If so, rotate it and update the one client that uses it.

## Rotation mechanics (this repo)

1. `netlify env:list --json` first. The Lambda env cap is 4KB; do not add a var, replace in place.
2. `netlify env:set KEY "value"`.
3. **A rebuild is not enough.** A new env value reaches a function only when that function's bundle changes (2026-09-14 lesson). Make a trivial change to a shared lib the affected functions require, commit, let the git deploy run.
4. Verify from behavior, not from the dashboard: `/health` for Supabase and Stripe, a test send for Resend, `scripts/ask-mmt-eval.js --trials 3` if the Anthropic key moved.
5. Revoke the old key at the provider only after step 4 passes.
6. Log the date in `docs/secret-inventory.md` (last audited 2026-03-20; it predates Buttondown, SAM and the federal keys and needs a refresh in the same PR).

## Activity review checklist

| Provider | Where to look | What counts as a finding |
|---|---|---|
| Stripe | Developers, Logs and Events, last 7 days | API calls from an IP or user agent that is not Netlify or Mary; new restricted keys; payout or refund you did not make |
| Supabase | Logs, API and Auth; `mp_users` sorted by `updated_at` | Service-role requests outside Netlify's ranges; rows edited at odd hours; new `founding_member` grants |
| Buttondown | Settings, Exports and Sends | An export or draft you did not create |
| Resend | Logs | Sends to addresses not in our lists |
| Netlify | Team audit log | Env var reads or edits, new deploy hooks, new tokens |
| GitHub | Settings, Security log | New tokens, SSH keys, or OAuth apps |
| Anthropic, OpenAI, Perplexity | Usage dashboards | Spend spike on 2026-12-04 or 2026-12-05 |
| Google account | myaccount.google.com, Third-party access | Remove Pipedream and Perplexity Computer if listed |

Record what each log showed, including "checked, nothing unusual," so the next incident has a baseline.

## What ran from this session

Read-only checks only (repo grep, GitHub events, Gmail search). No key was rotated and no provider was contacted. Every rotation needs a dashboard login only Mary holds.
