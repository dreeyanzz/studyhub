'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { useReducedMotion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

import { useProgressiveActionLabel } from '@/hooks/use-progressive-action'
import { cn } from '@/lib/utils'

/**
 * Branded Worq live-status banner for multi-stage async progress ([O1]).
 * Uses Deep Pine (#102b20), Emerald (#215c3f), and Warm Cream (#f8f9f3),
 * and respects prefers-reduced-motion.
 */
export function ProgressiveActionBanner({
  pending,
  stages,
  className,
}: {
  pending: boolean
  stages: readonly string[]
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const label = useProgressiveActionLabel(pending, stages)

  if (!pending || !label) return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'flex items-center gap-2.5 rounded-[12px] border border-[#215c3f]/25 bg-[#eff4e8] px-3.5 py-2.5 text-xs font-semibold text-[#102b20]',
        className,
      )}
    >
      <Loader2
        aria-hidden="true"
        className={cn(
          'size-4 shrink-0 text-[#215c3f]',
          !shouldReduceMotion && 'animate-spin',
        )}
      />
      <span>{label}</span>
    </div>
  )
}

/**
 * Form submit button powered by `useFormStatus()` that prevents double-clicks
 * and cycles through contextual multi-stage copy while submitting ([O1]).
 */
export function ProgressiveSubmitButton({
  idleLabel,
  stages,
  trailingIcon,
  className,
  disabled = false,
  testId,
}: {
  idleLabel: ReactNode
  stages: readonly string[]
  trailingIcon?: ReactNode
  className?: string
  disabled?: boolean
  testId?: string
}) {
  const { pending } = useFormStatus()
  const shouldReduceMotion = useReducedMotion()
  const activeLabel = useProgressiveActionLabel(pending, stages)

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      data-testid={testId}
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-2 transition-colors disabled:cursor-not-allowed disabled:opacity-65',
        className,
      )}
    >
      {pending ? (
        <>
          <Loader2
            aria-hidden="true"
            className={cn('size-4 shrink-0', !shouldReduceMotion && 'animate-spin')}
          />
          <span role="status" aria-live="polite">
            {activeLabel}
          </span>
        </>
      ) : (
        <>
          <span>{idleLabel}</span>
          {trailingIcon}
        </>
      )}
    </button>
  )
}
