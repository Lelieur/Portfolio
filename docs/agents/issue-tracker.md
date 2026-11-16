# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,comments,labels,state,assignees`. Read the body and comments together; `--comments` alone is not a complete issue read.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v` - `gh` does this automatically when run inside a clone.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --json number,title,body,comments,labels,state,assignees` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh pr list --state open --json number,title,body,labels,author,authorAssociation,comments` then keep only `authorAssociation` of `CONTRIBUTOR`, `FIRST_TIME_CONTRIBUTOR`, or `NONE` (drop `OWNER`/`MEMBER`/`COLLABORATOR`).
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either - resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --json number,title,body,comments,labels,state,assignees`.

## Implementation Loop

Follow [workflow.md](workflow.md) for local implementation blocks. Read the complete body and comments before planning and after each implementation pass. Preserve the full exported `gh issue view` JSON object in `source.issue`; use `source.request` for the user's request and null for `source.issue` when no issue applies. Do not reduce the issue to a hand-selected summary.

Plan one coherent eventual commit unless several independently reviewable slices justify more. Blocks contain 1–3 related observable criteria and include checks, independent functional review, and one correction or handoff. Blocks do not trigger commits. Explicit user authorization is required to commit or push, regardless of skill defaults.

Report implementation and verification separately. Local states `in-progress`, `verification-pending`, `review-pending`, and `complete-local` describe evidence in the ignored block record; they never change issue labels or GitHub OPEN/CLOSED state. A passing build or clean review alone does not satisfy an issue. Re-read all criteria at the end and state any unmet requirements.

Use full canonical issue links when historical numbering is ambiguous. Resolve live issue titles/body/comments with `gh issue`; historical document numbers are not authoritative. [Local issue-status drafts](issue-status-drafts.md) are reviewable preparation only, not published updates or proof of remote completion. Tracker writes require authorization; preparing a draft does not authorize publication.

## Push Sync

Before every `push` tied to issue work:

- Re-check the affected issue or issues against the commits that are about to be pushed.
- Comment with the validated scope, local commit references, and any remaining work. Keep the issues open and explicitly state that these commits are not yet pushed.

After the `push`:

- Verify that the intended commits are present on the target remote branch.
- If the push fails or remote verification fails, keep the issues open and report the failure without claiming the work is published.
- Once remote verification succeeds, update the issues to describe the published work. Keep partially implemented issues open and state what remains.
- Close an issue and update related issue state only when remote verification and all acceptance criteria are satisfied.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (`gh api` on the sub-issues endpoint). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: GitHub's **native issue dependencies** - the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only - the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (`gh issue list --state open`, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me` - the session's first write.
- **Resolve**: post the answer with `gh issue comment <n> --body "<answer>"`, then close and append a context pointer (gist + link) to the map's Decisions-so-far. For tickets with code changes, close only after the verified push described above; research-only tickets can close when the answer is verified and published.
