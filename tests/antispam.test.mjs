import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createRemoteBlastLimiter,
  GLOBAL_WINDOW_MAX,
  PEER_HISTORY_TTL_MS,
  PEER_MIN_GAP_MS,
  PEER_WINDOW_MAX,
  PEER_WINDOW_MS,
} from '../src/antispam.ts'

test('enforces minimum gap, rolling window cap, leave/rejoin memory, and global receiver cap', () => {
  const limiter = createRemoteBlastLimiter()
  assert.equal(limiter.allow('peer-a', 1000), true)
  // Within 450ms gap -> rejected
  assert.equal(limiter.allow('peer-a', 1000 + PEER_MIN_GAP_MS - 1), false)
  // Leave/rejoin forget() must NOT reset the peer quota within TTL
  limiter.forget('peer-a')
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
  const tAfterWindow = 1000 + PEER_WINDOW_MS + 50
  assert.equal(limiter.allow('peer-a', tAfterWindow), true)

  // Pruning departed peers BEFORE TTL does NOT drop recent rate-limit state
  limiter.prune(new Set(['peer-b']), tAfterWindow + 10)
  assert.equal(limiter.allow('peer-a', tAfterWindow + 10), false)

  // Pruning departed peers AFTER TTL drops stale state cleanly
  const tAfterTtl = tAfterWindow + PEER_HISTORY_TTL_MS + 100
  limiter.prune(new Set(['peer-b']), tAfterTtl)
  assert.equal(limiter.allow('peer-a', tAfterTtl), true)
  assert.equal(limiter.allow('', tAfterTtl + 1000), false)

  // Global receiver cap across many distinct peers
  const globalLimiter = createRemoteBlastLimiter()
  for (let i = 0; i < GLOBAL_WINDOW_MAX; i++) {
    assert.equal(globalLimiter.allow(`peer-${i}`, 50_000 + i * 10), true)
  }
  assert.equal(globalLimiter.allow('peer-overflow', 50_000 + GLOBAL_WINDOW_MAX * 10), false)
})
