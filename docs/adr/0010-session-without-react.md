# 10. Playing is a session without React

Status: accepted
Date: 2026-12-23

## Context

`ui/usePlayer.ts` opened the microphone, created the judge and the band, logged, counted frames and also took care of the keyboard, full screen and camera, with state spread over fifteen `useState` and `useRef`. Proving that a run ended with the right score took happy-dom and replacing `engine` with `vi.mock`, so almost none of it was tested.

## Decision

`Session`, in `src/play`, is a class that goes from the start to the result. It receives everything it uses from the world through the constructor (`World`): the sound, which is also the clock, the input, the log, the computer time and the notices. `Transport` receives the sound the same way.

- What changes once in a while is in the `Board`, an immutable object that the screen reads with `useSyncExternalStore`.
- What changes on every frame goes out through `Signal`, without rendering.
- The screen is the one counting frames, by calling `frame()`. Judging does not depend on that.
- `usePlayer` keeps the settings and connects both ends. The space bar is `usePlayKey`, and what the camera shows is `useGuitarView`.

`src/play` sits above `log`, because it logs, and below `ui`. It does not fit in `audio`, which knows nothing about the log.

## Consequences

- `tests/session.test.ts` plays a whole song in Node, with guitar sound, in less than a second.
- `usePlayer` no longer calls `mic.listen`: the exception in [ADR 8](0008-one-path-to-the-microphone.md) is down to `useMonitor`.
- Anything new the session needs from the browser goes into `World`. `tests/architecture.test.ts` fails if `play` uses React, the browser or `Date.now`.
- When the input does not open, the session stops and says why (`Board.error`). It never goes on without judging on its own: the screen offers the ways out.
- Several changes in a row become a single render.
