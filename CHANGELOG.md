# Changelog

## 0.2.0 — 2026-12-29

- 总量与构成条取代并排卡片，趋势图联动可展开的分组与模型表，支持图例筛选、列排序和时段选择。
- 全历史概览按宽度合并日期，支持放大多日区间、按单日查看小时。移除原先只保留最早 5000 个时段的限制。
- 保留 0.1.3 调用统计口径与 v2 磁盘缓存，不需要因本次版本升级重建缓存。

## 0.1.3 — 2026-12-29

- 调用数分为已上报和未上报；明确返回 0 的调用不再误报。缺失用量不再漏计调用，也不推算 Token。
- 同次修订只保留一条记录；区分真实重试、带 finish 的尝试和分支继承。汇总、模型、分组、时段共用同一口径。
- 升级后首次打开重建 v2 缓存，此后继续增量更新。新增 `npm test` 回归测试。
- 保留原页面布局，公开预览改用匿名示例数据。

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
