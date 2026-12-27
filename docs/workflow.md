# Working with Claude Code

| Step | Command | Who decides | Board status |
| --- | --- | --- | --- |
| Create a task | `/task-new <description>` | You approve the draft | Backlog |
| Plan | `/task-plan 42` | You approve the plan and move the task to Ready | Ready |
| Build | `/task-build 42` | Claude, asking you if it must depart from the plan | In Progress |
| Open a PR | `/task-ship 42` | Claude | In Review |
| Merge | on GitHub | You | Done |

- The issue number is optional if you are still in the same conversation.
- Small changes, such as text or config fixes, can skip planning. Move them straight to Ready.
- Run `/clear` between tasks. Issues and plans are on GitHub, so nothing is lost.
- If a PR needs changes, fix them on the same branch and run `/task-ship` again.

## One-time setup

1. Install a recent GitHub CLI, then run `gh auth login` and `gh auth refresh -s project`.
2. Create a GitHub Project whose `Status` field has exactly these values: `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`.
3. In the Project's Workflows, set closed items to move to `Done`.
4. Fill in `.claude/project.env`.
5. Fill in the `<...>` placeholders in `CLAUDE.md` and `docs/architecture.md`.
6. Protect the `master` branch: require a PR and passing CI.
7. Test the connection with `./scripts/board.sh ready`.