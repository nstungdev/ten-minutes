---
name: task-ship
description: Review the current branch, push it, and open a PR for a finished GitHub Issue
disable-model-invocation: true
argument-hint: "[issue number]"
---

Open a pull request for a finished GitHub Issue.

Issue number given: $ARGUMENTS

## Pick the issue

If the issue number above is missing or is not a number, find it in this order:
1. If the current branch name starts with a number, such as `42-reset-password`, use that number.
2. If `/task-build` handled exactly one issue in this conversation, use that issue.
3. Otherwise, ask me.

Before you start, tell me which issue you picked: "Shipping #<number>: <title>". Use that number wherever `<number>` appears below.

## Check the branch

1. Confirm that the current branch belongs to issue `<number>` and is not `development` or `master`. If not, stop and tell me.
2. Run `git status`. Commit changes that belong to this issue. Ask me about any others.
3. Run `git diff --stat development...HEAD`. If the diff is over the line or file limit in `.claude/task-limits.md`, stop. Tell me why it grew and suggest how to split it into smaller PRs. Continue only if I agree.

## Review

1. Have the `reviewer` subagent review the branch. Give it the issue number.
2. Fix every Blocking finding. Fix Should fix findings if the fix is small, and list the rest in the PR. If you disagree with a finding, do not ignore it: explain why in the PR.
3. If fixing Blocking findings changed the logic, have `reviewer` review once more. If Blocking findings remain after that, stop and show me.
4. Update the docs in this PR when the change makes them wrong or incomplete: `docs/features.md` for what users can do, `docs/architecture.md` for module boundaries.
5. Run all tests, the linter, and the type checker, as listed in `CLAUDE.md`. If anything fails, stop and tell me.
6. Commit the fixes.

## Open the PR

1. Push the branch. Never force-push.
2. If this branch already has an open PR, update it. Otherwise, create one with `gh pr create --base development`, following `.github/pull_request_template.md`. Include the line `Closes #<number>`.
3. Run `./scripts/board.sh set <number> "In Review"`.
4. Give me the PR link and the parts that need my closest attention. Do not merge.