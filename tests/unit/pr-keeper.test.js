import { describe, it, expect } from "vitest";
import { decide, isNonBlockingCheck, CI_WORKFLOWS } from "../../scripts/pr-keeper.js";
import { readFileSync } from "node:fs";

const OWNER = "maryadawson-code";
const base = (over = {}) => ({
  number: 1,
  draft: false,
  user: { login: OWNER },
  labels: [],
  mergeable_state: "clean",
  ...over,
});
const ctx = (over = {}) => ({ owner: OWNER, failedChecks: [], ...over });

describe("pr-keeper decide()", () => {
  it("merges a clean, ready, owner-authored PR", () => {
    expect(decide(base(), ctx()).action).toBe("merge");
  });

  it("never touches a draft", () => {
    expect(decide(base({ draft: true }), ctx()).action).toBe("skip");
  });

  it("never touches a PR labeled hold, whatever its state", () => {
    expect(decide(base({ labels: [{ name: "hold" }] }), ctx()).action).toBe("skip");
    expect(decide(base({ labels: ["hold"], mergeable_state: "behind" }), ctx()).action).toBe("skip");
  });

  it("skips bot authors so a session verifies dependency bumps", () => {
    expect(decide(base({ user: { login: "dependabot[bot]" } }), ctx()).action).toBe("skip");
  });

  it("skips PRs not authored by the repository owner", () => {
    expect(decide(base({ user: { login: "someone-else" } }), ctx()).action).toBe("skip");
  });

  it("updates a behind PR (CI is then started by workflow_dispatch)", () => {
    expect(decide(base({ mergeable_state: "behind" }), ctx()).action).toBe("update");
  });

  it("every workflow the keeper dispatches accepts workflow_dispatch", () => {
    for (const wf of CI_WORKFLOWS) {
      const yml = readFileSync(new URL(`../../.github/workflows/${wf}`, import.meta.url), "utf8");
      expect(yml, `${wf} must declare workflow_dispatch or the keeper cannot start it`).toMatch(/^\s*workflow_dispatch:/m);
    }
  });

  it("labels a conflicting PR", () => {
    expect(decide(base({ mergeable_state: "dirty" }), ctx()).action).toBe("label");
  });

  it("merges unstable only when every red check is non-blocking", () => {
    const soft = ["Header rules - curious-pony-0dec76", "help-widget-answers"];
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ failedChecks: soft })).action).toBe("merge");
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ failedChecks: [...soft, "lint"] })).action).toBe("label");
  });

  it("re-requests empty check suites when blocked with the required check green", () => {
    const green = ctx({ passedChecks: ["test", "lint", "build-check"], emptySuites: 3 });
    expect(decide(base({ mergeable_state: "blocked" }), green).action).toBe("rerequest");
    expect(decide(base({ mergeable_state: "blocked" }), ctx({ passedChecks: ["lint"], emptySuites: 3 })).action).toBe("skip");
    expect(decide(base({ mergeable_state: "blocked" }), ctx({ passedChecks: ["test"], emptySuites: 0 })).action).toBe("skip");
    expect(decide(base({ mergeable_state: "blocked" }), ctx({ passedChecks: ["test"], emptySuites: 2, pendingChecks: ["build-check"] })).action).toBe("skip");
  });

  it("waits on blocked while checks run, labels once a blocking check failed", () => {
    expect(decide(base({ mergeable_state: "blocked" }), ctx()).action).toBe("skip");
    expect(decide(base({ mergeable_state: "blocked" }), ctx({ failedChecks: ["test"] })).action).toBe("label");
    expect(decide(base({ mergeable_state: "blocked" }), ctx({ failedChecks: ["help-widget-answers"] })).action).toBe("skip");
  });

  it("never merges while a blocking check is still running, even on clean or unstable", () => {
    expect(decide(base({ mergeable_state: "clean" }), ctx({ pendingChecks: ["build-check"] })).action).toBe("skip");
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ pendingChecks: ["build-check"] })).action).toBe("skip");
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ pendingChecks: ["Header rules - curious-pony-0dec76"] })).action).toBe("merge");
  });

  it("skips an unknown or missing mergeable_state", () => {
    expect(decide(base({ mergeable_state: "unknown" }), ctx()).action).toBe("skip");
    expect(decide(base({ mergeable_state: null }), ctx()).action).toBe("skip");
  });

  it("knows which checks CLAUDE.md calls non-blocking", () => {
    expect(isNonBlockingCheck("Header rules - curious-pony-0dec76")).toBe(true);
    expect(isNonBlockingCheck("help-widget-answers")).toBe(true);
    expect(isNonBlockingCheck("test")).toBe(false);
    expect(isNonBlockingCheck("build-check")).toBe(false);
  });
});
