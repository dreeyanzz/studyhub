'use client'

import { Clock, Loader2, ShieldAlert, Sparkles, UserPlus, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SpacePackage } from '@/lib/data/packages'
import {
  DEFAULT_OVERTIME_RATE_PHP,
  OVERTIME_GRACE_MINUTES,
  formatPackageDuration,
} from '@/lib/packages/overtime'
import type { SeatMapUnit } from '@/lib/seat-map/grid'

export interface WalkInCheckInDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  spaceId: string
  unit: SeatMapUnit | null
  packages: SpacePackage[]
  overtimeRatePhp: number
  allowsOpenTime?: boolean
  openTimeRatePhp?: number | null
  isSubmitting: boolean
  errorMessage: string | null
  onSubmit: (payload: {
    unitId: string
    customerName: string
    packageId: string | null
    notes: string | null
  }) => void
}

/**
 * World-class Front-Desk Walk-In Check-In Dialog.
 * Lets Host staff record a walk-in visitor's name, pick a Space rate package (or Open-time),
 * review the exact desk payment & overtime policy, and start the live stay timer in one tap.
 */
export function WalkInCheckInDialog({
  open,
  onOpenChange,
  spaceId,
  unit,
  packages,
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  allowsOpenTime = false,
  openTimeRatePhp = null,
  isSubmitting,
  errorMessage,
  onSubmit,
}: WalkInCheckInDialogProps) {
  const [customerName, setCustomerName] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedPackageId, setSelectedPackageId] = useState<string>(() =>
    packages.length > 0 ? (packages[0]?.id ?? '') : '',
  )
  const [localError, setLocalError] = useState<string | null>(null)

  if (!unit) return null

  const hasOpenTime = Boolean(allowsOpenTime)
  const safeOpenTimeRate =
    typeof openTimeRatePhp === 'number' && openTimeRatePhp >= 0 ? openTimeRatePhp : 0
  const selectedPackage = packages.find((p) => p.id === selectedPackageId) ?? null
  const safeOvertimeRate =
    typeof overtimeRatePhp === 'number' && overtimeRatePhp >= 0
      ? overtimeRatePhp
      : DEFAULT_OVERTIME_RATE_PHP

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!unit) return
    const trimmedName = customerName.trim()
    if (!trimmedName) {
      setLocalError('Enter the walk-in customer’s name before checking them in.')
      return
    }
    setLocalError(null)
    onSubmit({
      unitId: unit.id,
      customerName: trimmedName,
      packageId: selectedPackageId ? selectedPackageId : null,
      notes: notes.trim() ? notes.trim() : null,
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) {
          if (!next) {
            setCustomerName('')
            setNotes('')
            setLocalError(null)
          }
          onOpenChange(next)
        }
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[90dvh] max-w-xl overflow-hidden border border-[#102b20]/20 bg-[#ffffff] p-0 text-[#102b20] shadow-2xl"
      >
        {/* Editorial Deep Pine Front-Desk Header */}
        <div className="bg-[#102b20] px-6 py-5 text-[#f8f9f3]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#e7cb83]/18 text-[#e7cb83]">
                <UserPlus className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#e7cb83] uppercase">
                  Front Desk · Walk-In Check-In
                </p>
                <DialogTitle className="mt-0.5 text-lg font-bold tracking-tight text-[#f8f9f3]">
                  Seat Walk-In at Unit {unit.label}
                </DialogTitle>
              </div>
            </div>
            <DialogClose
              disabled={isSubmitting}
              aria-label="Close walk-in check-in dialog"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-[#f8f9f3]/85 transition-colors hover:bg-[#ffffff]/15 hover:text-[#ffffff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83] disabled:opacity-50"
            >
              <X className="size-5" aria-hidden="true" />
            </DialogClose>
          </div>
          <DialogDescription className="mt-2 text-xs leading-relaxed text-[#f8f9f3]/75">
            Enter the visitor&apos;s name and chosen study pass. Their seat turns Occupied
            and the stay countdown starts immediately.
          </DialogDescription>
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="max-h-[70dvh] space-y-5 overflow-y-auto p-6"
        >
          {localError || errorMessage ? (
            <Alert
              variant="destructive"
              role="alert"
              className="rounded-xl border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
            >
              <AlertDescription>{localError ?? errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {/* Step 1: Visitor Identity */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label
                htmlFor="walkin-customer-name"
                className="text-xs font-semibold text-[#102b20]"
              >
                Customer name <span className="text-[#7a1a12]">*</span>
              </Label>
              <Input
                id="walkin-customer-name"
                value={customerName}
                onChange={(e) => {
                  setLocalError(null)
                  setCustomerName(e.target.value)
                }}
                placeholder="e.g. Juan Dela Cruz"
                maxLength={80}
                required
                className="min-h-12 border-[#102b20]/20 bg-[#ffffff] text-[#102b20]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label
                htmlFor="walkin-desk-notes"
                className="text-xs font-semibold text-[#102b20]"
              >
                Desk note (optional)
              </Label>
              <Input
                id="walkin-desk-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Cash paid · Student ID left at counter"
                maxLength={160}
                className="min-h-12 border-[#102b20]/20 bg-[#ffffff] text-[#102b20]"
              />
            </div>
          </div>

          {/* Step 2: Rate Package Selection */}
          <fieldset className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-xs font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                Choose Study Package
              </legend>
              <Link
                href={`/host/spaces/${spaceId}/packages`}
                className="text-xs font-semibold text-[#215c3f] underline underline-offset-4 hover:text-[#102b20]"
              >
                Manage packages →
              </Link>
            </div>

            <div className="grid gap-2">
              {packages.map((pkg) => {
                const checked = selectedPackageId === pkg.id
                const perHr =
                  pkg.duration_minutes >= 15 && pkg.price_php > 0
                    ? Math.round((pkg.price_php / pkg.duration_minutes) * 60)
                    : null
                return (
                  <label
                    key={pkg.id}
                    htmlFor={`walkin-pkg-${pkg.id}`}
                    className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      checked
                        ? 'border-[#215c3f] bg-[#215c3f]/10 text-[#102b20]'
                        : 'border-[#102b20]/15 bg-[#f8f9f3]/70 text-[#102b20] hover:border-[#215c3f]/45'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        id={`walkin-pkg-${pkg.id}`}
                        type="radio"
                        name="walkInPackage"
                        value={pkg.id}
                        checked={checked}
                        onChange={() => setSelectedPackageId(pkg.id)}
                        className="size-4 shrink-0 accent-[#215c3f]"
                      />
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold text-[#102b20]">
                          {pkg.name}{' '}
                          <span className="ml-1 inline-flex rounded-md bg-[#102b20] px-1.5 py-0.5 text-[10px] font-semibold text-[#e7cb83]">
                            {formatPackageDuration(pkg.duration_minutes)}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#102b20]/65">
                          {pkg.category}
                          {perHr ? ` · ≈ ₱${perHr.toLocaleString()}/hr` : ''}
                          {pkg.subtitle ? ` · ${pkg.subtitle}` : ''}
                        </span>
                      </span>
                    </span>

                    <span className="shrink-0 font-mono text-sm font-bold text-[#102b20] tabular-nums">
                      ₱{pkg.price_php.toLocaleString()}
                    </span>
                  </label>
                )
              })}

              {hasOpenTime ? (
                <label
                  htmlFor="walkin-pkg-open-time"
                  className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    selectedPackageId === ''
                      ? 'border-[#215c3f] bg-[#215c3f]/10 text-[#102b20]'
                      : 'border-[#102b20]/15 bg-[#f8f9f3]/70 text-[#102b20] hover:border-[#215c3f]/45'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <input
                      id="walkin-pkg-open-time"
                      type="radio"
                      name="walkInPackage"
                      value=""
                      checked={selectedPackageId === ''}
                      onChange={() => setSelectedPackageId('')}
                      className="size-4 shrink-0 accent-[#215c3f]"
                    />
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold text-[#102b20]">
                        Open-time seating (pay-as-you-stay)
                      </span>
                      <span className="text-[11px] font-normal text-[#102b20]/65">
                        Billed per started hour from arrival (1-hour minimum); settled at
                        check-out
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-sm font-bold text-[#102b20] tabular-nums">
                    ₱{safeOpenTimeRate.toLocaleString()}/hr
                  </span>
                </label>
              ) : packages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#102b20]/20 bg-[#f8f9f3] px-3.5 py-3 text-xs text-[#102b20]/75">
                  No rate packages configured yet. Standard walk-in occupancy will be
                  logged — or{' '}
                  <Link
                    href={`/host/spaces/${spaceId}/packages`}
                    className="font-semibold text-[#215c3f] underline underline-offset-4"
                  >
                    configure packages / Open-time
                  </Link>
                  .
                </div>
              ) : null}
            </div>
          </fieldset>

          {/* Desk Summary Strip */}
          <div className="rounded-xl border border-[#102b20]/15 bg-[#f8f9f3] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#102b20]">
                <Sparkles className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                {selectedPackage
                  ? 'Collect at front desk now'
                  : hasOpenTime
                    ? 'Open-time hourly rate'
                    : 'Walk-in seating'}
              </span>
              <span className="font-mono text-base font-bold text-[#102b20] tabular-nums">
                {selectedPackage
                  ? `₱${selectedPackage.price_php.toLocaleString()}`
                  : hasOpenTime
                    ? `₱${safeOpenTimeRate.toLocaleString()}/hr`
                    : 'Settled on-site'}
              </span>
            </div>
            <div className="mt-2 flex items-start gap-2 border-t border-[#102b20]/10 pt-2 text-[11px] text-[#102b20]/75">
              {selectedPackage ? (
                <>
                  <ShieldAlert
                    className="mt-0.5 size-3.5 shrink-0 text-[#7a1a12]"
                    aria-hidden="true"
                  />
                  <span>
                    Timer starts immediately for{' '}
                    <strong>
                      {formatPackageDuration(selectedPackage.duration_minutes)}
                    </strong>
                    . Overtime after the {OVERTIME_GRACE_MINUTES}-min grace period bills{' '}
                    <strong className="text-[#7a1a12]">
                      ₱{safeOvertimeRate.toLocaleString()}/hr
                    </strong>{' '}
                    upon check-out.
                  </span>
                </>
              ) : hasOpenTime ? (
                <>
                  <Clock
                    className="mt-0.5 size-3.5 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
                  <span>
                    Running Open-time total updates live at{' '}
                    <strong>₱{safeOpenTimeRate.toLocaleString()}/hr</strong> (per started
                    hour, 1-hour minimum) until you check out this visitor from Unit{' '}
                    {unit.label}.
                  </span>
                </>
              ) : (
                <>
                  <Clock
                    className="mt-0.5 size-3.5 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
                  <span>
                    Elapsed duration will be tracked live until you check out this visitor
                    from Unit {unit.label}.
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#102b20]/10 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#102b20]/20 bg-[#ffffff] px-4 text-sm font-semibold text-[#102b20] transition-colors hover:bg-[#f8f9f3] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#215c3f] px-5 text-sm font-semibold text-[#ffffff] shadow-xs transition-colors hover:bg-[#173c2d] disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>Check In &amp; Start Timer</span>
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
