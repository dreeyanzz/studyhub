'use client'

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  User,
  X,
} from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { HostOccupiedSession } from '@/lib/data/packages'
import {
  computeOpenTimeFee,
  computeStayTracker,
  formatDurationCompact,
  formatPackageDuration,
} from '@/lib/packages/overtime'

export interface WalkInCheckOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unitLabel: string | null
  session: HostOccupiedSession | null
  isSubmitting: boolean
  errorMessage: string | null
  onConfirm: (sessionId: string) => void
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
 * World-class Front-Desk Walk-In Check-Out Receipt Dialog.
 * Shows the visitor's elapsed time, package limit, and any overtime fee to collect
 * at the counter before releasing the seat back to Available.
 */
export function WalkInCheckOutDialog({
  open,
  onOpenChange,
  unitLabel,
  session,
  isSubmitting,
  errorMessage,
  onConfirm,
}: WalkInCheckOutDialogProps) {
  if (!session || !unitLabel) return null

  const snapshot = computeStayTracker({
    checkedInAt: session.checkedInAt,
    packageDurationMinutes: session.packageDurationMinutes,
    overtimeRatePhp: session.overtimeRatePhp,
  })
  const hasOvertimeFee = snapshot.overtimeFeePhp > 0
  const openTimeFee =
    session.packageDurationMinutes === null && session.overtimeRatePhp > 0
      ? computeOpenTimeFee(snapshot.elapsedMinutes, session.overtimeRatePhp)
      : null
  const customerName = session.customerName || 'Walk-in customer'

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) onOpenChange(next)
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-w-lg overflow-hidden border border-[#102b20]/20 bg-[#ffffff] p-0 text-[#102b20] shadow-2xl"
      >
        {/* Header */}
        <div
          className={`px-6 py-5 text-[#f8f9f3] ${
            hasOvertimeFee ? 'bg-[#7a1a12]' : 'bg-[#102b20]'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#ffffff]/15 text-[#e7cb83]">
                <LogOut className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#e7cb83] uppercase">
                  Front Desk · Walk-In Check-Out
                </p>
                <DialogTitle className="mt-0.5 text-lg font-bold tracking-tight text-[#ffffff]">
                  Check Out {customerName} — Unit {unitLabel}
                </DialogTitle>
              </div>
            </div>
            <DialogClose
              disabled={isSubmitting}
              aria-label="Close walk-in check-out dialog"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-[#f8f9f3]/85 transition-colors hover:bg-[#ffffff]/15 hover:text-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83] disabled:opacity-50"
            >
              <X className="size-5" aria-hidden="true" />
            </DialogClose>
          </div>
          <DialogDescription className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
            Review the stay summary and settle any overtime balance before releasing Unit{' '}
            {unitLabel} back to Available.
          </DialogDescription>
        </div>

        <div className="space-y-4 p-6">
          {errorMessage ? (
            <Alert
              variant="destructive"
              role="alert"
              className="rounded-xl border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
            >
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {/* Receipt Breakdown */}
          <dl className="grid gap-2.5 rounded-xl border border-[#102b20]/12 bg-[#f8f9f3] p-4 text-xs text-[#102b20]">
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-[#102b20]/65">
                <User className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                Customer
              </dt>
              <dd className="font-semibold text-[#102b20]">{customerName}</dd>
            </div>

            {session.notes ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#102b20]/65">Desk note</dt>
                <dd className="font-medium text-[#102b20]/85">{session.notes}</dd>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#102b20]/65">Study package</dt>
              <dd className="font-semibold text-[#102b20]">
                {session.packageName
                  ? session.packageDurationMinutes
                    ? `${session.packageName} (${formatPackageDuration(session.packageDurationMinutes)})`
                    : session.packageName
                  : openTimeFee
                    ? `Open-time seating (₱${session.overtimeRatePhp.toLocaleString()}/hr)`
                    : 'Standard walk-in seating'}
                {typeof session.packagePricePhp === 'number' &&
                session.packagePricePhp > 0
                  ? ` · ₱${session.packagePricePhp.toLocaleString()}`
                  : ''}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 text-[#102b20]/65">
                <Clock className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                Checked in at
              </dt>
              <dd className="font-mono font-medium tabular-nums" suppressHydrationWarning>
                {formatManilaClock(session.checkedInAt)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#102b20]/10 pt-2">
              <dt className="font-medium text-[#102b20]/75">Actual time stayed</dt>
              <dd className="font-mono text-sm font-bold text-[#102b20] tabular-nums">
                {snapshot.elapsedLabel}
              </dd>
            </div>
          </dl>

          {/* Overtime or Open-Time Balance Banner */}
          {hasOvertimeFee ? (
            <div
              role="alert"
              className="rounded-xl border border-[#7a1a12]/35 bg-[#fdf3f2] p-4 text-xs text-[#7a1a12]"
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5 text-sm">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                  Collect Overtime Balance
                </span>
                <span className="font-mono text-lg tabular-nums">
                  +₱{snapshot.overtimeFeePhp.toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#7a1a12]/90">
                Exceeded package limit by{' '}
                <strong>+{formatDurationCompact(snapshot.overtimeMinutes)}</strong> (
                {snapshot.billableOvertimeHours}{' '}
                {snapshot.billableOvertimeHours === 1 ? 'hr' : 'hrs'} billed × ₱
                {session.overtimeRatePhp.toLocaleString()}/hr). Collect this balance at
                the counter before releasing the seat.
              </p>
            </div>
          ) : openTimeFee ? (
            <div className="rounded-xl border border-[#b79248]/45 bg-[#faf3de]/80 p-4 text-xs text-[#102b20]">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5 text-sm text-[#5c3d04]">
                  <Clock className="size-4 shrink-0" aria-hidden="true" />
                  Collect Open-Time Total
                </span>
                <span className="font-mono text-lg text-[#102b20] tabular-nums">
                  ₱{openTimeFee.feePhp.toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#102b20]/80">
                Billed at{' '}
                <strong>
                  {openTimeFee.billableHours}{' '}
                  {openTimeFee.billableHours === 1 ? 'hr' : 'hrs'} × ₱
                  {session.overtimeRatePhp.toLocaleString()}/hr
                </strong>{' '}
                (per started hour, 1-hour minimum). Collect this total at the counter
                before releasing Unit {unitLabel}.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#215c3f]/30 bg-[#215c3f]/10 p-3.5 text-xs text-[#102b20]">
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-[#102b20]">On time — ₱0 overtime due</p>
                <p className="mt-0.5 text-[#102b20]/75">
                  No additional overtime fee applies. Confirming check-out releases Unit{' '}
                  {unitLabel} immediately for online Seekers and walk-ins.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#102b20]/10 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#102b20]/20 bg-[#ffffff] px-4 text-sm font-semibold text-[#102b20] transition-colors hover:bg-[#f8f9f3] disabled:opacity-50"
            >
              Keep Seated
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onConfirm(session.sessionId)}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-[#ffffff] shadow-xs transition-colors disabled:opacity-60 ${
                hasOvertimeFee
                  ? 'bg-[#7a1a12] hover:bg-[#5e140e]'
                  : 'bg-[#215c3f] hover:bg-[#173c2d]'
              }`}
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>
                {hasOvertimeFee
                  ? `Confirm Check-Out (₱${snapshot.overtimeFeePhp.toLocaleString()} Collected)`
                  : openTimeFee
                    ? `Confirm Check-Out (₱${openTimeFee.feePhp.toLocaleString()} Collected)`
                    : 'Confirm Check-Out & Release Seat'}
              </span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
