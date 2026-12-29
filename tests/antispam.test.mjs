import test from 'node:test'
import assert from 'node:assert/strict'
import { createRemoteBlastLimiter, PEER_MIN_GAP_MS, PEER_WINDOW_MAX, PEER_WINDOW_MS } from '../src/antispam.ts'

test('enforces minimum gap and rolling window cap per peer without blocking other peers', () => {
  const limiter = createRemoteBlastLimiter()
  assert.equal(limiter.allow('peer-a', 1000), true)
  // Within 450ms gap -> rejected
  assert.equal(limiter.allow('peer-a', 1000 + PEER_MIN_GAP_MS - 1), false)
  // Different peer unaffected
  assert.equal(limiter.allow('peer-b', 1100), true)

  // Reach window cap (5 blasts inside 10s)
  for (let i = 1; i < PEER_WINDOW_MAX; i++) {
    assert.equal(limiter.allow('peer-a', 1000 + i * (PEER_MIN_GAP_MS + 100)), true)
  }
  // 6th blast inside rolling 10s window -> rejected
  assert.equal(limiter.allow('peer-a', 1000 + PEER_WINDOW_MAX * (PEER_MIN_GAP_MS + 100)), false)

  // After rolling window expires -> allowed again
  assert.equal(limiter.allow('peer-a', 1000 + PEER_WINDOW_MS + 50), true)

  // Pruning departed peers drops stale state cleanly
  limiter.prune(new Set(['peer-b']))
  assert.equal(limiter.allow('peer-a', 1000 + PEER_WINDOW_MS + 60), true)
  assert.equal(limiter.allow('', 20_000), false)
})
