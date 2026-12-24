# 4. The practice log only grows

Status: accepted, recorded afterwards. The conversion to version 2 is the one exception: see [13](0013-english-names-and-old-data.md)
Date: 2026-12-23

## Context

The app finds weak spots from every note played. The history is worth more as time passes, and the questions we will ask it later are not known yet.

## Decision

Each note, attempt and answer becomes an event in IndexedDB, with its own `eid` and the version of the format. An event is never rewritten. A summary by skill is added up alongside, so the screen does not have to read everything.

Single notes may be deleted after 400 days; the summary stays.

## Consequences

- Sending again to the server does not duplicate anything.
- The format exists in TypeScript and in Go. `api/testdata` keeps both equal.
- Changing a field means raising `EVENT_VERSION` and reading both shapes.
