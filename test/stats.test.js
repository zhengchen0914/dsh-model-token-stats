import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'

const now = Date.now() - 1000
const source = { provider: 'demo', model: 'A' }
const context = { type: 'request/context', data: source, time: now }
const retry = { type: 'llm/retry-started', data: { turn: 1, step: 1 }, time: now }
const usage = inputTokens => ({ inputTokens, outputTokens: 0 })
const chunk = (type, value) => ({ type: 'chunk', chunk: { type, usage: value } })
const message = (value, step = 1, time = now) => ({
  type: 'assistant/message', time,
  data: { turn: 1, step, message: { source }, usage: value, stream: [] },
})
const attempt = (...stream) => ({ type: 'assistant/attempt', time: now, data: { turn: 1, step: 1, stream } })

// Exercise the registered route with an isolated cache, not a private copy of the fold.
async function fixture(t, events, inheritedEventCount = 0) {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-stats-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const snapshot = { header: { id: 'demo' }, revision: 'r1' }
  let reads = 0
  function mount() {
    const old = process.env.DSH_HOME
    let handler
    try {
      process.env.DSH_HOME = dir
      apply({
        sessions: { list: () => [] },
        sessionPersistence: { list: async () => [snapshot] },
        sessionQuery: { async readSession() { reads++; return { events, inheritedEventCount } } },
        effect: fn => fn(),
        connection: { fetch: { register(route) { handler = route.fetch; return () => {} } } },
      })
    } finally {
      if (old === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = old
    }
    return async (bucket = 'day', options = {}, status = 200) => {
      const params = new URLSearchParams({ bucket, range: 'all', ...options })
      const response = await handler(new Request(`http://localhost/api/token-usage-stats/stats?${params}`))
      const data = await response.json()
      assert.equal(response.status, status, data.error)
      if (status !== 200) return data
      assert.equal(data.meta.errors, 0)
      assert.equal(data.meta.persistError, null)
      return data
    }
  }
  return { dir, mount, snapshot, reads: () => reads }
}

function check(row, calls, reported, tokens) {
  assert.deepEqual([row.calls, row.reportedCalls, row.unreportedCalls, row.totalTokens],
    [calls, reported, calls - reported, tokens])
}

for (const [label, events, calls, reported, tokens] of [
  ['missing usage', [attempt()], 1, 0, 0],
  ['explicit zero', [message(usage(0))], 1, 1, 0],
  ['invalid usage is not zero', [message({})], 1, 0, 0],
  ['same attempt revised', [message(usage(100)), message(usage(120))], 1, 1, 120],
  ['missing then reported', [attempt(), message(usage(10))], 1, 1, 10],
  ['missing does not erase usage', [attempt(chunk('usage', usage(12))), message()], 1, 1, 12],
  ['retry with identical usage', [message(usage(7)), retry, message(usage(7))], 2, 2, 14],
  ['retry marker alone does not count', [message(usage(7)), retry], 1, 1, 7],
  ['finished attempt without retry marker', [attempt(chunk('usage', usage(5)), chunk('finish')), message(usage(8))], 2, 2, 13],
  ['finished missing attempt and retry', [attempt(chunk('finish')), retry, message(usage(8))], 2, 1, 8],
  ['mixed reports on one model', [message(), message(usage(0), 2), message(usage(17), 3)], 3, 2, 17],
  ['last stream sample, disjoint cache and reasoning', [attempt(chunk('usage', usage(9)),
    chunk('usage', { inputTokens: 1, outputTokens: 4, cacheReadTokens: 2, cacheWriteTokens: 3, reasoningTokens: 2 }))], 1, 1, 10],
]) {
  test(label, async t => {
    const f = await fixture(t, [context, ...events])
    const read = f.mount()
    for (const unit of ['hour', 'day']) {
      const data = await read(unit)
      const bucket = data.buckets.find(b => b.totals.calls)
      for (const row of [data.totals, data.groups[0], data.models[0], bucket.totals,
        bucket.groups.demo, bucket.models[data.models[0].key]]) check(row, calls, reported, tokens)
    }
    assert.equal(f.reads(), 1)
  })
}

test('fork retains route but excludes parent calls', async t => {
  const f = await fixture(t, [context, message(usage(100)), retry, attempt(chunk('usage', usage(2)))], 2)
  const data = await f.mount()()
  check(data.totals, 1, 1, 2)
  assert.equal(data.models[0].model, 'A')
})

test('downward revision crossing an hour replaces the entire record', async t => {
  const f = await fixture(t, [message(usage(50), 1, now - 3600000), message(usage(12))])
  const data = await f.mount()('hour')
  assert.equal(data.buckets.filter(b => b.totals.calls).length, 1)
  check(data.totals, 1, 1, 12)
  check(data.buckets.find(b => b.totals.calls).totals, 1, 1, 12)
})

test('ignore v1, restore v2, refresh changed session', async t => {
  const events = [message()]
  const f = await fixture(t, events)
  const folder = join(f.dir, 'storages', 'dsh-model-token-stats')
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'session-cache.v1.json'), JSON.stringify({version:1, sessions:{demo:{rev:'r1',entries:[]}}}))
  check((await f.mount()()).totals, 1, 0, 0)
  const read = f.mount()
  const restored = await read()
  check(restored.totals, 1, 0, 0)
  assert.equal(restored.meta.scanned, 0)
  events.push(message(usage(15), 2))
  f.snapshot.revision = 'r2'
  check((await read()).totals, 2, 1, 15)
  assert.equal(f.reads(), 2)
})

test('all-time overview and legacy hours include both ends of a year without empty gaps', async t => {
  const yearAgo = now - 365 * 86400000
  const f = await fixture(t, [message(usage(9), 1, now), message(usage(1), 2, yearAgo), message(undefined, 3, yearAgo)])
  const read = f.mount()
  for (const overview of ['1', '0']) {
    const result = await read('hour', { overview })
    assert.equal(result.bucket, overview === '1' ? 'day' : 'hour')
    assert.equal(result.buckets.length, 2)
    assert.equal(result.meta.bucketTruncated, false)
    assert.ok(result.buckets[0].start < result.buckets[1].start)
    check(result.buckets[0].totals, 2, 1, 1)
    check(result.buckets[1].totals, 1, 1, 9)
    check(result.totals, 3, 2, 10)
  }
  assert.equal((await read('hour', { range: '72h', overview: '1' })).buckets.length, 72)
  assert.equal(f.reads(), 1)
})

test('day drill-down isolates local midnight boundaries and includes empty hours', async t => {
  const start = new Date(2024, 0, 17).getTime()
  const end = new Date(2024, 0, 18).getTime()
  const f = await fixture(t, [message(usage(5), 1, start - 1), message(usage(10), 2, start),
    message(undefined, 3, start + 3600000), message(usage(20), 4, end - 1), message(usage(7), 5, end)])
  const read = f.mount()
  const day = '2024-01-17'
  const overview = await read('day', { overview: '1' })
  const data = await read('day', { day, overview: '1' })
  assert.deepEqual([data.bucket, data.day, data.range, data.from, data.to], ['hour', day, 'day', start, end - 1])
  assert.equal(data.buckets.length, 24)
  assert.deepEqual(data.totals, overview.buckets.find(b => b.key === day).totals)
  check(data.models[0], 3, 2, 30)
  check(data.groups[0], 3, 2, 30)
  check(data.buckets[0].totals, 1, 1, 10)
  check(data.buckets[1].totals, 1, 0, 0)
  check(data.buckets[2].totals, 0, 0, 0)
  check(data.buckets[23].totals, 1, 1, 20)
})

test('reject invalid day parameters before scanning', async t => {
  const f = await fixture(t, [])
  const read = f.mount()
  for (const day of ['', '2024-02-31', '2024-2-1', 'bad']) {
    assert.equal((await read('hour', { day }, 400)).ok, false)
  }
  assert.equal(f.reads(), 0)
})

test('local DST days have 23 or 25 unique hourly buckets', async t => {
  const old = process.env.TZ
  try {
    process.env.TZ = 'America/New_York'
    const f = await fixture(t, ['-04:00', '-05:00'].map((zone, i) =>
      message(usage(5 + i), i + 1, Date.parse(`2024-11-03T01:30:00${zone}`))))
    const read = f.mount()
    const spring = await read('hour', { day: '2024-03-10' })
    assert.equal(spring.buckets.length, 23)
    const fall = await read('hour', { day: '2024-11-03' })
    assert.equal(new Set(fall.buckets.map(b => b.key)).size, 25)
    assert.deepEqual(fall.buckets.filter(b => b.totals.calls).map(b => b.totals.totalTokens), [5, 6])
  } finally {
    if (old === undefined) delete process.env.TZ
    else process.env.TZ = old
  }
})
