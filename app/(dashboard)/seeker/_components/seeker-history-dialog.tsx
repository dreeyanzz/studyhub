'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, CalendarClock, History, RotateCcw } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { ReservationHistoryItem, ReservationHistoryStatus } from '@/lib/data/history'
import { formatManilaDate, formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

interface SeekerHistoryDialogProps {
  items: ReservationHistoryItem[]
  hasMore: boolean
  triggerClassName?: string
}

const STATUS_META: Record<
  ReservationHistoryStatus,
  { label: string; badgeClass: string }
> = {
  completed: {
    label: 'Visit completed',
    badgeClass: 'border-primary/25 bg-accent text-accent-foreground',
  },
  cancelled: {
    label: 'Hold cancelled',
    badgeClass: 'border-border bg-muted text-muted-foreground',
  },
  no_show: {
    label: 'Missed check-in',
    badgeClass: 'border-brass-border/60 bg-brass-soft text-brass-foreground',
  },
  expired: {
    label: 'Payment expired',
    badgeClass: 'border-border bg-muted text-muted-foreground',
  },
  pending_payment: {
    label: 'Pending',
    badgeClass: 'border-border bg-secondary text-secondary-foreground',
  },
  reserved: {
    label: 'Reserved',
    badgeClass: 'border-primary/25 bg-secondary text-secondary-foreground',
  },
  occupied: {
    label: 'Checked in',
    badgeClass: 'border-brass-border bg-brass-soft text-brass-foreground',
  },
}

/**
 * Floating Seeker Reservation History modal (STORY-16, STORY-17):
 * Opens past study hub visits right on `/seeker` with direct one-click "Book again"
 * links to revisit favorite spaces, plus a link to full review management at
 * `/seeker/reservations`.
 */
export function SeekerHistoryDialog({
  items,
  hasMore,
  triggerClassName,
}: SeekerHistoryDialogProps) {
  const countLabel = items.length > 0 ? `${items.length}${hasMore ? '+' : ''}` : null

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className={cn(
              'h-auto min-h-12 max-w-full min-w-12 gap-2 rounded-xl border-border bg-card px-4 py-2 text-sm font-semibold whitespace-normal text-foreground shadow-2xs hover:border-primary/45 hover:bg-surface-subtle',
              triggerClassName,
            )}
          />
        }
      >
        <History aria-hidden="true" className="size-4 shrink-0 text-primary" />
        <span>Reservation history</span>
        {countLabel && (
          <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-xs font-bold text-primary">
            {countLabel}
          </span>
        )}
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-border bg-background p-0 shadow-hero sm:max-w-3xl"
      >
        <DialogTitle className="sr-only">Past study hub reservation history</DialogTitle>
        <DialogDescription className="sr-only">
          Review previous study space visits and re-book verified hubs in one click.
        </DialogDescription>

        {/* Sticky Deep Night Pine Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-5 py-3.5 text-sidebar-foreground">
          <div className="flex items-center gap-2.5">
            <History aria-hidden="true" className="size-4 shrink-0 text-brass" />
            <div>
              <p className="font-heading text-base font-bold text-white">
                Past Reservations &amp; Quick Re-book
              </p>
              <p className="text-[11px] text-white/75">
                Pick a study hub you visited before to hold a seat again
              </p>
            </div>
          </div>

          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-12 max-w-full min-w-12 shrink gap-1.5 rounded-xl border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold whitespace-normal text-white hover:border-brass hover:bg-white/18 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar"
              />
            }
          >
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0 text-brass" />
            <span>Back to Dashboard</span>
          </DialogClose>
        </div>

        {/* Scrollable History Rows */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card px-6 py-10 text-center shadow-card">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                <CalendarClock aria-hidden="true" className="size-5" />
              </div>
              <h3 className="font-heading text-lg font-bold text-foreground">
                No completed holds yet
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                After you check in or end a reservation, your visited study hubs will
                appear here for one-tap re-booking.
              </p>
              <Link
                href="/spaces"
                className={cn(
                  buttonVariants({ variant: 'default' }),
                  'mt-5 gap-2 rounded-xl px-5',
                )}
              >
                <span>Browse verified spaces</span>
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {items.map((item) => {
                const status = STATUS_META[item.reservationStatus]
                const canBookAgain = item.spaceListed

                return (
                  <li
                    key={item.reservationId}
                    className="rounded-2xl border border-border/80 bg-card p-4 shadow-card transition-colors hover:border-primary/35"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-lg font-bold text-foreground">
                            {item.spaceName}
                          </h3>
                          <Badge
                            variant="outline"
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                              status.badgeClass,
                            )}
                          >
                            {status.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground sm:text-sm">
                          Unit{' '}
                          <span className="font-semibold text-foreground">
                            {item.unitLabel}
                          </span>
                          {' · '}
                          <span>{formatManilaDate(item.endedAt ?? item.createdAt)}</span>
                          {' · '}
                          <span className="font-mono font-semibold text-foreground">
                            {formatPeso(item.feeAmount)} ({item.paymentStatus})
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canBookAgain ? (
                          <Link
                            href={`/spaces/${item.spaceId}`}
                            className={cn(
                              buttonVariants({ variant: 'default' }),
                              'h-auto min-h-12 gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-normal',
                            )}
                          >
                            <RotateCcw aria-hidden="true" className="size-3.5 shrink-0" />
                            <span>Book again</span>
                          </Link>
                        ) : (
                          <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-muted-foreground">
                            Space currently unlisted
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-card px-5 py-3.5">
          <p className="text-xs text-muted-foreground">
            Need to leave or edit a review for a past check-in?
          </p>
          <Link
            href="/seeker/reservations"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-normal',
            )}
          >
            <span>Open full reservations &amp; reviews</span>
            <ArrowUpRight aria-hidden="true" className="size-4 text-primary" />
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  )
}
