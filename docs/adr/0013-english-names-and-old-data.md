# 13. Everything in English, with old data converted at the border

Status: accepted. Supersedes [5](0005-names-in-portuguese.md)
Date: 2026-12-23

## Context

The code, the stored data and the API were in Portuguese ([ADR 5](0005-names-in-portuguese.md)). The project became open source, and that kept most people from contributing. Only renaming the code would leave the stored words behind: every reader would have to know that `otimo` means `perfect`.

There was already practice stored in Portuguese, in browsers, in backup files and in the database.

## Decision

Identifiers, comments, tests, styles, routes, storage keys, fields, events, tables and the API are in English. The Portuguese words live in one place, `src/legacy`, which turns what was stored before into what the app uses now. The rest of the code only knows the current shape.

- **In the browser**, `src/take-old-data.ts` runs before the app loads: it moves the old keys and the old log to the new ones, converting them. An old tab still open can keep writing to the old places; what it leaves there is collected the next time the app opens.
- **On the server**, migration `0004_english.sql` renames tables and columns and converts the events. `progress.data` stays as it is: the app converts the document when it reads it and writes it back in the current words.
- **Backups and saved links** (`#/licao/...`) from before still work.
- **An old tab calling the old API** gets a 426 in the shape it understands. It keeps the practice in the browser and tries again.

The tables in `src/legacy/names.ts` describe data that exists out there: an entry is never edited or removed. The SQL has the same tables written out, because an applied migration cannot change.

### What kept its old name, on purpose

| What | Why |
| --- | --- |
| Cookie `guitar_login` | Changing it logs everybody out |
| Files `0001_inicio.sql`, `0002_deslize.sql`, `0003_gravacoes.sql` | Applied migrations are never edited |
| `noite-feliz.opus` and `sol-nascente.opus`, in `src/data/recordings` | Names of files already on the server |
| Default folder `/gravacoes`, variables `PORTA`, `ORIGENS`, `COTA_MB` and `GRAVACOES`, and the argument `saude` | Servers configured before still use them. The current names win |
| Titles of old lesson steps, inside old log events | They say which step it was at the time |

## Consequences

- The conversion is tested with data written by the old code (`tests/fixtures`) on both sides, and both must give the same result: `tests/old-data.test.ts` and `api/migration_test.go`.
- There is no way back to a version before this one without restoring a backup of the database. An older API refuses to start on it instead of damaging it.
- A new Portuguese word in the code is a mistake, except in `src/i18n/pt` and `src/legacy`.
