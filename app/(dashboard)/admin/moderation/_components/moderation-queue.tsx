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
 * The count beside the heading, worded like `/admin`'s "3 pending". It counts the reviews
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1.5">
          <p className="inline-block rounded-full bg-accent px-3 py-0.5 text-xs font-semibold text-accent-foreground">
            Administration · Moderation
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-3xl font-bold tracking-[-0.03em] text-foreground outline-none sm:text-4xl"
          >
            Review Moderation
          </h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Review reported content, restore hidden reviews, or remove them permanently.
          </p>
        </div>
        <Badge
          variant="secondary"
          data-testid="moderation-count"
          className="rounded-full border border-border bg-card px-4 py-1.5 font-mono text-xs font-semibold text-foreground tabular-nums shadow-2xs"
        >
          {queueCountLabel(items.length, hasMore, list)}
        </Badge>
      </div>

      <div data-tour="admin-moderation-search">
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
      </div>

      {/* Moderation Guidance Banner */}
      <div
        data-tour="admin-moderation-guide"
        className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4 shadow-2xs"
      >
        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
          <ShieldCheck className="size-4" aria-hidden="true" />
        </div>
        <div className="text-sm leading-relaxed text-foreground">
          <strong className="font-bold text-foreground">Moderation Guide:</strong> Hide
          takes a review off the Space&apos;s profile and out of its averages, and Restore
          brings it back. Remove does the same for good: it can&apos;t be restored.
          Dismiss reports closes the open reports and leaves the review up.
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
          className="flex min-w-0 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-border/80 bg-surface-subtle/75 p-10 text-center shadow-card"
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-card text-primary shadow-2xs">
            <Inbox className="size-7" aria-hidden="true" />
          </div>
          <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-foreground">
            {EMPTY_HEADINGS[list]}
          </h2>
          <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-muted-foreground sm:max-w-md">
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
                className="group relative min-w-0 overflow-hidden rounded-3xl border border-border/90 bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover"
              >
                <CardHeader
                  className={cn(
                    'min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-b border-border/70 px-6 py-4',
                    list === 'reported'
                      ? 'bg-gradient-to-r from-amber-50/80 via-surface-subtle/60 to-card'
                      : list === 'hidden'
                        ? 'bg-gradient-to-r from-amber-100/50 via-surface-subtle/60 to-card'
                        : 'bg-gradient-to-r from-rose-50/80 via-surface-subtle/60 to-card',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-semibold wrap-anywhere text-foreground">
                        {item.spaceStatus === 'verified' ? (
                          <Link
                            href={`/spaces/${item.spaceId}`}
                            className="inline-flex min-h-12 min-w-12 items-center text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                          >
                            {item.spaceName}
                          </Link>
                        ) : (
                          <span>{item.spaceName}</span>
                        )}
                      </h2>
                      <p className="text-sm wrap-anywhere text-muted-foreground">
                        Reviewer:{' '}
                        <span className="font-medium text-foreground">
                          {item.authorFullName}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {list === 'reported' && (
                        <span
                          data-testid={`open-report-count-${item.reviewId}`}
                          className="inline-flex h-auto min-h-6 max-w-full items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold whitespace-normal text-amber-950"
                        >
                          <Flag className="size-3 shrink-0" aria-hidden="true" />
                          <span>{openReportsLabel}</span>
                        </span>
                      )}
                      {item.status === 'hidden' && (
                        <span className="inline-flex h-auto min-h-6 max-w-full items-center rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-xs font-semibold whitespace-normal text-amber-950">
                          Hidden
                        </span>
                      )}
                      {item.status === 'removed' && (
                        <span className="inline-flex h-auto min-h-6 max-w-full items-center rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold whitespace-normal text-destructive">
                          Removed
                        </span>
                      )}
                      <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground tabular-nums shadow-2xs">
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
                        className="min-w-0 rounded-md border border-border/60 bg-muted/30 px-2.5 py-1.5 break-words"
                      >
                        <dt className="text-muted-foreground">{category.label}</dt>
                        <dd className="font-semibold text-foreground">
                          {item[category.key]} / 5
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Plain-text review comment (SRS §3.5.2) */}
                  {item.comment ? (
                    <p
                      data-testid={`review-comment-${item.reviewId}`}
                      className="rounded-lg border border-border/60 bg-muted/20 p-3 text-sm wrap-anywhere whitespace-pre-wrap text-foreground"
                    >
                      {item.comment}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">
                      No written comment.
                    </p>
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
                  <CardFooter className="flex min-w-0 flex-wrap justify-end gap-2 border-t border-border/40 bg-muted/15 px-6 py-4">
                    {list === 'reported' && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-dismiss-${item.reviewId}`}
                          onClick={() => openDialog(item, 'dismiss')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-xl py-2 whitespace-normal"
                        >
                          Dismiss reports
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-hide-${item.reviewId}`}
                          onClick={() => openDialog(item, 'hide')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-xl py-2 whitespace-normal"
                        >
                          Hide
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-remove-${item.reviewId}`}
                          onClick={() => openDialog(item, 'remove')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-xl py-2 whitespace-normal"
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
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-xl py-2 whitespace-normal"
                        >
                          Restore
                          <ReviewIdentity item={item} />
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={isPending}
                          aria-busy={isCardBusy}
                          data-testid={`moderation-remove-${item.reviewId}`}
                          onClick={() => openDialog(item, 'remove')}
                          className="h-auto min-h-12 max-w-full min-w-12 shrink rounded-xl py-2 whitespace-normal"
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
