#!/usr/bin/env node
/**
 * pr-keeper: finish pull requests that are done but parked.
 *
 * Mary authorized this on 2026-12-10: a finished PR never waits on her.
 * "Finished" is defined by the PR itself, not by this script:
 *   - not a draft (a session marks a PR ready when its work is done),
 *   - authored by the repository owner (session PRs are authored as Mary),
 *   - no `hold` label (the one escape hatch),
 *   - not a bot (dependabot bumps are verified by a session against the
 *     code path that uses the package; CLAUDE.md, platform rules).
 *
 * For such a PR, by GitHub's own mergeable_state:
 *   clean     -> squash-merge
 *   unstable  -> squash-merge only when every red check is non-blocking
 *   behind    -> update-branch (merge main in), then start CI on the branch
 *                through workflow_dispatch. A push made with GITHUB_TOKEN does
 *                not start workflows, but a workflow_dispatch made with it
 *                does, so no personal token is needed.
 *   dirty     -> label `needs-session` (conflict only a session can resolve)
 *   blocked   -> label `needs-session` when a blocking check failed; skip
 *                while checks are still running. When every named check is
 *                green but GitHub still says blocked, the cause is the empty
 *                check suites it creates for pull_request workflows after a
 *                GITHUB_TOKEN push (conclusion action_required, no runs):
 *                re-request those so the suites run and protection clears.
 *
 * Decisions live in `decide()` so they can be unit-tested without GitHub.
 * The run fails loudly if the token cannot read the repository, so a dead
 * PR_KEEPER_TOKEN shows up red instead of as a quiet no-op.
 */
"use strict";

const API = "https://api.github.com";
const NEEDS_SESSION = "needs-session";
const HOLD = "hold";
const NON_BLOCKING_CHECKS = new Set(["help-widget-answers"]);
/** The one status check branch protection on main requires. */
const REQUIRED_CHECK = "test";
const FAILED_CONCLUSIONS = new Set(["failure", "timed_out", "cancelled", "action_required", "startup_failure"]);

/** Checks CLAUDE.md documents as never holding a merge or a deploy. */
function isNonBlockingCheck(name) {
  return NON_BLOCKING_CHECKS.has(name) || /^Header rules - /.test(name);
}

/**
 * Pure decision. `pr` is a GitHub pull object (draft, user.login, labels,
 * mergeable_state); `failedChecks` are the names of check runs on the head
 * that ended red and `pendingChecks` those still running. Returns
 * { action, reason } with action one of merge | update | label | skip.
 */
function decide(pr, { owner, failedChecks = [], pendingChecks = [], passedChecks = [], emptySuites = 0 }) {
  const login = (pr.user && pr.user.login) || "";
  const labels = (pr.labels || []).map((l) => (typeof l === "string" ? l : l.name));
  if (pr.draft) return { action: "skip", reason: "draft: the session has not marked it finished" };
  if (labels.includes(HOLD)) return { action: "skip", reason: "`hold` label" };
  if (/\[bot\]$/.test(login)) return { action: "skip", reason: "bot author: a session verifies dependency bumps" };
  if (login !== owner) return { action: "skip", reason: `author ${login} is not the repository owner` };

  const blocking = failedChecks.filter((n) => !isNonBlockingCheck(n));
  const running = pendingChecks.filter((n) => !isNonBlockingCheck(n));
  switch (pr.mergeable_state) {
    case "clean":
      if (running.length) return { action: "skip", reason: `checks still running: ${running.join(", ")}` };
      return { action: "merge", reason: "required checks green and up to date with main" };
    case "unstable":
      if (blocking.length) return { action: "label", reason: `failing checks: ${blocking.join(", ")}` };
      if (running.length) return { action: "skip", reason: `checks still running: ${running.join(", ")}` };
      return { action: "merge", reason: `only non-blocking checks are red (${failedChecks.join(", ") || "none"})` };
    case "behind":
      return { action: "update", reason: "behind main; merging main in and starting CI on the branch" };
    case "dirty":
      return { action: "label", reason: "merge conflict with main" };
    case "blocked":
      if (blocking.length) return { action: "label", reason: `failing checks: ${blocking.join(", ")}` };
      if (running.length) return { action: "skip", reason: `checks still running: ${running.join(", ")}` };
      if (emptySuites > 0 && passedChecks.includes(REQUIRED_CHECK)) {
        return { action: "rerequest", reason: `${REQUIRED_CHECK} is green but ${emptySuites} empty check suite(s) hold the merge; re-requesting them` };
      }
      return { action: "skip", reason: "checks still running or a review is required" };
    default:
      return { action: "skip", reason: `mergeable_state ${pr.mergeable_state || "unknown"}` };
  }
}

function makeClient(token, repo) {
  async function call(method, path, body) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "mmt-pr-keeper",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
    return { status: res.status, json };
  }
  const r = `/repos/${repo}`;
  return {
    repo: () => call("GET", r),
    openPulls: async () => {
      const all = [];
      for (let page = 1; page <= 5; page += 1) {
        const { status, json } = await call("GET", `${r}/pulls?state=open&per_page=100&page=${page}`);
        if (status !== 200) throw new Error(`list pulls: HTTP ${status}`);
        all.push(...json);
        if (json.length < 100) break;
      }
      return all;
    },
    pull: (n) => call("GET", `${r}/pulls/${n}`),
    checkRuns: (sha) => call("GET", `${r}/commits/${sha}/check-runs?per_page=100`),
    merge: (n, title) => call("PUT", `${r}/pulls/${n}/merge`, { merge_method: "squash", commit_title: title }),
    updateBranch: (n, sha) => call("PUT", `${r}/pulls/${n}/update-branch`, { expected_head_sha: sha }),
    dispatch: (workflow, ref) => call("POST", `${r}/actions/workflows/${workflow}/dispatches`, { ref }),
    checkSuites: (sha) => call("GET", `${r}/commits/${sha}/check-suites?per_page=50`),
    rerequestSuite: (id) => call("POST", `${r}/check-suites/${id}/rerequest`),
    addLabel: (n, name) => call("POST", `${r}/issues/${n}/labels`, { labels: [name] }),
    ensureLabel: (name, color, description) => call("POST", `${r}/labels`, { name, color, description }),
  };
}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

/** Workflows that carry the checks a merge waits for; each must accept workflow_dispatch. */
const CI_WORKFLOWS = ["ci.yml", "deploy-gate.yml"];

async function waitForNewHead(client, number, oldSha) {
  for (let i = 0; i < 10; i += 1) {
    await sleep(3000);
    const { status, json } = await client.pull(number);
    if (status === 200 && json.head && json.head.sha !== oldSha) return json.head.sha;
  }
  return null;
}

/** GitHub computes mergeable_state lazily; poll a few times for a verdict. */
async function pullWithState(client, number) {
  for (let i = 0; i < 4; i += 1) {
    const { status, json } = await client.pull(number);
    if (status !== 200) throw new Error(`pull #${number}: HTTP ${status}`);
    if (json.mergeable_state && json.mergeable_state !== "unknown") return json;
    await sleep(3000);
  }
  const { json } = await client.pull(number);
  return json;
}

async function checksFor(client, sha) {
  const { status, json } = await client.checkRuns(sha);
  if (status !== 200) return { failedChecks: [], pendingChecks: [], passedChecks: [], emptySuites: [] };
  const runs = json.check_runs || [];
  return {
    failedChecks: runs.filter((c) => c.status === "completed" && FAILED_CONCLUSIONS.has(c.conclusion)).map((c) => c.name),
    pendingChecks: runs.filter((c) => c.status !== "completed").map((c) => c.name),
    passedChecks: runs.filter((c) => c.status === "completed" && c.conclusion === "success").map((c) => c.name),
    emptySuites: await emptyActionsSuites(client, sha),
  };
}

/** GitHub Actions check suites on the commit that hold no runs (the artifact of a GITHUB_TOKEN push). */
async function emptyActionsSuites(client, sha) {
  const { status, json } = await client.checkSuites(sha);
  if (status !== 200) return [];
  return (json.check_suites || [])
    .filter((cs) => cs.app && cs.app.slug === "github-actions" && cs.latest_check_runs_count === 0 && cs.conclusion === "action_required")
    .map((cs) => cs.id);
}

async function rerequestEmptySuites(client, sha) {
  const ids = await emptyActionsSuites(client, sha);
  const results = [];
  for (const id of ids) {
    const { status } = await client.rerequestSuite(id);
    results.push(`${id}=${status === 201 ? "re-requested" : `HTTP ${status}`}`);
  }
  return results;
}

async function act(client, pr, decision, dry) {
  if (dry) return `dry-run: would ${decision.action}`;
  switch (decision.action) {
    case "merge": {
      const { status, json } = await client.merge(pr.number, `${pr.title} (#${pr.number})`);
      return status === 200 ? "merged" : `merge refused: HTTP ${status} ${json && json.message}`;
    }
    case "update": {
      const { status, json } = await client.updateBranch(pr.number, pr.head.sha);
      if (status !== 202) return `update refused: HTTP ${status} ${json && json.message}`;
      // update-branch is asynchronous: wait for the new merge commit to land on
      // the branch before starting CI, or the run would test the old head.
      const newHead = await waitForNewHead(client, pr.number, pr.head.sha);
      if (!newHead) return "branch update accepted but the new head did not appear in time; CI starts on the next run";
      const started = [];
      for (const wf of CI_WORKFLOWS) {
        const d = await client.dispatch(wf, pr.head.ref);
        started.push(`${wf}=${d.status === 204 ? "started" : `HTTP ${d.status}`}`);
      }
      return `branch updated to ${newHead.slice(0, 8)}; ${started.join(", ")}`;
    }
    case "rerequest": {
      const results = await rerequestEmptySuites(client, pr.head.sha);
      return results.length ? `empty suites: ${results.join(", ")}` : "no empty suites found";
    }
    case "label": {
      const has = (pr.labels || []).some((l) => l.name === NEEDS_SESSION);
      if (has) return `already labeled ${NEEDS_SESSION}`;
      const { status } = await client.addLabel(pr.number, NEEDS_SESSION);
      return status === 200 ? `labeled ${NEEDS_SESSION}` : `label refused: HTTP ${status}`;
    }
    default:
      return "skipped";
  }
}

async function main() {
  const token = process.env.GH_TOKEN;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !repo) throw new Error("GH_TOKEN and GITHUB_REPOSITORY are required");
  const dry = process.argv.includes("--dry-run");
  const owner = repo.split("/")[0];
  const client = makeClient(token, repo);

  const probe = await client.repo();
  if (probe.status !== 200) {
    throw new Error(`token cannot read ${repo}: HTTP ${probe.status}. A dead PR_KEEPER_TOKEN is a failure, not a quiet run.`);
  }
  console.log(`pr-keeper: repo=${repo}${dry ? " dry-run" : ""}; behind branches are updated and CI is started by workflow_dispatch`);

  if (!dry) {
    await client.ensureLabel(NEEDS_SESSION, "E63946", "pr-keeper: conflict, failing check or behind main; a session must finish this PR");
    await client.ensureLabel(HOLD, "F3F4F6", "pr-keeper never touches this PR");
  }

  const rows = [];
  for (const summary of await client.openPulls()) {
    const pr = await pullWithState(client, summary.number);
    const { failedChecks, pendingChecks, passedChecks, emptySuites } = await checksFor(client, pr.head.sha);
    const decision = decide(pr, { owner, failedChecks, pendingChecks, passedChecks, emptySuites: emptySuites.length });
    const outcome = await act(client, pr, decision, dry);
    rows.push({ number: pr.number, title: pr.title, state: pr.mergeable_state, action: decision.action, reason: decision.reason, outcome });
    console.log(`#${pr.number} [${pr.mergeable_state}] ${decision.action}: ${decision.reason} -> ${outcome}`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const fs = require("fs");
    const lines = ["## pr-keeper", "", `Open PRs: ${rows.length}.`, "", "| PR | state | action | outcome |", "|---|---|---|---|"];
    for (const r of rows) lines.push(`| #${r.number} ${r.title} | ${r.state} | ${r.action} (${r.reason}) | ${r.outcome} |`);
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
  }
}

module.exports = { decide, isNonBlockingCheck, NON_BLOCKING_CHECKS, NEEDS_SESSION, HOLD, CI_WORKFLOWS, REQUIRED_CHECK };

if (require.main === module) {
  main().catch((err) => {
    console.error(`pr-keeper: ${err.message}`);
    process.exit(1);
  });
}
