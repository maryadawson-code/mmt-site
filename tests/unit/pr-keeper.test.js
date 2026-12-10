import { describe, it, expect } from "vitest";
import { decide, isNonBlockingCheck } from "../../scripts/pr-keeper.js";

const OWNER = "maryadawson-code";
const base = (over = {}) => ({
  number: 1,
  draft: false,
  user: { login: OWNER },
  labels: [],
  mergeable_state: "clean",
  ...over,
});
const ctx = (over = {}) => ({ owner: OWNER, tokenKind: "actions", failedChecks: [], ...over });

describe("pr-keeper decide()", () => {
  it("merges a clean, ready, owner-authored PR", () => {
    expect(decide(base(), ctx()).action).toBe("merge");
  });

  it("never touches a draft", () => {
    expect(decide(base({ draft: true }), ctx()).action).toBe("skip");
  });

  it("never touches a PR labeled hold, whatever its state", () => {
    expect(decide(base({ labels: [{ name: "hold" }] }), ctx()).action).toBe("skip");
    expect(decide(base({ labels: ["hold"], mergeable_state: "behind" }), ctx({ tokenKind: "pat" })).action).toBe("skip");
  });

  it("skips bot authors so a session verifies dependency bumps", () => {
    expect(decide(base({ user: { login: "dependabot[bot]" } }), ctx()).action).toBe("skip");
  });

  it("skips PRs not authored by the repository owner", () => {
    expect(decide(base({ user: { login: "someone-else" } }), ctx()).action).toBe("skip");
  });

  it("updates a behind PR only with a PAT, labels it under GITHUB_TOKEN", () => {
    expect(decide(base({ mergeable_state: "behind" }), ctx({ tokenKind: "pat" })).action).toBe("update");
    expect(decide(base({ mergeable_state: "behind" }), ctx({ tokenKind: "actions" })).action).toBe("label");
  });

  it("labels a conflicting PR", () => {
    expect(decide(base({ mergeable_state: "dirty" }), ctx()).action).toBe("label");
  });

  it("merges unstable only when every red check is non-blocking", () => {
    const soft = ["Header rules - curious-pony-0dec76", "help-widget-answers"];
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ failedChecks: soft })).action).toBe("merge");
    expect(decide(base({ mergeable_state: "unstable" }), ctx({ failedChecks: [...soft, "lint"] })).action).toBe("label");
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
