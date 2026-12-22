# MCU Archive maintenance

## Current catalog

As updated on 21 December 2026, `mcuarchive/checklist.json` contains 141 released titles across MCU Phases 1–6, The Defenders Saga, Marvel Television, and legacy/multiverse universes (Fox X-Men & Deadpool, X-Men: The Animated Series, Spider-Man Legacy & Sony-Verse, Fantastic Four Legacy, and Blade & Early Marvel). Only already-released titles are included.

Cards are grouped into Phase 1–6 and dedicated franchise/television sections while preserving release order within each section. Series expand into episode checkboxes; a season is complete only when every episode is watched. The hero selects the next unwatched available title after the most recently watched entry in section order (ignoring earlier skipped titles), or the first featured poster when offline.

Filter selections (universe, series/arc, unwatched-only, show-hidden), hidden title IDs, and light/dark theme preference persist locally in `localStorage`.

The recovered baseline contains 61 entries, 24 true. It is not current production progress. Keep stable title and episode IDs: changing an ID disconnects that entry from existing progress. Preserve the baseline for entries that have never been individually saved. A legacy completed season is inherited by its episodes until each episode is overridden.

## Checklist API

Endpoint: `/.netlify/functions/mcu-checklist`. Anonymous shared editing is intentional; there are no user accounts or separate personal checklists.

- `GET`: returns catalog metadata plus saved title and episode states.
- `PUT`: accepts exactly `{ "id": "p2-05", "done": true }` and returns `{ "ok": true, "item": { "id": "p2-05", "done": true } }`.
- `OPTIONS`: returns 204 and allowed methods.

Only existing IDs and real booleans are accepted. For a series, use an episode ID such as `p4-02-e01`; direct season writes return `USE_EPISODE_CHECKLIST`. `upcoming` entries and entries whose `releaseDate` is after today's Asia/Manila calendar date return `NOT_RELEASED`. An explicit `upcoming` flag remains blocking until removed, even after its date passes.

| HTTP | Error |
|---|---|
| 400 | `INVALID_REQUEST`, `USE_EPISODE_CHECKLIST`, `NOT_RELEASED` |
| 404 | `ITEM_NOT_FOUND` |
| 405 | `METHOD_NOT_ALLOWED` |
| 429 | `RATE_LIMITED` |
| 502 | `STORAGE_READ_FAILED` or `STORAGE_WRITE_FAILED` |

Errors use `{ "ok": false, "error": "..." }`. The per-IP, per-method in-memory limit is 60 GETs or 30 PUTs per minute per warm handler instance; it is not a distributed limit. Frontend saves are optimistic and revert on failure. Failed loading falls back to the static catalog with disabled checkboxes and unavailable progress.

## Editing and ratings

Edit `mcuarchive/checklist.json` for metadata, stable IDs, phase, universe, category, display dates, posters and episodes. New IDs default to unchecked unless explicitly represented in the baseline. The historical research record is [catalog sources](mcu-catalog-sources.md); per-entry fields retain provenance even where card source links are omitted.

Card rating badges display Rotten Tomatoes Tomatometer (critics), Popcornmeter (All Audience), and IMDb scores in clickable `{logo}: {stat}` pills that open the source page in a new tab. Missing data shows `N/A`. These are catalog snapshots, not visitor votes or live totals.

Normal builds do not contact external providers. Keep the TVmaze/CC BY-SA footer attribution when using episode data. `.migration/checklist-backup.json`, when present, is an ignored historical JSONStorage recovery copy; production no longer reads JSONStorage.
