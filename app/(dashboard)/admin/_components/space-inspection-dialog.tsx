'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  EyeOff,
  Image as ImageIcon,
  ImageOff,
  LayoutGrid,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  User,
  X,
  XCircle,
} from 'lucide-react'

import { SpaceRateCard } from '@/components/packages/space-rate-card'
import { SeatMapGrid } from '@/components/seat-map/seat-map-grid'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import { cn } from '@/lib/utils'
import { SPACE_STATUS_LABELS, SpaceEventsList } from './space-events-list'
import type { VerificationAction, VerificationCardItem } from './verification-card'

interface SpaceInspectionDialogProps {
  space: VerificationCardItem | null
  isOpen: boolean
  onClose: () => void
  onApprove: (space: VerificationCardItem) => Promise<void>
  onReject: (space: VerificationCardItem) => Promise<void>
  onAction?: (space: VerificationCardItem, action: VerificationAction) => Promise<void>
  stale?: boolean
  onReload?: () => void
}

const TIMESTAMP_LABELS = {
  pending: 'Waiting since',
  verified: 'Verified',
  rejected: 'Rejected',
  taken_down: 'Taken down',
} as const

const STATUS_BADGE_CLASS = {
  pending: 'wq-ad-badge-pending',
  verified: 'wq-ad-badge-ok',
  rejected: 'wq-ad-badge-err',
  taken_down: 'wq-ad-badge-err',
} as const

/**
 * GitHub-style Right Slide-Over Inspection Drawer (STORY-15, FR-5.1, STORY-17, STORY-20).
 * Smoothly slides in from the right edge with full Space details (photos, description,
 * host, daily hours, timestamp, list of changes) and hosts the sole Approve / Reject /
 * Take down / Undo / Put back decision controls in a sticky footer.
 */
export function SpaceInspectionDialog({
  space,
  isOpen,
  onClose,
  onApprove,
  onReject,
  onAction,
  stale = false,
  onReload,
}: SpaceInspectionDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const open = isOpen && Boolean(space)

  return (
    <MotionConfig reducedMotion="user">
      {/*
        A Base UI modal Dialog (STORY-02 primitive, as #508 did for the Add a Space
        drawer): it traps focus, makes the page behind inert, closes on Escape or an
        outside press, locks page scroll and returns focus to the Inspect control.
        Motion renders the backdrop and panel (Base UI's Motion pattern: a controlled
        Root, AnimatePresence, and a keepMounted Portal).
      */}
      <DialogPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose()
        }}
      >
        <AnimatePresence>
          {open && space ? (
            <DialogPrimitive.Portal keepMounted>
              <DialogPrimitive.Backdrop
                render={
                  <motion.div
                    key="inspection-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  />
                }
                className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px]"
              />

              {/* Right Slide-Over Panel */}
              <DialogPrimitive.Popup
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                data-testid="space-inspection-drawer"
                render={
                  <motion.aside
                    key="inspection-drawer"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 36,
                      mass: 0.9,
                    }}
                  />
                }
                className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-3xl flex-col border-l border-[rgba(23,60,45,0.16)] bg-[#ffffff] text-[#173c2d] shadow-2xl outline-none"
              >
                <SpaceInspectionDossier
                  key={space.id}
                  space={space}
                  titleId={titleId}
                  descriptionId={descriptionId}
                  onClose={onClose}
                  onApprove={onApprove}
                  onReject={onReject}
                  onAction={onAction}
                  stale={stale}
                  onReload={onReload}
                />
              </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
          ) : null}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </MotionConfig>
  )
}

function SpaceInspectionDossier({
  space,
  titleId,
  descriptionId,
  onClose,
  onApprove,
  onReject,
  onAction,
  stale,
  onReload,
}: {
  space: VerificationCardItem
  titleId: string
  descriptionId: string
  onClose: () => void
  onApprove: (space: VerificationCardItem) => Promise<void>
  onReject: (space: VerificationCardItem) => Promise<void>
  onAction?: (space: VerificationCardItem, action: VerificationAction) => Promise<void>
  stale: boolean
  onReload?: () => void
}) {
  const [isApproving, setIsApproving] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)
  const approveProgressLabel = useProgressiveActionLabel(
    isApproving,
    PROGRESSIVE_STAGES.adminDecision,
  )

  const photosUnavailable = space.photos === null
  const photos = space.photos ?? []
  const totalPhotos = photos.length
  const hasMultiplePhotos = totalPhotos > 1
  const hostDisplay = space.host_name?.trim() || 'Unnamed Host'
  const currentPhotoUrl = totalPhotos > 0 ? photos[photoIndex] : null

  const reasonLabel =
    space.status === 'pending'
      ? 'Previous reason'
      : space.status === 'rejected' || space.status === 'taken_down'
        ? 'Reason'
        : null

  function handleNextPhoto(e?: React.MouseEvent) {
    e?.stopPropagation()
    if (!hasMultiplePhotos) return
    setPhotoIndex((prev) => (prev + 1) % totalPhotos)
  }

  function handlePrevPhoto(e?: React.MouseEvent) {
    e?.stopPropagation()
    if (!hasMultiplePhotos) return
    setPhotoIndex((prev) => (prev - 1 + totalPhotos) % totalPhotos)
  }

  async function handleApprove() {
    setIsApproving(true)
    try {
      await onApprove(space)
      onClose()
    } finally {
      setIsApproving(false)
    }
  }

  async function handleReject() {
    await onReject(space)
  }

  async function handleSecondaryAction(action: VerificationAction) {
    if (onAction) {
      await onAction(space, action)
    }
  }

  return (
    <>
      {/* Sticky Drawer Header */}
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[rgba(23,60,45,0.12)] bg-[#f8f9f3] px-5 py-4 sm:px-7 sm:py-5">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                'h-auto max-w-full rounded-full px-3 py-0.5 text-xs font-semibold whitespace-normal',
                STATUS_BADGE_CLASS[space.status],
              )}
            >
              {SPACE_STATUS_LABELS[space.status]}
            </Badge>
            {space.origin === 'edited' ? (
              <Badge variant="outline" className="rounded-full px-3 py-0.5 text-xs">
                Edited
              </Badge>
            ) : null}
            {space.origin === 'resubmitted' ? (
              <Badge variant="outline" className="rounded-full px-3 py-0.5 text-xs">
                Resubmitted
              </Badge>
            ) : null}
          </div>

          <h2
            id={titleId}
            className="font-heading text-2xl font-semibold tracking-[-0.02em] wrap-anywhere text-[#173c2d]"
          >
            {space.name}
          </h2>

          <p
            id={descriptionId}
            className="flex items-start gap-1.5 text-sm font-medium wrap-anywhere text-muted-foreground"
          >
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{space.address}</span>
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Close inspection drawer"
          data-testid="close-inspection-drawer"
          className="min-h-12 min-w-12 shrink-0 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-5" aria-hidden="true" />
        </Button>
      </header>

      {/* Scrollable Drawer Body (overscroll-contain keeps scroll inside the drawer) */}
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
        {stale ? (
          <Alert
            role="status"
            aria-live="polite"
            className="rounded-2xl border-primary/40 bg-primary/5"
          >
            <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
            <AlertTitle className="font-semibold">Updated by Host</AlertTitle>
            <AlertDescription className="space-y-3 text-sm">
              <p className="wrap-anywhere">
                {space.name} was just changed. Reload to inspect the latest details and
                list of changes before deciding.
              </p>
              <Button
                type="button"
                className="min-h-12 min-w-12 rounded-xl font-semibold"
                onClick={onReload}
              >
                Reload latest version
                <span className="sr-only"> {space.name}</span>
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Photo Gallery */}
        <section
          aria-label="Space photos"
          className="overflow-hidden rounded-2xl border border-border/80 bg-muted/30"
        >
          {totalPhotos > 0 && currentPhotoUrl ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-foreground/90">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={currentPhotoUrl}
                src={currentPhotoUrl}
                alt={`${space.name} (${photoIndex + 1} of ${totalPhotos})`}
                className="size-full object-cover transition-all duration-300 motion-reduce:transition-none"
              />
              <div className="absolute top-3 left-3 z-20">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-xs backdrop-blur-md">
                  <ImageIcon className="size-3.5 text-primary" aria-hidden="true" />
                  <span>
                    Photo {photoIndex + 1} of {totalPhotos}
                  </span>
                </span>
              </div>
              {hasMultiplePhotos ? (
                <>
                  <button
                    type="button"
                    onClick={handlePrevPhoto}
                    className="absolute top-1/2 left-3 z-20 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur-md transition hover:bg-background focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="size-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPhoto}
                    className="absolute top-1/2 right-3 z-20 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground shadow-md backdrop-blur-md transition hover:bg-background focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="size-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-card text-muted-foreground shadow-2xs">
                <ImageOff className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                {photosUnavailable
                  ? 'Photos could not be loaded'
                  : 'No photos uploaded yet'}
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {photosUnavailable
                  ? 'Storage photos are temporarily unavailable. You can still review the Space attributes below.'
                  : 'The Host has not attached verification photos for this Space.'}
              </p>
            </div>
          )}
        </section>

        {reasonLabel && space.status_reason ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3.5">
            <p className="text-xs font-bold tracking-wider text-destructive uppercase">
              {reasonLabel}
            </p>
            <p className="mt-1 text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground">
              {space.status_reason}
            </p>
          </div>
        ) : null}

        {/* Description */}
        <section className="rounded-2xl border border-border/80 bg-surface-subtle/60 p-4">
          <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
            Description
          </p>
          <p className="mt-1.5 text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground">
            {space.description || 'No description provided by the Host.'}
          </p>
        </section>

        {/* Key Metadata Grid */}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[#215c3f]/20 bg-[#eff4e8] p-3.5">
            <dt className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#3c4d41] uppercase">
              <User className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
              <span>Host</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold wrap-anywhere text-[#173c2d]">
              {hostDisplay}
            </dd>
          </div>

          <div className="rounded-[14px] border border-[#b79248]/30 bg-[#faf3de]/80 p-3.5">
            <dt className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#45360b]/80 uppercase">
              <Clock className="size-3.5 shrink-0 text-[#b79248]" aria-hidden="true" />
              <span>Daily hours</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold wrap-anywhere text-[#173c2d]">
              {formatOpeningHours(space.opens_at, space.closes_at)}
            </dd>
          </div>

          <div className="rounded-[14px] border border-[rgba(23,60,45,0.13)] bg-[#f8f9f3] p-3.5">
            <dt className="flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#3c4d41] uppercase">
              <Calendar className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
              <span>{TIMESTAMP_LABELS[space.status]}</span>
            </dt>
            <dd className="mt-1 text-sm font-semibold wrap-anywhere text-[#173c2d]">
              <time dateTime={space.status_changed_at}>
                {formatDateTime(space.status_changed_at)}
              </time>
            </dd>
          </div>
        </dl>

        {/* Host's Submitted Rates & Packages + Overtime Policy */}
        <SpaceRateCard
          packages={space.packages ?? []}
          overtimeRatePhp={space.overtime_rate_php}
          allowsOpenTime={space.allows_open_time}
          openTimeRatePhp={space.open_time_rate_php}
          compact
          title="Submitted Rates & Packages"
        />

        {/* [A2] Cleaner Admin Seat Map Inspection */}
        {space.seatMapZones && space.seatMapZones.length > 0 ? (
          <section
            aria-label="Seat map layout"
            data-testid="admin-seat-map-inspection"
            className="overflow-hidden rounded-2xl border border-[#173c2d]/14 bg-[#f8f9f3]/75"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#173c2d]/10 bg-[#ffffff] px-4 py-3">
              <div className="flex items-center gap-2">
                <LayoutGrid className="size-4 text-[#215c3f]" aria-hidden="true" />
                <h3 className="font-heading text-sm font-semibold text-[#173c2d]">
                  Seat map layout
                </h3>
              </div>
              <span className="font-mono text-[11px] font-medium text-[#3c4d41]">
                {space.seatMapZones.length}{' '}
                {space.seatMapZones.length === 1 ? 'zone' : 'zones'} ·{' '}
                {space.seatMapZones.reduce((sum, z) => sum + z.units.length, 0)} units
              </span>
            </div>
            <div className="max-h-[420px] overflow-auto p-4 sm:p-5">
              <SeatMapGrid zones={space.seatMapZones} className="mx-auto max-w-none" />
            </div>
          </section>
        ) : null}

        {/* Additional Submission & Audit Snapshot */}
        <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-border/80 bg-surface-subtle/50 p-4 text-xs sm:grid-cols-4">
          <div className="space-y-0.5">
            <dt className="font-semibold text-muted-foreground">Submitted</dt>
            <dd className="font-semibold text-foreground">
              <time dateTime={space.created_at}>{formatDateTime(space.created_at)}</time>
            </dd>
          </div>
          <div className="space-y-0.5">
            <dt className="font-semibold text-muted-foreground">Last updated</dt>
            <dd className="font-semibold text-foreground">
              <time dateTime={space.updated_at}>{formatDateTime(space.updated_at)}</time>
            </dd>
          </div>
          <div className="space-y-0.5">
            <dt className="font-semibold text-muted-foreground">Photos attached</dt>
            <dd className="font-semibold text-foreground tabular-nums">
              {photosUnavailable ? 'Unavailable' : `${totalPhotos} photos`}
            </dd>
          </div>
          <div className="space-y-0.5">
            <dt className="font-semibold text-muted-foreground">Change log</dt>
            <dd className="font-semibold text-foreground tabular-nums">
              {space.events.length} {space.events.length === 1 ? 'entry' : 'entries'}
            </dd>
          </div>
        </dl>

        {/* List of Changes */}
        <SpaceEventsList events={space.events} />

        {/* Vicinity & Profile Links */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/admin/map?spaceId=${space.id}`}
            onClick={onClose}
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border/80 bg-card px-4 py-2 text-xs font-semibold text-foreground shadow-2xs transition hover:border-primary/40 hover:bg-surface-subtle focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>Verify address on Discovery Map</span>
          </Link>

          {space.status === 'verified' ? (
            <Link
              href={`/spaces/${space.id}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary shadow-2xs transition hover:bg-primary hover:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Open public Space profile</span>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Sticky Footer with Sole Decision Controls */}
      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-[rgba(23,60,45,0.12)] bg-[#f8f9f3] px-5 py-4 sm:px-6">
        {space.status === 'pending' ? (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={stale || isApproving}
              onClick={() => void handleReject()}
              data-testid={`drawer-reject-${space.id}`}
              className="h-auto min-h-[48px] w-full min-w-[48px] gap-2 rounded-[10px] border-[rgba(173,41,41,0.42)] bg-[#fdf3f2] px-5 py-2.5 text-sm font-semibold whitespace-normal text-[#7a1a12] hover:border-[#ad2929] hover:bg-[#fae4e2] hover:text-[#7a1a12] sm:w-auto"
            >
              <XCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Reject</span>
              <span className="sr-only"> {space.name}</span>
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={stale || isApproving}
              aria-busy={isApproving || undefined}
              onClick={() => void handleApprove()}
              data-testid={`drawer-approve-${space.id}`}
              className="h-auto min-h-[48px] w-full min-w-[48px] gap-2 rounded-[10px] bg-[#215c3f] px-5 py-2.5 text-sm font-semibold whitespace-normal text-[#f8f9f3] shadow-none hover:bg-[#184730] sm:w-auto"
            >
              {isApproving ? (
                <Loader2
                  className="size-4 shrink-0 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span aria-live="polite">
                {isApproving ? approveProgressLabel : 'Approve'}
              </span>
              <span className="sr-only"> {space.name}</span>
            </Button>
          </>
        ) : null}

        {space.status === 'verified' ? (
          <Button
            type="button"
            variant="outline"
            disabled={stale}
            onClick={() => void handleSecondaryAction('take_down')}
            data-testid={`drawer-take-down-${space.id}`}
            className="h-auto min-h-[48px] w-full min-w-[48px] gap-2 rounded-[10px] border-[rgba(173,41,41,0.42)] bg-[#fdf3f2] px-5 py-2.5 text-sm font-semibold whitespace-normal text-[#7a1a12] hover:border-[#ad2929] hover:bg-[#fae4e2] hover:text-[#7a1a12] sm:w-auto"
          >
            <EyeOff className="size-4 shrink-0" aria-hidden="true" />
            <span>Take down</span>
            <span className="sr-only"> {space.name}</span>
          </Button>
        ) : null}

        {space.status === 'rejected' ? (
          <Button
            type="button"
            variant="outline"
            disabled={stale}
            onClick={() => void handleSecondaryAction('undo')}
            data-testid={`drawer-undo-${space.id}`}
            className="h-auto min-h-[48px] w-full min-w-[48px] gap-2 rounded-[10px] border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-5 py-2.5 text-sm font-semibold whitespace-normal text-[#173c2d] hover:bg-[#eff4e8] sm:w-auto"
          >
            <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
            <span>Undo</span>
            <span className="sr-only"> {space.name}</span>
          </Button>
        ) : null}

        {space.status === 'taken_down' ? (
          <Button
            type="button"
            variant="outline"
            disabled={stale}
            onClick={() => void handleSecondaryAction('put_back')}
            data-testid={`drawer-put-back-${space.id}`}
            className="h-auto min-h-[48px] w-full min-w-[48px] gap-2 rounded-[10px] border-[rgba(23,60,45,0.2)] bg-[#ffffff] px-5 py-2.5 text-sm font-semibold whitespace-normal text-[#173c2d] hover:bg-[#eff4e8] sm:w-auto"
          >
            <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
            <span>Put back</span>
            <span className="sr-only"> {space.name}</span>
          </Button>
        ) : null}
      </footer>
    </>
  )
}
