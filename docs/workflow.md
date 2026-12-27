# Working with Claude Code

| Step | Command | Who decides | Board status |
| --- | --- | --- | --- |
| Create a task | `/task-new <description>` | You approve the draft | Backlog |
| Plan | `/task-plan 42` | You approve the plan. Claude then moves the task to Ready and starts the build | Ready |
| Build | starts by itself, or `/task-build 42` | Claude, asking you if it must depart from the plan | In Progress |
| Open a PR | `/task-ship 42` | Claude | In Review |
| Merge into `development` | on GitHub | You | Done |

- The issue number is optional if you are still in the same conversation.
- Small changes, such as text or config fixes, can skip planning. Move them straight to Ready yourself, then run `/task-build`.
- Run `/clear` between tasks. Issues and plans are on GitHub, so nothing is lost.
- If a PR needs changes, fix them on the same branch and run `/task-ship` again.

## Releasing

Done means the change is in `development`. It reaches the live site only when `development` is merged into `master`, about every 1-2 weeks. Each merge that changes the app costs 15 Netlify credits.

1. Test `development` on your computer and on the iPhone, using the Netlify branch deploy.
2. Open the release PR: `gh pr create --base master --head development --title "Release <date>"`.
3. Merge it with **Create a merge commit**. Do not squash or rebase, or the next release will show old changes again and may conflict.
4. Check that the live site has updated.

For an urgent fix, branch from `master`, merge the PR into `master`, then merge `master` back into `development`. Close the issue by hand, because `Closes #<n>` only works for PRs into the default branch.

## One-time setup

1. Install a recent GitHub CLI, then run `gh auth login` and `gh auth refresh -s project`.
2. Create a GitHub Project whose `Status` field has exactly these values: `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`.
3. In the Project's Workflows, set closed items to move to `Done`.
4. Fill in `.claude/project.env`.
5. Fill in the `<...>` placeholders in `CLAUDE.md` and `docs/architecture.md`.
6. Make `development` the default branch, so that merged PRs close their issues and GitHub does not delete the branch after a release.
7. In Netlify, keep `master` as the production branch and turn on branch deploys for `development`.
8. Protect the `master` and `development` branches: require a PR and passing CI.
9. Test the connection with `./scripts/board.sh ready`.