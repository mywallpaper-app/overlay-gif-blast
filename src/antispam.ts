export const PEER_MIN_GAP_MS = 450
export const PEER_WINDOW_MS = 10_000
export const PEER_WINDOW_MAX = 5
export const GLOBAL_WINDOW_MAX = 8
export const PEER_HISTORY_TTL_MS = 60_000

export interface RemoteBlastLimiter {
  allow(peerId: string, nowMs: number): boolean
  forget(peerId: string): void
  prune(activePeerIds: ReadonlySet<string>, nowMs?: number): void
  reset(): void
}

export function createRemoteBlastLimiter(
  minGapMs = PEER_MIN_GAP_MS,
  windowMs = PEER_WINDOW_MS,
  windowMax = PEER_WINDOW_MAX,
  globalMax = GLOBAL_WINDOW_MAX,
): RemoteBlastLimiter {
  const peerBlastHistory = new Map<string, number[]>()
  const globalHistory: number[] = []

  const trimWindow = (arr: number[], cutoff: number): void => {
    let keepFrom = 0
    while (keepFrom < arr.length && arr[keepFrom]! < cutoff) {
      keepFrom++
    }
    if (keepFrom > 0) arr.splice(0, keepFrom)
  }

  return {
    allow(peerId: string, nowMs: number): boolean {
      if (!peerId || !Number.isFinite(nowMs)) return false
      const cutoff = nowMs - windowMs
      trimWindow(globalHistory, cutoff)
      if (globalHistory.length >= globalMax) {
        return false
      }
      const history = peerBlastHistory.get(peerId)
      if (!history) {
        peerBlastHistory.set(peerId, [nowMs])
        globalHistory.push(nowMs)
        return true
      }
      const last = history[history.length - 1]
      if (last !== undefined && nowMs - last < minGapMs) {
        return false
      }
      trimWindow(history, cutoff)
      if (history.length >= windowMax) {
        return false
      }
      history.push(nowMs)
      globalHistory.push(nowMs)
      return true
    },

    // Intentionally keep peer rate-limit history for PEER_HISTORY_TTL_MS so leave/rejoin cannot reset quotas.
    forget(_peerId: string): void {},

    prune(activePeerIds: ReadonlySet<string>, nowMs = performance.now()): void {
      const expireBefore = nowMs - PEER_HISTORY_TTL_MS
      for (const [peerId, history] of peerBlastHistory) {
        const last = history[history.length - 1] ?? 0
        if (!activePeerIds.has(peerId) && last < expireBefore) {
          peerBlastHistory.delete(peerId)
        }
      }
    },

    reset(): void {
      peerBlastHistory.clear()
      globalHistory.length = 0
    },
  }
}
