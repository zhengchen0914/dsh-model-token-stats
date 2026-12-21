# Changelog

## 0.1.1 — 2026-12-21

- Persist the per-session token extraction cache to `$DSH_HOME/storages/dsh-model-token-stats/session-cache.v1.json`.
  A DSH restart restores the cache from disk and only re-reads session logs whose persistence revision changed,
  instead of rescanning every session.
- The page footer now shows how many sessions were restored from the disk cache (`缓存恢复`).
- Failed session reads remain uncached and are retried on the next refresh.

## 0.1.0 — 2026-12-21

- Initial release: per-model and per-provider-group token usage, by day or hour; cache hit rate column;
  group summary table; trend chart switchable between model and group; clickable per-period detail.
