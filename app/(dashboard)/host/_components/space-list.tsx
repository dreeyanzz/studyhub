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
    <div className="rounded-2xl border border-brass-border/50 bg-surface-subtle p-3.5">
      <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        Setup checklist
      </p>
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
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Done
              </span>
            ) : (
              <Link
                href={`/host/spaces/${spaceId}/${step.key}`}
                className="inline-flex min-h-12 min-w-12 items-center justify-end rounded-sm text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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

/**
 * Compact, accessible summary card for "Your Spaces" (STORY-17):
 * Displays only essential Space identity, status, hours/occupancy, and reason
 * indicator so Hosts can scan their portfolio without overscrolling. Selecting
 * the card opens its full controls inside the floating detail modal.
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
  const isPending = space.status === 'pending'
  const isAttention = space.status === 'rejected' || space.status === 'taken_down'

  const completedCount = setup
    ? [setup.hasUnits, setup.hasPhotos, setup.hasTags].filter(Boolean).length
    : null

  return (
    <Card
      className={cn(
        'flex h-full flex-col rounded-3xl bg-card shadow-card transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover',
        isVerified && 'border-l-[5px] border-primary/35 border-l-primary',
        isPending &&
          'border-l-[5px] border-brass-border/75 border-l-brass-border bg-card',
        isAttention && 'border-l-[5px] border-destructive/40 border-l-destructive',
        isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
      )}
    >
      <CardHeader
        className={cn(
          'space-y-2 rounded-t-3xl border-b px-4 pb-3.5 sm:px-5',
          isVerified && 'border-primary/15 bg-secondary/45',
          isPending && 'border-brass-border/30 bg-brass-soft/65',
          isAttention && 'border-destructive/20 bg-destructive/[0.04]',
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <SpaceAvatar
              spaceId={space.id}
              spaceName={space.name}
              avatarUrl={avatarUrl}
              size="md"
              className="mt-0.5"
            />
            <div className="min-w-0 space-y-1">
              <p
                className={cn(
                  'font-mono text-[10px] font-bold tracking-[0.14em] uppercase',
                  isVerified && 'text-primary',
                  isPending && 'text-brass-foreground',
                  isAttention && 'text-destructive',
                )}
              >
                {isVerified
                  ? 'Live Hub'
                  : isPending
                    ? 'Pending Review'
                    : 'Action Required'}
              </p>
              <CardTitle className="min-w-0">
                <h3 className="font-heading text-xl font-bold tracking-[-0.02em] wrap-anywhere text-foreground">
                  {space.name}
                </h3>
              </CardTitle>
            </div>
          </div>
          <Badge
            variant={status.variant}
            className={cn(
              'max-w-full shrink rounded-full px-2.5 py-0.5 font-semibold whitespace-normal',
              isPending && 'border border-brass-border bg-brass text-brass-foreground',
            )}
          >
            {status.label}
          </Badge>
        </div>

        <CardDescription className="flex items-start gap-1.5 text-xs wrap-anywhere text-muted-foreground">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>{space.address}</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 px-4 pt-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Clock className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            {formatOpeningHours(space.opens_at, space.closes_at)}
          </span>

          {isVerified && metrics ? (
            <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary tabular-nums">
              {metrics.availableUnits}/{metrics.totalUnits} open ·{' '}
              {metrics.utilizationPercent}%
            </span>
          ) : completedCount !== null ? (
            <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
              {completedCount}/3 setup
            </span>
          ) : null}
        </div>

        {reasonLabel ? (
          <div className="rounded-xl border-l-4 border-destructive bg-destructive/5 px-3 py-2 text-xs">
            <p className="font-semibold text-destructive">{reasonLabel}</p>
            <p className="wrap-anywhere text-foreground/90">{space.status_reason}</p>
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-surface-subtle/50 px-4 py-3 sm:px-5">
        {canResubmit(space.status) ? (
          <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
        ) : null}

        <Button
          type="button"
          variant={isVerified ? 'default' : 'outline'}
          onClick={onSelect}
          aria-haspopup="dialog"
          aria-expanded={isSelected}
          className="h-auto min-h-12 max-w-full flex-1 gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-normal"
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
 * Floating Space Detail Card Modal (STORY-17):
 * Opens on the same `/host` page when a Host selects a Space card, surfacing
 * full description, live occupancy bar, setup checklist, and management actions.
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

  const status = statusBadges[space.status]
  const isPending = space.status === 'pending'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-border bg-background p-0 shadow-hero sm:max-w-2xl"
      >
        {/* Deep Night Pine Floating Header */}
        <div className="flex items-start justify-between gap-3 border-b border-sidebar-border bg-sidebar px-5 py-4 text-sidebar-foreground">
          <div className="flex min-w-0 items-start gap-3.5">
            <SpaceAvatar
              spaceId={space.id}
              spaceName={space.name}
              avatarUrl={avatarUrl}
              size="md"
              tone="inverse"
              className="mt-0.5"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={status.variant}
                  className={cn(
                    'max-w-full rounded-full px-2.5 py-0.5 font-semibold whitespace-normal',
                    isPending &&
                      'border border-brass-border bg-brass text-brass-foreground',
                  )}
                >
                  {status.label}
                </Badge>
                <span className="font-mono text-[11px] font-semibold tracking-wider text-brass uppercase">
                  Space Details &amp; Controls
                </span>
              </div>
              <DialogTitle className="font-heading text-xl font-bold wrap-anywhere text-white sm:text-2xl">
                {space.name}
              </DialogTitle>
              <DialogDescription className="flex items-start gap-1.5 text-xs wrap-anywhere text-white/80">
                <MapPin
                  className="mt-0.5 size-3.5 shrink-0 text-brass"
                  aria-hidden="true"
                />
                <span>{space.address}</span>
              </DialogDescription>
            </div>
          </div>

          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-12 max-w-full min-w-12 shrink-0 gap-1.5 rounded-xl border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold whitespace-normal text-white hover:border-brass hover:bg-white/18 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar"
              >
                <X aria-hidden="true" className="size-4" />
                <span>Close</span>
              </Button>
            }
          />
        </div>

        {/* Scrollable Floating Body */}
        <SpaceDetailsBody space={space} setup={setup} metrics={metrics} />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Scrollable body of the Space details floating card (exported for SSR unit tests).
 */
export function SpaceDetailsBody({
  space,
  setup,
  metrics,
}: {
  space: SpaceListItem
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
}) {
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const isPending = space.status === 'pending'
  const showChecklist =
    setup !== undefined &&
    (isPending || !setup.hasUnits || !setup.hasPhotos || !setup.hasTags)

  const actionLinkClass = cn(
    buttonVariants({ variant: 'outline' }),
    'h-auto min-h-12 max-w-full gap-1.5 rounded-xl border-border bg-card px-3.5 py-2 text-xs font-semibold whitespace-normal shadow-2xs hover:border-primary/45 hover:bg-surface-subtle',
  )

  return (
    <>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {reasonLabel ? (
          <div className="rounded-2xl border-l-4 border-destructive bg-destructive/5 px-4 py-3">
            <p className="text-sm font-semibold text-destructive">{reasonLabel}</p>
            <p className="mt-0.5 text-sm wrap-anywhere whitespace-pre-line text-foreground/90">
              {space.status_reason}
            </p>
          </div>
        ) : null}

        {isVerified && metrics ? (
          <div className="rounded-2xl border border-primary/20 bg-secondary/45 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
                Live Hub Occupancy
              </span>
              <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                {metrics.availableUnits} of {metrics.totalUnits} open (
                {metrics.utilizationPercent}% used)
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/85"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${metrics.utilizationPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {space.description ? (
          <div className="space-y-1">
            <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              Description
            </p>
            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground/90">
              {space.description}
            </p>
          </div>
        ) : null}

        <dl className="grid gap-3 rounded-2xl border border-border/70 bg-surface-subtle/85 p-4 text-sm sm:grid-cols-2">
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

      {/* Floating Card Action Footer */}
      <div className="flex flex-col items-stretch gap-3 border-t border-border/80 bg-card px-5 py-4">
        {canResubmit(space.status) ? (
          <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
        ) : null}

        {isVerified ? (
          <div className="flex flex-wrap gap-2">
            <Link href={`/host/spaces/${space.id}/seat-map`} className={actionLinkClass}>
              <LayoutGrid className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Seat map<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/occupancy`}
              className={cn(
                buttonVariants({ variant: 'default' }),
                'h-auto min-h-12 max-w-full flex-1 gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-normal shadow-xs',
              )}
            >
              <Users className="size-3.5 shrink-0" aria-hidden="true" />
              Occupancy<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/check-in`}
              className={cn(
                buttonVariants({ variant: 'brass' }),
                'h-auto min-h-12 max-w-full flex-1 gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-normal shadow-xs',
              )}
            >
              <QrCode className="size-3.5 shrink-0" aria-hidden="true" />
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
        ) : null}

        <div className="flex flex-wrap gap-2">
          {!isVerified && (
            <>
              <Link
                href={`/host/spaces/${space.id}/seat-map`}
                className={actionLinkClass}
              >
                <LayoutGrid
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                Seat map<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className={actionLinkClass}
              >
                <Users className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                Occupancy<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/check-in`}
                className={actionLinkClass}
              >
                <QrCode className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                Check-in desk<span className="sr-only"> for {space.name}</span>
              </Link>
            </>
          )}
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
              'h-auto min-h-12 gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-normal',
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
 * Compact, interactive Host Space portfolio (STORY-17):
 * Groups Verified Study Hubs, Pending Verification, and Needs Action into clean
 * summary cards to prevent overscrolling, opening full controls inside a floating
 * detail card on `/host` when selected.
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
      <Card className="rounded-3xl border-border/80 bg-card shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-lg">You have no Spaces</CardTitle>
          <CardDescription>Spaces belong to the Hosts who create them.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (spaces.length === 0) {
    return (
      <Card className="rounded-3xl border-border/80 bg-card shadow-card">
        <CardHeader>
          <CardTitle className="font-heading text-lg">You have no Spaces yet</CardTitle>
          <CardDescription>Use Create a Space to add your first one.</CardDescription>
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
        {/* Dropdown Section 1: Verified Study Hubs */}
        {verifiedSpaces.length > 0 && (
          <section
            aria-labelledby="verified-spaces-section-heading"
            className="rounded-3xl border border-primary/30 bg-card/85 shadow-card"
          >
            <button
              type="button"
              aria-expanded={openSections.verified}
              onClick={() => toggleSection('verified')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-3xl p-4 text-left transition-colors hover:bg-secondary/35 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-2xs">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="verified-spaces-section-heading"
                    className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl"
                  >
                    Verified Study Hubs
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Select a Space to manage occupancy and check-ins.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-accent px-3.5 py-1 font-mono text-xs font-bold text-accent-foreground">
                  {verifiedSpaces.length}{' '}
                  {verifiedSpaces.length === 1 ? 'verified hub' : 'verified hubs'}
                </span>
                {openSections.verified ? (
                  <ChevronUp aria-hidden="true" className="size-5 text-primary" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-5 text-primary" />
                )}
              </div>
            </button>

            {openSections.verified && (
              <div className="border-t border-primary/15 p-4 pt-4 sm:p-6">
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

        {/* Dropdown Section 2: Pending Verification Queue */}
        {pendingSpaces.length > 0 && (
          <section
            aria-labelledby="pending-spaces-section-heading"
            className="rounded-3xl border border-brass-border/65 bg-brass-soft/35 shadow-card"
          >
            <button
              type="button"
              aria-expanded={openSections.pending}
              onClick={() => toggleSection('pending')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-3xl p-4 text-left transition-colors hover:bg-brass-soft/55 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brass text-brass-foreground shadow-2xs">
                  <Hourglass aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="pending-spaces-section-heading"
                    className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl"
                  >
                    Pending Verification
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Waiting for review. Select one to edit it.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full border border-brass-border bg-brass px-3.5 py-1 font-mono text-xs font-bold text-brass-foreground">
                  {pendingSpaces.length}{' '}
                  {pendingSpaces.length === 1 ? 'pending draft' : 'pending drafts'}
                </span>
                {openSections.pending ? (
                  <ChevronUp
                    aria-hidden="true"
                    className="size-5 text-brass-foreground"
                  />
                ) : (
                  <ChevronDown
                    aria-hidden="true"
                    className="size-5 text-brass-foreground"
                  />
                )}
              </div>
            </button>

            {openSections.pending && (
              <div className="border-t border-brass-border/35 p-4 pt-4 sm:p-6">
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

        {/* Dropdown Section 3: Rejected / Taken Down Needs Action */}
        {attentionSpaces.length > 0 && (
          <section
            aria-labelledby="attention-spaces-section-heading"
            className="rounded-3xl border border-destructive/30 bg-destructive/[0.03] shadow-card"
          >
            <button
              type="button"
              aria-expanded={openSections.attention}
              onClick={() => toggleSection('attention')}
              className="flex min-h-12 w-full flex-wrap items-center justify-between gap-3 rounded-3xl p-4 text-left transition-colors hover:bg-destructive/[0.06] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="text-destructive-foreground flex size-10 shrink-0 items-center justify-center rounded-2xl bg-destructive shadow-2xs">
                  <AlertTriangle aria-hidden="true" className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="attention-spaces-section-heading"
                    className="font-heading text-lg font-bold tracking-tight text-foreground sm:text-xl"
                  >
                    Needs Action (Rejected / Taken Down)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Read the note, fix the Space, and resubmit.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-destructive/15 px-3.5 py-1 font-mono text-xs font-bold text-destructive">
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
              <div className="border-t border-destructive/20 p-4 pt-4 sm:p-6">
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

      {/* Floating Card Modal for the Selected Space */}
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
