---
name: task-plan
description: Write a technical plan for a GitHub Issue, post it on the issue once approved, then start the build
disable-model-invocation: true
argument-hint: "[issue number]"
---

Write a plan for a GitHub Issue. Do not change any code before I approve the plan.

Issue number given: $ARGUMENTS

## Pick the issue

If the issue number above is missing or is not a number, find it in this order:
1. If `/task-new` created exactly one issue in this conversation, use that issue.
2. Otherwise, run `gh issue list --author @me --state open --limit 5`, show me the list (newest first), and ask which one to plan.

Before you start, tell me which issue you picked: "Planning #<number>: <title>". Use that number wherever `<number>` appears below.

## Write the plan

1. Read `gh issue view <number> --comments`, `docs/features.md`, `docs/architecture.md`, and the related code.
2. If an acceptance criterion is ambiguous or conflicts with how the code works today, ask me before planning.
3. Draft a short plan in this format:

   ```
   ## Plan
   **Approach:** 2-3 sentences. If there was a serious alternative, say why you rejected it.
   **Files:** each path and what changes in it.
   **Steps:** a checklist in build order. Each step can be verified on its own.
   **Tests:** for each acceptance criterion, the test that proves it.
   **Risks:** migrations, breaking changes, security. Write "None" if there are none.
   **Size:** estimated files and changed lines, counted as `.claude/task-limits.md` says.
   ```

4. If the estimate is over the line or file limit in `.claude/task-limits.md`, propose a split into smaller issues and wait for my decision.
5. Show me the plan and wait for my approval. If I ask for changes, show me the new plan and wait again.

## After I approve the plan

My approval covers all of these steps, so do them without asking again:

1. Post the plan with `gh issue comment <number>`.
2. Run `./scripts/board.sh set <number> Ready`. Never do this before I approve the plan.
3. Run the `task-build` skill for `<number>` in the same turn. If I say I only want the plan, stop after step 2.