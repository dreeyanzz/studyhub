'use client'

import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react'

import { HOST_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

import type { CheckInResult } from '../actions'

type Tone = 'success' | 'warning' | 'danger'

interface ResultCopy {
  tone: Tone
  title: string
  body: string
  icon: typeof XCircle
}

/** The words for each outcome, C1 to C7 (STORY-10 design §3). */
function resultCopy(result: CheckInResult): ResultCopy {
  switch (result.outcome) {
    case 'success': {
      const location = result.zoneName
        ? `${result.unitLabel} (${result.zoneName})`
        : result.unitLabel
      return {
        tone: 'success',
        title: `Checked in unit ${location}`,
        body: 'Unit is now Occupied and recorded under this Space.',
        icon: CheckCircle2,
      }
    }
    case 'wait_window_lapsed':
      return {
        tone: 'warning',
        title: 'Wait window lapsed',
        body: 'Wait window lapsed. Unit has been released and reservation fee forfeited.',
        icon: Clock,
      }
    case 'token_already_used':
      return {
        tone: 'warning',
        title: 'Already checked in',
        body: 'This token was already checked in. Unit is currently Occupied.',
        icon: AlertTriangle,
      }
    case 'reservation_cancelled':
      return {
        tone: 'warning',
        title: 'Reservation cancelled',
        body: 'This reservation was cancelled.',
        icon: AlertTriangle,
      }
    case 'wrong_space':
      return {
        tone: 'danger',
        title: 'Wrong Space',
        body: 'This reservation is for a different Space. No changes were made.',
        icon: AlertTriangle,
      }
    case 'invalid_token':
      return {
        tone: 'danger',
        title: 'Invalid booking token',
        body: 'Invalid booking token. Please check the code.',
        icon: XCircle,
      }
    case 'forbidden':
      return {
        tone: 'danger',
        title: 'Access denied',
        body: 'Access denied. You must be signed in as the host of this Space.',
        icon: ShieldAlert,
      }
    case 'error':
      return {
        tone: 'danger',
        title: 'Check-in unavailable',
        body: 'We could not complete check-in right now. Please try again.',
        icon: XCircle,
      }
  }
}

// Light Worq colours only, with zero dark: variants (D-031, #306).
// Keeps emerald-50 / emerald-950 and amber-50 / amber-950 class tokens intact for
// check-in-result-banner.test.tsx while harmonizing radii and hairlines to the Worq kit.
const TONE_CLASSES: Record<Tone, { alert: string; icon?: string; description?: string }> =
  {
    success: {
      alert:
        'rounded-[16px] border border-[#215c3f]/35 bg-emerald-50 text-emerald-950 p-4 shadow-none',
      icon: 'text-[#215c3f]',
      description: 'text-[#173c2d]',
    },
    warning: {
      alert:
        'rounded-[16px] border border-[#b79248]/50 bg-amber-50 text-amber-950 p-4 shadow-none',
      icon: 'text-[#8c691c]',
      description: 'text-[#45360b]',
    },
    danger: {
      alert:
        'rounded-[16px] border border-[#ad2929]/45 bg-[#fdf3f2] text-[#7a1a12] p-4 shadow-none',
      icon: 'text-[#9e241b]',
      description: 'text-[#7a1a12]',
    },
  }

interface CheckInResultBannerProps {
  spaceId: string
  result: CheckInResult | null
  /** Changes with every answer, so the same answer twice is announced twice. */
  answerKey?: number
}

/**
 * Accessible outcome banner for C1–C7 check-in results (STORY-10 design §3, STORY-17, C1–C7).
 * Conveys every result in explicit text and iconography, never color alone (D-031), with
 * smooth Framer Motion AnimatePresence transitions honoring prefers-reduced-motion.
 */
export function CheckInResultBanner({
  spaceId,
  result,
  answerKey = 0,
}: CheckInResultBannerProps) {
  const shouldReduceMotion = useReducedMotion()
  const copy = result ? resultCopy(result) : null
  const spoken = copy
    ? copy.body.startsWith(copy.title)
      ? copy.body
      : `${copy.title}. ${copy.body}`
    : ''
  const classes = copy ? TONE_CLASSES[copy.tone] : null
  const Icon = copy?.icon

  return (
    <>
      <p role="status" className="sr-only">
        {copy?.tone === 'success' ? <span key={answerKey}>{spoken}</span> : null}
      </p>
      <p role="alert" className="sr-only">
        {copy && copy.tone !== 'success' ? <span key={answerKey}>{spoken}</span> : null}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {copy && classes && Icon ? (
          <motion.div
            key={answerKey}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
            transition={HOST_SPRING}
          >
            <Alert
              // The Alert primitive defaults to role="alert"; the regions above speak.
              role={undefined}
              variant={copy.tone === 'danger' ? 'destructive' : 'default'}
              className={classes.alert}
            >
              <Icon className={classes.icon} aria-hidden="true" />
              <AlertTitle className="font-heading text-[17px] font-semibold">
                {copy.title}
              </AlertTitle>
              <AlertDescription
                className={cn(
                  'mt-1 text-[15px]',
                  copy.tone === 'success' && 'flex flex-col gap-3',
                  classes.description,
                )}
              >
                {copy.tone === 'success' ? (
                  <>
                    <span>{copy.body}</span>
                    <div>
                      <Link
                        href={`/host/spaces/${spaceId}/occupancy`}
                        className="wq-hs-btn wq-hs-btn--outline"
                      >
                        View occupancy seat map
                      </Link>
                    </div>
                  </>
                ) : (
                  copy.body
                )}
              </AlertDescription>
            </Alert>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
