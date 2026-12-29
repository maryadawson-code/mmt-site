# 2026-12-28: Agent Access, first paying subscriber check

Mary asked for the first Agent Access subscriber (seat bought 2026-12-22, one
token, Codex as the MCP client) to be checked end to end and anything useless
fixed. Seat, Stripe add-on, token and entitlement were all live; every tool
call returned 200. Three things were wrong underneath.

## Findings

1. **MCP handshake rows were billed as calls.** Codex opens a fresh MCP
   session for nearly every tool batch: initialize, notifications/initialized
   and server/discover, three rows per real call. 479 of the member's 630
   "billable" December rows were handshakes. The allowance gate, the
   statement, the alert thresholds and the Stripe overage report all counted
   them, so the 5,000-call allowance would have lasted about 1,300 real calls.
2. **A handshake burst tripped the per-minute limit.** On 2026-12-23 the
   member got four 429s with 63 audit rows in the prior minute, 13 of them
   real calls. The 60-per-minute per-key limit was counting handshakes.
3. **Empty answers were dead ends.** Nine of 41 Contract Tracker calls and
   six of ten state solicitation searches returned `data: []` with no hint of
   which agency strings or statuses exist, and the member's first recommended
   call came back empty with no explanation (scores are a nightly batch).

Also found, not changed: the member's token lacks `opportunities:read`
because the wizard shipped that scope unchecked while describing the
`intel:read` box as "Opportunities and trend data". His agent cannot see
`mmt_list_opportunities` or the Pursuit Calendar until he re-mints a token.

## Changes

- `lib/agent-usage.js`: `isProtocolRow`, `isBillableRow`; the statement counts
  handshakes as calls, never as billable or overage.
- `lib/agent-auth.js`: `PROTOCOL_ROW_EXCLUSION` (PostgREST `or` filter) on
  the month count and the per-minute count; `finalizeAudit` takes
  `protocol: true` and skips the ledger bump. `agent-mcp.js` sets it on the
  no-tool-call branch. Verified read-only against production: the member's
  month drops from 630 to 150 counted calls; the 429 minute from 63 to 13.
- `lib/agent-federal.js` `listContracts` and `lib/state-procurement.js`
  `searchSolicitations`: an empty filtered answer carries `hint` with the
  values on file. `lib/agent-data.js` `listRecommended`: an empty first page
  carries a note on the nightly batch and the profile.
- `premium/ai-integrations.html`: "My live opportunities" is checked by
  default, matching `DEFAULT_SCOPES`; the intel and opportunities labels say
  what each scope actually unlocks.

The December ledger row for the member still carries the inflated
`call_count` (403); it only feeds the 80 percent alert, which is far off, and
the month resets in three days. Nothing was changed on the member's token.
