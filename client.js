/* Token usage stats — Client half. Registers a sidebar panel and its main page. */
window.__ModuleLoader__.load({
  id: 'dsh-model-token-stats',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    const NS = 'tokenUsageStats'
    const PANEL_ID = 'token-usage-stats'
    const PALETTE = ['#4f83e0', '#2fa37c', '#d79a2e', '#8d6be8', '#d96b6b', '#3a9fb5', '#cc6ea3', '#7a9a3a', '#d67834', '#6576dd', '#2a9d8f', '#a855c7', '#b5952f']

    const zh = {
      panelLabel: 'Token 用量',
      title: 'Token 用量',
      subtitle: '按模型统计本机会话日志中的 token 消耗',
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
      rangeHourAll: '全部',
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
      barHint: '点击柱条，查看该时段各模型明细',
      noTokenCalls: '次调用未上报 token 用量',
      incompleteWarning: '有会话读取失败，统计可能不完整；点「刷新」重试。',
      bucketTruncated: '时段过多，趋势图仅显示部分时段；汇总数字仍覆盖完整范围。',
      persistWarning: '缓存写入失败，重启后需要重新扫描。',
      methodology: '口径：总 Token = 未缓存输入 + 缓存读 + 缓存写 + 输出；按本机本地时间分桶；缓存写仅在提供方上报时显示。',
    }

    const en = {
      panelLabel: 'Token usage',
      title: 'Token usage',
      subtitle: 'Token consumption by model from local session logs',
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
      rangeHourAll: 'All',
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
      barHint: 'Select a bar to see that period by model',
      noTokenCalls: 'calls reported no token usage',
      incompleteWarning: 'Some sessions could not be read, so totals may be incomplete. Select Refresh to retry.',
      bucketTruncated: 'Too many periods; the chart shows only part of the range while totals still cover all of it.',
      persistWarning: 'Could not write the cache file; the next restart will need to rescan.',
      methodology: 'Total tokens = uncached input + cache read + cache write + output; grouped by this machine’s local time; cache write appears only when a provider reports it.',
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
.tu-cards { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:12px; margin-bottom:16px; }
.tu-card { min-width:0; padding:14px 16px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); }
.tu-card-label { color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-card-value { margin-top:4px; font-size:22px; font-weight:600; line-height:1.3; font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
.tu-card-sub { margin-top:2px; color:var(--dsw-alias-label-secondary); font-size:11px; }
.tu-panel { min-width:0; margin-bottom:16px; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:12px; background:var(--dsw-alias-bg-layer-1); }
.tu-panel h2 { margin:0; font-size:14px; font-weight:600; }
.tu-panel-head { display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:8px; margin-bottom:12px; }
.tu-panel-tools { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; }
.tu-panel-note { color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-chart-wrap { overflow-x:auto; padding-bottom:4px; }
.tu-chart { display:flex; align-items:stretch; gap:3px; box-sizing:border-box; height:216px; padding-top:8px; }
.tu-bar-col { display:flex; flex:1 1 0; flex-direction:column; min-width:12px; padding:0; border:0; border-radius:4px; background:transparent; color:inherit; font:inherit; cursor:pointer; }
.tu-bar-col:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
.tu-bar-col[aria-pressed='true'] .tu-bar-stack { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:1px; }
.tu-bar-area { display:flex; flex:1; align-items:flex-end; height:180px; }
.tu-bar-stack { display:flex; flex-direction:column-reverse; width:100%; min-height:0; overflow:hidden; border-radius:3px 3px 0 0; }
.tu-bar-seg { flex-basis:0; min-height:0; }
.tu-bar-label { height:20px; overflow:visible; color:var(--dsw-alias-label-secondary); font-size:10px; line-height:20px; text-align:center; white-space:nowrap; pointer-events:none; }
.tu-legend { display:flex; flex-wrap:wrap; gap:4px 16px; margin-top:8px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-legend-item { display:inline-flex; align-items:center; gap:6px; }
.tu-dot { display:inline-block; flex:none; width:8px; height:8px; border-radius:2px; }
.tu-table-wrap { overflow-x:auto; }
.tu-table { width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums; }
.tu-table th, .tu-table td { padding:8px 10px; border-bottom:1px solid var(--dsw-alias-border-l1); text-align:right; white-space:nowrap; }
.tu-table th { color:var(--dsw-alias-label-secondary); font-size:11px; font-weight:500; border-bottom-color:var(--dsw-alias-border-l2); }
.tu-table th:first-child, .tu-table td:first-child { text-align:left; }
.tu-table tbody tr:last-child td { border-bottom:0; }
.tu-table tfoot td { border-top:1px solid var(--dsw-alias-border-l2); border-bottom:0; font-weight:600; }
.tu-model-name { display:flex; align-items:center; gap:6px; font-weight:500; }
.tu-model-provider { margin-left:14px; color:var(--dsw-alias-label-secondary); font-size:11px; }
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
.tu-chart-hint { margin-top:10px; color:var(--dsw-alias-label-secondary); font-size:12px; }
.tu-bucket-detail { margin-top:12px; padding-top:12px; border-top:1px solid var(--dsw-alias-border-l1); }
.tu-bucket-detail-title { margin-bottom:4px; font-size:12px; font-weight:600; }
@media (max-width: 640px) { .tu-content { padding-top:20px; } .tu-card-value { font-size:20px; } }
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

    function useStats(bucket, range, refresh) {
      const queryKey = `${bucket}:${range}`
      const [state, setState] = useState({ queryKey, status: 'loading', data: null, error: null })
      useEffect(() => {
        const controller = new AbortController()
        let active = true
        // Same query: keep showing data while refreshing. New query: drop old data
        // immediately so it is never displayed under the new selection.
        setState((previous) => previous.queryKey === queryKey && previous.data
          ? { queryKey, status: 'refreshing', data: previous.data, error: null }
          : { queryKey, status: 'loading', data: null, error: null })
        const query = new URLSearchParams({ bucket, range }).toString()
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

    function StatCard({ label, value, sub, title }) {
      return h('div', { className: 'tu-card' },
        h('div', { className: 'tu-card-label' }, label),
        h('div', { className: 'tu-card-value', title: title || formatInt(value) }, formatCompact(value)),
        sub ? h('div', { className: 'tu-card-sub' }, sub) : null)
    }

    function TrendChart({ data, t, colors, groupColors, dimension }) {
      const buckets = data.buckets || []
      const isGroup = dimension === 'group'
      const bucketField = isGroup ? 'groups' : 'models'
      const series = isGroup
        ? (data.groups || []).filter((g) => g.totalTokens > 0).map((g) => ({
          key: g.key,
          label: g.name,
          note: `${g.modelCount} ${t('groupModelsUnit')}`,
          color: groupColors.get(g.key),
        }))
        : (data.models || []).filter((m) => m.totalTokens > 0).map((m) => ({
          key: m.key,
          label: m.model,
          note: m.provider,
          color: colors.get(m.key),
        }))
      const max = Math.max(1, ...buckets.map((b) => b.totals.totalTokens))
      const scrollRef = React.useRef(null)
      const [selectedKey, setSelectedKey] = useState(null)
      const perBar = buckets.length > 400 ? 8 : buckets.length > 60 ? 12 : 18
      // Label about every 60px regardless of how many buckets the series has.
      const step = Math.max(1, Math.min(Math.ceil(buckets.length / 12), Math.ceil(60 / perBar)))

      // A long series opens at its newest end, where the current usage lives.
      useEffect(() => {
        const el = scrollRef.current
        if (el) el.scrollLeft = el.scrollWidth
      }, [data.bucket, data.range, data.generatedAt, dimension])

      const titleFor = (b) => {
        const bucketTotals = b[bucketField] || {}
        const lines = [b.fullLabel, `${t('totalTokens')}: ${formatInt(b.totals.totalTokens)}`]
        for (const item of series) {
          const value = bucketTotals[item.key]
          if (value && value.totalTokens > 0) lines.push(`${item.label} · ${item.note}: ${formatInt(value.totalTokens)}`)
        }
        return lines.join('\n')
      }
      const barColumns = buckets.map((b, index) => {
        const bucketTotals = b[bucketField] || {}
        const visible = series.filter((item) => bucketTotals[item.key] && bucketTotals[item.key].totalTokens > 0)
        const showLabel = index % step === 0 || index === buckets.length - 1
        const labelText = showLabel
          ? (data.bucket === 'hour' && buckets.length > 48 ? b.fullLabel.slice(5) : b.label)
          : ''
        return h('button', {
          key: b.key,
          type: 'button',
          className: 'tu-bar-col',
          title: titleFor(b),
          'aria-label': titleFor(b).replace(/\n/g, '; '),
          'aria-pressed': selectedKey === b.key ? 'true' : 'false',
          onClick: () => setSelectedKey((current) => (current === b.key ? null : b.key)),
        },
          h('div', { className: 'tu-bar-area' },
            b.totals.totalTokens > 0
              ? h('div', { className: 'tu-bar-stack', style: { height: Math.max(1, (b.totals.totalTokens / max) * 100) + '%' } },
                visible.map((item) => h('div', { key: item.key, className: 'tu-bar-seg', style: { flexGrow: bucketTotals[item.key].totalTokens, backgroundColor: item.color } })))
              : null),
          h('div', { className: 'tu-bar-label' }, labelText))
      })
      const legend = h('div', { className: 'tu-legend' },
        series.map((item) => h('span', { key: item.key, className: 'tu-legend-item' },
          h('span', { className: 'tu-dot', style: { backgroundColor: item.color } }),
          `${item.label} · ${item.note}`)))

      const selected = selectedKey === null ? null : buckets.find((b) => b.key === selectedKey) || null
      let detail
      if (selected === null) {
        detail = h('div', { className: 'tu-chart-hint' }, t('barHint'))
      } else {
        const selectedTotals = selected[bucketField] || {}
        const rows = series.filter((item) => selectedTotals[item.key] && selectedTotals[item.key].totalTokens > 0)
        const showWrite = selected.totals.cacheWriteTokens > 0
        detail = h('div', { className: 'tu-bucket-detail' },
          h('div', { className: 'tu-bucket-detail-title' }, `${selected.fullLabel} · ${t('totalTokens')} ${formatInt(selected.totals.totalTokens)}`),
          h('div', { className: 'tu-table-wrap' },
            h('table', { className: 'tu-table' },
              h('thead', null, h('tr', null,
                h('th', { scope: 'col' }, isGroup ? t('group') : t('model')),
                h('th', { scope: 'col' }, t('uncachedInput')),
                h('th', { scope: 'col' }, t('cacheRead')),
                h('th', { scope: 'col', title: t('cacheHitHint') }, t('cacheHit')),
                showWrite ? h('th', { scope: 'col' }, t('cacheWrite')) : null,
                h('th', { scope: 'col' }, t('output')),
                h('th', { scope: 'col' }, t('totalTokens')),
                h('th', { scope: 'col' }, t('share')))),
              h('tbody', null, rows.map((item) => {
                const value = selectedTotals[item.key]
                return h('tr', { key: item.key },
                  h('td', null, h('div', { className: 'tu-model-name' },
                    h('span', { className: 'tu-dot', style: { backgroundColor: item.color } }),
                    h('span', null, item.label))),
                  h('td', null, formatInt(value.inputTokens)),
                  h('td', null, formatInt(value.cacheReadTokens)),
                  h('td', null, hitRateText(value)),
                  showWrite ? h('td', null, formatInt(value.cacheWriteTokens)) : null,
                  h('td', null, formatInt(value.outputTokens)),
                  h('td', null, formatInt(value.totalTokens)),
                  h('td', null, selected.totals.totalTokens > 0 ? ((value.totalTokens / selected.totals.totalTokens) * 100).toFixed(1) + '%' : '—'))
              })))))
      }

      return h('div', null,
        h('div', { className: 'tu-chart-wrap', ref: scrollRef },
          h('div', { className: 'tu-chart', style: { minWidth: Math.max(300, buckets.length * perBar) + 'px' } }, barColumns)),
        legend,
        detail)
    }

    function ModelTable({ data, t, colors }) {
      const total = data.totals.totalTokens
      const models = (data.models || []).filter((m) => m.totalTokens > 0)
      const hiddenCalls = (data.models || []).filter((m) => m.totalTokens === 0).reduce((sum, m) => sum + m.calls, 0)
      const showWrite = data.totals.cacheWriteTokens > 0
      const table = h('div', { className: 'tu-table-wrap' },
        h('table', { className: 'tu-table' },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col' }, t('model')),
            h('th', { scope: 'col' }, t('uncachedInput')),
            h('th', { scope: 'col' }, t('cacheRead')),
            h('th', { scope: 'col', title: t('cacheHitHint') }, t('cacheHit')),
            showWrite ? h('th', { scope: 'col' }, t('cacheWrite')) : null,
            h('th', { scope: 'col' }, t('output')),
            h('th', { scope: 'col' }, t('totalTokens')),
            h('th', { scope: 'col' }, t('share')))),
          h('tbody', null, models.map((m) => h('tr', { key: m.key },
            h('td', null,
              h('div', { className: 'tu-model-name' },
                h('span', { className: 'tu-dot', style: { backgroundColor: colors.get(m.key) || 'var(--dsw-alias-border-l2)' } }),
                h('span', null, m.model)),
              h('div', { className: 'tu-model-provider' }, `${m.provider} · ${formatInt(m.calls)} ${t('callsUnit')}`)),
            h('td', null, formatInt(m.inputTokens)),
            h('td', null, formatInt(m.cacheReadTokens)),
            h('td', null, hitRateText(m)),
            showWrite ? h('td', null, formatInt(m.cacheWriteTokens)) : null,
            h('td', null, formatInt(m.outputTokens)),
            h('td', null, formatInt(m.totalTokens)),
            h('td', null, total > 0 ? ((m.totalTokens / total) * 100).toFixed(1) + '%' : '—')))),
          h('tfoot', null, h('tr', null,
            h('td', null, t('allModels')),
            h('td', null, formatInt(data.totals.inputTokens)),
            h('td', null, formatInt(data.totals.cacheReadTokens)),
            h('td', null, hitRateText(data.totals)),
            showWrite ? h('td', null, formatInt(data.totals.cacheWriteTokens)) : null,
            h('td', null, formatInt(data.totals.outputTokens)),
            h('td', null, formatInt(data.totals.totalTokens)),
            h('td', null, '100%')))))
      return h(React.Fragment, null, table,
        hiddenCalls > 0 ? h('div', { className: 'tu-note' }, `${hiddenCalls} ${t('noTokenCalls')}`) : null)
    }

    function BucketTable({ data, t }) {
      const rows = (data.buckets || []).filter((b) => b.totals.totalTokens > 0).slice().reverse()
      const showWrite = data.totals.cacheWriteTokens > 0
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
            h('td', null, b.fullLabel),
            h('td', null, formatInt(b.totals.totalTokens)),
            h('td', null, formatInt(b.totals.inputTokens)),
            h('td', null, formatInt(b.totals.cacheReadTokens)),
            h('td', null, hitRateText(b.totals)),
            showWrite ? h('td', null, formatInt(b.totals.cacheWriteTokens)) : null,
            h('td', null, formatInt(b.totals.outputTokens)))))))
    }

    function GroupTable({ data, t, groupColors }) {
      const total = data.totals.totalTokens
      const groups = (data.groups || []).filter((g) => g.totalTokens > 0)
      const showWrite = data.totals.cacheWriteTokens > 0
      return h('div', { className: 'tu-table-wrap' },
        h('table', { className: 'tu-table' },
          h('thead', null, h('tr', null,
            h('th', { scope: 'col' }, t('group')),
            h('th', { scope: 'col' }, t('uncachedInput')),
            h('th', { scope: 'col' }, t('cacheRead')),
            h('th', { scope: 'col', title: t('cacheHitHint') }, t('cacheHit')),
            showWrite ? h('th', { scope: 'col' }, t('cacheWrite')) : null,
            h('th', { scope: 'col' }, t('output')),
            h('th', { scope: 'col' }, t('totalTokens')),
            h('th', { scope: 'col' }, t('share')))),
          h('tbody', null, groups.map((g) => h('tr', { key: g.key },
            h('td', null,
              h('div', { className: 'tu-model-name' },
                h('span', { className: 'tu-dot', style: { backgroundColor: groupColors.get(g.key) || 'var(--dsw-alias-border-l2)' } }),
                h('span', null, g.name)),
              h('div', { className: 'tu-model-provider' }, `${g.modelCount} ${t('groupModelsUnit')} · ${formatInt(g.calls)} ${t('callsUnit')}`)),
            h('td', null, formatInt(g.inputTokens)),
            h('td', null, formatInt(g.cacheReadTokens)),
            h('td', null, hitRateText(g)),
            showWrite ? h('td', null, formatInt(g.cacheWriteTokens)) : null,
            h('td', null, formatInt(g.outputTokens)),
            h('td', null, formatInt(g.totalTokens)),
            h('td', null, total > 0 ? ((g.totalTokens / total) * 100).toFixed(1) + '%' : '—')))),
          h('tfoot', null, h('tr', null,
            h('td', null, t('allGroups')),
            h('td', null, formatInt(data.totals.inputTokens)),
            h('td', null, formatInt(data.totals.cacheReadTokens)),
            h('td', null, hitRateText(data.totals)),
            showWrite ? h('td', null, formatInt(data.totals.cacheWriteTokens)) : null,
            h('td', null, formatInt(data.totals.outputTokens)),
            h('td', null, formatInt(data.totals.totalTokens)),
            h('td', null, '100%')))))
    }

    function DataView({ data, t }) {
      const [dimension, setDimension] = useState('model')
      const totals = data.totals
      const promptBase = totals.inputTokens + totals.cacheReadTokens + totals.cacheWriteTokens
      const hitRate = promptBase > 0 ? (totals.cacheReadTokens / promptBase) * 100 : null
      const colors = new Map((data.models || []).map((m) => [
        m.key,
        PALETTE[(typeof m.colorIndex === 'number' ? m.colorIndex : 0) % PALETTE.length],
      ]))
      const groupColors = new Map((data.groups || []).map((g) => [
        g.key,
        PALETTE[(typeof g.colorIndex === 'number' ? g.colorIndex : 0) % PALETTE.length],
      ]))
      const peak = Math.max(0, ...(data.buckets || []).map((b) => b.totals.totalTokens))
      const showWrite = totals.cacheWriteTokens > 0
      const warnings = []
      if (data.meta && data.meta.errors > 0) warnings.push(t('incompleteWarning'))
      if (data.meta && data.meta.bucketTruncated) warnings.push(t('bucketTruncated'))
      if (data.meta && data.meta.persistError) warnings.push(t('persistWarning'))
      const restoredText = data.meta && data.meta.restored > 0 ? ` · ${t('metaRestored')} ${data.meta.restored}` : ''
      return h(React.Fragment, null,
        warnings.length > 0 ? h('div', { className: 'tu-warning', role: 'status' }, warnings.join(' ')) : null,
        h('section', { className: 'tu-cards', 'aria-label': t('summary') },
          h(StatCard, { label: t('totalTokens'), value: totals.totalTokens, sub: `${formatInt(totals.calls)} ${t('callsUnit')}` }),
          h(StatCard, { label: t('uncachedInput'), value: totals.inputTokens }),
          h(StatCard, { label: t('cacheRead'), value: totals.cacheReadTokens, sub: hitRate === null ? null : `${t('cacheHit')} ${hitRate.toFixed(1)}%` }),
          h(StatCard, { label: t('output'), value: totals.outputTokens }),
          showWrite ? h(StatCard, { label: t('cacheWrite'), value: totals.cacheWriteTokens }) : null),
        h('section', { className: 'tu-panel' },
          h('div', { className: 'tu-panel-head' },
            h('h2', null, t('trend')),
            h('div', { className: 'tu-panel-tools' },
              h('span', { className: 'tu-panel-note' }, `${t('peak')} ${formatCompact(peak)}`),
              h('div', { className: 'tu-seg', role: 'group', 'aria-label': t('trendBy') },
                [['model', t('byModel')], ['group', t('byGroup')]].map(([value, label]) =>
                  h('button', { key: value, type: 'button', className: 'tu-seg-btn', 'aria-pressed': dimension === value ? 'true' : 'false', onClick: () => setDimension(value) }, label))))),
          h(TrendChart, { data, t, colors, groupColors, dimension })),
        h('section', { className: 'tu-panel' },
          h('div', { className: 'tu-panel-head' },
            h('h2', null, t('groupSummary')),
            h('span', { className: 'tu-panel-note' }, t('groupHint'))),
          h(GroupTable, { data, t, groupColors })),
        h('section', { className: 'tu-panel' },
          h('div', { className: 'tu-panel-head' }, h('h2', null, t('models'))),
          h(ModelTable, { data, t, colors })),
        h('details', { className: 'tu-details' },
          h('summary', null, `${t('timeDetail')} · ${(data.buckets || []).filter((b) => b.totals.totalTokens > 0).length}`),
          h(BucketTable, { data, t })),
        h('div', { className: 'tu-meta' },
          `${t('metaSessions')} ${data.meta.sessions} · ${t('metaScanned')} ${data.meta.scanned}${restoredText} · ${t('metaUpdated')} ${formatClock(data.meta.syncedAt)}`
          + (data.meta.errors > 0 ? ` · ${t('metaErrors')} ${data.meta.errors}` : '')),
        h('div', { className: 'tu-method' }, t('methodology')))
    }

    function TokenUsagePage(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const [bucket, setBucket] = useState('day')
      const [range, setRange] = useState('7d')
      const [refresh, setRefresh] = useState(0)
      const state = useStats(bucket, range, refresh)

      const changeBucket = (next) => {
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
        body = h('div', { className: 'tu-state', role: 'status' }, t('empty'))
      } else {
        body = h(DataView, { data: state.data, t })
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
            h('div', { className: 'tu-toolbar' },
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
