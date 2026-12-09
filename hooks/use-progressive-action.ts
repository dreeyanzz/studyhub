'use client'

import { useEffect, useState } from 'react'

/** Preset progressive multi-stage labels across Auth, Seeker, Host, and Admin ([O1]). */
export const PROGRESSIVE_STAGES = {
  authSignIn: ['Signing in…', 'Verifying session…', 'Almost there…'],
  authSignUp: ['Creating account…', 'Verifying session…', 'Almost there…'],
  authOAuth: ['Connecting to Google…', 'Verifying session…', 'Almost there…'],
  authChooseRole: ['Saving your role…', 'Preparing your portal…', 'Almost there…'],
  seekerHold: ['Locking seat…', 'Preparing checkout…', 'Almost there…'],
  seekerCheckout: ['Preparing checkout…', 'Opening Stripe Sandbox…', 'Almost there…'],
  seekerConfirm: ['Processing payment…', 'Finalizing reservation…', 'Almost there…'],
  seekerCancel: ['Releasing seat…', 'Updating reservation…', 'Almost there…'],
  seekerReview: ['Saving review…', 'Updating Space rating…', 'Almost there…'],
  hostCreateSpace: [
    'Saving details…',
    'Uploading photos…',
    'Submitting for verification…',
    'Finalizing…',
  ],
  hostSave: ['Saving details…', 'Updating Space…', 'Finalizing…'],
  hostPhotos: ['Uploading photos…', 'Refreshing gallery…', 'Finalizing…'],
  hostWalkIn: ['Updating seat state…', 'Recording walk-in…', 'Finalizing…'],
  hostCheckIn: ['Verifying booking token…', 'Marking seat Occupied…', 'Finalizing…'],
  adminDecision: ['Applying decision…', 'Updating Space status…', 'Finalizing…'],
  adminModeration: ['Applying decision…', 'Updating review status…', 'Finalizing…'],
  adminRefund: ['Processing refund…', 'Updating payment record…', 'Finalizing…'],
} as const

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
