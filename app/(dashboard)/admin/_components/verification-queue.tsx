'use client'

import { useCallback, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Building2, CheckCircle2, Inbox, MapPin, Sparkles, User, X } from 'lucide-react'

import {
  setSpaceStatusAction,
  type HoldCleanupSummary,
  type SetSpaceStatusResult,
} from '@/app/(dashboard)/admin/verification/actions'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type {
  SpaceVerificationDecision,
  VerificationQueueTab,
} from '@/lib/validation/verification'
import { RealtimeSpaceNotice } from './realtime-space-notice'
import {
  AdminSearchBar,
  AdminSearchEmptyState,
  formatSearchableDates,
  matchesSearchQuery,
  type AdminSearchSuggestion,
} from './admin-search-bar'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import { SPACE_STATUS_LABELS } from './space-events-list'
import { SpaceInspectionDialog } from './space-inspection-dialog'
import {
  VerificationCard,
  type VerificationAction,
  type VerificationCardItem,
} from './verification-card'
import {
  VerificationConfirmDialog,
  type ConfirmMode,
} from './verification-confirm-dialog'
import { VerificationReasonDialog, type ReasonMode } from './verification-reason-dialog'

export type PendingSpace = VerificationCardItem

/** The tab links, in the design's order (STORY-20 design §3, screen 1). */
export const TAB_LINKS: { tab: VerificationQueueTab; label: string; count: string }[] = [
  { tab: 'pending', label: 'Pending', count: 'pending' },
  { tab: 'verified', label: 'Verified', count: 'verified' },
  { tab: 'rejected', label: 'Rejected', count: 'rejected' },
  { tab: 'taken_down', label: 'Taken down', count: 'taken down' },
]

const EMPTY: Record<VerificationQueueTab, { title: string; body: string }> = {
  pending: { title: 'No pending spaces', body: 'All spaces have been reviewed.' },
  verified: { title: 'No verified spaces', body: 'Approved spaces appear here.' },
  rejected: {
    title: 'No rejected spaces',
    body: 'Rejected spaces appear here with their reasons.',
  },
  taken_down: {
    title: 'No taken down spaces',
    body: 'Spaces taken down from public view appear here.',
  },
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

/** The success announcement for each move, with the hold summary (design §3, D-085). */
export function successMessage(
  action: VerificationAction,
  name: string,
  holds?: HoldCleanupSummary,
): string {
  const base = {
    approve: `Space approval successful! ${name} has been approved.`,
    reject: `${name} has been rejected.`,
    take_down: `${name} has been taken down.`,
    undo: `Rejection undone. ${name} is now Verified.`,
    put_back: `${name} has been put back and is now Verified.`,
  }[action]
  if (!holds || holds.cancelledCount === 0) return base
  let message = `${base} ${plural(holds.cancelledCount, 'unstarted hold', 'unstarted holds')} cancelled; ${plural(holds.refundedCount, 'reservation fee', 'reservation fees')} refunded.`
  if (holds.failedRefundCount > 0) {
    message += ` ${plural(holds.failedRefundCount, 'refund', 'refunds')} could not finish automatically — retry on Payments.`
  }
  return message
}

const DECISIONS: Record<VerificationAction, SpaceVerificationDecision> = {
  approve: 'verified',
  reject: 'rejected',
  take_down: 'taken_down',
  undo: 'verified',
  put_back: 'verified',
}

const TITLES: Record<VerificationAction, string> = {
  approve: 'Space Approved',
  reject: 'Space Rejected',
  take_down: 'Space Taken Down',
  undo: 'Rejection Undone',
  put_back: 'Space Put Back',
}

type Notice = {
  id: string
  type: 'success' | 'error'
  title: string
  message: string
  reload?: boolean
  paymentsLink?: boolean
}

interface VerificationQueueProps {
  tab: VerificationQueueTab
  initialSpaces: PendingSpace[]
  initialInspectSpaceId?: string
}

/**
 * Filters Spaces case-insensitively and punctuation-agnostically by Space name,
 * address, Host name, or date/month (#470).
 */
export function filterVerificationSpaces(
  spaces: PendingSpace[],
  query: string,
): PendingSpace[] {
  return spaces.filter((space) =>
    matchesSearchQuery(query, [
      space.name,
      space.address,
      space.host_name,
      formatSearchableDates(space.status_changed_at, space.created_at),
    ]),
  )
}

/**
 * The Space Verification console (STORY-15, STORY-17, STORY-20 design §3, screen 1): the
 * four status lists, their decisions and dialogs, the result announcement, and the live
 * notice that pauses decisions on a Space its Host has just changed (D-086).
 */
export function VerificationQueue({
  tab,
  initialSpaces,
  initialInspectSpaceId,
}: VerificationQueueProps) {
  const router = useRouter()
  const [spaces, setSpaces] = useState<PendingSpace[]>(initialSpaces)
  const [loaded, setLoaded] = useState(initialSpaces)
  const [searchQuery, setSearchQuery] = useState('')
  const [stale, setStale] = useState<ReadonlySet<string>>(new Set())
  const [deciding, setDeciding] = useState<ReadonlySet<string>>(new Set())
  const [notice, setNotice] = useState<Notice | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [inspectingSpace, setInspectingSpace] = useState<PendingSpace | null>(() =>
    initialInspectSpaceId
      ? (initialSpaces.find((space) => space.id === initialInspectSpaceId) ?? null)
      : null,
  )
  const [reasonDialog, setReasonDialog] = useState<{
    space: PendingSpace
    mode: ReasonMode
  } | null>(null)
  const [confirmDialog, setConfirmDialog] = useState<{
    space: PendingSpace
    mode: ConfirmMode
  } | null>(null)
  const [approvedSuccess, setApprovedSuccess] = useState<{
    id: string
    name: string
    hostName: string
  } | null>(null)

  // A reload (router.refresh) brings new server data: show it, and clear the stale mark
  // of every Space whose version changed (D-086).
  if (loaded !== initialSpaces) {
    const fresh = new Map(initialSpaces.map((space) => [space.id, space.updated_at]))
    const before = new Map(loaded.map((space) => [space.id, space.updated_at]))
    setLoaded(initialSpaces)
    setSpaces(initialSpaces)
    setStale(
      (prev) =>
        new Set(
          [...prev].filter((id) => fresh.has(id) && fresh.get(id) === before.get(id)),
        ),
    )
  }

  const reload = useCallback(() => {
    setNotice(null)
    router.refresh()
  }, [router])

  const markStale = useCallback((spaceId: string) => {
    setStale((prev) => (prev.has(spaceId) ? prev : new Set(prev).add(spaceId)))
    // A dialog for that Space closes: its decision would use the old version.
    setReasonDialog((open) => (open?.space.id === spaceId ? null : open))
    setConfirmDialog((open) => (open?.space.id === spaceId ? null : open))
    setInspectingSpace((open) => (open?.id === spaceId ? null : open))
  }, [])

  const watched = useMemo(
    () => spaces.map(({ id, updated_at }) => ({ id, updated_at })),
    [spaces],
  )

  async function submit(
    space: PendingSpace,
    action: VerificationAction,
    reason?: string,
  ): Promise<SetSpaceStatusResult> {
    let decided = false
    setDeciding((prev) => new Set(prev).add(space.id))
    let result: SetSpaceStatusResult
    try {
      result = await setSpaceStatusAction({
        spaceId: space.id,
        status: DECISIONS[action],
        updatedAt: space.updated_at,
        reason,
      })
      decided = result.success
    } finally {
      // Keep the Space marked as deciding through the 250 ms removal fade so the
      // Administrator's own Realtime UPDATE never flashes "Updated by Host" (D-086).
      if (!decided) {
        setDeciding((prev) => {
          const next = new Set(prev)
          next.delete(space.id)
          return next
        })
      }
    }

    if (result.success) {
      setRemovingId(space.id)
      setNotice({
        id: `${space.id}-${Date.now()}`,
        type: 'success',
        title: TITLES[action],
        message: successMessage(action, space.name, result.holds),
        paymentsLink: (result.holds?.failedRefundCount ?? 0) > 0,
      })
      if (action === 'approve') {
        setApprovedSuccess({
          id: space.id,
          name: space.name,
          hostName: space.host_name?.trim() || 'Unnamed',
        })
      }
      setTimeout(() => {
        setSpaces((prev) => prev.filter((item) => item.id !== space.id))
        setRemovingId(null)
        setDeciding((prev) => {
          const next = new Set(prev)
          next.delete(space.id)
          return next
        })
      }, 250)
    } else if (action === 'approve') {
      // A refusal from a dialog shows inside that dialog instead.
      setNotice({
        id: `${space.id}-${Date.now()}`,
        type: 'error',
        title: 'Action could not be completed',
        message: result.error,
        reload: result.reload,
      })
    }
    return result
  }

  async function handleAction(space: PendingSpace, action: VerificationAction) {
    if (stale.has(space.id)) return
    setInspectingSpace(null)
    if (action === 'reject') setReasonDialog({ space, mode: 'rejected' })
    else if (action === 'take_down') setReasonDialog({ space, mode: 'taken_down' })
    else setConfirmDialog({ space, mode: action })
  }

  const current = TAB_LINKS.find((link) => link.tab === tab) ?? TAB_LINKS[0]!
  const filteredSpaces = useMemo(
    () => filterVerificationSpaces(spaces, searchQuery),
    [spaces, searchQuery],
  )
  const searchSuggestions = useMemo<AdminSearchSuggestion[]>(
    () =>
      filteredSpaces.map((space) => ({
        id: space.id,
        title: space.name,
        subtitle: space.address,
        badge: SPACE_STATUS_LABELS[space.status],
        meta: formatDateTime(space.status_changed_at),
        details: [
          { label: 'Host', value: space.host_name?.trim() || 'Unnamed' },
          {
            label: 'Daily hours',
            value: formatOpeningHours(space.opens_at, space.closes_at),
          },
          { label: 'Status', value: SPACE_STATUS_LABELS[space.status] },
          { label: 'Changes', value: `${space.events.length} recorded` },
        ],
        related: space.description
          ? [{ id: 'desc', label: 'Description', value: space.description }]
          : undefined,
        onSelect: () => setInspectingSpace(space),
      })),
    [filteredSpaces],
  )

  return (
    <div className="space-y-6">
      <RealtimeSpaceNotice spaces={watched} deciding={deciding} onStale={markStale} />

      {/* Title Bar */}
      <div className="wq-ad-header">
        <div className="space-y-1.5">
          <p className="wq-ad-eyebrow">Administration · Queue</p>
          <h1 className="wq-ad-title wrap-anywhere">Space Verification</h1>
          <p className="wq-ad-sub">Review Pending Spaces and manage Verified ones.</p>
        </div>
        <Badge
          variant="secondary"
          className="rounded-full border border-[rgba(23,60,45,0.15)] bg-[#ffffff] px-4 py-1.5 font-mono text-xs font-semibold text-[#173c2d] tabular-nums shadow-none"
        >
          {spaces.length} {current.count}
        </Badge>
      </div>

      <AdminSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        label="Search spaces by name, address, host, or month"
        placeholder="Search by Space name (e.g. Espacio-Presso), address, Host, or month..."
        resultCount={filteredSpaces.length}
        totalCount={spaces.length}
        itemLabel={{ singular: 'space', plural: 'spaces' }}
        tabsLabel="Verification status lists"
        tabs={TAB_LINKS.map((link) => ({
          value: link.tab,
          label: link.label,
          href: `/admin/verification?tab=${link.tab}`,
          active: link.tab === tab,
        }))}
        suggestions={searchSuggestions}
        testId="verification-search"
      />

      {/* Always mounted, so a screen reader hears each new result (D-031). */}
      <div role="status" aria-live="polite">
        {notice ? (
          <Alert
            key={notice.id}
            // The region around it announces; its own default role="alert" would interrupt.
            role="none"
            variant={notice.type === 'error' ? 'destructive' : 'default'}
            className="relative rounded-2xl border-border/80 pr-16 shadow-xs"
          >
            <div className="flex flex-col gap-2">
              <AlertTitle className="font-semibold">{notice.title}</AlertTitle>
              <AlertDescription className="text-sm wrap-anywhere">
                {notice.message}
              </AlertDescription>
              {notice.paymentsLink ? (
                <Link
                  href="/admin/payments?status=refundable"
                  className="inline-flex min-h-12 min-w-12 items-center self-start rounded-xl border border-border/80 px-4 text-sm font-semibold text-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  Retry refunds on Payments
                </Link>
              ) : null}
              {notice.reload ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={reload}
                  className="min-h-12 min-w-12 self-start rounded-xl font-semibold"
                >
                  Reload latest version
                </Button>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 min-h-[48px] min-w-[48px] rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </Alert>
        ) : null}
      </div>

      {spaces.length === 0 ? (
        // p-6 below sm, and words may wrap: at 360 px and 200% text, p-12 left the
        // heading too little room and "No rejected spaces" overflowed the card (D-031).
        <Card className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[rgba(23,60,45,0.22)] bg-[#ffffff] p-6 text-center shadow-none sm:p-12">
          <div className="mb-4 flex size-14 items-center justify-center rounded-[14px] bg-[#eff4e8] text-[#215c3f]">
            <Inbox className="size-7 text-[#215c3f]" aria-hidden="true" />
          </div>
          <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-[#173c2d]">
            {EMPTY[tab].title}
          </h2>
          <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-[#3c4d41] sm:max-w-md">
            {EMPTY[tab].body}
          </p>
        </Card>
      ) : filteredSpaces.length === 0 ? (
        <AdminSearchEmptyState
          title="No matching spaces"
          query={searchQuery}
          onReset={() => setSearchQuery('')}
          testId="verification-search-empty"
        />
      ) : (
        <div className="space-y-5">
          {filteredSpaces.map((space) => (
            <div
              key={space.id}
              className={cn(
                'transition-all duration-300 ease-out motion-reduce:transition-none',
                removingId === space.id &&
                  'pointer-events-none -translate-x-3 scale-95 opacity-0 motion-reduce:transform-none',
              )}
            >
              <VerificationCard
                space={space}
                onInspect={(s) => setInspectingSpace(s)}
                stale={stale.has(space.id)}
                onReload={reload}
              />
            </div>
          ))}
        </div>
      )}

      {/* Right Slide-Over Inspection Drawer */}
      <SpaceInspectionDialog
        space={inspectingSpace}
        isOpen={!!inspectingSpace}
        onClose={() => setInspectingSpace(null)}
        onApprove={async (s) => {
          await handleAction(s, 'approve')
          setInspectingSpace(null)
        }}
        onReject={async (s) => {
          await handleAction(s, 'reject')
        }}
        onAction={handleAction}
        stale={inspectingSpace ? stale.has(inspectingSpace.id) : false}
        onReload={reload}
      />

      <VerificationReasonDialog
        space={reasonDialog?.space ?? null}
        mode={reasonDialog?.mode ?? 'rejected'}
        open={!!reasonDialog}
        onOpenChange={(open) => {
          if (!open) setReasonDialog(null)
        }}
        onConfirm={(space, reason) =>
          submit(
            space,
            reasonDialog?.mode === 'taken_down' ? 'take_down' : 'reject',
            reason,
          )
        }
        onReload={() => {
          setReasonDialog(null)
          reload()
        }}
      />

      <VerificationConfirmDialog
        space={confirmDialog?.space ?? null}
        mode={confirmDialog?.mode ?? 'undo'}
        open={!!confirmDialog}
        onOpenChange={(open) => {
          if (!open) setConfirmDialog(null)
        }}
        onConfirm={(space) => submit(space, confirmDialog?.mode ?? 'undo')}
        onReload={() => {
          setConfirmDialog(null)
          reload()
        }}
      />

      <Dialog
        open={!!approvedSuccess}
        onOpenChange={(open) => {
          if (!open) setApprovedSuccess(null)
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="overflow-hidden rounded-[24px] border border-[#173c2d]/16 bg-[#ffffff] p-0 text-[#173c2d] shadow-hero sm:max-w-md"
        >
          {approvedSuccess ? (
            <>
              <div className="bg-[#102b20] px-6 py-5 text-[#f8f9f3]">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 items-center justify-center rounded-full bg-[#215c3f] text-[#a7d49b]">
                      <CheckCircle2 className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7cb83] px-3 py-1 font-mono text-[11px] font-bold text-[#102b20] uppercase">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      <span>Live on Worq</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setApprovedSuccess(null)}
                    aria-label="Close approval confirmation"
                    className="inline-flex size-12 items-center justify-center rounded-xl text-[#f8f9f3]/80 transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-[#e7cb83] focus-visible:outline-none"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <DialogHeader className="pr-0">
                  <DialogTitle className="font-heading text-xl font-bold text-[#ffffff]">
                    Space approved
                  </DialogTitle>
                  <DialogDescription className="text-sm text-[#e5eddc]/85">
                    This Space is now verified, live on Worq, and visible to Seekers on
                    the Discovery Map.
                  </DialogDescription>
                </DialogHeader>
              </div>

              <div className="space-y-4 p-6">
                <div className="space-y-2.5 rounded-2xl border border-[#173c2d]/12 bg-[#f8f9f3] p-4">
                  <div className="flex items-start gap-2.5">
                    <Building2
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold tracking-wider text-[#3c4d41] uppercase">
                        Space
                      </p>
                      <p className="font-heading text-base font-bold wrap-anywhere text-[#173c2d]">
                        {approvedSuccess.name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 border-t border-[#173c2d]/10 pt-2.5">
                    <User
                      className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold tracking-wider text-[#3c4d41] uppercase">
                        Host
                      </p>
                      <p className="text-sm font-semibold wrap-anywhere text-[#173c2d]">
                        {approvedSuccess.hostName}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Link
                    href={`/admin/map?spaceId=${approvedSuccess.id}`}
                    onClick={() => setApprovedSuccess(null)}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-[#173c2d]/20 bg-[#f8f9f3] px-4 py-2 text-xs font-semibold text-[#173c2d] transition hover:bg-[#eff4e8] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <MapPin className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                    <span>View on Map</span>
                  </Link>
                  <Button
                    type="button"
                    onClick={() => setApprovedSuccess(null)}
                    className="min-h-12 rounded-full bg-[#215c3f] px-6 text-xs font-semibold text-[#f8f9f3] hover:bg-[#173c2d]"
                  >
                    Done
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
