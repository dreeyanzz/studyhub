'use client'

import { useEffect, useState } from 'react'

export { PROGRESSIVE_STAGES } from '@/lib/progress/stages'

/**
 * Advances through human-friendly multi-stage action labels while an async task
 * is in flight ([O1]). Holds on the final stage until `pending` becomes false.
 */
export function useProgressiveActionLabel(
  pending: boolean,
  stages: readonly string[],
  intervalMs = 1100,
): string | null {
  const [stageIndex, setStageIndex] = useState(0)

  useEffect(() => {
    if (!pending) {
      return
    }

    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < stages.length - 1 ? prev + 1 : prev))
    }, intervalMs)

    return () => {
      window.clearInterval(timer)
      setStageIndex(0)
    }
  }, [pending, stages.length, intervalMs])

  if (!pending) return null
  return stages[Math.min(stageIndex, stages.length - 1)] ?? stages[0] ?? 'Working…'
}
