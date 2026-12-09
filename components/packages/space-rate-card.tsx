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
  allowsOpenTime?: boolean
  openTimeRatePhp?: number | null
  compact?: boolean
  className?: string
  title?: string
}

/**
 * Editorial rate menu displaying a Host's configured seating packages grouped by category,
 * optional opt-in Open-time hourly rate, and the Space's strict stay-duration & overtime footer.
 * Shared across the Seeker Space profile, Host live preview, and Admin inspection dialog.
 */
export function SpaceRateCard({
  packages,
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  allowsOpenTime = false,
  openTimeRatePhp = null,
  compact = false,
  className,
  title = 'Rates & Packages',
}: SpaceRateCardProps) {
  const safeOvertimeRate =
    typeof overtimeRatePhp === 'number' && overtimeRatePhp >= 0
      ? overtimeRatePhp
      : DEFAULT_OVERTIME_RATE_PHP
  const hasOpenTime = Boolean(allowsOpenTime)
  const safeOpenTimeRate =
    typeof openTimeRatePhp === 'number' && openTimeRatePhp >= 0 ? openTimeRatePhp : 0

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

  const headerSubtitle =
    packages.length > 0 && hasOpenTime
      ? 'Choose a pass or Open-time when booking. Timer starts only upon QR check-in.'
      : packages.length > 0
        ? 'Choose a pass when booking. Timer starts only upon QR check-in.'
        : hasOpenTime
          ? 'Pay-as-you-stay Open-time seating. Timer starts only upon QR check-in.'
          : 'Rates not published yet — standard ₱50 reservation hold fee applies at booking.'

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
          compact ? 'px-3.5 py-2.5' : 'px-5 py-4 sm:px-6',
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center justify-center rounded-lg bg-[#e7cb83]/15 text-[#e7cb83]',
              compact ? 'size-7' : 'size-8',
            )}
          >
            <Sparkles className={compact ? 'size-3.5' : 'size-4'} aria-hidden="true" />
          </span>
          <div>
            <h2
              className={cn(
                'font-semibold tracking-tight text-[#f8f9f3]',
                compact ? 'text-[13px]' : 'text-base',
              )}
            >
              {title}
            </h2>
            {!compact && <p className="text-xs text-[#f8f9f3]/70">{headerSubtitle}</p>}
          </div>
        </div>

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border border-[#e7cb83]/40 bg-[#e7cb83]/15 font-medium text-[#e7cb83]',
            compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs',
          )}
        >
          <Clock className={compact ? 'size-3' : 'size-3.5'} aria-hidden="true" />
          {packages.length === 0 && hasOpenTime
            ? `Open-time ₱${safeOpenTimeRate.toLocaleString()}/hr`
            : safeOvertimeRate > 0
              ? `Overtime ₱${safeOvertimeRate.toLocaleString()}/hr`
              : 'No overtime fee'}
        </span>
      </div>

      {/* Body */}
      <div
        className={cn(
          'bg-[#f8f9f3]/60',
          compact ? 'space-y-3 p-3.5' : 'space-y-5 p-5 sm:p-6',
        )}
      >
        {packages.length === 0 && !hasOpenTime ? (
          <div
            className={cn(
              'rounded-xl border border-dashed border-[#102b20]/20 bg-[#ffffff] text-center',
              compact ? 'px-3.5 py-3' : 'px-4 py-5',
            )}
          >
            <p
              className={cn(
                'font-medium text-[#102b20]',
                compact ? 'text-xs' : 'text-sm',
              )}
            >
              Rates not published yet
            </p>
            <p className="mt-0.5 text-xs text-[#102b20]/65">
              {compact
                ? 'Standard ₱50 reservation hold fee applies; Space usage rates are settled on-site.'
                : 'This Space has not published fixed duration packages yet. A standard ₱50 reservation hold fee applies at booking; Space usage rates are settled on-site.'}
            </p>
          </div>
        ) : (
          <>
            {Array.from(groups.entries()).map(([category, items]) => (
              <div key={category} className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
                <div className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#215c3f]"
                    aria-hidden="true"
                  />
                  <h3
                    className={cn(
                      'font-semibold tracking-[0.14em] text-[#215c3f] uppercase',
                      compact ? 'text-[10px]' : 'text-xs',
                    )}
                  >
                    {category}
                  </h3>
                  <div className="h-px flex-1 bg-[#102b20]/10" />
                </div>

                <div
                  className={cn(
                    'grid',
                    compact ? 'grid-cols-1 gap-1.5' : 'gap-2.5 sm:grid-cols-2',
                  )}
                >
                  {items.map((pkg, idx) => (
                    <div
                      key={`${category}-${pkg.name}-${idx}`}
                      className={cn(
                        'group flex items-center justify-between gap-3 rounded-xl border border-[#102b20]/12 bg-[#ffffff] transition-colors hover:border-[#215c3f]/40',
                        compact ? 'px-3 py-2' : 'items-start px-4 py-3.5',
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              'font-semibold text-[#102b20]',
                              compact ? 'text-xs' : 'text-sm',
                            )}
                          >
                            {pkg.name}
                          </span>
                          <span className="inline-flex items-center rounded-md bg-[#215c3f]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#215c3f]">
                            {formatPackageDuration(pkg.duration_minutes)}
                          </span>
                        </div>
                        {pkg.subtitle ? (
                          <p className="text-[11px] text-[#102b20]/65">{pkg.subtitle}</p>
                        ) : null}
                      </div>

                      <div className="shrink-0 text-right">
                        <p
                          className={cn(
                            'font-bold text-[#102b20] tabular-nums',
                            compact ? 'text-sm' : 'text-base',
                          )}
                        >
                          ₱{pkg.price_php.toLocaleString()}
                        </p>
                        {!compact && (
                          <p className="text-[11px] text-[#102b20]/55">
                            {pkg.price_php > 0 ? 'via Stripe' : 'free pass'}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {hasOpenTime ? (
              <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
                <div className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#b79248]"
                    aria-hidden="true"
                  />
                  <h3
                    className={cn(
                      'font-semibold tracking-[0.14em] text-[#7a5a1a] uppercase',
                      compact ? 'text-[10px]' : 'text-xs',
                    )}
                  >
                    Flexible Seating
                  </h3>
                  <div className="h-px flex-1 bg-[#102b20]/10" />
                </div>

                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border border-[#b79248]/35 bg-[#ffffff]',
                    compact ? 'px-3 py-2' : 'items-start px-4 py-3.5',
                  )}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'font-semibold text-[#102b20]',
                          compact ? 'text-xs' : 'text-sm',
                        )}
                      >
                        Open-time seating
                      </span>
                      <span className="inline-flex items-center rounded-md bg-[#e7cb83]/35 px-1.5 py-0.5 text-[10px] font-medium text-[#5c3d04]">
                        Pay-as-you-stay
                      </span>
                    </div>
                    {!compact && (
                      <p className="text-xs text-[#102b20]/65">
                        No fixed time limit — billed per started hour from QR check-in
                        (1-hour minimum), settled at the front desk upon checkout.
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        'font-bold text-[#102b20] tabular-nums',
                        compact ? 'text-sm' : 'text-base',
                      )}
                    >
                      ₱{safeOpenTimeRate.toLocaleString()}
                      <span className="text-xs font-medium text-[#102b20]/65">/hr</span>
                    </p>
                    {!compact && (
                      <p className="text-[11px] text-[#102b20]/55">at checkout</p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}

        {/* Strict Time & Overtime Regulation Footer */}
        {compact ? (
          <p className="flex items-center gap-1.5 rounded-lg border border-[#102b20]/10 bg-[#ffffff] px-3 py-2 text-[11px] text-[#102b20]/75">
            <Clock className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>
              Timer starts on QR check-in.{' '}
              {packages.length === 0 && hasOpenTime
                ? `Open-time ₱${safeOpenTimeRate.toLocaleString()}/hr (1-hr min).`
                : safeOvertimeRate > 0
                  ? `${OVERTIME_GRACE_MINUTES}-min grace, then ₱${safeOvertimeRate.toLocaleString()}/hr overtime.`
                  : 'No overtime fee configured.'}
            </span>
          </p>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#7a1a12]/20 bg-[#7a1a12]/[0.04] px-3.5 py-3 text-xs text-[#102b20]/85">
            <ShieldAlert
              className="mt-0.5 size-4 shrink-0 text-[#7a1a12]"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-semibold text-[#7a1a12]">
                {packages.length === 0 && hasOpenTime
                  ? 'Open-Time Billing Policy'
                  : 'Time Limit & Overtime Policy'}
              </p>
              <p className="leading-relaxed text-[#102b20]/75">
                Your stay timer starts only after your QR check-in is scanned at the desk.
                {packages.length === 0 && hasOpenTime ? (
                  <>
                    {' '}
                    Open-time seating is billed at{' '}
                    <strong className="font-semibold text-[#102b20]">
                      ₱{safeOpenTimeRate.toLocaleString()}/hr
                    </strong>{' '}
                    (per started hour, 1-hour minimum) and settled at the front desk upon
                    checkout.
                  </>
                ) : safeOvertimeRate > 0 ? (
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
        )}
      </div>
    </section>
  )
}
