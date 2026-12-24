# Architecture decisions

One file for each decision that someone could undo without knowing the reason. A decision that changed is not deleted: mark it as superseded and point to the new one.

| No. | Decision | Status |
| --- | --- | --- |
| [1](0001-works-without-a-server.md) | The app works without a server | Accepted, recorded afterwards |
| [2](0002-audio-clock.md) | The audio clock is the truth about time | Accepted, recorded afterwards |
| [3](0003-our-own-ear.md) | Judging uses the expected note and is tested with synthetic sound | Accepted, recorded afterwards |
| [4](0004-append-only-log.md) | The practice log only grows | Accepted, recorded afterwards |
| [5](0005-names-in-portuguese.md) | Names in Portuguese, and old keys frozen | Superseded by 13 |
| [6](0006-tested-layers.md) | Layers enforced by a test | Accepted |
| [7](0007-oxlint.md) | oxlint instead of ESLint | Accepted |
| [8](0008-one-path-to-the-microphone.md) | A single path to the microphone | Accepted |
| [9](0009-rules-outside-the-store.md) | Progress rules outside the store, and types at the bottom | Accepted |
| [10](0010-session-without-react.md) | Playing is a session without React | Accepted |
| [11](0011-recordings-on-the-server.md) | Recordings on the server, links in the repository | Accepted |
| [12](0012-front-door.md) | The app opens at a front door, and guests always get in | Accepted |
| [13](0013-english-names-and-old-data.md) | Everything in English, with old data converted at the border | Accepted |
| [14](0014-texts-in-language-files.md) | Texts live in typed language files, not in the code | Accepted |
| [15](0015-agpl-license.md) | The license is the AGPL-3.0 | Accepted |
| [16](0016-app-at-its-own-address.md) | The app has its own address, and the landing page takes the main one | Accepted |

"Recorded afterwards" means the decision was already in the code and was written down on 23 December 2026, from the code and its comments. If the original reason was another one, fix it.

## Template

```markdown
# N. The decision, in one sentence

Status: proposed | accepted | superseded by N
Date: YYYY-MM-DD

## Context
The problem and what limited the choice.

## Decision
What we do.

## Consequences
What got better, what got worse and what is now required.
```
