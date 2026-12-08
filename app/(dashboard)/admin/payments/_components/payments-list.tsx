'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CreditCard, Inbox } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import type { AdminPaymentRecordItem } from '@/lib/data/admin'
import { formatPeso } from '@/lib/reservations/format'
import { formatDateTime } from '@/lib/space/format'
import { cn } from '@/lib/utils'
import {
  PAYMENT_STATUS_LABELS,
  RESERVATION_STATUS_LABELS,
  type AdminShowCount,
  type PaymentRecordFilter,
} from '@/lib/validation/admin'
import {
  AdminSearchBar,
  AdminSearchEmptyState,
  formatSearchableDates,
  matchesSearchQuery,
  type AdminSearchSuggestion,
} from '@/app/(dashboard)/admin/_components/admin-search-bar'
import { RefundDialog } from './refund-dialog'

const FILTER_TABS: ReadonlyArray<{ value: PaymentRecordFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'forfeited', label: 'Forfeited' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'refundable', label: 'Refundable' },
]

/**
 * The count beside the heading, worded like `/admin/verification`'s "3 pending": "3 payments" on All,
 * "1 refundable" on a filter. It counts the records on screen, so it adds "+" when Show more
 * has more to load (#448 review).
 */
export function paymentsCountLabel(
  shownCount: number,
  hasMore: boolean,
  filter: PaymentRecordFilter,
) {
  const count = `${shownCount}${hasMore ? '+' : ''}`
  if (filter === 'all')
    return `${count} ${shownCount === 1 && !hasMore ? 'payment' : 'payments'}`
  return `${count} ${filter}`
}

const STATUS_BADGE_STYLES = {
  pending: 'wq-ad-badge-muted',
  paid: 'wq-ad-badge-ok',
  forfeited: 'wq-ad-badge-pending',
  refunded: 'wq-ad-badge-info',
} as const

const MAX_ITEMS_SHOWN = 100
const PAGE_STEP = 25

export interface PaymentsListProps {
  items: AdminPaymentRecordItem[]
  filter: PaymentRecordFilter
  shown: AdminShowCount
  hasMore: boolean
}

/**
 * Filters payment records case-insensitively and punctuation-agnostically by Space name,
 * Seeker name, unit label, Stripe payment intent / refund ID, or month/date (#472).
 */
export function filterPaymentRecords(
  items: AdminPaymentRecordItem[],
  query: string,
): AdminPaymentRecordItem[] {
  return items.filter((item) =>
    matchesSearchQuery(query, [
      item.spaceName,
      item.seekerFullName,
      item.unitLabel,
      item.paymentIntentId,
      item.refundId,
      formatSearchableDates(item.paidAt, item.refundedAt),
    ]),
  )
}

/**
 * Interactive sandbox payment records list and refund trigger
 * (STORY-14 design §3 Screen 3, TSK-14.4, FR-5.3, D-088, SRS §3.2.2).
 */
export function PaymentsList({ items, filter, shown, hasMore }: PaymentsListProps) {
  const router = useRouter()
  const [selectedPayment, setSelectedPayment] = useState<AdminPaymentRecordItem | null>(
    null,
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [announcement, setAnnouncement] = useState<string | null>(null)

  const nextShown = Math.min(shown + PAGE_STEP, MAX_ITEMS_SHOWN)
  const filteredItems = useMemo(
    () => filterPaymentRecords(items, searchQuery),
    [items, searchQuery],
  )
  const searchSuggestions = useMemo<AdminSearchSuggestion[]>(
    () =>
      filteredItems.map((item) => ({
        id: item.paymentId,
        title: `${item.spaceName} · ${item.unitLabel}`,
        subtitle: `Seeker: ${item.seekerFullName}`,
        badge: PAYMENT_STATUS_LABELS[item.paymentStatus],
        meta: formatPeso(item.feeAmount),
        details: [
          { label: 'Seeker', value: item.seekerFullName },
          { label: 'Paid', value: formatDateTime(item.paidAt) },
          { label: 'Payment intent', value: item.paymentIntentId },
          {
            label: 'Reservation',
            value: RESERVATION_STATUS_LABELS[item.reservationStatus],
          },
        ],
        related: [
          ...(item.refundId
            ? [{ id: 'refund-id', label: 'Refund ID', value: item.refundId }]
            : []),
          ...(item.refundedAt
            ? [
                {
                  id: 'refunded-at',
                  label: 'Refunded at',
                  value: formatDateTime(item.refundedAt),
                },
              ]
            : []),
          ...(item.refundReason
            ? [{ id: 'refund-reason', label: 'Reason', value: item.refundReason }]
            : []),
        ],
      })),
    [filteredItems],
  )

  // Search filters only the records loaded so far, so Show more is offered under
  // the search empty state too, not only under the list (#472).
  const loadMore = (
    <>
      {hasMore && shown < MAX_ITEMS_SHOWN && (
        <div className="flex justify-center pt-2">
          <Link
            href={`/admin/payments?status=${filter}&show=${nextShown}`}
            data-testid="payments-show-more"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 min-w-12 py-2 whitespace-normal',
            )}
          >
            Show more
          </Link>
        </div>
      )}

      {hasMore && shown >= MAX_ITEMS_SHOWN && (
        <p
          data-testid="payments-cap-note"
          className="text-center text-sm text-muted-foreground"
        >
          Showing the first 100 payments for this filter.
        </p>
      )}
    </>
  )

  return (
    <div className="space-y-6">
      <div className="wq-ad-header">
        <div className="space-y-1.5">
          <p className="wq-ad-eyebrow">Administration · Ledger</p>
          <h1 className="wq-ad-title">Payment Records</h1>
          <p className="wq-ad-sub">Review fees and issue refunds.</p>
        </div>
        <Badge
          variant="secondary"
          data-testid="payments-count"
          className="rounded-full border border-[rgba(23,60,45,0.15)] bg-[#ffffff] px-4 py-1.5 font-mono text-xs font-semibold text-[#173c2d] tabular-nums shadow-none"
        >
          {paymentsCountLabel(items.length, hasMore, filter)}
        </Badge>
      </div>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        label="Search payments by Space, Seeker, unit, Stripe ID, or month"
        placeholder="Search by Space, Seeker, unit, Stripe ID, or month (e.g. November)..."
        resultCount={filteredItems.length}
        totalCount={items.length}
        partial={hasMore}
        itemLabel={{ singular: 'payment', plural: 'payments' }}
        tabsLabel="Payment filters"
        tabs={FILTER_TABS.map((tab) => ({
          value: tab.value,
          label: tab.label,
          href: `/admin/payments?status=${tab.value}`,
          active: filter === tab.value,
          testId: `payments-filter-${tab.value}`,
        }))}
        suggestions={searchSuggestions}
        testId="payments-search"
      />

      {/* Refund Eligibility Guide */}
      <div className="flex items-center gap-3 rounded-[14px] border border-[#215c3f]/20 bg-[#eff4e8] px-4 py-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#215c3f] text-[#f8f9f3]">
          <CreditCard className="size-4" aria-hidden="true" />
        </div>
        <div className="text-sm leading-snug text-[#173c2d]">
          <strong className="font-semibold text-[#173c2d]">Refund Guide:</strong> Holds
          that ended without a check-in can be refunded. Use{' '}
          <strong className="font-semibold">Refundable</strong> to find them.
        </div>
      </div>

      {/* Persistent polite status region for screen-reader announcements (design §3) */}
      <div
        role="status"
        aria-live="polite"
        data-testid="payments-live-status"
        className={cn(
          announcement
            ? 'rounded-2xl border border-border/80 bg-muted/40 px-4 py-3 text-sm font-medium text-foreground shadow-2xs'
            : 'sr-only',
        )}
      >
        {announcement ?? ''}
      </div>

      {items.length === 0 ? (
        <Card
          data-testid="payments-empty-state"
          className="flex min-w-0 flex-col items-center justify-center rounded-[20px] border border-dashed border-[rgba(23,60,45,0.22)] bg-[#ffffff] p-10 text-center shadow-none"
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-[14px] bg-[#eff4e8] text-[#215c3f]">
            <Inbox className="size-7" aria-hidden="true" />
          </div>
          <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-[#173c2d]">
            No payments match this filter.
          </h2>
          <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-[#3c4d41] sm:max-w-md">
            Payments will appear here.
          </p>
        </Card>
      ) : filteredItems.length === 0 ? (
        <AdminSearchEmptyState
          title="No matching payments"
          query={searchQuery}
          onReset={() => setSearchQuery('')}
          loaded={hasMore ? { count: items.length, noun: 'payments' } : undefined}
          testId="payments-search-empty"
        >
          {loadMore}
        </AdminSearchEmptyState>
      ) : (
        <div className="space-y-5">
          {filteredItems.map((item) => {
            const paymentLabel = PAYMENT_STATUS_LABELS[item.paymentStatus]
            const reservationLabel = RESERVATION_STATUS_LABELS[item.reservationStatus]

            return (
              <Card
                key={item.paymentId}
                data-testid={`payment-record-${item.paymentId}`}
                className={cn(
                  'group relative min-w-0 overflow-hidden rounded-[20px] border border-l-[3px] border-[rgba(23,60,45,0.13)] bg-[#ffffff] shadow-[0_1px_2px_rgba(23,60,45,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(23,60,45,0.26)] hover:shadow-[0_10px_26px_-14px_rgba(23,60,45,0.16)] motion-reduce:transition-none',
                  item.paymentStatus === 'paid'
                    ? 'border-l-[#215c3f] hover:border-l-[#215c3f]'
                    : item.paymentStatus === 'forfeited'
                      ? 'border-l-[#b79248] hover:border-l-[#b79248]'
                      : item.paymentStatus === 'refunded'
                        ? 'border-l-[#4c7499] hover:border-l-[#4c7499]'
                        : 'border-l-[#839185] hover:border-l-[#839185]',
                )}
              >
                <CardHeader className="min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3]/70 px-6 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-heading text-lg font-semibold wrap-anywhere text-[#173c2d]">
                        {item.spaceName} · {item.unitLabel}
                      </h2>
                      <p className="text-sm wrap-anywhere text-[#3c4d41]">
                        Seeker:{' '}
                        <span className="font-medium text-[#173c2d]">
                          {item.seekerFullName}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        data-testid={`payment-status-${item.paymentId}`}
                        className={cn(
                          'inline-flex h-auto min-h-6 max-w-full items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-normal',
                          STATUS_BADGE_STYLES[item.paymentStatus],
                        )}
                      >
                        {paymentLabel}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-[#215c3f] px-3.5 py-1 font-mono text-sm font-semibold text-[#f8f9f3] tabular-nums">
                        {formatPeso(item.feeAmount)}
                      </span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="min-w-0 space-y-3 text-xs">
                  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-muted-foreground">Reservation status</dt>
                      <dd className="font-medium text-foreground">{reservationLabel}</dd>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-muted-foreground">Paid</dt>
                      <dd className="font-medium text-foreground">
                        <time dateTime={item.paidAt}>{formatDateTime(item.paidAt)}</time>
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <dt className="text-muted-foreground">Stripe payment intent</dt>
                      <dd className="font-mono break-all text-foreground">
                        {item.paymentIntentId}
                      </dd>
                    </div>
                  </dl>

                  {item.paymentStatus === 'refunded' && (
                    <div
                      data-testid={`payment-refund-details-${item.paymentId}`}
                      className="min-w-0 space-y-1.5 rounded-[12px] border border-[rgba(23,60,45,0.12)] bg-[#f8f9f3] p-3.5"
                    >
                      <p className="font-semibold text-foreground">Refund details</p>
                      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2">
                        {item.refundId && (
                          <div className="min-w-0 space-y-0.5">
                            <dt className="text-muted-foreground">Stripe refund ID</dt>
                            <dd className="font-mono break-all text-foreground">
                              {item.refundId}
                            </dd>
                          </div>
                        )}
                        {item.refundedAt && (
                          <div className="min-w-0 space-y-0.5">
                            <dt className="text-muted-foreground">Refunded</dt>
                            <dd className="font-medium text-foreground">
                              <time dateTime={item.refundedAt}>
                                {formatDateTime(item.refundedAt)}
                              </time>
                            </dd>
                          </div>
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <dt className="text-muted-foreground">Refunded by</dt>
                          <dd className="font-medium wrap-anywhere text-foreground">
                            {item.refundedByFullName ?? 'Administrator'}
                          </dd>
                        </div>
                      </dl>
                      {item.refundReason && (
                        <div className="min-w-0 space-y-0.5 pt-1">
                          <p className="text-muted-foreground">Reason</p>
                          <p className="wrap-anywhere whitespace-pre-wrap text-foreground">
                            {item.refundReason}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>

                {item.refundable && (
                  <CardFooter className="flex min-w-0 flex-wrap justify-end gap-2 border-t border-[rgba(23,60,45,0.1)] bg-[#f8f9f3]/70 px-6 py-4">
                    <Button
                      type="button"
                      variant="outline"
                      data-testid={`payment-refund-trigger-${item.paymentId}`}
                      onClick={() => setSelectedPayment(item)}
                      className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-5 py-2 text-xs font-semibold whitespace-normal text-[#173c2d] shadow-none transition-colors hover:border-[#215c3f] hover:bg-[#215c3f] hover:text-[#f8f9f3]"
                    >
                      Refund
                      <span className="sr-only">
                        {' '}
                        {item.spaceName} · {item.unitLabel}, paid by {item.seekerFullName}
                      </span>
                    </Button>
                  </CardFooter>
                )}
              </Card>
            )
          })}

          {loadMore}
        </div>
      )}

      <RefundDialog
        payment={selectedPayment}
        open={selectedPayment !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPayment(null)
        }}
        onSuccess={(message) => {
          setAnnouncement(message)
          router.refresh()
        }}
        onReloadRequested={() => router.refresh()}
      />
    </div>
  )
}
