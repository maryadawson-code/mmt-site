# Sprint 2026-12-07: CDC, CMS and GSA org charts from the December 7 monitoring briefing

Mary handed over the December 7, 2026 monitoring briefing: new, non-DHA
items only, each with an official source URL and a confidence call. All
11 org-chart routes were up; DHA was not compared and was not touched.

## What was true

- This container resolves no .gov host (`getaddrinfo ENOTFOUND` on cdc.gov,
  cms.gov and gsa.gov), so no page was read live from here. The repo's
  `data/leadership-snapshots/` are from 2026-10-20 and still carry the old
  CDC roster. The briefing's dated reads of the official pages are the
  verification on record for this change; every node edited cites that read
  date and the page.
- `data/key-people.json` covers DHA, OASD-HA, SG, USU, ARPA-H, VHA, VA-OIT
  and VBA only, so no key-people row changed. The content corpus does not
  carry org-chart text.

## What shipped

High confidence, applied:

- CDC: Satish K. Pillai, Acting Deputy Director and CMO (replaces Shuford).
  Brian Wright, Deputy Director for Public Affairs, and Brandon Charochak,
  Deputy Director for Strategic Communications (replace the DeBerry card).
  John Vertefeuille, Acting Director, Global Health Center (replaces
  Armstrong). Acting dropped from Matt Ritchey (OPHDST) and Carolyn Greene
  (NCHS). Capture callout rewritten to match. CDC agency profile updated
  for Ritchey.
- CMS: Rebekah Armstrong is Deputy Administrator and Chief of Staff. John
  Brooks adds Chief Policy and Regulatory Officer. CPI meta now lists
  Jennifer Dupee as Principal Deputy and Steve Ferraina as Deputy Center
  Director.
- GSA: Jennifer M. Hill, Commissioner, FAS (Nov 4 release plus the Nov 19
  directory agree). GSA agency profile updated to match.

Medium confidence, annotated in place as pending official confirmation, no
name removed:

- CDC: DeBerry's departure (absence from the page is not a departure).
- CMS: Jeneen Iwugo stays as Acting CPI Director with a note that the CPI
  page no longer lists her; Larry Young's Acting Deputy line noted as not on
  the Dec 7 read.
- GSA: Mark S. Weiss as PBS Commissioner is held; Gelber stays Acting with
  the conflict between the Nov 4 release and the Nov 19 directory stated.
  Michael Lynch stays as Deputy Administrator with the directory's "vacant"
  listing noted. FAS node states that the release gives no effective date
  and that Stanton's disposition is unconfirmed.

Source footers on all three charts record the 2026-12-07 re-verification and
move "Data current as of" to December 7, 2026.

## Follow-ups

- The next Monday `leadership-roster-snapshot` run should show the CDC and
  GSA directory lines matching these nodes; if it does not, the chart is
  wrong, not the snapshot.
- Confirm with GSA: Weiss's effective date, Stanton's role, the Deputy
  Administrator vacancy. Confirm with CMS: Iwugo's current role.
