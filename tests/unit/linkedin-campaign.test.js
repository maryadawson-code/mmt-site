// LinkedIn campaign file (data/linkedin-campaign/posts.json) + the autopost
// cron's selection logic. The cron publishes whatever is approved on its
// date with no human in the loop, so the FILE is the safety boundary:
//   - an approved post can never carry an unfilled [PLACEHOLDER]
//   - two approved posts can never share a date (the cron posts ONE a day;
//     the second would be skipped silently)
//   - unapproved posts explain what they need, so the day-of alert is useful

import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { selectDue, campaignLabel, contentFor } from "../../netlify/functions/linkedin-autopost.js";

const FILE = path.join(process.cwd(), "data", "linkedin-campaign", "posts.json");
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const posts = data.posts;
const FORMATS = new Set(["text", "carousel", "document", "poll", "image", "video"]);
const PLACEHOLDER = /\[[A-Z][^\]]*\]/; // [VERIFIED QUESTION], [Q1, short], [Pattern: ...]

describe("posts.json integrity", () => {
  it("ids are unique and dates are real", () => {
    const ids = new Set();
    for (const p of posts) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      expect(p.publish_date, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(p.publish_date + "T12:00:00Z"))).toBe(false);
      expect(FORMATS.has(p.format), `${p.id} format ${p.format}`).toBe(true);
      expect(typeof p.body).toBe("string");
      expect(p.body.length).toBeGreaterThan(40);
      expect(p.body.length).toBeLessThanOrEqual(3000);
    }
  });

  it("no APPROVED post carries an unfilled placeholder", () => {
    const offenders = posts.filter((p) => p.approved === true && (PLACEHOLDER.test(p.body) || /\{\{/.test(p.body) || /\[\d+\]/.test(p.body)));
    expect(offenders.map((p) => p.id)).toEqual([]);
  });

  it("no two approved posts share a publish date (the cron posts one a day)", () => {
    const byDate = new Map();
    for (const p of posts.filter((x) => x.approved === true)) {
      byDate.set(p.publish_date, (byDate.get(p.publish_date) || []).concat(p.id));
    }
    const clashes = [...byDate.entries()].filter(([, ids]) => ids.length > 1);
    expect(clashes).toEqual([]);
  });

  it("every unapproved post says what it needs", () => {
    for (const p of posts.filter((x) => x.approved !== true)) {
      expect(typeof p.approval_note, p.id).toBe("string");
      expect(p.approval_note.length).toBeGreaterThan(20);
    }
  });

  it("needs_asset matches the format", () => {
    for (const p of posts) {
      expect(!!p.needs_asset, `${p.id} (${p.format})`).toBe(p.format !== "text");
    }
  });

  it("Ask MMT posts keep the link out of the body and in first_comment", () => {
    const ask = posts.filter((p) => p.campaign === "ask-mmt-2026");
    expect(ask.length).toBe(12);
    for (const p of ask) {
      expect(p.first_comment, p.id).toMatch(/missionmeetstech\.com/);
      expect(p.body, p.id).not.toMatch(/https?:\/\//);
      expect(p.link_in_body).toBe(true);
    }
  });

  it("carries no em dashes (voice rule)", () => {
    for (const p of posts) expect(p.body, p.id).not.toContain("—");
  });

  it("the Ask MMT campaign starts on the public launch day and none of it collides with FY-End", () => {
    const ask = posts.filter((p) => p.campaign === "ask-mmt-2026").map((p) => p.publish_date).sort();
    expect(ask[0]).toBe("2026-09-21");
    const fyEnd = new Set(posts.filter((p) => !p.campaign).map((p) => p.publish_date));
    expect(ask.filter((d) => fyEnd.has(d))).toEqual([]);
  });
});

describe("selectDue", () => {
  const sample = [
    { id: "a", publish_date: "2026-09-24", approved: true, format: "text", body: "x" },
    { id: "b", publish_date: "2026-09-24", approved: false, format: "text", body: "y" },
    { id: "c", publish_date: "2026-09-25", approved: false, format: "text", body: "z" },
  ];
  it("prefers the approved post on a day", () => {
    expect(selectDue(sample, "2026-09-24")).toEqual({ post: sample[0], unapproved: false });
  });
  it("surfaces an unapproved post on its day instead of silently skipping", () => {
    expect(selectDue(sample, "2026-09-25")).toEqual({ post: sample[2], unapproved: true });
  });
  it("nothing due is nothing due", () => {
    expect(selectDue(sample, "2026-09-26")).toEqual({ post: null, unapproved: false });
    expect(selectDue(undefined, "2026-09-26").post).toBe(null);
  });
  it("a paused campaign's post is not due: neither published nor alerted on", () => {
    const posts = [{ id: "p", campaign: "ask-mmt-2026", publish_date: "2026-10-21", approved: false, format: "text", body: "x" }];
    expect(selectDue(posts, "2026-10-21", { "ask-mmt-2026": { paused: "2026-10-20" } })).toEqual({ post: null, unapproved: false });
    expect(selectDue(posts, "2026-10-21", { "ask-mmt-2026": {} }).post).toBe(posts[0]);
    expect(selectDue(posts, "2026-10-21").post).toBe(posts[0]);
  });
  it("live file: every Ask MMT date resolves to exactly one candidate", () => {
    for (const d of posts.filter((p) => p.campaign === "ask-mmt-2026").map((p) => p.publish_date)) {
      expect(selectDue(posts, d).post, d).toBeTruthy();
    }
  });
});

describe("labels + content", () => {
  it("campaignLabel reads the per-post campaign, falling back to the file default", () => {
    expect(campaignLabel({ campaign: "ask-mmt-2026" }, data)).toBe("Ask MMT: research with receipts");
    expect(campaignLabel({}, data)).toBe("FY-End 2026");
    expect(campaignLabel({ campaign: "unknown" }, data)).toBe("unknown");
  });
  it("contentFor posts the body verbatim when the link lives in the first comment", () => {
    expect(contentFor({ body: "hello", link_in_body: true, link_target: null })).toBe("hello");
    expect(contentFor({ body: "hello", link_in_body: false, link_target: "/pricing" })).toBe("hello\n\n/pricing");
  });
});

// Q1 FY27 campaign (2026-12-03): 30 text posts, all approved, Mon/Wed/Thu from
// 2026-12-07 to 2027-02-18, never on a Tuesday or a Friday (issue days, Mary's
// instruction 2026-12-03). Monday posts keep every URL out of the body and
// carry the link in first_comment; Wednesday and Thursday posts carry the UTM
// link in the body so the path to /pricing never depends on a human comment.
describe("Q1 FY27 campaign", () => {
  const q1 = posts.filter((p) => p.campaign === "q1-fy27");
  const dow = (d) => new Date(d + "T12:00:00Z").getUTCDay(); // 1 = Mon
  it("is 30 approved text posts the autopilot can publish without a human", () => {
    expect(q1.length).toBe(30);
    for (const p of q1) {
      expect(p.format, p.id).toBe("text");
      expect(p.approved, p.id).toBe(true);
      expect(p.needs_asset, p.id).toBe(false);
      expect(p.link_in_body, p.id).toBe(true);
    }
  });
  it("runs Mon/Wed/Thu from 2026-12-07 to 2027-02-18, never on an issue day, and never collides with another campaign", () => {
    const dates = q1.map((p) => p.publish_date).sort();
    expect(dates[0]).toBe("2026-12-07");
    expect(dates[dates.length - 1]).toBe("2027-02-18");
    for (const d of dates) expect([1, 3, 4], d).toContain(dow(d)); // Tue (2) and Fri (5) are issue days
    const others = new Set(posts.filter((p) => p.campaign !== "q1-fy27").map((p) => p.publish_date));
    expect(dates.filter((d) => others.has(d))).toEqual([]);
  });
  it("Monday posts carry no URL in the body and a first_comment link; the rest carry the campaign UTM link", () => {
    const utm = /utm_source=linkedin&utm_medium=social&utm_campaign=q1-fy27&utm_content=/;
    for (const p of q1) {
      if (dow(p.publish_date) === 1) {
        expect(p.body, p.id).not.toMatch(/https?:\/\//);
        expect(p.first_comment, p.id).toMatch(utm);
        expect(p.link_target, p.id).toBe(null);
      } else {
        expect(p.body, p.id).toMatch(utm);
        expect(p.body, p.id).toContain("utm_content=" + p.utm_content);
        expect(p.link_target, p.id).toMatch(/^\//);
      }
    }
  });
  it("every utm_content is unique and the copy keeps the voice rules", () => {
    const slugs = new Set(q1.map((p) => p.utm_content));
    expect(slugs.size).toBe(q1.length);
    const banned = /\b(pivotal|comprehensive|robust|transformative|delve|leverage|synergy|paradigm|holistic|streamline|actionable|ecosystem)\b|not just|furthermore|moreover|in conclusion|additionally|twice a week|delivered to your inbox/i;
    for (const p of q1) {
      expect(p.body, p.id).not.toMatch(/[!\u2013\u2014]/);
      expect(p.body, p.id).not.toMatch(banned);
      expect(p.body.length, p.id).toBeLessThanOrEqual(1500);
    }
  });
  it("the campaign is registered, labeled and not paused", () => {
    expect(data.campaigns["q1-fy27"].label).toMatch(/Q1 FY27/);
    expect(data.campaigns["q1-fy27"].paused).toBeUndefined();
    expect(campaignLabel({ campaign: "q1-fy27" }, data)).toBe(data.campaigns["q1-fy27"].label);
    for (const p of q1) expect(selectDue(posts, p.publish_date, data.campaigns).post, p.publish_date).toEqual(p);
  });
});
