# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

ten-minutes is a web application for studying English personally. It is at an early stage; `docs/features.md` lists what it does today.

## Layout

There are two separate npm projects, each with its own `package.json` and `node_modules`, and none at the repo root:

- `src/ten-minutes/`: the app.
- `src/e2e/`: Playwright end-to-end tests. This is a standalone CommonJS package; it imports nothing from the app and reaches it only over HTTP.

Run each npm command from the project it belongs to. The repo root holds the delivery workflow: `.claude/` (skills, the `reviewer` agent, permissions), `.github/` (issue and PR templates), `docs/` and `scripts/board.sh`.

## Commands

Run these from `src/ten-minutes/`:

- `npm install`: install dependencies
- `npm run dev`: start the Vite dev server with HMR
- `npm run build`: type-check with `tsc -b`, then build with `vite build` to `dist/`
- `npm run lint`: run ESLint on the whole project
- `npm run preview`: serve the built `dist/`
- `npm test`: run the unit tests once with Vitest and React Testing Library in jsdom. Tests sit next to the code as `*.test.tsx`
- `npx vitest run src/App.test.tsx -t "empty phrase list"`: run one unit test

### End-to-end tests

- Write E2E tests only for these critical flows:
  - Sign up, sign in, and reset password
  - <the main thing users come to do>
  - <payment, or any action that loses money or data if it breaks>
- For each flow, cover the main success path and at most one important failure. Test other cases at unit or integration level.
- If a task seems to need E2E outside this list, ask me while planning. Do not add it on your own.

Run these from `src/e2e/`. There are no npm scripts, so call Playwright directly:

- `npx playwright test --reporter=list`: run every test in Chromium, Firefox and WebKit
- `npx playwright test tests/example.spec.ts -g "has title" --project=chromium --reporter=list`: run one test in one browser
- `npx playwright show-report`: open the last HTML report

Always pass `--reporter=list`. The config sets `reporter: 'html'`, which starts a report server on failure and blocks the terminal.

The e2e project is not yet connected to the app:

- `baseURL` and `webServer` in `playwright.config.ts` are commented out, so nothing starts the Vite dev server.
- `tests/example.spec.ts` is the generated sample, and it tests `playwright.dev`, not this app.

To test the app, set `webServer` to run `npm run dev` with `cwd: '../ten-minutes'` and `url: 'http://localhost:5173'`, and set `baseURL` to the same URL.

## Checks before finishing a task

The `/task-build` and `/task-ship` skills run the checks listed here:

- Type check, in `src/ten-minutes/`: `npx tsc -b`
- Lint, in `src/ten-minutes/`: `npm run lint`
- Build, in `src/ten-minutes/`: `npm run build`
- E2E tests, in `src/e2e/`: `npx playwright test --reporter=list`. These only check the app once the e2e project is connected to it (see above).
- Unit tests, in `src/ten-minutes/`: `npm test`

## Workflow

Work is tracked as GitHub Issues on a GitHub Project board (Backlog → Ready → In Progress → In Review → Done). See `docs/workflow.md`.

- The steps are `/task-new`, `/task-plan <n>`, `/task-build <n>` and `/task-ship <n>`. When the user approves a plan, Claude posts it as a `## Plan` comment on the issue, moves the task to Ready and runs `/task-build` without being asked again.
- Task branches start from `development`, and their PRs merge into it. `master` is what the live site runs; it changes only through a release PR from `development` or an urgent fix. See "Releasing" in `docs/workflow.md`.
- Claude moves a task to Ready only after the user approves its plan. Only the user merges PRs. Never force-push.
- Branches are named `<issue-number>-<short-slug>`. PRs follow `.github/pull_request_template.md` and include `Closes #<n>`.
- `scripts/board.sh` reads `PROJECT_OWNER` and `PROJECT_NUMBER` from `.claude/project.env`. It is a bash script, so on this Windows machine run it with the Bash tool (Git Bash), not PowerShell.
- `docs/architecture.md` describes the module boundaries; update it in the same PR when a change makes it wrong. Record decisions in `docs/decisions/`, using `0000-template.md` as the template.

- `docs/features.md` lists what the app does today. Read it first for an overview instead of going through old issues, and update it in the same PR when user-visible behavior changes.
## Stack notes

- React 19, TypeScript ~6.0, Vite 8 (Rolldown-based).
- **Mantine 9** is the UI library. Prefer its components and style props over custom CSS. `src/theme.ts` holds the colors; check contrast (4.5:1) in both modes when adding one.
- The **React Compiler** is on: in `vite.config.ts`, `babel-plugin-react-compiler` runs through `@rolldown/plugin-babel` with `reactCompilerPreset()`. Components are memoized automatically, so manual `useMemo`/`useCallback`/`React.memo` is usually unnecessary. Code has to follow the Rules of React, which `eslint-plugin-react-hooks` checks.
- Vite devtools (`@vitejs/devtools`) are enabled in dev only (`apply: 'serve'`).
- TypeScript uses project references: `tsconfig.app.json` covers `src/` (browser code) and `tsconfig.node.json` covers the Vite config. With `noEmit`, `tsc -b` only type-checks. The settings `verbatimModuleSyntax` and `erasableSyntaxOnly` mean:
  - type-only imports must use `import type`
  - `enum`, `namespace` and parameter properties are not allowed; use union types or `as const` objects instead
- `noUnusedLocals` and `noUnusedParameters` are on, so unused code fails the build.
- Imports include the `.tsx` extension (`allowImportingTsExtensions`), for example `import App from './App.tsx'`.
- ESLint uses the flat config without type-aware rules (`tseslint.configs.recommended`), plus `react-refresh`, which warns when a component file also exports things that are not components.
