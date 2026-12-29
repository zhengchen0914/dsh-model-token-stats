import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// The client ships as a single DSH factory. Exercise its pure calendar code
// without a browser, a second React runtime or any real session data.
const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const start = source.indexOf('const metrics =')
const end = source.indexOf('function seriesColor', start)
assert.ok(start >= 0 && end > start)
const { periods, sumRows } = runInNewContext(source.slice(start, end) + '\n;({ periods, sumRows })')

test('dense leap year stays bounded, totals and models survive every zoom', () => {
  const buckets = Array.from({length:366}, (_, i) => {
    const key = new Date(Date.UTC(2024,0,1+i)).toISOString().slice(0,10)
    const totals = {totalTokens:i, calls:1, reportedCalls:1}
    return { key, totals, models:{[i%2?'A':'B']:totals} }
  })
  const data = {bucket:'day',range:'all',buckets}
  for (const width of [320, 900, 1920]) {
    const bars = periods(data,width,null)
    assert.ok(bars.length <= 60)
    assert.equal(bars[0].first,'2024-01-01')
    assert.equal(bars.at(-1).end,'2024-12-31')
    assert.deepEqual(sumRows(bars.map(b=>b.totals)),sumRows(buckets.map(b=>b.totals)))
    for (const b of bars) {
      assert.deepEqual(sumRows(Object.values(b.models)), b.totals)
      assert.deepEqual(sumRows(periods(data,width,b).map(x=>x.totals)),b.totals)
    }
  }
})

test('missing days are empty, not discarded or counted as calls', () => {
  const data = {bucket:'day',range:'all',buckets:['2024-02-28','2024-03-01'].map(key=>({
    key, totals:{calls:1,unreportedCalls:1}, models:{A:{calls:1,unreportedCalls:1}},
  }))}
  const bars = periods(data,800,null)
  assert.equal(bars[1].key,'2024-02-29')
  assert.equal(bars[1].totals.calls,0)
  assert.equal(sumRows(bars.map(b=>b.totals)).unreportedCalls,2)
})
