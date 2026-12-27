---
name: task-build
description: Implement a GitHub Issue whose plan has been approved, writing tests first. Claude runs this itself only right after the user approves a plan from /task-plan.
argument-hint: "[issue number]"
---

Implement a GitHub Issue on its own branch.

Issue number given: $ARGUMENTS

## Pick the issue

If the issue number above is missing or is not a number, find it in this order:
1. If `/task-new` or `/task-plan` handled exactly one issue in this conversation, use that issue.
2. Otherwise, run `./scripts/board.sh ready`, show me the list, and ask which one to build.

Before you start, tell me which issue you picked: "Building #<number>: <title>". Use that number wherever `<number>` appears below.

## Check that it is ready

1. Run `./scripts/board.sh get <number>`. If the status is not Ready or In Progress, stop and tell me. Do not move it to Ready here: `/task-plan` does that after I approve the plan.
2. Read the issue and its latest `## Plan` comment with `gh issue view <number> --comments`. If there is no plan, continue only if the change is small and obvious, such as a text fix, a config change, or a bug in one place. Otherwise, tell me to run `/task-plan <number>`.
3. Run `git status`. If there are uncommitted changes, ask me what to do with them.

## Build

1. If a branch for this issue exists, switch to it. Otherwise, create `<number>-<short-slug>` from the latest `development`.
2. Run `./scripts/board.sh set <number> "In Progress"`.
3. For each step in the plan:
   - Write the test and confirm that it fails for the expected reason.
   - Write the code that makes it pass.
   - Make a small commit.
   If a step cannot be tested automatically, say how you verified it.
4. If you need to depart from the plan in a significant way, stop and ask me. Never weaken, skip, or delete a test to make it pass.
5. If you find work outside this issue, do not do it. Note it for the final report.

## Finish

1. Run all tests, the linter, and the type checker, as listed in `CLAUDE.md`. Fix what this change broke. If something was already failing before it, tell me instead of fixing it.
2. Report:
   - Each acceptance criterion: met or not met, with the evidence.
   - Anything that differs from the plan.
   - Out-of-scope work worth a new issue.
3. Remind me to run `/task-ship <number>`. Do not push or open a PR.