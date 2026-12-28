# Changelog

## 0.1.2 — 2026-12-28

- Support DSH 0.4.0-rc.1: raise `engines.dsh` from `^0.3.0-rc.4` to `^0.4.0-rc.1`.
- Adapt the live-session revision fallback to DSH 0.4's `Session.seq` (the 0.4 Session type no longer exposes `events`).
- Verified on DSH 0.4.0-rc.1: the panel loaded and rendered the restored cache (278 cached sessions, 6 rescanned out of 281);
  the hourly switch, group summary, and model table also loaded normally.

## 0.1.1 — 2026-12-21

- Persist the per-session token extraction cache to `$DSH_HOME/storages/dsh-model-token-stats/session-cache.v1.json`.
  A DSH restart restores the cache from disk and only re-reads session logs whose persistence revision changed,
  instead of rescanning every session.
- The page footer now shows how many sessions were restored from the disk cache (`缓存恢复`).
- Failed session reads remain uncached and are retried on the next refresh.

## 0.1.0 — 2026-12-21

- Initial release: per-model and per-provider-group token usage, by day or hour; cache hit rate column;
  group summary table; trend chart switchable between model and group; clickable per-period detail.
