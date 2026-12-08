'use client'

import { useMemo, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Flag, History, Inbox, ShieldCheck } from 'lucide-react'

import { formatReviewScore } from '@/components/review/review-rating'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import type { AdminReviewQueueItem, ModerationEventItem } from '@/lib/data/admin'
import { formatDateTime } from '@/lib/space/format'
import { cn } from '@/lib/utils'
import {
  REVIEW_MODERATION_ACTION_LABELS,
  REVIEW_REPORT_OUTCOME_LABELS,
  type AdminShowCount,
  type ReviewModerationAction,
  type ReviewQueueList,
} from '@/lib/validation/admin'
import {
  REVIEW_RATING_CATEGORIES,
  REVIEW_REPORT_REASON_LABELS,
} from '@/lib/validation/review'
import {
  AdminSearchBar,
  AdminSearchEmptyState,
  formatSearchableDates,
  matchesSearchQuery,
  type AdminSearchSuggestion,
} from '@/app/(dashboard)/admin/_components/admin-search-bar'
import { moderateReviewAction } from '../actions'

const LIST_TABS: ReadonlyArray<{ value: ReviewQueueList; label: string }> = [
  { value: 'reported', label: 'Reported' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'removed', label: 'Removed' },
]

/**
 * The count beside the heading, worded like `/admin/verification`'s "3 pending". It counts the reviews
 * on screen, so it adds "+" when Show more has more to load (#448 review).
 */
export function queueCountLabel(
  shownCount: number,
  hasMore: boolean,
  list: ReviewQueueList,
) {
  return `${shownCount}${hasMore ? '+' : ''} ${list}`
}

const EMPTY_HEADINGS: Record<ReviewQueueList, string> = {
  reported: 'No reported reviews',
  hidden: 'No hidden reviews',
  removed: 'No removed reviews',
}

const EMPTY_BODIES: Record<ReviewQueueList, string> = {
  reported: 'There are no visible reviews with open reports right now.',
  hidden: 'No reviews are currently hidden by an Administrator.',
  removed: 'No reviews have been permanently removed.',
}

const CONFIRMATION_COPY: Record<
  ReviewModerationAction,
  {
    title: string
    body: string
    confirmLabel: string
    pendingLabel: string
    destructive?: boolean
  }
> = {
  hide: {
    title: 'Hide review?',
    body: 'The review leaves public view and averages. You can restore it later.',
    confirmLabel: 'Hide',
    pendingLabel: 'Hiding...',
  },
  remove: {
    title: 'Remove review?',
    body: 'This cannot be undone. The review stays out of public view permanently and the Seeker cannot review that visit again.',
    confirmLabel: 'Remove permanently',
    pendingLabel: 'Removing...',
    destructive: true,
  },
  restore: {
    title: 'Restore review?',
    body: "The review returns to public view and counts in the Space's averages again.",
    confirmLabel: 'Restore',
    pendingLabel: 'Restoring...',
  },
  dismiss: {
    title: 'Dismiss reports?',
    body: 'Open reports close and the review stays visible.',
    confirmLabel: 'Dismiss reports',
    pendingLabel: 'Dismissing...',
  },
}

const MAX_ITEMS_SHOWN = 100
const PAGE_STEP = 25

export interface ModerationQueueProps {
  items: AdminReviewQueueItem[]
  historyByReviewId: Record<string, ModerationEventItem[]>
  list: ReviewQueueList
  shown: AdminShowCount
  hasMore: boolean
}

/**
 * Hidden text that says which review a card's action buttons act on, so a screen
 * reader's list of buttons doesn't repeat the same names (D-031, #431).
 */
function ReviewIdentity({ item }: { item: AdminReviewQueueItem }) {
  return (
    <span className="sr-only">
      {' '}
      {item.spaceName}, review by {item.authorFullName}
    </span>
  )
}

interface PendingDialog {
  item: AdminReviewQueueItem
  action: ReviewModerationAction
}

/**
 * Filters review moderation items case-insensitively and punctuation-agnostically by
 * Space name, reviewer name, review comment text, or date/month (#471).
 */
export function filterModerationItems(
  items: AdminReviewQueueItem[],
  query: string,
): AdminReviewQueueItem[] {
  return items.filter((item) =>
    matchesSearchQuery(query, [
      item.spaceName,
      item.authorFullName,
      item.comment,
      formatSearchableDates(item.createdAt, item.editedAt, item.statusChangedAt),
    ]),
  )
}

/**
 * Interactive review moderation console (STORY-14 design §3 Screen 2, TSK-14.3,
 * FR-5.2, RV4–RV8, RP2, D-080, SRS §3.2.2, §3.5.2).
 *
 * The page renders it with `key={list}`, so a message from one list never shows on
 * another.
 */
export function ModerationQueue({
  items,
  historyByReviewId,
  list,
  shown,
  hasMore,
}: ModerationQueueProps) {
  const router = useRouter()
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Set when an action succeeds. Every action takes its review off the current list,
  // so the dialog then returns focus to the heading, not to a button that is about to
  // disappear (which would leave focus on the page body).
  const succeededRef = useRef(false)
  const [pendingDialog, setPendingDialog] = useState<PendingDialog | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function openDialog(item: AdminReviewQueueItem, action: ReviewModerationAction) {
    succeededRef.current = false
    setPendingDialog({ item, action })
  }

  function handleConfirm() {
    if (!pendingDialog) return
    const { item, action } = pendingDialog
    setErrorBanner(null)
    // Empty the live region first, so the same message twice in a row is still read.
    setAnnouncement(null)
    setActiveReviewId(item.reviewId)

    startTransition(async () => {
      const result = await moderateReviewAction({
        reviewId: item.reviewId,
        action,
        version: item.version,
        // History reads newest first, so its first entry is what this page saw (N18).
        lastEventId: historyByReviewId[item.reviewId]?.[0]?.id ?? null,
      })

      succeededRef.current = result.success
      setPendingDialog(null)
      setActiveReviewId(null)

      if (result.success) {
        setAnnouncement(result.message)
        router.refresh()
        return
      }

      // role="alert" reads the error, so the status region stays quiet (no double read).
      setErrorBanner(result.error)
    })
  }

  const nextShown = Math.min(shown + PAGE_STEP, MAX_ITEMS_SHOWN)
  const dialogCopy = pendingDialog ? CONFIRMATION_COPY[pendingDialog.action] : null
  const filteredItems = useMemo(
    () => filterModerationItems(items, searchQuery),
    [items, searchQuery],
  )
  const searchSuggestions = useMemo<AdminSearchSuggestion[]>(
    () =>
      filteredItems.map((item) => ({
        id: item.reviewId,
        title: item.spaceName,
        subtitle: `Reviewer: ${item.authorFullName}`,
        badge:
          list === 'reported'
            ? `${item.openReportCount} open`
            : item.status === 'hidden'
              ? 'Hidden'
              : 'Removed',
        meta: `${formatReviewScore(item.overall)} / 5`,
        details: [
          { label: 'Reviewer', value: item.authorFullName },
          { label: 'Posted', value: formatDateTime(item.createdAt) },
          { label: 'Comment', value: item.comment || 'No written comment.' },
          { label: 'Reports', value: `${item.reports.length} on file` },
        ],
        related: item.reports.slice(0, 3).map((rep) => ({
          id: rep.id,
          label: REVIEW_REPORT_REASON_LABELS[rep.reason],
          value: `by ${rep.reporterFullName}`,
        })),
      })),
    [filteredItems, list],
  )

  // Search filters only the records loaded so far, so Show more is offered under
  // the search empty state too, not only under the list (#471).
  const loadMore = (
    <>
      {hasMore && shown < MAX_ITEMS_SHOWN && (
        <div className="flex justify-center pt-2">
          <Link
            href={`/admin/moderation?list=${list}&show=${nextShown}`}
            data-testid="moderation-show-more"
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
          data-testid="moderation-cap-note"
          className="text-center text-sm text-muted-foreground"
        >
          Showing the first 100 reviews in this list.
        </p>
      )}
    </>
  )

  return (
    <div className="space-y-6">
      <div className="wq-ad-header">
        <div className="space-y-1.5">
          <p className="wq-ad-eyebrow">Administration · Moderation</p>
          <h1 ref={headingRef} tabIndex={-1} className="wq-ad-title outline-none">
            Review Moderation
          </h1>
          <p className="wq-ad-sub">Review reports and manage hidden reviews.</p>
        </div>
        <Badge
          variant="secondary"
          data-testid="moderation-count"
          className="rounded-full border border-[rgba(23,60,45,0.15)] bg-[#ffffff] px-4 py-1.5 font-mono text-xs font-semibold text-[#173c2d] tabular-nums shadow-none"
        >
          {queueCountLabel(items.length, hasMore, list)}
        </Badge>
      </div>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        label="Search reviews by Space name, reviewer, comment, or month"
        placeholder="Search by Space name, reviewer, comment, or month (e.g. November)..."
        resultCount={filteredItems.length}
        totalCount={items.length}
        partial={hasMore}
        itemLabel={{ singular: 'review', plural: 'reviews' }}
        tabsLabel="Review moderation lists"
        tabs={LIST_TABS.map((tab) => ({
          value: tab.value,
          label: tab.label,
          href: `/admin/moderation?list=${tab.value}`,
          active: list === tab.value,
          testId: `moderation-tab-${tab.value}`,
        }))}
        suggestions={searchSuggestions}
        testId="moderation-search"
      />

      {/* Moderation Guidance Banner */}
      <div className="flex items-center gap-3 rounded-[14px] border border-[#215c3f]/20 bg-[#eff4e8] px-4 py-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-[#215c3f] text-[#f8f9f3]">
          <ShieldCheck className="size-4" aria-hidden="true" />
        </div>
        <div className="text-sm leading-snug text-[#173c2d]">
          <strong className="font-semibold text-[#173c2d]">Moderation Guide:</strong> Hide
          or Restore a review, Remove it for good, or Dismiss its reports.
        </div>
      </div>

      {/* Persistent polite status region for screen-reader announcements (design §3) */}
      <div
        role="status"
        aria-live="polite"
        data-testid="moderation-live-status"
        className={cn(
          announcement && !errorBanner
            ? 'rounded-2xl border border-border/80 bg-muted/40 px-4 py-3 text-sm font-medium text-foreground shadow-2xs'
            : 'sr-only',
        )}
      >
        {announcement ?? ''}
      </div>

      {errorBanner && (
        <Alert
          variant="destructive"
          role="alert"
          data-testid="moderation-action-error"
          className="rounded-2xl border-destructive/30 shadow-xs"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <AlertTitle className="font-semibold">Action could not be completed</AlertTitle>
          <AlertDescription>{errorBanner}</AlertDescription>
        </Alert>
      )}

      {items.length === 0 ? (
        <Card
          data-testid="moderation-empty-state"
          className="flex min-w-0 flex-col items-center justify-center rounded-[20px] border border-dashed border-[rgba(23,60,45,0.22)] bg-[#ffffff] p-10 text-center shadow-none"
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-[14px] bg-[#eff4e8] text-[#215c3f]">
            <Inbox className="size-7" aria-hidden="true" />
          </div>
          <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-[#173c2d]">
            {EMPTY_HEADINGS[list]}
          </h2>
          <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-[#3c4d41] sm:max-w-md">
            {EMPTY_BODIES[list]}
          </p>
        </Card>
      ) : filteredItems.length === 0 ? (
        <AdminSearchEmptyState
          title="No matching reviews"
          query={searchQuery}
          onReset={() => setSearchQuery('')}
          loaded={hasMore ? { count: items.length, noun: 'reviews' } : undefined}
          testId="moderation-search-empty"
        >
          {loadMore}
        </AdminSearchEmptyState>
      ) : (
        <div className="space-y-5">
          {filteredItems.map((item) => {
            const history = historyByReviewId[item.reviewId] ?? []
            const isCardBusy = isPending && activeReviewId === item.reviewId
            const openReportsLabel =
              item.openReportCount === 1
                ? '1 open report'
                : `${item.openReportCount} open reports`
            // Reported shows each open report (design §3). Hidden and Removed show every
            // report, with its outcome.
            const reports =
              list === 'reported'
                ? item.reports.filter((report) => report.outcome === null)
                : item.reports
            const reportsHeading = list === 'reported' ? 'Open reports' : 'Reports'

            return (
              <Card
                key={item.reviewId}
                data-testid={`moderation-review-${item.reviewId}`}
                className={cn(
                  'group relative min-w-0 overflow-hidden rounded-[20px] border border-l-[3px] border-[rgba(23,60,45,0.13)] bg-[#ffffff] shadow-[0_1px_2px_rgba(23,60,45,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(23,60,45,0.26)] hover:shadow-[0_10px_26px_-14px_rgba(23,60,45,0.16)] motion-reduce:transition-none',
                  list === 'reported'
                    ? 'border-l-[#b79248] hover:border-l-[#b79248]'
                    : list === 'hidden'
                      ? 'border-l-[#839185] hover:border-l-[#839185]'
                      : 'border-l-[#ad2929] hover:border-l-[#ad2929]',
                )}
              >
                <CardHeader className="min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-b border-[rgba(23,60,45,0.1)] bg-[#f8f9f3]/70 px-6 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h2 className="font-heading text-lg font-semibold wrap-anywhere text-[#173c2d]">
                        {item.spaceStatus === 'verified' ? (
                          <Link
                            href={`/spaces/${item.spaceId}`}
                            className="inline-flex min-h-[48px] min-w-[48px] items-center text-[#215c3f] underline-offset-4 hover:underline"
                          >
                            {item.spaceName}
                          </Link>
                        ) : (
                          <span>{item.spaceName}</span>
                        )}
                      </h2>
                      <p className="text-sm wrap-anywhere text-[#3c4d41]">
                        Reviewer:{' '}
                        <span className="font-medium text-[#173c2d]">
                          {item.authorFullName}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {list === 'reported' && (
                        <span
                          data-testid={`open-report-count-${item.reviewId}`}
                          className="wq-ad-badge-pending inline-flex h-auto min-h-6 max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-normal"
                        >
                          <Flag className="size-3 shrink-0" aria-hidden="true" />
                          <span>{openReportsLabel}</span>
                        </span>
                      )}
                      {item.status === 'hidden' && (
                        <span className="wq-ad-badge-muted inline-flex h-auto min-h-6 max-w-full items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-normal">
                          Hidden
                        </span>
                      )}
                      {item.status === 'removed' && (
                        <span className="wq-ad-badge-err inline-flex h-auto min-h-6 max-w-full items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-normal">
                          Removed
                        </span>
                      )}
                      <span className="inline-flex items-center rounded-full bg-[#215c3f] px-3 py-1 font-mono text-xs font-semibold text-[#f8f9f3] tabular-nums">
                        Overall {formatReviewScore(item.overall)} / 5
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      Posted{' '}
                      <time dateTime={item.createdAt}>
                        {formatDateTime(item.createdAt)}
                      </time>
                    </span>
                    {item.editedAt && (
                      <span>
                        Edited{' '}
                        <time dateTime={item.editedAt}>
                          {formatDateTime(item.editedAt)}
                        </time>
                      </span>
                    )}
                    {(item.status === 'hidden' || item.status === 'removed') &&
                      item.statusChangedAt && (
                        <span>
                          {item.status === 'hidden' ? 'Hidden' : 'Removed'} by{' '}
                          {item.statusChangedByFullName ?? 'Administrator'} on{' '}
                          <time dateTime={item.statusChangedAt}>
                            {formatDateTime(item.statusChangedAt)}
                          </time>
                        </span>
                      )}
                  </div>
                </CardHeader>

                <CardContent className="min-w-0 space-y-4">
                  {/* Four ratings (FR-4.1, D-087) */}
                  <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2 text-xs">
                    {REVIEW_RATING_CATEGORIES.map((category) => (
                      <div
                        key={category.key}
                        className="min-w-0 rounded-[12px] border border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] px-3 py-2 break-words"
                      >
                        <dt className="text-[#3c4d41]">{category.label}</dt>
                        <dd className="font-mono font-semibold text-[#173c2d] tabular-nums">
                          {item[category.key]} / 5
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Plain-text review comment (SRS §3.5.2) */}
                  {item.comment ? (
                    <p
                      data-testid={`review-comment-${item.reviewId}`}
                      className="rounded-[12px] border border-[rgba(23,60,45,0.1)] bg-[#f8f9f3]/70 p-3.5 text-sm wrap-anywhere whitespace-pre-wrap text-[#173c2d]"
                    >
                      {item.comment}
                    </p>
                  ) : (
                    <p className="text-sm text-[#3c4d41] italic">No written comment.</p>
                  )}

                  {/* Reports section */}
                  <section
                    aria-label={reportsHeading}
                    className="min-w-0 space-y-2 border-t border-border pt-3"
                  >
                    <h3 className="text-sm font-semibold text-foreground">
                      {reportsHeading} ({reports.length})
                    </h3>
                    {reports.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No reports on file.</p>
                    ) : (
                      <ul className="space-y-2">
                        {reports.map((report) => {
                          const editedAfterReport = report.reviewVersion < item.version
                          return (
                            <li
                              key={report.id}
                              data-testid={`moderation-report-${report.id}`}
                              className="min-w-0 space-y-1 rounded-lg border border-border/70 bg-background p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {REVIEW_REPORT_REASON_LABELS[report.reason]}
                                </span>
                                <span className="wrap-anywhere text-muted-foreground">
                                  by {report.reporterFullName}
                                </span>
                                <time
                                  dateTime={report.createdAt}
                                  className="text-muted-foreground"
                                >
                                  {formatDateTime(report.createdAt)}
                                </time>
                                {editedAfterReport && (
                                  <span
                                    data-testid={`edited-after-report-${report.id}`}
                                    className="inline-flex h-auto min-h-5 max-w-full items-center rounded-full border border-border bg-secondary px-2 py-0.5 text-xs font-medium whitespace-normal text-secondary-foreground"
                                  >
                                    edited after this report
                                  </span>
                                )}
                                {report.outcome && (
                                  <span className="inline-flex h-auto min-h-5 max-w-full items-center rounded-full border border-border bg-muted px-2 py-0.5 text-xs font-medium whitespace-normal text-foreground">
                                    Outcome:{' '}
                                    {REVIEW_REPORT_OUTCOME_LABELS[report.outcome]}
                                  </span>
                                )}
                              </div>
                              {report.note && (
                                <p className="wrap-anywhere whitespace-pre-wrap text-foreground">
                                  {report.note}
                                </p>
                              )}
                              {report.outcome && report.closedAt && (
                                <p className="text-muted-foreground">
                                  Closed by {report.closedByFullName ?? 'Administrator'}{' '}
                                  on{' '}
                                  <time dateTime={report.closedAt}>
                                    {formatDateTime(report.closedAt)}
                                  </time>
                                </p>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </section>

                  {/* Moderation history log, newest first (D-080) */}
                  <section
                    aria-label="Moderation history"
                    className="min-w-0 space-y-2 border-t border-border pt-3"
                  >
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <History className="size-4 shrink-0" aria-hidden="true" />
                      <span>Moderation history</span>
                    </h3>
                    {history.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No moderation actions recorded yet.
                      </p>
                    ) : (
                      <ol
                        data-testid={`moderation-history-${item.reviewId}`}
                        className="space-y-1.5 text-xs"
                      >
                        {history.map((event) => (
                          <li
                            key={event.id}
                            className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-muted-foreground"
                          >
                            <span className="font-medium text-foreground">
                              {REVIEW_MODERATION_ACTION_LABELS[event.action]}
                            </span>
                            <span className="wrap-anywhere">
                              by {event.actorFullName ?? 'Administrator'}
                            </span>
                            <time dateTime={event.createdAt}>
                              {formatDateTime(event.createdAt)}
                            </time>
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                </CardContent>

                {list !== 'removed' && (
                  <CardFooter className="flex min-w-0 flex-wrap justify-end gap-2 border-t border-[rgba(23,60,45,0.1)] bg-[#f8f9f3]/70 px-6 py-4">
                    {list === 'reported' && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-dismiss-${item.reviewId}`}
                          onClick={() => openDialog(item, 'dismiss')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-5 py-2 text-xs font-semibold whitespace-normal text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8]"
                        >
                          Dismiss reports
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-hide-${item.reviewId}`}
                          onClick={() => openDialog(item, 'hide')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[#b79248]/45 bg-[#faf3de] px-5 py-2 text-xs font-semibold whitespace-normal text-[#45360b] shadow-none hover:border-[#b79248] hover:bg-[#f7ecc9]"
                        >
                          Hide
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-remove-${item.reviewId}`}
                          onClick={() => openDialog(item, 'remove')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[rgba(173,41,41,0.42)] bg-[#fdf3f2] px-5 py-2 text-xs font-semibold whitespace-normal text-[#7a1a12] shadow-none hover:border-[#ad2929] hover:bg-[#fae4e2]"
                        >
                          Remove
                          <ReviewIdentity item={item} />
                        </Button>
                      </>
                    )}

                    {list === 'hidden' && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-restore-${item.reviewId}`}
                          onClick={() => openDialog(item, 'restore')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-5 py-2 text-xs font-semibold whitespace-normal text-[#173c2d] shadow-none hover:border-[#215c3f] hover:bg-[#eff4e8]"
                        >
                          Restore
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-remove-${item.reviewId}`}
                          onClick={() => openDialog(item, 'remove')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-full border-[rgba(173,41,41,0.42)] bg-[#fdf3f2] px-5 py-2 text-xs font-semibold whitespace-normal text-[#7a1a12] shadow-none hover:border-[#ad2929] hover:bg-[#fae4e2]"
                        >
                          Remove
                          <ReviewIdentity item={item} />
                        </Button>
                      </>
                    )}
                  </CardFooter>
                )}
              </Card>
            )
          })}

          {loadMore}
        </div>
      )}

      <AlertDialog
        open={pendingDialog !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setPendingDialog(null)
        }}
      >
        {dialogCopy && pendingDialog && (
          <AlertDialogContent
            finalFocus={() => (succeededRef.current ? headingRef.current : true)}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{dialogCopy.title}</AlertDialogTitle>
              <AlertDialogDescription>{dialogCopy.body}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant={dialogCopy.destructive ? 'destructive' : 'default'}
                disabled={isPending}
                aria-busy={isPending}
                data-testid="moderation-confirm-action"
                onClick={handleConfirm}
              >
                {isPending ? dialogCopy.pendingLabel : dialogCopy.confirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  )
}
