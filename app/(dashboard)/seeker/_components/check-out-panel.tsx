'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Clock } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DEFAULT_OVERTIME_RATE_PHP,
  computeOpenTimeFee,
  computeStayTracker,
  formatDurationCompact,
  formatPackageDuration,
} from '@/lib/packages/overtime'

import {
  WRAPPING_BUTTON,
  buttonLinkClass,
} from '../reservations/[id]/_components/reservation-status-view'
import { INTERACTIVE_SPRING } from './bento-motion'

const MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.9,
}

function ConfirmCheckOutButton() {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" disabled={pending} className={WRAPPING_BUTTON}>
      {pending ? 'Checking out…' : 'Check Out'}
    </Button>
  )
}

interface CheckOutPanelProps {
  unitLabel: string
  checkedInAt: string | null
  packageName: string | null
  packageDurationMinutes: number | null
  overtimeRatePhp: number | null
  initialConfirming?: boolean
  action: () => Promise<void>
}

/**
 * Instant client-side Check Out confirmation toggle for an occupied hold.
 * Smoothly expands/collapses height and glides the primary Check Out button
 * into place with Framer Motion `layoutId` (respecting `prefers-reduced-motion`).
 */
export function CheckOutPanel({
  unitLabel,
  checkedInAt,
  packageName,
  packageDurationMinutes,
  overtimeRatePhp,
  initialConfirming = false,
  action,
}: CheckOutPanelProps) {
  const shouldReduce = useReducedMotion()
  const [confirming, setConfirming] = useState(initialConfirming)

  const checkoutSnap =
    confirming && checkedInAt
      ? computeStayTracker({
          checkedInAt,
          packageDurationMinutes: packageDurationMinutes ?? null,
          overtimeRatePhp: overtimeRatePhp ?? DEFAULT_OVERTIME_RATE_PHP,
        })
      : null

  const openTimeDue =
    checkoutSnap && !packageDurationMinutes && overtimeRatePhp && overtimeRatePhp > 0
      ? computeOpenTimeFee(checkoutSnap.elapsedMinutes, overtimeRatePhp)
      : null

  return (
    <LayoutGroup id={`checkout-panel-${unitLabel}`}>
      <motion.div
        layout={!shouldReduce}
        transition={shouldReduce ? { duration: 0 } : MORPH_SPRING}
        className="overflow-hidden"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {confirming ? (
            <motion.div
              key="confirm"
              layout={!shouldReduce}
              role="region"
              aria-labelledby="checkout-confirm-heading"
              className="wq-sk-hold-confirm"
              initial={shouldReduce ? false : { opacity: 0, scale: 0.98, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={shouldReduce ? undefined : { opacity: 0, scale: 0.98, y: -4 }}
              transition={shouldReduce ? { duration: 0 } : MORPH_SPRING}
            >
              <motion.div
                initial={shouldReduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  shouldReduce ? { duration: 0 } : { ...MORPH_SPRING, delay: 0.04 }
                }
                className="space-y-2"
              >
                <h3
                  id="checkout-confirm-heading"
                  className="font-heading text-base font-semibold text-[#173c2d]"
                >
                  Check out of {unitLabel}?
                </h3>
                <p className="m-0 text-sm leading-relaxed text-[#3c4d41]">
                  Are you ready to leave? This will release unit {unitLabel} for other
                  Seekers.
                </p>
              </motion.div>

              {checkoutSnap && checkoutSnap.overtimeFeePhp > 0 ? (
                <div
                  role="alert"
                  className="rounded-xl border border-[#7a1a12]/35 bg-[#fdf3f2] p-3.5 text-xs text-[#7a1a12]"
                >
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                    Overtime Payment Due at Front Desk
                  </p>
                  <dl className="mt-2 grid gap-1 text-[#102b20]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#102b20]/70">Selected package</dt>
                      <dd className="font-medium">
                        {packageName ?? 'Study pass'} (
                        {packageDurationMinutes
                          ? formatPackageDuration(packageDurationMinutes)
                          : 'Timed'}
                        )
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#102b20]/70">Actual time stayed</dt>
                      <dd className="font-mono font-medium tabular-nums">
                        {checkoutSnap.elapsedLabel}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#102b20]/70">Overtime exceeded</dt>
                      <dd className="font-mono font-semibold text-[#7a1a12] tabular-nums">
                        +{formatDurationCompact(checkoutSnap.overtimeMinutes)} (
                        {checkoutSnap.billableOvertimeHours}{' '}
                        {checkoutSnap.billableOvertimeHours === 1 ? 'hr' : 'hrs'} billed)
                      </dd>
                    </div>
                    <div className="mt-1 flex justify-between gap-2 border-t border-[#7a1a12]/20 pt-1.5 text-sm font-bold text-[#7a1a12]">
                      <dt>Additional overtime due</dt>
                      <dd className="tabular-nums">
                        ₱{checkoutSnap.overtimeFeePhp.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[11px] text-[#7a1a12]/90">
                    Please settle this overtime balance with the Host at the front desk
                    before leaving.
                  </p>
                </div>
              ) : openTimeDue ? (
                <div className="rounded-xl border border-[#b79248]/45 bg-[#faf3de]/80 p-3.5 text-xs text-[#102b20]">
                  <p className="flex items-center gap-1.5 font-semibold text-[#5c3d04]">
                    <Clock className="size-4 shrink-0" aria-hidden="true" />
                    Open-Time Balance Due at Front Desk
                  </p>
                  <dl className="mt-2 grid gap-1 text-[#102b20]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#102b20]/70">Actual time stayed</dt>
                      <dd className="font-mono font-medium tabular-nums">
                        {checkoutSnap?.elapsedLabel}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#102b20]/70">Open-time rate</dt>
                      <dd className="font-mono font-medium tabular-nums">
                        {openTimeDue.billableHours}{' '}
                        {openTimeDue.billableHours === 1 ? 'hr' : 'hrs'} × ₱
                        {overtimeRatePhp?.toLocaleString()}/hr
                      </dd>
                    </div>
                    <div className="mt-1 flex justify-between gap-2 border-t border-[#b79248]/30 pt-1.5 text-sm font-bold text-[#102b20]">
                      <dt>Open-time total due</dt>
                      <dd className="tabular-nums">
                        ₱{openTimeDue.feePhp.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-[11px] text-[#102b20]/80">
                    Please settle this Open-time total with the Host at the front desk
                    before leaving.
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-3 pt-1">
                <motion.form
                  layoutId={shouldReduce ? undefined : 'checkout-primary-btn'}
                  transition={shouldReduce ? { duration: 0 } : MORPH_SPRING}
                  action={action}
                >
                  <ConfirmCheckOutButton />
                </motion.form>
                <motion.div
                  initial={shouldReduce ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={
                    shouldReduce
                      ? { duration: 0 }
                      : { ...INTERACTIVE_SPRING, delay: 0.06 }
                  }
                >
                  <a
                    href="/seeker"
                    onClick={(event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey ||
                        event.button !== 0
                      ) {
                        return
                      }
                      event.preventDefault()
                      setConfirming(false)
                    }}
                    className={buttonLinkClass('outline')}
                  >
                    Stay checked in
                  </a>
                </motion.div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="trigger"
              layout={!shouldReduce}
              className="pt-1"
              initial={shouldReduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduce ? undefined : { opacity: 0 }}
              transition={shouldReduce ? { duration: 0 } : MORPH_SPRING}
            >
              <motion.div
                layoutId={shouldReduce ? undefined : 'checkout-primary-btn'}
                transition={shouldReduce ? { duration: 0 } : MORPH_SPRING}
                className="inline-block"
              >
                <a
                  href="/seeker?checkout=1"
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey ||
                      event.button !== 0
                    ) {
                      return
                    }
                    event.preventDefault()
                    setConfirming(true)
                  }}
                  className={buttonLinkClass()}
                >
                  Check Out
                </a>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  )
}
