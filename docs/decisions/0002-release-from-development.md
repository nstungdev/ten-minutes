# 0002. Collect work on development and release to master

- Date: 2026-12-27
- Issue: none

## Context
Each production deploy costs 15 Netlify credits, and the free plan has 300 a month. When they run out, the site is paused. Deploying after every task also puts changes in the daily-use app before they have been tried together.

## Decision
Tasks merge into `development`, the default branch on GitHub. About every 1-2 weeks, `development` is merged into `master`, which deploys the live site once. Netlify also deploys `development` to its own address for testing on the iPhone; those deploys cost no credits.

## Consequences
- One deploy per release instead of one per task.
- Finished work waits for a release, and a problem found after one has more possible causes.
- Release PRs must use a merge commit, and urgent fixes must be merged back into `development`.
- Revisit this if the credit limit stops mattering.
