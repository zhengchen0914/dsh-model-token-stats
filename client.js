/* Token usage stats — Client half. Registers a sidebar panel and its main page. */
window.__ModuleLoader__.load({
  id: 'dsh-model-token-stats',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    const NS = 'tokenUsageStats'
    const PANEL_ID = 'token-usage-stats'
    const zh = {
      panelLabel: 'Token 用量',
      title: 'Token 用量',
      subtitle: '本机会话 · 总览显示完整查询范围，图表筛选同步到分组明细',
      callsLabel: '调用次数', detailLabel: '用量构成', other: '其他', perBar: '天 / 柱', back: '返回完整范围', zoom: '放大时段', hours: '查看当天全部模型（按小时）', clear: '清除筛选',
      refresh: '刷新',
      refreshing: '刷新中…',
      granularity: '统计粒度',
      byDay: '按天',
      byHour: '按小时',
      rangeLabel: '时间范围',
      rangeDay7: '近 7 天',
      rangeDay30: '近 30 天',
      rangeDayAll: '全部',
      rangeHour24: '近 24 小时',
      rangeHour72: '近 72 小时',
      rangeHourAll: '全部（日概览）',
      loading: '正在读取会话日志…',
      loadingHint: '首次打开或缓存失效时需要扫描全部会话；之后重启会复用本地缓存，只读取有变化的会话。',
      errorTitle: '无法读取统计数据',
      retry: '重试',
      empty: '该时间范围内没有 token 用量记录。',
      summary: '汇总',
      totalTokens: '总 Token',
      uncachedInput: '未缓存输入',
      cacheRead: '缓存读',
      cacheWrite: '缓存写',
      output: '输出',
      callsUnit: '次调用',
      cacheHit: '缓存命中率',
      cacheHitHint: '缓存命中率 = 缓存读 ÷ (未缓存输入 + 缓存读 + 缓存写)',
      trend: '用量趋势',
      peak: '峰值',
      models: '模型明细',
      groupSummary: '分组汇总',
      group: '分组',
      groupModelsUnit: '个模型',
      groupHint: '同一分组（provider）内的多个模型合并统计',
      trendBy: '趋势拆分',
      byModel: '按模型',
      byGroup: '按分组',
      allGroups: '全部分组',
      timeDetail: '时段明细',
      model: '模型',
      share: '占比',
      allModels: '全部模型',
      time: '时间',
      metaSessions: '会话',
      metaScanned: '本次扫描',
      metaUpdated: '更新于',
      metaErrors: '读取失败',
      metaRestored: '缓存恢复',
      totalShort: '合计',
      barHint: '选择柱条或图例筛选下表，展开分组查看模型。',
      reported: '已上报', missing: '未上报',
      noTokenCalls: '次调用未上报有效用量，Token 合计仅含已上报部分。',
      incompleteWarning: '有会话读取失败，统计可能不完整；点「刷新」重试。',
      bucketTruncated: '时段过多，趋势图仅显示部分时段；汇总数字仍覆盖完整范围。',
      persistWarning: '缓存写入失败，重启后需要重新扫描。',
      methodology: '口径：总 Token = 未缓存输入 + 缓存读 + 缓存写 + 输出；按本机本地时间分桶；缓存写仅在提供方上报时显示。',
    }

    const en = {
      panelLabel: 'Token usage',
      title: 'Token usage',
      subtitle: 'Local sessions · Overview covers the query range. Chart filters apply to the breakdown.',
      callsLabel: 'Calls', detailLabel: 'Usage breakdown', other: 'Other', perBar: 'days / bar', back: 'Back to full range', zoom: 'Zoom in', hours: 'View hours for all models', clear: 'Clear filters',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      granularity: 'Granularity',
      byDay: 'By day',
      byHour: 'By hour',
      rangeLabel: 'Range',
      rangeDay7: 'Last 7 days',
      rangeDay30: 'Last 30 days',
      rangeDayAll: 'All',
      rangeHour24: 'Last 24 hours',
      rangeHour72: 'Last 72 hours',
      rangeHourAll: 'All (daily overview)',
      loading: 'Reading session logs…',
      loadingHint: 'The first open (or after cache loss) scans every session; later restarts reuse the local cache and only read changed sessions.',
      errorTitle: 'Could not load statistics',
      retry: 'Retry',
      empty: 'No token usage in this time range.',
      summary: 'Summary',
      totalTokens: 'Total tokens',
      uncachedInput: 'Uncached input',
      cacheRead: 'Cache read',
      cacheWrite: 'Cache write',
      output: 'Output',
      callsUnit: 'calls',
      cacheHit: 'Cache hit rate',
      cacheHitHint: 'Cache hit rate = cache read ÷ (uncached input + cache read + cache write)',
      trend: 'Usage trend',
      peak: 'Peak',
      models: 'Models',
      groupSummary: 'Group summary',
      group: 'Group',
      groupModelsUnit: 'models',
      groupHint: 'Models in the same provider group are combined',
      trendBy: 'Trend split',
      byModel: 'By model',
      byGroup: 'By group',
      allGroups: 'All groups',
      timeDetail: 'Time detail',
      model: 'Model',
      share: 'Share',
      allModels: 'All models',
      time: 'Time',
      metaSessions: 'Sessions',
      metaScanned: 'Scanned now',
      metaUpdated: 'Updated',
      metaErrors: 'Read errors',
      metaRestored: 'Restored',
      totalShort: 'Total',
      barHint: 'Select a bar or legend to filter the table. Expand a group to see models.',
      reported: 'Reported', missing: 'Unreported',
      noTokenCalls: 'calls without valid usage. Token totals include reported usage only.',
      incompleteWarning: 'Some sessions could not be read, so totals may be incomplete. Select Refresh to retry.',
      bucketTruncated: 'Too many periods; the chart shows only part of the range while totals still cover all of it.',
      persistWarning: 'Could not write the cache file; the next restart will need to rescan.',
      methodology: 'Total tokens = uncached input + cache read + cache write + output; grouped by this machine’s local time; cache write appears only when a provider reports it.',
    }

    const breakdownCss = `
.tu-breakdown { container: tu-break / inline-size; min-width:0; }
.tu-breakdown .tu-table { font-size:13px; }
.tu-breakdown .tu-table :is(th,td) { padding:10px 8px; vertical-align:top; }
.tu-breakdown .tu-table th { font-size:12px; }
.tu-breakdown .tu-table .tu-name { width:100%; min-width:136px; white-space:normal; text-align:left; overflow-wrap:anywhere; }
.tu-breakdown button { background:none; padding:0; border:0; font:inherit; color:inherit; cursor:pointer; min-height:24px; }
.tu-breakdown button:hover,.tu-breakdown th[aria-sort] { color:var(--dsw-alias-brand-primary); }
.tu-breakdown :is(button,summary):focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.tu-breakdown .tu-open { width:100%; text-align:left; display:flex; align-items:center; gap:8px; font-weight:600; overflow-wrap:anywhere; }
.tu-breakdown .tu-open::before { content:''; flex:none; width:6px; height:6px; margin:0 3px; border:solid currentColor; border-width:0 1.5px 1.5px 0; transform:rotate(-45deg); }
.tu-breakdown .tu-open[aria-expanded=true]::before { transform:rotate(45deg); }
.tu-breakdown .tu-child { background:var(--dsw-alias-bg-layer-2); }
.tu-breakdown .tu-child .tu-name { padding-left:28px; font-weight:400; }
.tu-breakdown .tu-primary { font-weight:600; }
.tu-breakdown .tu-secondary { color:var(--dsw-alias-label-secondary); font-size:12px; font-weight:400; }
.tu-breakdown .tu-more { display:none; }
@container tu-break (max-width: 780px) {
  .tu-breakdown .tu-extra { display:none; }
  .tu-breakdown .tu-more { display:block; margin-top:4px; }
  .tu-breakdown summary { cursor:pointer; }
  .tu-breakdown .tu-table :is(th,td) { padding-inline:4px; }
  .tu-breakdown .tu-table .tu-name { min-width:112px; }
}
`

    function Breakdown({ rows, totals, t, colors, groupColors }) {
      const [open, setOpen] = useState(() => new Set())
      const [sort, setSort] = useState({ key: 'totalTokens', desc: true })
      const groups = new Map()
      const fields = ['calls', 'reportedCalls', 'unreportedCalls', 'inputTokens', 'cacheReadTokens', 'cacheWriteTokens', 'outputTokens', 'totalTokens']
      for (const row of rows) {
        if (!row.calls) continue
        if (!groups.has(row.provider)) groups.set(row.provider, {
          provider: row.provider, name: row.groupName || row.provider, children: [],
          ...Object.fromEntries(fields.map(key => [key, 0])),
        })
        const group = groups.get(row.provider)
        group.children.push(row)
        for (const key of fields) group[key] += row[key] ?? 0
      }
      if (!groups.size) return h('div', { className: 'tu-note', role: 'status' }, t('empty'))
      const metric = row => {
        if (sort.key === 'calls') return row.calls
        if (!row.reportedCalls) return null
        if (sort.key === 'totalTokens') return row.totalTokens
        const input = row.inputTokens + row.cacheReadTokens + row.cacheWriteTokens
        return input ? row.cacheReadTokens / input : null
      }
      function compare(a, b) {
        const x = metric(a), y = metric(b)
        if (x === null || y === null) return Number(x === null) - Number(y === null)
        return (sort.desc ? y - x : x - y) || b.totalTokens - a.totalTokens
      }
      const columns = [['inputTokens','uncachedInput'], ['cacheReadTokens','cacheRead']]
      if (totals.cacheWriteTokens > 0) columns.push(['cacheWriteTokens','cacheWrite'])
      columns.push(['outputTokens','output'], ['share','share'])
      const extra = (row, key) => key !== 'share' ? tokenText(row, key)
        : totals.totalTokens && row.reportedCalls ? (100 * row.totalTokens / totals.totalTokens).toFixed(1) + '%' : '—'
      function header(key, label) {
        const active = sort.key === key
        return h('th', { scope: 'col', title: key === 'cacheHit' ? t('cacheHitHint') : undefined,
          'aria-sort': active ? (sort.desc ? 'descending' : 'ascending') : undefined },
          h('button', { type: 'button', onClick: () => setSort({ key, desc: !active || !sort.desc }) },
            t(label), h('span', { 'aria-hidden': true }, active ? (sort.desc ? ' ↓' : ' ↑') : ' ↕')))
      }
      function renderRow(row, kind) {
        const group = kind === 'group', model = kind === 'model', id = row.provider
        const dot = h('span', { className: 'tu-dot', 'aria-hidden': true, style: { backgroundColor: group ? groupColors.get(id) : colors.get(row.key) } })
        const name = group ? h('button', { type: 'button', className: 'tu-open', 'aria-expanded': open.has(id),
          onClick: () => setOpen(previous => {
            const next = new Set(previous)
            if (next.has(id)) next.delete(id); else next.add(id)
            return next
          }) }, dot, h('span', null, row.name))
          : model ? h('span', null, dot, ' ', row.model) : t('totalShort')
        return h('tr', { key: kind + ':' + (group ? id : row.key), className: model ? 'tu-child' : undefined },
          h('th', { scope: 'row', className: 'tu-name' }, name,
            group && h('div', { className: 'tu-secondary' }, row.name !== id ? id + ' · ' : '', row.children.length, ' ', t('groupModelsUnit')),
            h('details', { className: 'tu-more tu-secondary' }, h('summary', null, t('detailLabel')),
              columns.map(([key,label]) => h('div', { key }, t(label), ' ', extra(row, key))))),
          h('td', { className: 'tu-primary' }, tokenText(row)),
          h('td', { title: callText(row, t, true) }, formatInt(row.calls), row.unreportedCalls > 0 &&
            h('div', { className: 'tu-secondary' }, t('missing'), ' ', formatInt(row.unreportedCalls))),
          h('td', null, hitRateText(row)),
          columns.map(([key]) => h('td', { key, className: 'tu-extra' }, extra(row, key))))
      }
      return h('div', { className: 'tu-breakdown' },
        h('div', { className: 'tu-table-wrap' }, h('table', { className: 'tu-table', 'aria-label': t('groupSummary') },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col', className: 'tu-name' }, t('group'), ' / ', t('model')),
            header('totalTokens','totalTokens'), header('calls','callsLabel'), header('cacheHit','cacheHit'),
            columns.map(([key,label]) => h('th', { key, scope: 'col', className: 'tu-extra' }, t(label))))),
          h('tbody', null, [...groups.values()].sort(compare).flatMap(group => [renderRow(group, 'group'),
            ...(open.has(group.provider) ? group.children.sort(compare).map(row => renderRow(row, 'model')) : [])])),
          h('tfoot', null, renderRow(totals, 'total')))),
        totals.unreportedCalls > 0 && h('div', { className: 'tu-note' }, formatInt(totals.unreportedCalls), ' ', t('noTokenCalls')))
    }

    const css = `
.tu-page { display:flex; width:100%; height:100%; min-width:0; min-height:0; overflow:hidden; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font-size:14px; line-height:1.6; }
.tu-scroll { flex:1; min-width:0; min-height:0; overflow:auto; }
.tu-content { box-sizing:border-box; max-width:1040px; margin:0 auto; padding:28px clamp(20px, 4vw, 48px) 48px; }
.tu-head { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:16px; margin-bottom:20px; }
.tu-head h1 { margin:0; font-size:20px; line-height:28px; font-weight:500; }
.tu-sub { margin:4px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-btn { box-sizing:border-box; height:32px; padding:0 14px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; cursor:pointer; }
.tu-btn:hover:not(:disabled) { background:var(--dsw-alias-bg-layer-2); }
.tu-btn:disabled { opacity:.6; cursor:default; }
.tu-btn:focus-visible, .tu-seg-btn:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.tu-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:12px 24px; margin-bottom:16px; }
.tu-control { display:flex; align-items:center; gap:8px; }
.tu-label { color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-seg { display:inline-flex; gap:2px; padding:2px; border:1px solid var(--dsw-alias-border-l1); border-radius:8px; background:var(--dsw-alias-bg-layer-2); }
.tu-seg-btn { box-sizing:border-box; border:0; border-radius:6px; padding:4px 10px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; line-height:20px; cursor:pointer; white-space:nowrap; }
.tu-seg-btn[aria-pressed='true'] { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); box-shadow:0 0 0 1px var(--dsw-alias-border-l2); font-weight:500; }
.tu-panel { min-width:0; margin-bottom:16px; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); }
.tu-panel h2 { margin:0; font-size:14px; font-weight:600; }
.tu-panel-head { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:8px; margin-bottom:12px; }
.tu-panel-tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
.tu-panel-note { color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-dot { display:inline-block; flex:none; width:8px; height:8px; border-radius:2px; }
.tu-table-wrap { overflow-x:auto; }
.tu-table { width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums; }
.tu-table th, .tu-table td { padding:8px 10px; border-bottom:1px solid var(--dsw-alias-border-l1); text-align:right; white-space:nowrap; }
.tu-table th { color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:500; border-bottom-color:var(--dsw-alias-border-l2); }
.tu-table th:first-child, .tu-table td:first-child { text-align:left; }
.tu-table tbody tr:last-child td { border-bottom:0; }
.tu-table tfoot td { border-top:1px solid var(--dsw-alias-border-l2); border-bottom:0; font-weight:600; }
.tu-details { margin-bottom:16px; padding:12px 16px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); }
.tu-details summary { cursor:pointer; font-size:14px; font-weight:600; }
.tu-details[open] summary { margin-bottom:8px; }
.tu-state { padding:36px 20px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-secondary); text-align:center; }
.tu-state-error { color:var(--dsw-alias-state-error-primary); }
.tu-state-detail { margin:8px 0 14px; color:var(--dsw-alias-label-secondary); font-size:12px; overflow-wrap:anywhere; }
.tu-state-hint { margin-top:4px; font-size:12px; }
.tu-spinner { display:inline-block; width:16px; height:16px; margin-right:8px; border:2px solid var(--dsw-alias-border-l2); border-top-color:var(--dsw-alias-brand-primary); border-radius:50%; vertical-align:middle; animation:tu-spin .8s linear infinite; }
@keyframes tu-spin { to { transform:rotate(360deg); } }
.tu-meta { margin-top:8px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.tu-method { margin-top:4px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.tu-warning { margin-bottom:12px; padding:8px 12px; border:1px solid var(--dsw-alias-state-warn-primary); border-radius:8px; color:var(--dsw-alias-state-warn-primary); font-size:12px; }
.tu-note { margin-top:8px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.tu-scroll {container:tu / inline-size}
.tu-page {font-variant-numeric:tabular-nums}
.tu-content {max-width:1192px;padding-inline:clamp(16px,4cqw,48px)}
.tu-control,.tu-seg {flex-wrap:wrap}
.tu-overview {display:grid;grid-template-columns: minmax(240px,1fr) 2fr;gap:32px;align-items:center;border-block:1px solid var(--dsw-alias-border-l1);padding:24px 0;margin-bottom:24px}
.tu-overview strong {display:block;font-size:36px;letter-spacing:-.03em;line-height:1.4}
.tu-composition {display:flex;gap:2px;height:8px;border-radius:4px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.tu-parts,.tu-keys {display:flex;flex-wrap:wrap;gap:8px 16px;font-size:12px;color:var(--dsw-alias-label-secondary);margin-top:12px}
.tu-parts div {flex:1 1 88px}
.tu-parts b {display:block;color:var(--dsw-alias-label-primary);font-size:14px}
.tu-plot {display:flex;height:164px;align-items:stretch;margin:16px 0 36px;background:repeating-linear-gradient(to top,var(--dsw-alias-border-l1) 0 1px,transparent 1px 25%)}
.tu-plot button {position:relative;display:flex;align-items:flex-end;justify-content:center;background:none;color:inherit;flex:1;min-width:0;border:0;padding:0;font:inherit;cursor:pointer}
.tu-plot button:hover,.tu-plot button[aria-pressed=true],.tu-keys button:hover {background:var(--dsw-alias-bg-layer-2)}
.tu-plot button[aria-pressed=true] {box-shadow:inset 0 -3px var(--dsw-alias-brand-primary)}
.tu-plot:has([aria-pressed=true]) button[aria-pressed=false] .tu-stack {opacity:.45}
.tu-stack {display:flex;flex-direction:column-reverse;width:82%;max-width:64px;overflow:hidden;border-radius:4px 4px 0 0}
.tu-tick {position:absolute;top:calc(100% + 4px);white-space:nowrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.tu-plot button:first-child .tu-tick {left:0}
.tu-plot button:last-child .tu-tick {right:0}
.tu-keys button,.tu-link {cursor:pointer;padding:4px 8px;border:none;border-radius:6px;background:none;color:inherit;font:inherit;overflow-wrap:anywhere;text-align:left}
.tu-keys {gap:4px}
.tu-keys .tu-dot {margin-right:6px}
.tu-keys button[aria-pressed=true],.tu-link {color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.tu-panel h2 {overflow-wrap:anywhere;max-width:100%}
.tu-page button:focus-visible {outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;z-index:1}
.tu-meta,.tu-note,.tu-method,.tu-table th {font-size:12px}
@container tu (max-width:740px){.tu-overview {grid-template-columns:1fr;gap:16px}.tu-panel{padding:12px}.tu-head{padding-top:12px}.tu-content{padding-inline:16px}.tu-seg-btn{padding-inline:8px}}

${breakdownCss}
`

    function formatInt(value) {
      const number = Number(value) || 0
      return number.toLocaleString('en-US')
    }

    function formatCompact(value) {
      const number = Number(value) || 0
      const abs = Math.abs(number)
      if (abs >= 1e9) return (number / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B'
      if (abs >= 1e6) return (number / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'
      if (abs >= 1e3) return (number / 1e3).toFixed(1).replace(/\.?0+$/, '') + 'K'
      return String(Math.round(number))
    }

    function formatClock(time) {
      if (!time) return '—'
      const date = new Date(time)
      const pad = (n) => String(n).padStart(2, '0')
      return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    }

    // Cache hit rate = cache read ÷ (uncached input + cache read + cache write).
    function hitRateText(totals) {
      const promptBase = (totals.inputTokens || 0) + (totals.cacheReadTokens || 0) + (totals.cacheWriteTokens || 0)
      return promptBase > 0 ? ((totals.cacheReadTokens || 0) / promptBase * 100).toFixed(1) + '%' : '—'
    }

    function TokenUsageIcon({ size }) {
      return h('svg', {
        width: size || 18, height: size || 18, viewBox: '0 0 36 36', fill: 'none',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('rect', { x: 7, y: 21, width: 5.5, height: 9, rx: 1.6, fill: '#7db2f2' }),
      h('rect', { x: 15.25, y: 15, width: 5.5, height: 15, rx: 1.6, fill: '#4f83e0' }),
      h('rect', { x: 23.5, y: 8.5, width: 5.5, height: 21.5, rx: 1.6, fill: '#2f5fc4' }),
      h('path', { d: 'M6 32.5h24', stroke: '#4f83e0', strokeWidth: 1.5, strokeLinecap: 'round', opacity: 0.45 }))
    }

    function useStats(bucket, range, refresh, day) {
      const queryKey = `${bucket}:${range}:${day}`
      const [state, setState] = useState({ queryKey, status: 'loading', data: null, error: null })
      useEffect(() => {
        const controller = new AbortController()
        let active = true
        // Same query: keep showing data while refreshing. New query: drop old data
        // immediately so it is never displayed under the new selection.
        setState((previous) => previous.queryKey === queryKey && previous.data
          ? { queryKey, status: 'refreshing', data: previous.data, error: null }
          : { queryKey, status: 'loading', data: null, error: null })
        const query = new URLSearchParams(day ? {day} : {bucket, range, overview:'1'}).toString()
        fetch(`api/token-usage-stats/stats?${query}`, {
          method: 'GET',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
          .then(async (response) => {
            let body = null
            try { body = await response.json() } catch {}
            if (!response.ok || body === null || body.ok !== true) {
              throw new Error(body && body.error ? body.error : `HTTP ${response.status}`)
            }
            return body
          })
          .then((data) => { if (active) setState({ queryKey, status: 'ready', data, error: null }) })
          .catch((error) => {
            if (!active || error.name === 'AbortError') return
            setState((previous) => ({
              queryKey,
              status: 'error',
              data: previous.queryKey === queryKey ? previous.data : null,
              error: String(error && error.message ? error.message : error),
            }))
          })
        return () => { active = false; controller.abort() }
      }, [queryKey, refresh])
      if (state.queryKey !== queryKey) return { status: 'loading', data: null, error: null }
      return state
    }

    function callText(row, t, full = false) {
      const count = `${formatInt(row.calls)} ${t('callsUnit')}`
      if (row.unreportedCalls == null) return count
      const reported = full ? ` · ${t('reported')} ${formatInt(row.reportedCalls)}` : ''
      const missing = full || row.unreportedCalls ? ` · ${t('missing')} ${formatInt(row.unreportedCalls)}` : ''
      return count + reported + missing
    }

    function tokenText(row, field = 'totalTokens') {
      return row.calls && row.reportedCalls === 0 ? '—' : formatInt(row[field])
    }

    function BucketTable({ chart, t, pick }) {
      const rows = chart.filter(c => c.total.calls).map(c=>({...c.b,totals:c.total})).reverse()
      const showWrite = rows.some(b=>b.totals.cacheWriteTokens > 0)
      return h('div', { className: 'tu-table-wrap' },
        h('table', { className: 'tu-table' },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col' }, t('time')),
            h('th', { scope: 'col' }, t('totalTokens')),
            h('th', { scope: 'col' }, t('uncachedInput')),
            h('th', { scope: 'col' }, t('cacheRead')),
            h('th', { scope: 'col', title: t('cacheHitHint') }, t('cacheHit')),
            showWrite ? h('th', { scope: 'col' }, t('cacheWrite')) : null,
            h('th', { scope: 'col' }, t('output')))),
          h('tbody', null, rows.map((b) => h('tr', { key: b.key },
            h('td', null, h('button',{className:'tu-link',onClick:()=>pick(b)},b.fullLabel), b.totals.unreportedCalls > 0 ? ` · ${t('missing')} ${formatInt(b.totals.unreportedCalls)}` : ''),
            h('td', null, tokenText(b.totals)),
            h('td', null, tokenText(b.totals, 'inputTokens')),
            h('td', null, tokenText(b.totals, 'cacheReadTokens')),
            h('td', null, hitRateText(b.totals)),
            showWrite ? h('td', null, tokenText(b.totals, 'cacheWriteTokens')) : null,
            h('td', null, tokenText(b.totals, 'outputTokens')))))))
    }

    const metrics = ['inputTokens','outputTokens','cacheReadTokens','cacheWriteTokens','reasoningTokens','totalTokens','calls','reportedCalls','unreportedCalls']
    function sumRows(rows) {
      const sum = Object.fromEntries(metrics.map(k => [k, 0]))
      for (const row of rows) for (const field of metrics) sum[field] += row[field] ?? 0
      return sum
    }

    // Calendar arithmetic uses host-supplied date labels, independent of the browser zone.
    const ordinal = key => Date.parse(key + 'T00:00:00Z') / 86400000
    const isoDay = n => new Date(n * 86400000).toISOString().slice(0, 10)
    function periods(data, width, zoom) {
      if (data.range !== 'all' || data.bucket !== 'day' || !data.buckets.length) return data.buckets
      const days = data.buckets
      const first = ordinal(zoom?.first ?? days[0].key)
      const end = ordinal(zoom?.end ?? days.at(-1).key)
      const capacity = Math.max(8, Math.min(60, Math.floor(width / 18)))
      const stride = Math.ceil((end - first + 1) / capacity)
      const result = []
      let i = 0
      while (i < days.length && ordinal(days[i].key) < first) i++
      for (let n = first; n <= end; n += stride) {
        const stop = Math.min(n + stride - 1, end)
        const startIndex = i
        while (i < days.length && ordinal(days[i].key) <= stop) i++
        const slice = days.slice(startIndex, i)
        const a = isoDay(n), b = isoDay(stop)
        const rows = new Map()
        for (const d of slice) for (const [k, row] of Object.entries(d.models)) {
          if (!rows.has(k)) rows.set(k, [])
          rows.get(k).push(row)
        }
        result.push({ key: a === b ? a : `${a}/${b}`, first: a, end: b, stride,
          fullLabel: a === b ? a : `${a} – ${b}`, label: a.slice(5),
          totals: sumRows(slice.map(d => d.totals)),
          models: Object.fromEntries([...rows].map(([k, list]) => [k, sumRows(list)])) })
      }
      return result
    }

    function seriesColor(key) {
      let hash = 0
      for (const c of key) hash = (Math.imul(31, hash) + c.codePointAt(0)) >>> 0
      return `hsl(${Math.round(hash * 137.508) % 360} 56% 49%)`
    }

    function Overview({ totals, t }) {
      const parts = [['inputTokens','uncachedInput','var(--dsw-alias-brand-primary)'],
        ['cacheReadTokens','cacheRead','var(--dsw-alias-state-success-primary)'],
        ['cacheWriteTokens','cacheWrite','var(--dsw-alias-state-warn-primary)'],
        ['outputTokens','output','var(--dsw-alias-label-secondary)']]
        .filter(([key]) => key !== 'cacheWriteTokens' || totals[key])
      return h('section', {className:'tu-overview', 'aria-label':t('summary')},
        h('div', null, t('totalTokens'), h('strong', {title:tokenText(totals)}, totals.reportedCalls ? formatCompact(totals.totalTokens) : '—'),
          h('div',{className:'tu-label'},callText(totals,t,true))),
        h('div', null,
          h('div',{className:'tu-panel-head'},h('b',null,t('detailLabel')),h('span',{title:t('cacheHitHint')},`${t('cacheHit')} ${hitRateText(totals)}`)),
          h('div',{className:'tu-composition','aria-hidden':true},parts.map(([key,,color])=>h('span',{key,style:{flex:totals[key],background:color}}))),
          h('div',{className:'tu-parts'},parts.map(([key,label,color])=>h('div',{key},
            h('span',{className:'tu-dot',style:{background:color}}),' ',t(label),h('b',null,tokenText(totals,key)))))))
    }

    function DataView({data,t,dimension,setDimension,openDay}) {
      const [key, select] = useState(null)
      const [filter, focus] = useState(null)
      const [zoom, setZoom] = useState(null)
      const [width, resize] = useState(800)
      const ref = React.useRef(null)
      useEffect(() => {
        const observer = new ResizeObserver(([entry]) => resize(Math.round(entry.contentRect.width)))
        observer.observe(ref.current)
        return () => observer.disconnect()
      }, [])
      const bars = useMemo(() => periods(data,width,zoom),[data,width,zoom])
      const selected = bars.find(b=>b.key===key)
      const byGroup = dimension === 'group'
      const models = data.models.map(m=>({...m,groupName:data.providerNames[m.provider] || m.provider}))
      const colors = new Map(models.map(m=>[m.key,seriesColor(m.key)]))
      const groupColors = new Map(data.groups.map(g=>[g.provider,seriesColor(g.provider)]))
      const items = (byGroup ? data.groups : models).filter(m=>m.calls>0)
      const series = items.slice(0,5).map(m=>({id:m.key,label:byGroup?m.name:`${m.model} · ${m.provider}`,color:(byGroup?groupColors:colors).get(m.key)}))
      const top = new Set(series.map(s=>s.id))
      if (items.length>5) series.push({id:null,label:t('other'),color:'var(--dsw-alias-state-idle-primary)'})
      const active = series.find(s=>s.id===filter?.id)
      const category = m => { const k = byGroup ? m.provider : m.key; return top.has(k)?k:null }
      const visible = models.filter(m=>!active || category(m)===active.id)
      const rowsFor = b => b ? visible.filter(m=>b.models[m.key]).map(m=>({...m,...b.models[m.key]})) : visible
      const rows = selected || !zoom ? rowsFor(selected) : visible.map(m=>({ ...m,
        ...sumRows(bars.map(b=>b.models[m.key]).filter(Boolean)) })).filter(m=>m.calls)
      const totals = sumRows(rows)
      const chart = bars.map(b=>{
        const values = new Map()
        const list = rowsFor(b)
        for(const m of list) values.set(category(m),(values.get(category(m))||0)+m.totalTokens)
        return {b,values,total:sumRows(list)}
      })
      const peak = Math.max(0,...chart.map(c=>c.total.totalTokens))
      const spacing = Math.max(1,Math.ceil(bars.length * (data.bucket==='hour' && bars.length>24 ? 108 : 64)/Math.max(1,width)))
      const span = bars[0]?.stride || 1
      const label = data.bucket==='hour'?t('byHour'):span===1?t('byDay'):`${span} ${t('perBar')}`
      const windowLabel = bars.length ? [...new Set([bars[0].first ?? bars[0].fullLabel,bars.at(-1).end ?? bars.at(-1).fullLabel])].join(' – ') : ''
      const warnings = [data.meta.errors && 'incompleteWarning',data.meta.persistError && 'persistWarning',data.meta.bucketTruncated && 'bucketTruncated'].filter(Boolean)
      const pick = b => select(key===b.key?null:b.key)
      const reset = () => { select(null); focus(null) }
      const drill = () => {
        if (selected.first && selected.first!==selected.end) {setZoom(selected);select(null)}
        else openDay(selected.fullLabel)
      }
      return h(React.Fragment,null,
        warnings.map(w=>h('div',{key:w,className:'tu-warning',role:'status'},t(w))),
        h(Overview,{totals:data.totals,t}),
        h('section',{className:'tu-panel',ref},
          h('div',{className:'tu-panel-head'},h('h2',null,t('trend')),
            h('div',{className:'tu-seg',role:'group','aria-label':t('trendBy')},['group','model'].map(d=>h('button',{type:'button',key:d,className:'tu-seg-btn','aria-pressed':dimension===d,onClick:()=>{setDimension(d);focus(null)}},t(d==='model'?'byModel':'byGroup'))))),
          h('div',{className:'tu-panel-head tu-label'},h('span',null,`${label} · ${windowLabel}`),
            zoom && h('button',{className:'tu-link',onClick:()=>{setZoom(null);select(null)}},t('back')),
            h('span',null,`${t('peak')} ${chart.some(c=>c.total.reportedCalls)?formatCompact(peak):'—'}`)),
          h('div',{className:'tu-plot'},chart.map(({b,values,total},i)=>{
            const hint=[b.fullLabel,`${t('totalTokens')} ${tokenText(total)}`,callText(total,t),...series.filter(s=>values.get(s.id)).map(s=>`${s.label}: ${formatInt(values.get(s.id))}`)].join('\n')
            const show=i===bars.length-1 || (i%spacing===0 && bars.length-1-i>=spacing)
            return h('button',{key:b.start??b.key,type:'button',title:hint,'aria-label':hint,'aria-pressed':selected===b,onClick:()=>pick(b)},
              h('span',{className:'tu-stack',style:{height:`${total.totalTokens/(peak||1)*100}%`}},series.map(s=>values.get(s.id)>0?h('span',{key:JSON.stringify(s.id),style:{flex:values.get(s.id),background:s.color}}):null)),
              show && h('span',{className:'tu-tick'},data.bucket==='hour' && bars.length>24?b.fullLabel.slice(5):i===bars.length-1 && b.end ? b.end.slice(5) : b.label))
          })),
          h('div',{className:'tu-keys'},series.map(s=>h('button',{key:JSON.stringify(s.id),'aria-pressed':s===active,onClick:()=>focus(active===s?null:s)},h('span',{className:'tu-dot',style:{background:s.color}}),s.label))),
          h('div',{className:'tu-note'},t('barHint'))),
        h('section',{className:'tu-panel'},
          h('div',{className:'tu-panel-head'},h('h2',{'aria-live':'polite'},[t('groupSummary'),selected?.fullLabel||windowLabel,active?.label].filter(Boolean).join(' · ')),
            h('div',{className:'tu-panel-tools'},selected && data.bucket==='day' && h('button',{className:'tu-btn',onClick:drill},t(selected.first && selected.first!==selected.end?'zoom':'hours')),
              (active||selected)&&h('button',{className:'tu-link',onClick:reset},t('clear')))),
          h(Breakdown,{rows,totals,t,colors,groupColors})),
        h('details',{className:'tu-details'},h('summary',null,`${t('timeDetail')} · ${label} · ${windowLabel} · ${active?.label || t('allGroups')}`),h(BucketTable,{chart,t,pick})),
        h('div',{className:'tu-meta'},`${t('metaSessions')} ${data.meta.sessions} · ${t('metaScanned')} ${data.meta.scanned} · ${t('metaRestored')} ${data.meta.restored} · ${t('metaUpdated')} ${formatClock(data.meta.syncedAt)}`),
        h('div',{className:'tu-method'},t('methodology')))
    }

    function TokenUsagePage(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const [bucket, setBucket] = useState('day')
      const [range, setRange] = useState('7d')
      const [refresh, setRefresh] = useState(0)
      const [day, openDay] = useState('')
      const [dimension, setDimension] = useState('group')
      const state = useStats(bucket, range, refresh, day)

      const changeBucket = (next) => {
        openDay('')
        if (next === bucket) return
        setBucket(next)
        setRange(next === 'day' ? '7d' : '24h')
      }
      const ranges = bucket === 'day'
        ? [['7d', t('rangeDay7')], ['30d', t('rangeDay30')], ['all', t('rangeDayAll')]]
        : [['24h', t('rangeHour24')], ['72h', t('rangeHour72')], ['all', t('rangeHourAll')]]
      const busy = state.status === 'loading' || state.status === 'refreshing'

      let body
      if (state.status === 'loading') {
        body = h('div', { className: 'tu-state', role: 'status' },
          h('span', { className: 'tu-spinner', 'aria-hidden': true }),
          h('span', null, t('loading')),
          h('div', { className: 'tu-state-hint' }, t('loadingHint')))
      } else if (state.status === 'error') {
        body = h('div', { className: 'tu-state tu-state-error', role: 'alert' },
          h('div', null, t('errorTitle')),
          h('div', { className: 'tu-state-detail' }, state.error),
          h('button', { type: 'button', className: 'tu-btn', onClick: () => setRefresh((n) => n + 1) }, t('retry')))
      } else if (!state.data || state.data.totals.calls === 0) {
        body = h('div', { className: 'tu-state', role: 'status' }, t(state.data?.meta.errors ? 'incompleteWarning' : 'empty'))
      } else {
        body = h(DataView, { data: state.data, t, dimension, setDimension, openDay })
      }

      return h('div', { className: 'tu-page' },
        h('style', null, css),
        h('div', { className: 'tu-scroll' },
          h('div', { className: 'tu-content', 'aria-busy': busy ? 'true' : 'false' },
            h('header', { className: 'tu-head' },
              h('div', null,
                h('h1', null, t('title')),
                h('p', { className: 'tu-sub' }, t('subtitle'))),
              h('button', { type: 'button', className: 'tu-btn', onClick: () => setRefresh((n) => n + 1), disabled: busy },
                state.status === 'refreshing' ? t('refreshing') : t('refresh'))),
            day ? h('div',{className:'tu-toolbar'},h('button',{className:'tu-btn',onClick:()=>openDay('')},t('back')),day,' · ',t('byHour')) : h('div', { className: 'tu-toolbar' },
              h('div', { className: 'tu-control' },
                h('span', { className: 'tu-label' }, t('granularity')),
                h('div', { className: 'tu-seg', role: 'group', 'aria-label': t('granularity') },
                  [['day', t('byDay')], ['hour', t('byHour')]].map(([value, label]) =>
                    h('button', { key: value, type: 'button', className: 'tu-seg-btn', 'aria-pressed': bucket === value ? 'true' : 'false', onClick: () => changeBucket(value) }, label)))),
              h('div', { className: 'tu-control' },
                h('span', { className: 'tu-label' }, t('rangeLabel')),
                h('div', { className: 'tu-seg', role: 'group', 'aria-label': t('rangeLabel') },
                  ranges.map(([value, label]) =>
                    h('button', { key: value, type: 'button', className: 'tu-seg-btn', 'aria-pressed': range === value ? 'true' : 'false', onClick: () => setRange(value) }, label))))),
            body)))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'token-usage-stats: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => t('panelLabel'),
        }, TokenUsageIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, TokenUsagePage))
      },
    }
  },
})
