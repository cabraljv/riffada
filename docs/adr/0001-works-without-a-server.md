# 1. The app works without a server

Status: accepted, recorded afterwards
Date: 2026-12-23

## Context

You can learn guitar without creating an account, and the app also runs as a plain static site. People with an account practice on more than one device, sometimes offline.

## Decision

The browser is the source of the practice data. The account is an optional copy: the app does a three-way merge (last common copy, the one here, the one on the server) and the server only accepts a write from whoever read its latest version.

## Consequences

- Nothing on screen waits for the network.
- Every new field of `Save` needs a rule in `account/merge.ts`. What belongs to the device (input, sound in the headphones, how to be judged) stays out of the account.
- Clearing the browser data without an account erases the practice. The backup file covers that.
