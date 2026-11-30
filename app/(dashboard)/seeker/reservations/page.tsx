import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Search } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { getMyHistoryReviewValues, getReservationHistory } from '@/lib/data/history'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { historyPageSchema } from '@/lib/validation/history'

import { buttonLinkClass } from './[id]/_components/reservation-status-view'
import { HistoryRow } from './_components/history-row'

export const metadata: Metadata = {
  title: 'Reservation History',
}

type SearchParams = Record<string, string | string[] | undefined>

/**
 * Seeker reservation history page (STORY-16 design §3).
 * Server Component reading the caller's paid, ended reservations via `my_reservation_history`.
 * Supports incremental loading via `?show=20|40|60|80|100`.
 */
export default async function ReservationHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>
}) {
  const query = searchParams ? await searchParams : {}
  const { show } = historyPageSchema.parse(query)

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fseeker%2Freservations')
  }

  const history = await getReservationHistory(supabase, { shown: show })

  // Edit your review opens prefilled (design §3 Screen 4), so read the current values of
  // the visible reviews on the rows shown. If that read fails, those rows still say
  // "Reviewed" and simply offer no Edit button.
  const visibleReviewIds = (history?.items ?? [])
    .filter((item) => item.reviewStatus === 'visible' && item.reviewId !== null)
    .map((item) => item.reviewId as string)
  const reviewValues =
    visibleReviewIds.length > 0
      ? await getMyHistoryReviewValues(supabase, user.id, visibleReviewIds)
      : null

  const completedCount = (history?.items ?? []).filter(
    (item) => item.reservationStatus === 'completed',
  ).length
  const refundedCount = (history?.items ?? []).filter(
    (item) => item.paymentStatus === 'refunded',
  ).length

  return (
    <div className="space-y-6">
      <div className="space-y-3 border-b border-border/80 pb-5">
        <nav aria-label="Breadcrumb">
          <Link
            href="/seeker"
            className="inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full border border-border/80 bg-card px-4 text-sm font-medium text-foreground shadow-2xs transition-colors hover:border-primary/45 hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span>Back to dashboard</span>
          </Link>
        </nav>
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight wrap-anywhere text-foreground sm:text-4xl">
            Reservation history
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Every reservation you paid for after it ended, newest first.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8">
        <div className="max-w-3xl space-y-4">
          <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
            <h2 className="font-mono text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Past visits
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {history ? `${history.items.length} shown` : '—'}
            </span>
          </div>
          {history === null ? (
            <Alert variant="destructive" role="alert">
              <AlertDescription>
                We couldn&apos;t load your reservation history. Refresh the page to try
                again.
              </AlertDescription>
            </Alert>
          ) : history.items.length === 0 ? (
            <section
              aria-labelledby="empty-history-heading"
              className="space-y-4 rounded-3xl border border-dashed border-border bg-surface-subtle/75 p-8 text-center shadow-card"
            >
              <div className="space-y-1">
                <h2
                  id="empty-history-heading"
                  className="font-heading text-xl font-semibold text-foreground"
                >
                  No past reservations yet
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your completed, cancelled, and refunded holds will appear here.
                </p>
              </div>
              <div>
                <Link href="/spaces" className={buttonLinkClass()}>
                  <Search aria-hidden="true" className="size-4" />
                  Find a Space
                </Link>
              </div>
            </section>
          ) : (
            <>
              <div className="space-y-4">
                {history.items.map((item) => (
                  <HistoryRow
                    key={item.reservationId}
                    item={item}
                    reviewValues={
                      item.reviewId ? (reviewValues?.get(item.reviewId) ?? null) : null
                    }
                  />
                ))}
              </div>

              {history.hasMore && show < 100 && (
                <div className="pt-2 text-center">
                  <Link
                    href={`/seeker/reservations?show=${show + 20}`}
                    className={cn(buttonLinkClass('outline'), 'w-full sm:w-auto')}
                  >
                    Show more
                  </Link>
                </div>
              )}

              {history.hasMore && show >= 100 && (
                <p className="pt-2 text-center text-sm text-muted-foreground">
                  Showing your newest 100 past reservations.
                </p>
              )}
            </>
          )}
        </div>

        <aside
          aria-label="Reservation overview"
          className="lg:sticky lg:top-24 lg:border-l lg:border-border/75 lg:pl-7"
        >
          <div className="divide-y divide-border/70 rounded-3xl border border-border/80 bg-card/90 p-5 shadow-card">
            <div className="space-y-2 pb-4">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Visit summary
              </p>
              <p className="font-heading text-2xl font-bold text-foreground">
                {history ? history.items.length : 0}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  {history?.items.length === 1 ? 'visit shown' : 'visits shown'}
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-2">
                  <p className="font-mono text-base font-bold text-foreground">
                    {completedCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Completed</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-subtle/70 px-3 py-2">
                  <p className="font-mono text-base font-bold text-foreground">
                    {refundedCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Refunded</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 py-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Status guide</p>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2">
                  <span
                    className="size-2 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  <span>Completed — checked in &amp; finished</span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    className="size-2 shrink-0 rounded-full bg-brass"
                    aria-hidden="true"
                  />
                  <span>Refunded — hold fee returned</span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    className="size-2 shrink-0 rounded-full bg-border"
                    aria-hidden="true"
                  />
                  <span>Cancelled / Expired — ended before check-in</span>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 pt-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Completed visits can be reviewed once from any row on the left.
              </p>
              <Link
                href="/spaces"
                className={cn(
                  buttonLinkClass('outline'),
                  'w-full justify-center text-xs',
                )}
              >
                <Search aria-hidden="true" className="size-3.5 text-primary" />
                <span>Find a new seat</span>
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
