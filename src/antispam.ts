export const PEER_MIN_GAP_MS = 450
export const PEER_WINDOW_MS = 10_000
export const PEER_WINDOW_MAX = 5

export interface RemoteBlastLimiter {
  allow(peerId: string, nowMs: number): boolean
  forget(peerId: string): void
  prune(activePeerIds: ReadonlySet<string>): void
  reset(): void
}

export function createRemoteBlastLimiter(
  minGapMs = PEER_MIN_GAP_MS,
  windowMs = PEER_WINDOW_MS,
  windowMax = PEER_WINDOW_MAX,
): RemoteBlastLimiter {
  const peerBlastHistory = new Map<string, number[]>()

  return {
    allow(peerId: string, nowMs: number): boolean {
      if (!peerId || !Number.isFinite(nowMs)) return false
      const history = peerBlastHistory.get(peerId)
      if (!history) {
        peerBlastHistory.set(peerId, [nowMs])
        return true
      }
      const last = history[history.length - 1]
      if (last !== undefined && nowMs - last < minGapMs) {
        return false
      }
      const cutoff = nowMs - windowMs
      let keepFrom = 0
      while (keepFrom < history.length && history[keepFrom]! < cutoff) {
        keepFrom++
      }
      if (keepFrom > 0) {
        history.splice(0, keepFrom)
      }
      if (history.length >= windowMax) {
        return false
      }
      history.push(nowMs)
      return true
    },

    forget(peerId: string): void {
      peerBlastHistory.delete(peerId)
    },

    prune(activePeerIds: ReadonlySet<string>): void {
      for (const peerId of peerBlastHistory.keys()) {
        if (!activePeerIds.has(peerId)) peerBlastHistory.delete(peerId)
      }
    },

    reset(): void {
      peerBlastHistory.clear()
    },
  }
}
