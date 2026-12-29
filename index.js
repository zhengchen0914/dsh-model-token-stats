/**
 * Token usage stats — Host half.
 *
 * Aggregates provider-reported token usage from the durable session logs.
 * The fold mirrors `tokenUsage` in @deepseek-ai/dsh-token-meter: each
 * assistant settlement contributes the usage it reports (data.usage for an
 * assistant/message, otherwise the last usage chunk in its stream), a later
 * sample for the same turn/step replaces the previous one, and
 * `llm/retry-started` or a finished assistant/attempt closes the slot.
 *
 * Each contribution is additionally attributed to its provider/model and the
 * local hour/day of the event that reported it. Sessions are cached by their
 * persistence revision; only changed logs are re-read.
 */

import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const STATS_PATH = '/api/token-usage-stats/stats'
const SCAN_CONCURRENCY = 4
const HOUR = 3600000
const CACHE_VERSION = 2
const CACHE_DIR_NAME = 'dsh-model-token-stats'
const CACHE_FILE_NAME = `session-cache.v${CACHE_VERSION}.json`

export const name = 'token-usage-stats'
export const inject = ['sessionQuery', 'sessionPersistence', 'connection', 'sessions']

/** @param {unknown} value */
function safeNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
}

/** The provider usage sample an assistant settlement reports, if any. */
function usageOfEvent(event) {
  if (event.type === 'assistant/message' && event.data && event.data.usage !== undefined && event.data.usage !== null) {
    return event.data.usage
  }
  if (event.type === 'assistant/message' || event.type === 'assistant/attempt') {
    const stream = event.data && event.data.stream
    if (Array.isArray(stream)) {
      for (let index = stream.length - 1; index >= 0; index -= 1) {
        const record = stream[index]
        if (record && record.type === 'chunk' && record.chunk && record.chunk.type === 'usage') return record.chunk.usage
      }
    }
  }
  return undefined
}

function zeroTotals() {
  return {
    totalTokens: 0,
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    reasoningTokens: 0,
    calls: 0,
    reportedCalls: 0,
    unreportedCalls: 0,
  }
}

function bucketsFromUsage(usage) {
  return {
    inputTokens: safeNumber(usage.inputTokens),
    outputTokens: safeNumber(usage.outputTokens),
    cacheReadTokens: safeNumber(usage.cacheReadTokens),
    cacheWriteTokens: safeNumber(usage.cacheWriteTokens),
    reasoningTokens: safeNumber(usage.reasoningTokens),
  }
}

function validUsage(sample) {
  return sample != null && [sample.inputTokens, sample.outputTokens,
    sample.cacheReadTokens ?? 0, sample.cacheWriteTokens ?? 0]
    .every(n => Number.isSafeInteger(n) && n >= 0)
}

function validRoute(value) {
  return value && typeof value.provider === 'string' && value.provider !== ''
    && typeof value.model === 'string' && value.model !== ''
}

function modelKey(provider, model) {
  return `${provider}\u0000${model}`
}

/**
 * Extract per-model, per-time token contributions from one complete session log.
 * Inherited fork prefix events are folded for state but never counted again.
 */
function extractEntries(log) {
  const events = Array.isArray(log.events) ? log.events : []
  const inherited = Number.isInteger(log.inheritedEventCount)
    ? Math.max(0, Math.min(log.inheritedEventCount, events.length))
    : 0
  const entries = []
  let last = null
  let route = null

  for (let index = 0; index < events.length; index += 1) {
    const event = events[index]
    const type = event.type

    if (type === 'model/selection' || type === 'request/context') {
      if (validRoute(event.data)) route = { provider: event.data.provider, model: event.data.model }
      continue
    }
    if (type === 'request/header') {
      const config = event.data && event.data.header && event.data.header.config
      if (validRoute(config)) route = { provider: config.provider, model: config.model }
      continue
    }
    if (type === 'llm/retry-started') {
      if (last !== null && event.data && last.turn === event.data.turn && last.step === event.data.step) last = null
      continue
    }
    if (type === 'assistant/message') {
      const source = event.data && event.data.message && event.data.message.source
      if (validRoute(source)) route = { provider: source.provider, model: source.model }
    }
    if (type !== 'assistant/message' && type !== 'assistant/attempt') continue

    const data = event.data || {}
    // One mutable row per attempt, never one per usage sample. Keep inherited
    // slots for boundary detection but never publish them as child calls.
    if (!last || last.turn !== data.turn || last.step !== data.step) {
      const entry = { ...zeroTotals(), calls: 1, unreportedCalls: 1 }
      last = { turn: data.turn, step: data.step, entry }
      if (index >= inherited) entries.push(entry)
    }
    const { entry } = last
    entry.time = event.time
    entry.provider = route?.provider ?? 'unknown'
    entry.model = route?.model ?? 'unknown'
    const usage = usageOfEvent(event)
    // Missing samples cannot erase an earlier valid report; explicit zeros can.
    if (validUsage(usage)) {
      Object.assign(entry, bucketsFromUsage(usage), { reportedCalls: 1, unreportedCalls: 0 })
      entry.totalTokens = entry.inputTokens + entry.outputTokens + entry.cacheReadTokens + entry.cacheWriteTokens
    }
    if (type === 'assistant/attempt' && data.stream?.some(r => r.type === 'chunk' && r.chunk?.type === 'finish')) {
      last = null
    }
  }
  return entries
}

function addEntry(target, entry) {
  target.totalTokens += entry.totalTokens
  target.inputTokens += entry.inputTokens
  target.outputTokens += entry.outputTokens
  target.cacheReadTokens += entry.cacheReadTokens
  target.cacheWriteTokens += entry.cacheWriteTokens
  target.reasoningTokens += entry.reasoningTokens
  target.calls += entry.calls
  target.reportedCalls += entry.reportedCalls
  target.unreportedCalls += entry.unreportedCalls
}

function bucketStartOf(time, bucket) {
  const date = new Date(time)
  if (bucket === 'hour') {
    // Avoid setMinutes jumping to the first occurrence of a repeated hour.
    return time - date.getMinutes() * 60000 - date.getSeconds() * 1000 - date.getMilliseconds()
  }
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function nextBucketStart(start, bucket) {
  if (bucket === 'hour') return start + HOUR
  const date = new Date(start)
  date.setDate(date.getDate() + 1)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

function bucketLabels(start, bucket) {
  const date = new Date(start)
  const datePart = `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
  if (bucket === 'day') return { key: datePart, label: `${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`, fullLabel: datePart }
  const timePart = `${pad2(date.getHours())}:00`
  return { key: `${datePart}T${pad2(date.getHours())}`, label: timePart, fullLabel: `${datePart} ${timePart}` }
}

function normalizeQuery(url) {
  const day = url.searchParams.get('day')
  if (day !== null) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
    const start = new Date(`${day}T00:00:00`).getTime()
    if (!Number.isFinite(start) || bucketLabels(start, 'day').key !== day) return null
    return { bucket: 'hour', range: 'day', day, start }
  }
  const bucket = url.searchParams.get('bucket') === 'hour' ? 'hour' : 'day'
  const requested = url.searchParams.get('range')
  if (requested === 'all' && url.searchParams.get('overview') === '1') {
    return { bucket: 'day', range: 'all', overview: true }
  }
  const valid = bucket === 'day' ? ['7d', '30d', 'all'] : ['24h', '72h', 'all']
  const range = requested !== null && valid.includes(requested) ? requested : (bucket === 'day' ? '7d' : '24h')
  return { bucket, range }
}

export function apply(ctx) {
  /** @type {Map<string, { rev: string, entries: any[] }>} */
  const cache = new Map()
  let syncPromise = null
  let lastSync = { at: 0, ms: 0, scanned: 0, errors: 0, errorSamples: [] }

  // Per-session extraction cache persisted under DSH_HOME so a restart does not
  // rescan unchanged session logs. A revision change still re-reads that log.
  const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  const cacheDir = path.join(dshHome, 'storages', CACHE_DIR_NAME)
  const cacheFile = path.join(cacheDir, CACHE_FILE_NAME)
  let cacheLoadPromise = null
  let restoredFromDisk = 0
  let cacheRestoreError = null
  let lastPersistedAt = 0
  let lastPersistError = null

  function cacheLoad() {
    if (cacheLoadPromise !== null) return cacheLoadPromise
    cacheLoadPromise = (async () => {
      try {
        const text = await fs.readFile(cacheFile, 'utf8')
        const parsed = JSON.parse(text)
        if (!parsed || parsed.version !== CACHE_VERSION || !parsed.sessions || typeof parsed.sessions !== 'object') {
          cacheRestoreError = 'cache version or shape mismatch'
          return
        }
        for (const [id, record] of Object.entries(parsed.sessions)) {
          if (record && typeof record.rev === 'string' && Array.isArray(record.entries)) {
            cache.set(id, { rev: record.rev, entries: record.entries })
            restoredFromDisk += 1
          }
        }
        lastPersistedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0
      } catch (error) {
        if (error && error.code === 'ENOENT') return
        cacheRestoreError = error && error.message ? error.message : String(error)
      }
    })()
    return cacheLoadPromise
  }

  async function persistCache() {
    try {
      const payload = JSON.stringify({ version: CACHE_VERSION, savedAt: Date.now(), sessions: Object.fromEntries(cache) })
      await fs.mkdir(cacheDir, { recursive: true })
      const tempFile = `${cacheFile}.${process.pid}.tmp`
      await fs.writeFile(tempFile, payload, 'utf8')
      try {
        await fs.rename(tempFile, cacheFile)
      } catch (error) {
        await fs.rm(cacheFile, { force: true })
        await fs.rename(tempFile, cacheFile)
      }
      lastPersistedAt = Date.now()
      lastPersistError = null
    } catch (error) {
      lastPersistError = error && error.message ? error.message : String(error)
    }
  }

  async function collectRevisions() {
    const revisions = new Map()
    const snapshots = await ctx.sessionPersistence.list()
    for (const snapshot of snapshots) {
      revisions.set(snapshot.header.id, String(snapshot.revision))
    }
    // Sessions that are live but not yet observable through persistence.
    try {
      for (const session of ctx.sessions.list()) {
        if (revisions.has(session.id)) continue
        // DSH 0.4's Session exposes `seq` (the log offset) rather than `events`.
        const length = typeof session.seq === 'number'
          ? session.seq
          : (Array.isArray(session.events) ? session.events.length : Date.now())
        revisions.set(session.id, `live:${length}`)
      }
    } catch {
      // The live store is optional for this read path.
    }
    return revisions
  }

  function sync() {
    if (syncPromise !== null) return syncPromise
    syncPromise = (async () => {
      const started = Date.now()
      await cacheLoad()
      const revisions = await collectRevisions()
      let removed = 0
      for (const id of [...cache.keys()]) {
        if (!revisions.has(id)) { cache.delete(id); removed += 1 }
      }
      const dirty = []
      for (const [id, rev] of revisions) {
        if (cache.get(id)?.rev !== rev) dirty.push([id, rev])
      }
      let scanned = 0
      const errorSamples = []
      let cursor = 0
      const worker = async () => {
        while (cursor < dirty.length) {
          const [id, rev] = dirty[cursor]
          cursor += 1
          try {
            const log = await ctx.sessionQuery.readSession(id)
            cache.set(id, { rev, entries: extractEntries(log) })
            scanned += 1
          } catch (error) {
            const message = error && error.message ? error.message : String(error)
            // Do not cache a failed read: the next refresh must retry this revision.
            errorSamples.push(`${id}: ${message}`.slice(0, 240))
          }
        }
      }
      const workers = []
      for (let i = 0; i < Math.min(SCAN_CONCURRENCY, Math.max(1, dirty.length)); i += 1) workers.push(worker())
      await Promise.all(workers)
      if (scanned > 0 || removed > 0) await persistCache()
      lastSync = {
        at: Date.now(),
        ms: Date.now() - started,
        scanned,
        errors: errorSamples.length,
        errorSamples: errorSamples.slice(0, 5),
        restored: restoredFromDisk,
        cacheError: cacheRestoreError,
        persistedAt: lastPersistedAt,
        persistError: lastPersistError,
      }
    })().finally(() => { syncPromise = null })
    return syncPromise
  }

  function buildStats({ bucket, range, day, start: dayStart, overview = false }) {
    const now = Date.now()
    const all = []
    for (const session of cache.values()) {
      for (const entry of session.entries) all.push(entry)
    }

    let from = null
    let to = now
    let firstStart = null
    let lastStart = bucketStartOf(now, bucket)

    if (day) {
      firstStart = from = dayStart
      to = lastStart = nextBucketStart(dayStart, 'day') - 1
    } else if (range === 'all') {
      let min = null
      for (const entry of all) if (min === null || entry.time < min) min = entry.time
      if (min !== null) {
        firstStart = bucketStartOf(min, bucket)
        from = firstStart
      }
    } else if (bucket === 'day') {
      const days = range === '30d' ? 30 : 7
      const today = bucketStartOf(now, 'day')
      const date = new Date(today)
      date.setDate(date.getDate() - (days - 1))
      firstStart = date.getTime()
      from = firstStart
    } else {
      const hours = range === '72h' ? 72 : 24
      const thisHour = bucketStartOf(now, 'hour')
      firstStart = thisHour - (hours - 1) * HOUR
      from = firstStart
    }

    const totals = zeroTotals()
    const modelTotals = new Map()
    const modelInfo = new Map()
    const bucketMap = new Map()

    function ensureBucket(start) {
      if (!bucketMap.has(start)) {
        bucketMap.set(start, { totals: zeroTotals(), models: new Map(), groups: new Map() })
      }
      return bucketMap.get(start)
    }
    // Fixed windows stay dense. For long legacy all-time queries omit idle
    // periods instead of cutting off the newest events at an arbitrary limit.
    const sparse = overview || (range === 'all' && firstStart !== null &&
      lastStart - firstStart >= (bucket === 'hour' ? 72 : 90 * 24) * HOUR)
    if (!sparse && firstStart !== null) {
      for (let start = firstStart; start <= lastStart; start = nextBucketStart(start, bucket)) ensureBucket(start)
    }

    for (const entry of all) {
      if (from !== null && entry.time < from) continue
      if (entry.time > to || entry.time > now) continue
      const key = modelKey(entry.provider, entry.model)
      if (!modelInfo.has(key)) modelInfo.set(key, { provider: entry.provider, model: entry.model })
      let modelTotal = modelTotals.get(key)
      if (modelTotal === undefined) { modelTotal = zeroTotals(); modelTotals.set(key, modelTotal) }
      addEntry(modelTotal, entry)
      addEntry(totals, entry)
      const bucketEntry = ensureBucket(bucketStartOf(entry.time, bucket))
      let bucketModel = bucketEntry.models.get(key)
      if (bucketModel === undefined) { bucketModel = zeroTotals(); bucketEntry.models.set(key, bucketModel) }
      addEntry(bucketModel, entry)
      let bucketGroup = bucketEntry.groups.get(entry.provider)
      if (bucketGroup === undefined) { bucketGroup = zeroTotals(); bucketEntry.groups.set(entry.provider, bucketGroup) }
      addEntry(bucketGroup, entry)
      addEntry(bucketEntry.totals, entry)
    }

    // A stable colour index: ordered by all-time consumption, so a model keeps
    // its colour across ranges and granularities.
    const allTimeTotals = new Map()
    for (const entry of all) {
      const key = modelKey(entry.provider, entry.model)
      allTimeTotals.set(key, (allTimeTotals.get(key) ?? 0) + entry.totalTokens)
    }
    const colorOrder = [...allTimeTotals.keys()].sort((a, b) =>
      (allTimeTotals.get(b) ?? 0) - (allTimeTotals.get(a) ?? 0) || a.localeCompare(b))
    const colorIndex = new Map(colorOrder.map((key, index) => [key, index]))

    const models = []
    for (const [key, total] of modelTotals) {
      const info = modelInfo.get(key)
      models.push({ key, provider: info.provider, model: info.model, colorIndex: colorIndex.get(key) ?? 0, ...total })
    }
    models.sort((a, b) => b.totalTokens - a.totalTokens || a.model.localeCompare(b.model))

    // The model selector groups models by provider route: the same provider id
    // is one group. Use the provider's display name when the llm service has one.
    const providerNames = {}
    try {
      const llm = typeof ctx.get === 'function' ? ctx.get('llm') : undefined
      if (llm && typeof llm.listProviders === 'function') {
        for (const provider of llm.listProviders()) {
          if (provider && typeof provider.id === 'string' && typeof provider.name === 'string' && provider.name !== '') {
            providerNames[provider.id] = provider.name
          }
        }
      }
    } catch {
      // Provider display names are cosmetic; fall back to the provider id.
    }

    const groupMap = new Map()
    for (const model of models) {
      let group = groupMap.get(model.provider)
      if (group === undefined) {
        group = {
          key: model.provider,
          provider: model.provider,
          name: providerNames[model.provider] || model.provider,
          modelCount: 0,
          colorIndex: 0,
          ...zeroTotals(),
        }
        groupMap.set(model.provider, group)
      }
      addEntry(group, model)
      if (model.calls > 0) group.modelCount += 1
    }
    const allTimeGroupTotals = new Map()
    for (const entry of all) {
      allTimeGroupTotals.set(entry.provider, (allTimeGroupTotals.get(entry.provider) ?? 0) + entry.totalTokens)
    }
    const groupColorOrder = [...allTimeGroupTotals.keys()].sort((a, b) =>
      (allTimeGroupTotals.get(b) ?? 0) - (allTimeGroupTotals.get(a) ?? 0) || a.localeCompare(b))
    const groupColorIndex = new Map(groupColorOrder.map((key, index) => [key, index]))
    for (const group of groupMap.values()) group.colorIndex = groupColorIndex.get(group.provider) ?? 0
    const groups = [...groupMap.values()].sort((a, b) => b.totalTokens - a.totalTokens || a.name.localeCompare(b.name))

    const buckets = []
    for (const [start, value] of [...bucketMap].sort(([a], [b]) => a - b)) {
      const labels = bucketLabels(start, bucket)
      if (bucket === 'hour' && bucketLabels(start - HOUR, bucket).key === labels.key) {
        labels.key += `:${start}`
        labels.fullLabel += ' (2)'
      }
      const modelsObject = {}
      for (const [key, total] of value.models) modelsObject[key] = total
      const groupsObject = {}
      for (const [key, total] of value.groups) groupsObject[key] = total
      buckets.push({ ...labels, start, totals: value.totals, models: modelsObject, groups: groupsObject })
    }

    return {
      ok: true,
      bucket,
      range,
      ...(day ? { day } : {}),
      from,
      to,
      timezoneOffset: new Date(now).getTimezoneOffset(),
      generatedAt: now,
      totals,
      models,
      groups,
      providerNames,
      buckets,
      meta: {
        sessions: cache.size,
        scanned: lastSync.scanned,
        scanMs: lastSync.ms,
        syncedAt: lastSync.at,
        errors: lastSync.errors,
        errorSamples: lastSync.errorSamples,
        restored: lastSync.restored || 0,
        cacheError: lastSync.cacheError || null,
        persistedAt: lastSync.persistedAt || 0,
        persistError: lastSync.persistError || null,
        sparse,
        bucketTruncated: false,
      },
    }
  }

  async function serveStats(request) {
    try {
      const url = new URL(request.url)
      const query = normalizeQuery(url)
      if (!query) return Response.json({ ok: false, error: 'Invalid day (expected YYYY-MM-DD)' }, { status: 400 })
      await sync()
      const stats = buildStats(query)
      return new Response(JSON.stringify(stats), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    } catch (error) {
      const message = error && error.message ? error.message : String(error)
      return new Response(JSON.stringify({ ok: false, error: message }), {
        status: 500,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      })
    }
  }

  ctx.effect(() => ctx.connection.fetch.register({
    path: STATS_PATH,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: serveStats,
  }), 'token-usage-stats: stats route')
}
