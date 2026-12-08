import { Clock, ShieldAlert, Sparkles } from 'lucide-react'

import type { SpacePackage } from '@/lib/data/packages'
import {
  DEFAULT_OVERTIME_RATE_PHP,
  OVERTIME_GRACE_MINUTES,
  formatPackageDuration,
} from '@/lib/packages/overtime'
import { cn } from '@/lib/utils'

interface SpaceRateCardProps {
  packages: Pick<
    SpacePackage,
    'category' | 'name' | 'duration_minutes' | 'price_php' | 'subtitle'
  >[]
  overtimeRatePhp?: number | null
  compact?: boolean
  className?: string
  title?: string
}

/**
 * Editorial rate menu displaying a Host's configured seating packages grouped by category,
 * alongside the Space's strict stay-duration & overtime regulation footer.
 * Shared across the Seeker Space profile, Host live preview, and Admin inspection dialog.
 */
export function SpaceRateCard({
  packages,
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  compact = false,
  className,
  title = 'Rates & Packages',
}: SpaceRateCardProps) {
  const safeOvertimeRate =
    typeof overtimeRatePhp === 'number' && overtimeRatePhp >= 0
      ? overtimeRatePhp
      : DEFAULT_OVERTIME_RATE_PHP

  // Group packages by category while preserving order
  const groups = new Map<
    string,
    Pick<
      SpacePackage,
      'category' | 'name' | 'duration_minutes' | 'price_php' | 'subtitle'
    >[]
  >()
  for (const pkg of packages) {
    const key = pkg.category.trim() || 'Standard Desk'
    const existing = groups.get(key)
    if (existing) {
      existing.push(pkg)
    } else {
      groups.set(key, [pkg])
    }
  }

  return (
    <section
      aria-label={title}
      className={cn(
        'overflow-hidden rounded-2xl border border-[#102b20]/15 bg-[#ffffff] shadow-[0_12px_32px_rgba(16,43,32,0.06)]',
        className,
      )}
    >
      {/* Editorial Deep Pine Header */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 bg-[#102b20] text-[#f8f9f3]',
          compact ? 'px-4 py-3' : 'px-5 py-4 sm:px-6',
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#e7cb83]/15 text-[#e7cb83]">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              className={cn(
                'font-semibold tracking-tight text-[#f8f9f3]',
                compact ? 'text-sm' : 'text-base',
              )}
            >
              {title}
            </h2>
            <p className="text-xs text-[#f8f9f3]/70">
              {packages.length > 0
                ? 'Choose a pass when booking. Timer starts only upon QR check-in.'
                : 'Open-time seating — standard walk-in rates apply on-site.'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7cb83]/40 bg-[#e7cb83]/15 px-3 py-1 text-xs font-medium text-[#e7cb83]">
          <Clock className="size-3.5" aria-hidden="true" />
          {safeOvertimeRate > 0
            ? `Overtime ₱${safeOvertimeRate.toLocaleString()}/hr`
            : 'No overtime fee'}
        </span>
      </div>

      {/* Body */}
      <div className={cn('space-y-5 bg-[#f8f9f3]/60', compact ? 'p-4' : 'p-5 sm:p-6')}>
        {packages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#102b20]/20 bg-[#ffffff] px-4 py-5 text-center">
            <p className="text-sm font-medium text-[#102b20]">Open-time seating</p>
            <p className="mt-1 text-xs text-[#102b20]/65">
              This Space has not published fixed duration packages yet. You can still hold
              a seat and pay standard rates at the front desk.
            </p>
          </div>
        ) : (
          Array.from(groups.entries()).map(([category, items]) => (
            <div key={category} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#215c3f]" aria-hidden="true" />
                <h3 className="text-xs font-semibold tracking-[0.14em] text-[#215c3f] uppercase">
                  {category}
                </h3>
                <div className="h-px flex-1 bg-[#102b20]/10" />
              </div>

              <div
                className={cn('grid gap-2.5', compact ? 'grid-cols-1' : 'sm:grid-cols-2')}
              >
                {items.map((pkg, idx) => (
                  <div
                    key={`${category}-${pkg.name}-${idx}`}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-[#102b20]/12 bg-[#ffffff] px-4 py-3.5 transition-colors hover:border-[#215c3f]/40"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#102b20]">
                          {pkg.name}
                        </span>
                        <span className="inline-flex items-center rounded-md bg-[#215c3f]/10 px-2 py-0.5 text-[11px] font-medium text-[#215c3f]">
                          {formatPackageDuration(pkg.duration_minutes)}
                        </span>
                      </div>
                      {pkg.subtitle ? (
                        <p className="text-xs text-[#102b20]/65">{pkg.subtitle}</p>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-base font-bold text-[#102b20] tabular-nums">
                        ₱{pkg.price_php.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-[#102b20]/55">
                        {pkg.price_php > 0 ? 'via Stripe' : 'free pass'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {/* Strict Time & Overtime Regulation Footer */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[#7a1a12]/20 bg-[#7a1a12]/[0.04] px-3.5 py-3 text-xs text-[#102b20]/85">
          <ShieldAlert
            className="mt-0.5 size-4 shrink-0 text-[#7a1a12]"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold text-[#7a1a12]">
              Time Limit &amp; Overtime Policy
            </p>
            <p className="leading-relaxed text-[#102b20]/75">
              Your appointed stay timer starts only after your QR check-in is scanned at
              the desk.
              {safeOvertimeRate > 0 ? (
                <>
                  {' '}
                  Staying past your package duration (after a {OVERTIME_GRACE_MINUTES}
                  -minute grace period) incurs an additional{' '}
                  <strong className="font-semibold text-[#7a1a12]">
                    ₱{safeOvertimeRate.toLocaleString()}/hr
                  </strong>{' '}
                  (billed per started hour), payable at the front desk upon checkout.
                </>
              ) : (
                ' Please check out promptly when your session ends so the seat is freed for others.'
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
