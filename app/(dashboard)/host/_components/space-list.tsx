'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ExternalLink,
  Hourglass,
  LayoutGrid,
  MapPin,
  Pencil,
  QrCode,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import { SpaceAvatar } from '@/components/space/space-avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import type { HostSpaceMetrics } from '@/lib/data/host-analytics'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import type { Database } from '@/lib/supabase/database.types'
import { cn } from '@/lib/utils'

import { ResubmitSpaceButton } from './resubmit-space-button'
import { statusBadges } from './space-status'

export { statusBadges }

type SpaceRow = Database['public']['Tables']['spaces']['Row']
type SpaceStatus = Database['public']['Enums']['space_status']

/** The columns the Host portal reads for each Space (STORY-05 design §2.7). */
export type SpaceListItem = Pick<
  SpaceRow,
  | 'id'
  | 'name'
  | 'description'
  | 'address'
  | 'opens_at'
  | 'closes_at'
  | 'status'
  | 'status_reason'
  | 'updated_at'
>

/** Completion flags for a Space's initial setup steps (STORY-17). */
export interface SpaceSetupStatus {
  hasUnits: boolean
  hasPhotos: boolean
  hasTags: boolean
}

/**
 * What the Administrator's reason is called on a Host's card, or null when there is
 * none to show (STORY-20 design §3, D-084). A Pending Space with a reason was
 * resubmitted (V8), which keeps the last reason. A Verified Space never has one
 * (N12), and a Pending Space without one is new or was edited (V1, V6).
 */
export function statusReasonLabel(
  status: SpaceStatus,
  reason: string | null,
): string | null {
  if (!reason) return null
  switch (status) {
    case 'rejected':
      return 'Rejection reason:'
    case 'taken_down':
      return 'Take-down reason:'
    case 'pending':
      return 'Previous reason:'
    case 'verified':
      return null
  }
}

/** Only a Rejected or Taken down Space can be resubmitted (V8, N11). */
export function canResubmit(status: SpaceStatus): boolean {
  return status === 'rejected' || status === 'taken_down'
}

function SpaceSetupChecklist({
  spaceId,
  spaceName,
  setup,
}: {
  spaceId: string
  spaceName: string
  setup: SpaceSetupStatus
}) {
  const steps = [
    {
      key: 'seat-map',
      label: 'Seat map',
      done: setup.hasUnits,
      todoText: 'Add units',
    },
    {
      key: 'photos',
      label: 'Photos',
      done: setup.hasPhotos,
      todoText: 'Add photos',
    },
    {
      key: 'tags',
      label: 'Tags',
      done: setup.hasTags,
      todoText: 'Add tags',
    },
  ] as const

  return (
    <div className="rounded-xl bg-[#faf3de]/70 p-3.5">
      <p className="text-xs font-medium text-foreground">Setup checklist</p>
      <ul className="mt-2 space-y-1 text-sm">
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              {step.done ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
              ) : (
                <Circle
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              )}
              <span className="font-medium text-foreground">{step.label}</span>
            </span>
            {step.done ? (
              <span className="rounded-md bg-[#e3efd6] px-2 py-0.5 text-xs font-medium text-[#173c2d]">
                Done
              </span>
            ) : (
              <Link
                href={`/host/spaces/${spaceId}/${step.key}`}
                className="inline-flex min-h-12 min-w-12 items-center justify-end rounded-sm text-xs font-medium text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {step.todoText}
                <span className="sr-only"> for {spaceName}</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function statusPillClass(status: SpaceStatus): string {
  switch (status) {
    case 'verified':
      return 'border-transparent bg-[#e3efd6] text-[#173c2d]'
    case 'pending':
      return 'border-transparent bg-[#f7ecc9] text-[#5a4316]'
    case 'rejected':
    case 'taken_down':
      return 'border-transparent bg-destructive/10 text-destructive'
  }
}

/**
 * Restrained Space summary card for "Your Spaces" (Operate mode, STORY-17).
 * Uses hairline borders and quiet surface hierarchy without one-sided accent bars
 * or decorative hover elevation.
 */
function CompactSpaceCard({
  space,
  avatarUrl,
  setup,
  metrics,
  isSelected,
  onSelect,
}: {
  space: SpaceListItem
  avatarUrl?: string | null
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
  isSelected: boolean
  onSelect: () => void
}) {
  const status = statusBadges[space.status]
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'

  const completedCount = setup
    ? [setup.hasUnits, setup.hasPhotos, setup.hasTags].filter(Boolean).length
    : null

  return (
    <Card
      className={cn(
        'flex h-full flex-col rounded-[20px] border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)] transition-colors duration-150 hover:border-foreground/22',
        isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
      )}
    >
      <CardHeader className="space-y-2.5 border-b border-foreground/8 px-5 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <SpaceAvatar
              spaceId={space.id}
              spaceName={space.name}
              avatarUrl={avatarUrl}
              size="md"
              className="mt-0.5"
            />
            <CardTitle className="min-w-0 flex-1">
              <h3 className="font-heading text-lg font-medium tracking-[-0.015em] wrap-anywhere text-foreground">
                {space.name}
              </h3>
            </CardTitle>
          </div>
          <Badge
            variant={status.variant}
            className={cn(
              'max-w-full shrink rounded-md border-0 px-2.5 py-0.5 text-xs font-medium whitespace-normal',
              statusPillClass(space.status),
            )}
          >
            {status.label}
          </Badge>
        </div>

        <CardDescription className="flex items-start gap-1.5 text-xs wrap-anywhere text-muted-foreground">
          <MapPin
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>{space.address}</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 px-5 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            {formatOpeningHours(space.opens_at, space.closes_at)}
          </span>

          {isVerified && metrics ? (
            <span className="rounded-md bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground tabular-nums">
              {metrics.availableUnits}/{metrics.totalUnits} open ·{' '}
              {metrics.utilizationPercent}%
            </span>
          ) : completedCount !== null ? (
            <span className="rounded-md bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
              {completedCount}/3 setup
            </span>
          ) : null}
        </div>

        {reasonLabel ? (
          <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs">
            <p className="font-medium text-destructive">{reasonLabel}</p>
            <p className="mt-0.5 wrap-anywhere text-foreground/90">
              {space.status_reason}
            </p>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-foreground/8 bg-surface-subtle/50 px-5 py-3">
        {canResubmit(space.status) ? (
          <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
        ) : null}

        <Button
          type="button"
          variant={isVerified ? 'default' : 'outline'}
          onClick={onSelect}
          aria-haspopup="dialog"
          aria-expanded={isSelected}
          className="h-auto min-h-12 max-w-full flex-1 gap-1.5 rounded-lg px-4 py-2 text-xs font-medium whitespace-normal"
        >
          <span>Manage &amp; view details</span>
          <span className="sr-only"> for {space.name}</span>
          <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
        </Button>
      </CardFooter>
    </Card>
  )
}

/**
 * Space Detail Modal (STORY-17):
 * Opens on `/host` when a Host selects a Space card, surfacing full description,
 * live occupancy bar, setup checklist, and workspace links.
 */
function SpaceDetailsFloatingDialog({
  space,
  avatarUrl,
  setup,
  metrics,
  open,
  onOpenChange,
}: {
  space: SpaceListItem | null
  avatarUrl?: string | null
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!space) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden rounded-2xl border border-foreground/15 bg-card p-0 shadow-[0_24px_52px_-16px_rgba(23,60,45,0.22)] sm:max-w-[min(95vw,38rem)]"
      >
        <DialogTitle className="sr-only">{space.name}</DialogTitle>
        <DialogDescription className="sr-only">{space.address}</DialogDescription>
        <SpaceDetailsBody
          space={space}
          avatarUrl={avatarUrl}
          setup={setup}
          metrics={metrics}
          showCloseButton
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Full Space detail body (STORY-17): exported separately so unit tests can render
 * and assert every management link and status callout directly.
 */
export function SpaceDetailsBody({
  space,
  avatarUrl,
  setup,
  metrics,
  showCloseButton = false,
}: {
  space: SpaceListItem
  avatarUrl?: string | null
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
  showCloseButton?: boolean
}) {
  const status = statusBadges[space.status]
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const showChecklist = setup && (!setup.hasUnits || !setup.hasPhotos || !setup.hasTags)

  const actionLinkClass = cn(
    buttonVariants({ variant: 'outline' }),
    'h-auto min-h-12 w-full min-w-0 justify-center gap-1.5 rounded-lg border-foreground/15 bg-card px-3 py-2 text-xs font-medium whitespace-nowrap text-foreground hover:border-primary/40 hover:bg-surface-subtle',
  )

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-foreground/10 bg-surface-subtle/60 px-5 py-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <SpaceAvatar
            spaceId={space.id}
            spaceName={space.name}
            avatarUrl={avatarUrl}
            size="lg"
            className="mt-0.5"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-xl font-medium tracking-[-0.02em] wrap-anywhere text-foreground">
                {space.name}
              </h3>
              <Badge
                variant={status.variant}
                className={cn(
                  'max-w-full shrink rounded-md border-0 px-2.5 py-0.5 text-xs font-medium whitespace-normal',
                  statusPillClass(space.status),
                )}
              >
                {status.label}
              </Badge>
            </div>
            <p className="flex items-start gap-1.5 text-xs wrap-anywhere text-muted-foreground">
              <MapPin
                className="mt-0.5 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>{space.address}</span>
            </p>
          </div>
        </div>

        {showCloseButton ? (
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close Space details"
                className="size-12 shrink-0 rounded-lg text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              />
            }
          >
            <X className="size-5" aria-hidden="true" />
          </DialogClose>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {reasonLabel ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5">
            <p className="text-sm font-medium text-destructive">{reasonLabel}</p>
            <p className="mt-0.5 text-sm wrap-anywhere whitespace-pre-line text-foreground/90">
              {space.status_reason}
            </p>
          </div>
        ) : null}

        {isVerified && metrics ? (
          <div className="rounded-xl border border-foreground/11 bg-surface-subtle p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Live Hub Occupancy
              </span>
              <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                {metrics.availableUnits} of {metrics.totalUnits} open (
                {metrics.utilizationPercent}% used)
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-200"
                style={{ width: `${metrics.utilizationPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {space.description ? (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">Description</p>
            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground/90">
              {space.description}
            </p>
          </div>
        ) : null}

        <dl className="grid gap-3 rounded-xl border border-foreground/10 bg-surface-subtle/70 p-4 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Daily hours
            </dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {formatOpeningHours(space.opens_at, space.closes_at)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium text-muted-foreground">Last updated</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              <time dateTime={space.updated_at}>{formatDateTime(space.updated_at)}</time>
            </dd>
          </div>
        </dl>

        {showChecklist && setup ? (
          <SpaceSetupChecklist spaceId={space.id} spaceName={space.name} setup={setup} />
        ) : null}
      </div>

      <div className="flex flex-col items-stretch gap-3 border-t border-foreground/10 bg-card px-5 py-4">
        {canResubmit(space.status) ? (
          <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
        ) : null}

        {isVerified ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Link href={`/host/spaces/${space.id}/seat-map`} className={actionLinkClass}>
              <LayoutGrid className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Seat map<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/occupancy`}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-auto min-h-12 w-full min-w-0 justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap',
              )}
            >
              <Users className="size-3.5 shrink-0" aria-hidden="true" />
              Occupancy<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/host/spaces/${space.id}/check-in`} className={actionLinkClass}>
              <QrCode className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Check-in desk<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/spaces/${space.id}`} className={actionLinkClass}>
              <ExternalLink
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              View public Space<span className="sr-only"> for {space.name}</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Link href={`/host/spaces/${space.id}/seat-map`} className={actionLinkClass}>
              <LayoutGrid className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Seat map<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/host/spaces/${space.id}/occupancy`} className={actionLinkClass}>
              <Users className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Occupancy<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/host/spaces/${space.id}/check-in`} className={actionLinkClass}>
              <QrCode className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Check-in desk<span className="sr-only"> for {space.name}</span>
            </Link>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Link href={`/host/spaces/${space.id}/photos`} className={actionLinkClass}>
            <Camera className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Photos<span className="sr-only"> for {space.name}</span>
          </Link>
          <Link href={`/host/spaces/${space.id}/tags`} className={actionLinkClass}>
            <Tag className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Tags<span className="sr-only"> for {space.name}</span>
          </Link>
          <Link href={`/host/spaces/${space.id}/edit`} className={actionLinkClass}>
            <Pencil className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Edit<span className="sr-only"> {space.name}</span>
          </Link>
          <Link
            href={`/host/spaces/${space.id}/delete`}
            className={cn(
              buttonVariants({ variant: 'destructive' }),
              'h-auto min-h-12 w-full min-w-0 justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap',
            )}
          >
            <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
            Delete<span className="sr-only"> {space.name}</span>
          </Link>
        </div>
      </div>
    </>
  )
}

/**
 * Host Space portfolio (STORY-17):
 * Groups Verified Study Hubs, Pending Verification, and Needs Action into calm,
 * hairline-framed sections, opening full controls inside a detail modal on `/host`.
 */
export function SpaceList({
  spaces,
  canCreate,
  setupBySpaceId,
  analyticsBySpaceId,
  avatarUrlBySpaceId,
}: {
  spaces: SpaceListItem[]
  canCreate: boolean
  setupBySpaceId?: Record<string, SpaceSetupStatus>
  analyticsBySpaceId?: Record<string, HostSpaceMetrics>
  avatarUrlBySpaceId?: Record<string, string | null>
}) {
  const verifiedSpaces = spaces.filter((s) => s.status === 'verified')
  const pendingSpaces = spaces.filter((s) => s.status === 'pending')
  const attentionSpaces = spaces.filter(
    (s) => s.status === 'rejected' || s.status === 'taken_down',
  )

  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState<{
    verified: boolean
    pending: boolean
    attention: boolean
  }>(() => ({
    verified: verifiedSpaces.length > 0,
    pending: verifiedSpaces.length === 0 && pendingSpaces.length > 0,
    attention:
      verifiedSpaces.length === 0 &&
      pendingSpaces.length === 0 &&
      attentionSpaces.length > 0,
  }))

  if (spaces.length === 0 && !canCreate) {
    return (
      <Card className="rounded-[20px] border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <CardHeader>
          <CardTitle className="font-heading text-lg font-medium">
            You have no Spaces
          </CardTitle>
          <CardDescription>Spaces belong to the Hosts who create them.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (spaces.length === 0) {
    return (
      <Card className="rounded-[20px] border border-foreground/11 bg-secondary/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <CardHeader className="space-y-1.5">
          <CardTitle className="font-heading text-lg font-medium">
            You have no Spaces yet
          </CardTitle>
          <CardDescription className="max-w-xl text-sm text-muted-foreground">
            Use Create a Space to add your first one. Build your seat map, upload photos,
            and submit it for verification.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const toggleSection = (key: 'verified' | 'pending' | 'attention') => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) ?? null

  return (
    <>
      <div className="space-y-4">
        {verifiedSpaces.length > 0 && (
          <section
            aria-labelledby="verified-spaces-section-heading"
            className="rounded-xl border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]"
          >
            <button
              type="button"
              aria-expanded={openSections.verified}
              onClick={() => toggleSection('verified')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-left transition-colors hover:bg-surface-subtle/70 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#e3efd6] text-[#173c2d]">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="verified-spaces-section-heading"
                    className="font-heading text-lg font-medium tracking-[-0.02em] text-foreground"
                  >
                    Verified Study Hubs
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Select a Space to manage occupancy and check-ins.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-[#e3efd6] px-2.5 py-1 font-mono text-xs font-medium text-[#173c2d] tabular-nums">
                  {verifiedSpaces.length}{' '}
                  {verifiedSpaces.length === 1 ? 'verified hub' : 'verified hubs'}
                </span>
                {openSections.verified ? (
                  <ChevronUp
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                  />
                ) : (
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                  />
                )}
              </div>
            </button>

            {openSections.verified && (
              <div className="border-t border-foreground/10 p-4 sm:p-5">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {verifiedSpaces.map((space) => (
                    <CompactSpaceCard
                      key={space.id}
                      space={space}
                      avatarUrl={avatarUrlBySpaceId?.[space.id]}
                      setup={setupBySpaceId?.[space.id]}
                      metrics={analyticsBySpaceId?.[space.id]}
                      isSelected={selectedSpaceId === space.id}
                      onSelect={() => setSelectedSpaceId(space.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {pendingSpaces.length > 0 && (
          <section
            aria-labelledby="pending-spaces-section-heading"
            className="rounded-xl border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]"
          >
            <button
              type="button"
              aria-expanded={openSections.pending}
              onClick={() => toggleSection('pending')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-left transition-colors hover:bg-surface-subtle/70 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#f7ecc9] text-[#5a4316]">
                  <Hourglass aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="pending-spaces-section-heading"
                    className="font-heading text-lg font-medium tracking-[-0.02em] text-foreground"
                  >
                    Pending Verification
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Waiting for review. Select one to edit it.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-[#f7ecc9] px-2.5 py-1 font-mono text-xs font-medium text-[#5a4316] tabular-nums">
                  {pendingSpaces.length}{' '}
                  {pendingSpaces.length === 1 ? 'pending draft' : 'pending drafts'}
                </span>
                {openSections.pending ? (
                  <ChevronUp
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                  />
                ) : (
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                  />
                )}
              </div>
            </button>

            {openSections.pending && (
              <div className="border-t border-foreground/10 p-4 sm:p-5">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {pendingSpaces.map((space) => (
                    <CompactSpaceCard
                      key={space.id}
                      space={space}
                      avatarUrl={avatarUrlBySpaceId?.[space.id]}
                      setup={setupBySpaceId?.[space.id]}
                      metrics={analyticsBySpaceId?.[space.id]}
                      isSelected={selectedSpaceId === space.id}
                      onSelect={() => setSelectedSpaceId(space.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {attentionSpaces.length > 0 && (
          <section
            aria-labelledby="attention-spaces-section-heading"
            className="rounded-xl border border-destructive/25 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]"
          >
            <button
              type="button"
              aria-expanded={openSections.attention}
              onClick={() => toggleSection('attention')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-left transition-colors hover:bg-destructive/[0.03] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <AlertTriangle aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="attention-spaces-section-heading"
                    className="font-heading text-lg font-medium tracking-[-0.02em] text-foreground"
                  >
                    Needs Action (Rejected / Taken Down)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Read the note, fix the Space, and resubmit.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-destructive/10 px-2.5 py-1 font-mono text-xs font-medium text-destructive tabular-nums">
                  {attentionSpaces.length}{' '}
                  {attentionSpaces.length === 1 ? 'needs action' : 'need action'}
                </span>
                {openSections.attention ? (
                  <ChevronUp aria-hidden="true" className="size-5 text-destructive" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-5 text-destructive" />
                )}
              </div>
            </button>

            {openSections.attention && (
              <div className="border-t border-destructive/15 p-4 sm:p-5">
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {attentionSpaces.map((space) => (
                    <CompactSpaceCard
                      key={space.id}
                      space={space}
                      avatarUrl={avatarUrlBySpaceId?.[space.id]}
                      setup={setupBySpaceId?.[space.id]}
                      metrics={analyticsBySpaceId?.[space.id]}
                      isSelected={selectedSpaceId === space.id}
                      onSelect={() => setSelectedSpaceId(space.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      <SpaceDetailsFloatingDialog
        space={selectedSpace}
        avatarUrl={selectedSpace ? avatarUrlBySpaceId?.[selectedSpace.id] : undefined}
        setup={selectedSpace ? setupBySpaceId?.[selectedSpace.id] : undefined}
        metrics={selectedSpace ? analyticsBySpaceId?.[selectedSpace.id] : undefined}
        open={selectedSpace !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedSpaceId(null)
        }}
      />
    </>
  )
}
