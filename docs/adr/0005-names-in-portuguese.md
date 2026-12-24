# 5. Names in Portuguese, and old keys frozen

Status: superseded by [13](0013-english-names-and-old-data.md)
Date: 2026-12-23

## Context

The app was born in Portuguese, for people who speak Portuguese, and most of the code was already written that way. An older part used English (`strum`, `fret`, `finishLesson`). The app had also changed its name.

## Decision

New names were in Portuguese, except for React's `use` and `on`. What was in English only changed when the file was touched for another reason.

The browser keys kept the first name of the app and did not change. The same held for routes, fields of `Save` and fields of events.

## Consequences

- The two languages lived side by side, and only Portuguese speakers could contribute. That is why the decision changed.
