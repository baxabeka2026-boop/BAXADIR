// Run with: node --test tests/motion.test.mjs
// Every number here is one the docs promise, so the docs and the code cannot drift apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import { beatFrame, samplePath, flight } from '../scripts/motion.mjs'

const near = (a, b, eps = 1e-9) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= eps, `axis ${i}: ${v} vs ${b[i]}`))

test('beatFrame matches the worked examples', () => {
  assert.equal(beatFrame(12, 120, 60, 0.2), 372) // references/direction.md
  assert.equal(beatFrame(2.5, 120, 60, 0.2), 87) // scripts/motion.mjs header
  assert.equal(beatFrame(0, 120, 60), 0)
  // 120 BPM at 60 fps is exactly 30 frames a beat.
  assert.equal(beatFrame(1, 120, 60) - beatFrame(0, 120, 60), 30)
})

test('beatFrame rounds once, so long songs do not drift', () => {
  // At 97 BPM a beat is 37.11 frames. Rounding each beat to 37 would lose 45 frames by beat 400.
  assert.equal(beatFrame(400, 97, 60), Math.round(400 * 60 / 97 * 60))
})

test('beatFrame refuses bad input', () => {
  assert.throws(() => beatFrame(1, 0, 60), RangeError)
  assert.throws(() => beatFrame(1, 120, -1), RangeError)
  assert.throws(() => beatFrame(NaN, 120, 60), RangeError)
})

test('samplePath hits every key exactly', () => {
  const keys = [{ t: 0, p: [0, 1, 6] }, { t: 1, p: [1, 2, 4] }, { t: 3, p: [2, 1, 3] }]
  for (const k of keys) near(samplePath(keys, k.t), k.p)
})

test('samplePath holds the ends', () => {
  const keys = [{ t: 1, p: [0, 0, 0] }, { t: 2, p: [1, 1, 1] }]
  near(samplePath(keys, -5), [0, 0, 0])
  near(samplePath(keys, 99), [1, 1, 1])
})

test('samplePath never overshoots a monotone run of keys', () => {
  const keys = [{ t: 0, p: [0, 0, 0] }, { t: 0.2, p: [5, 0, 0] }, { t: 3, p: [6, 0, 0] }]
  for (let t = 0; t <= 3; t += 0.01) {
    const x = samplePath(keys, t)[0]
    assert.ok(x >= -1e-9 && x <= 6 + 1e-9, `t=${t} x=${x}`)
  }
})

test('samplePath is continuous through a key (no velocity pop)', () => {
  const keys = [{ t: 0, p: [0, 0, 0] }, { t: 1, p: [1, 0, 0] }, { t: 2, p: [3, 0, 0] }]
  const h = 1e-4
  const left = (samplePath(keys, 1)[0] - samplePath(keys, 1 - h)[0]) / h
  const right = (samplePath(keys, 1 + h)[0] - samplePath(keys, 1)[0]) / h
  assert.ok(Math.abs(left - right) < 1e-2, `${left} vs ${right}`)
})

test('samplePath carries an explicit velocity across a join', () => {
  const v = [2, 0, 0]
  const a = [{ t: 0, p: [0, 0, 0] }, { t: 1, p: [1, 0, 0], v }]
  const b = [{ t: 1, p: [1, 0, 0], v }, { t: 2, p: [3, 0, 0] }]
  const h = 1e-4
  const end = (samplePath(a, 1)[0] - samplePath(a, 1 - h)[0]) / h
  const start = (samplePath(b, 1 + h)[0] - samplePath(b, 1)[0]) / h
  assert.ok(Math.abs(end - 2) < 1e-2 && Math.abs(start - 2) < 1e-2, `${end} ${start}`)
})

test('samplePath refuses unordered keys', () => {
  assert.throws(() => samplePath([{ t: 1, p: [0, 0, 0] }, { t: 1, p: [1, 1, 1] }], 1), RangeError)
})

test('flight lands at 80 percent with bounce and settles at 100', () => {
  const from = [-1, 0, 0], to = [1, 0, -1], o = { height: 0.7, side: -0.12, bounce: 0.06 }
  near(flight(0, from, to, o), from)
  near(flight(0.8, from, to, o), to)
  near(flight(1, from, to, o), to)
  // Between contact and settle the badge rebounds straight up, never sideways.
  const mid = flight(0.9, from, to, o)
  assert.equal(mid[0], to[0]); assert.equal(mid[2], to[2])
  assert.ok(Math.abs(mid[1] - (to[1] + 0.7 * 0.06)) < 1e-9, 'rebound peaks at height * bounce')
})

test('flight with no bounce lands at 100 percent and peaks at the middle', () => {
  const p = flight(0.5, [0, 0, 0], [2, 0, 0], { height: 1 })
  near(p, [1, 1, 0])
})

test('the direction.md example: launch 348, contact 372, settled 378', () => {
  const contact = beatFrame(12, 120, 60, 0.2)
  const launch = contact - 24
  const u = f => (f - launch) / 30
  assert.equal(launch, 348)
  near(flight(u(372), [-1, 0, 0], [1, 0, -1], { height: 0.7, bounce: 0.06 }), [1, 0, -1], 1e-12)
  assert.equal(u(378), 1)
})
