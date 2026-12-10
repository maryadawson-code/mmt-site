# 2026-12-03: LinkedIn Q1 FY27 campaign ("the stopgap quarter")

Mary: "kick off a new LinkedIn campaign for Mission Meets Tech that is automated
like the past ones to drive membership back up. It has stagnated. Research to
build the best campaign possible and then schedule it."

## What was true

- `linkedin-autopost` (daily 13:30 UTC) has been live since 2026-07-01 and has
  had nothing to publish since the FY-End campaign ended 2026-09-29 and the Ask
  MMT campaign was paused 2026-10-20. The cron, the claim-before-publish guard,
  the LinkedIn verdict check and the alert emails all stayed in place. Nothing
  in the pipeline needed to change to run a new campaign: the file is the
  schedule.
- No campaign metric is readable from a cloud session (Plausible, Stripe and
  Supabase are not reachable here), so "stagnated" could not be measured and
  the two earlier campaigns could not be compared post by post. The new
  campaign is built so the comparison is possible next time: every link carries
  `utm_campaign=q1-fy27` and a per-post `utm_content`, and the ten link-free
  posts carry a `-comment` suffix on the first-comment link, so Plausible
  separates body links from comment links.

## What outside research said (vendor data, none of it LinkedIn's own)

- Native document carousels get the most reach; long text posts of about 1,200
  to 2,000 characters are the strongest format a publish-only API can post.
- An external link in the body costs reach; a link in the first comment costs
  less but is not free. Posts that end with a question and get replies reach
  further.
- A LinkedIn audience converts to a paid product at a low rate but a high
  value, because the reader already knows the author. The ask has to be the
  product, in the author's voice, with a reason tied to a date.

## What shipped

- `data/linkedin-campaign/posts.json`: campaign `q1-fy27`, posts
  `q1fy27-001..030`, 2026-12-07 to 2027-02-18, Monday/Wednesday/Thursday with
  one post on each holiday week (12-21, 12-28, 12-30). Never a Tuesday or a
  Friday: those are issue days, and Mary asked (2026-12-03, after the first
  merge) that posts go out only on days without an article. All thirty are
  `format:text`, `approved:true`, so the autopilot publishes every one with no
  human step. `publish_time` is 08:30, which is what 13:30 UTC is in Eastern
  Standard Time.
- Weekly shape: Monday is a story from a recent issue with no URL in the body
  and a question at the end (reach); the link sits in `first_comment`, which
  the publish alert emails Mary to paste. Wednesday is a dated capture tactic
  and Thursday is a conversion post; both carry the UTM link in the body so the
  path to `/pricing` never depends on a comment. Two posts point at
  `/newsletter` (top of funnel), the Christmas-week post sells nothing.
- Every fact in the copy comes from the repo's dated data as it stood on
  2026-12-03: `data/cr-deadlines.json` (CR expiry 2026-12-11, section 104 new
  start bar, the 2026-12-31 health extenders), `contracts.json` (CCN Next Gen,
  HCDS lanes, the DHA deployment IDIQ, the six VA billion-dollar forecasts, the
  three DHA CSOs), `data/idiq-vehicles.json` (SPARC 2027-02-20, NITAAC
  sunsets, RMADA 3) and the `capture_corner` fields of the November and
  December issues (DHA 12-31 deliverables, the 2027-02-01 SASC briefing, the
  CRUSH comment close, RC3 2027-03-30). Posts dated after a Congressional
  deadline are written outcome-neutral ("whichever way December went").
  Founding-rate copy appears once, conditionally, because the live count is
  Stripe's.
- `tests/unit/linkedin-campaign.test.js`: a Q1 FY27 block that fails if a
  post is not text or not approved, if a date is not Mon/Wed/Thu or collides
  with another campaign, if a Monday body carries a URL or a non-Monday body
  lacks the campaign UTM, if a slug repeats, or if the copy carries an em dash,
  an exclamation point or a banned word.
- `netlify.toml`: the schedule block's comment now says what the cron
  publishes and that the time is 08:30 ET in winter.

## Needs Mary (cannot be done from code)

- Nothing before the first post. The Ask MMT campaign stays paused; its three
  unapproved posts are past their dates and the pause suppresses them.
- Paste the first comment from the Monday publish alert within the first hour
  for reach, and reply to comments for about ninety minutes.
- Read Plausible on `utm_campaign=q1-fy27` after the first two weeks and tell
  the next session which `utm_content` values converted, so the second half of
  the calendar can lean into the shape that worked.

## Rule

A campaign post dated after a deadline whose outcome is unknown at write time
is written outcome-neutral, and every fact in autopilot copy traces to a dated
repo record, never to memory.
