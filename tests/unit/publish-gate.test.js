// The article publish gate reads the Eastern clock, same as the Capture
// Corner brief gate. Pinned instants, never the real clock (date-pinned
// fixtures rule, 2026-08-25): a test whose meaning drifts with the calendar
// goes silently vacuous.
import { describe, it, expect } from "vitest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { isFutureDated, todayET, ageDaysET } = require("../../scripts/lib/publish-gate.js");

// The 2026-12-28 failure: an article dated 2026-09-29 is 90 ET days old all
// of Dec 28 ET, and 91 from midnight ET on Dec 29. build.js, floored on
// Date.now() against UTC midnight, called it 91 from 00:00 UTC Dec 29 (7 PM
// ET Dec 28) and opened the body; the validator, on ET days, still probed
// it. Both now read ageDaysET.
describe("ageDaysET", () => {
  const sep29 = "2026-09-29";
  const eveningEtDec28 = new Date("2026-12-29T00:01:00Z"); // 7:01 PM ET, Dec 28
  const justAfterMidnightEtDec29 = new Date("2026-12-29T05:01:00Z");

  it("counts ET calendar days, so 7 PM ET on Dec 28 is still day 90", () => {
    expect(ageDaysET(sep29, eveningEtDec28)).toBe(90);
    expect(ageDaysET(sep29, justAfterMidnightEtDec29)).toBe(91);
  });

  it("gates and probes agree at the 90-day boundary", () => {
    const gated = (at) => ageDaysET(sep29, at) <= 90;
    expect(gated(eveningEtDec28)).toBe(true);
    expect(gated(justAfterMidnightEtDec29)).toBe(false);
  });

  it("accepts the UTC-midnight Date gray-matter hands build.js", () => {
    expect(ageDaysET(new Date("2026-09-29T00:00:00Z"), eveningEtDec28)).toBe(90);
  });

  it("is 0 on the publish day and negative for a future date", () => {
    expect(ageDaysET("2026-12-28", eveningEtDec28)).toBe(0);
    expect(ageDaysET("2026-12-29", eveningEtDec28)).toBe(-1);
  });

  it("is NaN for anything unparseable, which no <= comparison treats as recent", () => {
    expect(ageDaysET(undefined, eveningEtDec28)).toBeNaN();
    expect(ageDaysET("September 29, 2026", eveningEtDec28)).toBeNaN();
    expect(ageDaysET(new Date("nope"), eveningEtDec28)).toBeNaN();
    expect(ageDaysET("September 29, 2026", eveningEtDec28) <= 90).toBe(false);
  });
});

describe("isFutureDated", () => {
  it("holds a publish date that is after today (ET)", () => {
    expect(isFutureDated("2026-09-15", "2026-09-14")).toBe(true);
  });

  it("releases on the publish date itself and after", () => {
    expect(isFutureDated("2026-09-15", "2026-09-15")).toBe(false);
    expect(isFutureDated("2026-09-15", "2026-09-16")).toBe(false);
  });

  it("never holds an article whose date is missing or unparseable", () => {
    expect(isFutureDated(undefined, "2026-09-14")).toBe(false);
    expect(isFutureDated("NaN-NaN-NaN", "2026-09-14")).toBe(false);
    expect(isFutureDated("September 15, 2026", "2026-09-14")).toBe(false);
  });

  it("refuses a malformed today so a bad clock cannot silently release everything", () => {
    expect(() => isFutureDated("2026-09-15", "9/14/2026")).toThrow(/todayEt/);
  });
});

describe("the article gate and the brief gate share the Eastern clock", () => {
  // 2026-09-15T01:00:00Z is 9 PM EDT on Monday 2026-09-14. The old article
  // gate (Date.now() vs UTC midnight) had already released a 2026-09-15
  // article at that instant; the brief gate had not. Both must hold.
  const eveningBefore = new Date("2026-09-15T01:00:00Z");
  const justAfterMidnightET = new Date("2026-09-15T04:01:00Z");

  it("still holds at 9 PM ET the evening before the publish date", () => {
    expect(todayET(eveningBefore)).toBe("2026-09-14");
    expect(isFutureDated("2026-09-15", todayET(eveningBefore))).toBe(true);
    // The UTC compare the gate used to make would have released here.
    expect(new Date("2026-09-15").getTime() > eveningBefore.getTime()).toBe(false);
  });

  it("releases on the first build after midnight ET on the publish date", () => {
    expect(todayET(justAfterMidnightET)).toBe("2026-09-15");
    expect(isFutureDated("2026-09-15", todayET(justAfterMidnightET))).toBe(false);
  });
});
