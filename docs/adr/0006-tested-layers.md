# 6. Layers enforced by a test

Status: accepted
Date: 2026-12-23

## Context

The folders already suggested layers, but nothing stopped a music rule from importing the state of the app, and in a few places that was already happening.

## Decision

`tests/architecture.test.ts` reads the imports and says who may import whom. Type-only imports count too. The exceptions that already existed went to the `DEBT` list, compared for equality: adding one fails, and fixing one forces you to delete the line.

We prefer a test to a dependency graph tool because it is a few lines, runs with everything else, and the message is ours.

## Consequences

- The debt is visible and only shrinks. It has been empty since phase 2 of the [plan](../refactoring-plan.md).
- A new folder in `src` has to be declared.
