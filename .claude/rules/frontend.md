---
paths:
  - "src/**/*.tsx"
---

# Frontend rules

- Use semantic HTML: `<button>` for actions, `<a>` for navigation, and a `<label>` for every input.
- Give icon-only buttons an `aria-label`.
- Make component props read-only: type them as `Readonly<Props>` in the function signature.
- Add `data-testid` only when an E2E test needs the element and it has no stable role, label, or text. Typical cases: repeated list rows, charts, canvas, and containers.
- Name test IDs `<feature>-<element>`, in kebab-case, such as `invoice-row`. Do not put database IDs or list indexes in the name.
- Before renaming or removing a `data-testid`, search `src/e2e/tests/` and update the tests that use it.