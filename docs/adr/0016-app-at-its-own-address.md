# 16. The app has its own address, and the landing page takes the main one

Status: accepted
Date: 2026-12-23

## Context

The landing page should be what people find at `riffada.cabraljv.dev`, but the app was there, and the browser keeps practice data, the login and links per address.

`app.riffada.cabraljv.dev` would be the obvious name, but the free certificate of Cloudflare covers a single level (`*.cabraljv.dev`): the browser refuses the connection.

## Decision

- **The app moves to `app-riffada.cabraljv.dev`.** The same build serves both addresses; nginx picks which page opens at `/`.
- **The practice comes along by itself.** On its first run at the new address, the app opens `handover.html` from the old one in a hidden frame, as it had already done from `guitar.cabraljv.dev`. It asks the most recent address first, and only goes to the first one if nobody had collected from there yet: that copy is old, and would bring back what was deleted.
- **The login comes along with a pass** that works once, for a minute (`api/pass.go`). A cookie for the whole `cabraljv.dev` would also be sent to every other app under it.
- **Links keep working.** The landing page sends `#/...` and installed icons on to the app.

The addresses are in `src/addresses.ts`. nginx and `handover.js` repeat them, and `tests/old-address.test.ts` checks that they match.

## Consequences

- Nothing is deleted at the old address, so the move can be repeated if something goes wrong.
- `handover.js` reads the old, Portuguese names, because the version in English was never published at an old address. If the app moves again, it has to read the current ones.
- A tab with the old app that stays open keeps its practice to itself after the new address has collected. Reloading it shows the landing page.
- Moving again means adding the address to the list, not replacing it.
