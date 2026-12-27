# Task size limits

The `/task-new`, `/task-plan` and `/task-ship` skills read their limits from this file. Change a number here and every skill follows it.

| Limit | Maximum for one issue or PR |
| --- | --- |
| Changed lines | 200 |
| Changed files | 10 |
| Acceptance criteria | 5 |
| Independent modules | 2 |

Changed lines are added plus deleted lines. Lines and files include tests, but not generated files or lockfiles.
