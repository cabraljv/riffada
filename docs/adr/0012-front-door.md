# 12. The app opens at a front door, and guests always get in

Status: accepted
Date: 2026-12-23

## Context

Accounts existed, but hidden in the Vest: almost nobody would find out that their practice could leave the browser. The app needs login and sign-up in plain sight, without losing decision 1 (working without a server).

## Decision

Before anything else comes a screen with three ways in: create an account, log in, or continue as a guest. The account only asks for a user name and a password. Whoever already practiced here without an account sees the screen once, with their practice intact.

- Being a guest is a choice of this browser (`riffada-guest`), outside `Save`: it does not go to the account.
- `useDoor` tells whether the person got in, separately from being logged in. A session that expires in the middle of a song takes nobody off the screen: the door only comes back the next time the app opens.
- Logging out closes the door right away. Deleting the account does not: the practice stays here and the person becomes a guest.
- Without a server, the screen says so and lets the guest in.

## Consequences

- A guest's practice goes along when they create an account or log in to one.
- Without e-mail there is no way to recover a password. Whoever forgets it loses the account; what is in the browser stays there.
- A test that opens the whole `App` has to get past the door (`useDoor.setState({ passed: true })`).
