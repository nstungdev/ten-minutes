---
name: task-new
description: Turn an idea or bug report into a clear GitHub Issue and add it to the Backlog
disable-model-invocation: true
argument-hint: "<idea or bug description>"
---

Create a task from this description: $ARGUMENTS

1. Search for duplicates with `gh issue list --state all --search "<keywords>"`. If an open issue already covers this, show it to me and stop. If a closed one does, show it and ask how to proceed.
2. Read `docs/features.md`, then enough of the related code to describe the current behavior accurately.
3. Ask me at most 3 questions, and only if the answers would change the acceptance criteria.
4. Draft the issue using `.github/ISSUE_TEMPLATE/task.md`. Every acceptance criterion must be verifiable. Do not include a technical solution.
5. Check the size against `.claude/task-limits.md`. Propose a split if any of these is true:
   - It has more acceptance criteria than the limit.
   - The title needs "and" to describe it, or it covers more than one user-facing behavior.
   - It mixes a refactor or data migration with new behavior.
   - It touches more independent modules than the limit.
   Split by behavior, not by layer: each issue must work and be testable on its own. Do not split into "backend", "frontend", and "tests". List the issues in order, with their dependencies.
6. Show me the draft and wait for my approval. Then create the issue with `gh issue create` and run `./scripts/board.sh set <number> Backlog`.
7. Give me the issue link.