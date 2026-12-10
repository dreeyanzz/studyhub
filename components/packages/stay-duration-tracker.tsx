'use client'

import { AlertTriangle, Clock, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  DEFAULT_OVERTIME_RATE_PHP,
  OVERTIME_GRACE_MINUTES,
  computeOpenTimeFee,
  computeStayTracker,
  formatPackageDuration,
} from '@/lib/packages/overtime'
import { cn } from '@/lib/utils'

interface StayDurationTrackerProps {
  checkedInAt: string
  packageName?: string | null
  packageDurationMinutes?: number | null
  overtimeRatePhp?: number | null
  variant?: 'seeker' | 'host'
  /** Optional clock override for deterministic tests. */
  initialNowMs?: number
  className?: string
}

function formatManilaClock(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

/**
 * Live ticking stay-duration & overtime countdown tracker.
 * Runs ONLY after a Seeker has checked in (`checkedInAt`).
 * Shared by Seeker's CurrentHoldCard (`variant="seeker"`) and Host's Occupancy board (`variant="host"`).
 */
export function StayDurationTracker({
  checkedInAt,
  packageName = null,
  packageDurationMinutes = null,
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  variant = 'seeker',
  initialNowMs,
  className,
}: StayDurationTrackerProps) {
  const [nowMs, setNowMs] = useState<number>(() => initialNowMs ?? Date.now())

  useEffect(() => {
    if (initialNowMs !== undefined) return
    const id = window.setInterval(() => {
      setNowMs(Date.now())
    }, 30_000)
    return () => window.clearInterval(id)
  }, [initialNowMs])

  const safeOvertimeRate =
    packageDurationMinutes !== null
      ? typeof overtimeRatePhp === 'number' && overtimeRatePhp >= 0
        ? overtimeRatePhp
        : DEFAULT_OVERTIME_RATE_PHP
      : typeof overtimeRatePhp === 'number' && overtimeRatePhp > 0
        ? overtimeRatePhp
        : 0

  const snapshot = computeStayTracker({
    checkedInAt,
    packageDurationMinutes,
    overtimeRatePhp: safeOvertimeRate,
    nowMs,
  })

  const openTimeEstimate =
    snapshot.phase === 'open_time' && safeOvertimeRate > 0
      ? computeOpenTimeFee(snapshot.elapsedMinutes, safeOvertimeRate)
      : null

  const endsAtLabel = snapshot.endsAtIso ? formatManilaClock(snapshot.endsAtIso) : null
  const displayPackage = packageName
    ? packageDurationMinutes
      ? `${packageName} (${formatPackageDuration(packageDurationMinutes)})`
      : packageName
    : 'Open-time session'

  const phaseStyles = {
    open_time: {
      container: 'border-[#102b20]/15 bg-[#f8f9f3]',
      badge: 'bg-[#102b20]/10 text-[#102b20]',
      badgeText: 'Open-time',
      bar: 'bg-[#215c3f]',
      headline: 'text-[#102b20]',
    },
    active: {
      container: 'border-[#215c3f]/25 bg-[#215c3f]/[0.05]',
      badge: 'bg-[#215c3f] text-[#f8f9f3]',
      badgeText: 'On track',
      bar: 'bg-[#215c3f]',
      headline: 'text-[#102b20]',
    },
    ending_soon: {
      container: 'border-[#b8860b]/40 bg-[#e7cb83]/20',
      badge: 'bg-[#926207] text-[#ffffff]',
      badgeText: 'Ending soon',
      bar: 'bg-[#b8860b]',
      headline: 'text-[#5c3d04]',
    },
    grace: {
      container: 'border-[#b8860b]/50 bg-[#e7cb83]/30',
      badge: 'bg-[#926207] text-[#ffffff]',
      badgeText: `${OVERTIME_GRACE_MINUTES}-min grace`,
      bar: 'bg-[#b8860b]',
      headline: 'text-[#5c3d04]',
    },
    overtime: {
      container: 'border-[#7a1a12]/40 bg-[#7a1a12]/[0.07]',
      badge: 'bg-[#7a1a12] text-[#ffffff]',
      badgeText: 'Overtime',
      bar: 'bg-[#7a1a12]',
      headline: 'text-[#7a1a12]',
    },
  }[snapshot.phase]

  if (variant === 'host') {
    return (
      <div
        className={cn(
          'rounded-xl border px-3 py-2.5 text-xs',
          phaseStyles.container,
          className,
        )}
        data-stay-phase={snapshot.phase}
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#102b20]">
            <Timer className="size-3.5 text-[#215c3f]" aria-hidden="true" />
            <span className="truncate">{displayPackage}</span>
          </span>
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
              phaseStyles.badge,
            )}
          >
            {phaseStyles.badgeText}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span
            className={cn('font-semibold', phaseStyles.headline)}
            suppressHydrationWarning
          >
            {snapshot.phase === 'open_time'
              ? `Seated ${snapshot.elapsedLabel}`
              : snapshot.remainingLabel}
          </span>
          {endsAtLabel ? (
            <span className="text-[11px] text-[#102b20]/65" suppressHydrationWarning>
              Ends {endsAtLabel}
            </span>
          ) : openTimeEstimate ? (
            <span
              className="text-[11px] font-semibold text-[#215c3f]"
              suppressHydrationWarning
            >
              Est. ₱{openTimeEstimate.feePhp.toLocaleString()} · ₱
              {safeOvertimeRate.toLocaleString()}/hr
            </span>
          ) : null}
        </div>

        {snapshot.progressPercent !== null ? (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#102b20]/10">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                phaseStyles.bar,
              )}
              style={{ width: `${snapshot.progressPercent}%` }}
            />
          </div>
        ) : null}

        {snapshot.phase === 'overtime' && snapshot.overtimeFeePhp > 0 ? (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-[#7a1a12] px-2.5 py-1.5 text-[11px] font-semibold text-[#ffffff]">
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
              Overtime fee due
            </span>
            <span className="tabular-nums">
              +₱{snapshot.overtimeFeePhp.toLocaleString()}
            </span>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div
      className={cn('rounded-xl border p-4', phaseStyles.container, className)}
      data-stay-phase={snapshot.phase}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[#102b20]/10 text-[#102b20]">
            <Clock className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#102b20]/60 uppercase">
              Appointed Stay Tracker
            </p>
            <p className="text-sm font-semibold text-[#102b20]">{displayPackage}</p>
          </div>
        </div>

        <span
          className={cn(
            'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
            phaseStyles.badge,
          )}
        >
          {phaseStyles.badgeText}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <p
          className={cn(
            'text-2xl font-bold tracking-tight tabular-nums',
            phaseStyles.headline,
          )}
          suppressHydrationWarning
        >
          {snapshot.phase === 'open_time'
            ? snapshot.elapsedLabel
            : snapshot.remainingLabel}
        </p>

        <div
          className="text-right text-xs text-[#102b20]/70 tabular-nums"
          suppressHydrationWarning
        >
          {snapshot.phase !== 'open_time' ? (
            <p>Elapsed: {snapshot.elapsedLabel}</p>
          ) : null}
          {endsAtLabel ? <p>Scheduled end: {endsAtLabel}</p> : null}
          {openTimeEstimate ? (
            <p className="font-semibold text-[#215c3f]">
              Rate: ₱{safeOvertimeRate.toLocaleString()}/hr
            </p>
          ) : null}
        </div>
      </div>

      {openTimeEstimate ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-[#215c3f]/20 bg-[#215c3f]/[0.06] px-3 py-2 text-xs text-[#102b20]">
          <span>
            Running Open-time total ({openTimeEstimate.billableHours}{' '}
            {openTimeEstimate.billableHours === 1 ? 'hr' : 'hrs'} × ₱
            {safeOvertimeRate.toLocaleString()}/hr)
          </span>
          <span className="font-bold text-[#215c3f] tabular-nums">
            ₱{openTimeEstimate.feePhp.toLocaleString()}
          </span>
        </div>
      ) : null}

      {snapshot.progressPercent !== null ? (
        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#102b20]/12"
          role="progressbar"
          aria-label="Stay time elapsed"
          aria-valuenow={snapshot.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              phaseStyles.bar,
            )}
            style={{ width: `${snapshot.progressPercent}%` }}
          />
        </div>
      ) : null}

      {snapshot.phase === 'ending_soon' ? (
        <p className="mt-3 text-xs font-medium text-[#5c3d04]">
          Your package ends soon. Please prepare to check out on time to avoid overtime
          charges
          {safeOvertimeRate > 0
            ? ` (₱${safeOvertimeRate.toLocaleString()}/hr after ${OVERTIME_GRACE_MINUTES}-min grace).`
            : '.'}
        </p>
      ) : null}

      {snapshot.phase === 'grace' ? (
        <p className="mt-3 text-xs font-medium text-[#5c3d04]">
          Your package time has ended. You are inside the {OVERTIME_GRACE_MINUTES}-minute
          grace period — check out now to avoid overtime charges.
        </p>
      ) : null}

      {snapshot.phase === 'overtime' ? (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-[#7a1a12]/30 bg-[#7a1a12] px-3.5 py-2.5 text-xs text-[#ffffff]"
        >
          <div className="flex items-center justify-between gap-2 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              Overtime exceeded ({snapshot.overtimeLabel})
            </span>
            {snapshot.overtimeFeePhp > 0 ? (
              <span className="text-sm font-bold tabular-nums">
                +₱{snapshot.overtimeFeePhp.toLocaleString()}
              </span>
            ) : null}
          </div>
          {snapshot.overtimeFeePhp > 0 ? (
            <p className="mt-1 text-[#ffffff]/90">
              Additional overtime payment ({snapshot.billableOvertimeHours}{' '}
              {snapshot.billableOvertimeHours === 1 ? 'hr' : 'hrs'} × ₱
              {safeOvertimeRate.toLocaleString()}/hr) must be settled at the front desk
              when you check out.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
