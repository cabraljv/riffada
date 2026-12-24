# 7. oxlint instead of ESLint

Status: accepted
Date: 2026-12-23

## Context

The project uses TypeScript 7. `typescript-eslint` 8.77 requires TypeScript below 6.1, so ESLint could not read the code without a second compiler installed.

## Decision

oxlint, with the correctness rules, the React hooks rules, the import cycle rule and the one that forbids `any`.

The rules `react/refs`, `set-state-in-effect`, `immutability`, `purity`, `use-memo` and `preserve-manual-memoization` are off. They exist for the React Compiler, which we do not use, and they complain about patterns that are deliberate here, like keeping the latest function in a ref.

## Consequences

- It runs in less than a second and is part of `npm run check` and CI.
- There is no rule that depends on types. `tsc` in strict mode covers a good part of that.
- If the React Compiler is adopted, those rules come back first.
