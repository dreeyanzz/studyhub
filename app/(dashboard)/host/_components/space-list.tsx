import Link from 'next/link'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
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
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { HostSpaceMetrics } from '@/lib/data/host-analytics'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import type { Database } from '@/lib/supabase/database.types'
import { cn } from '@/lib/utils'

import { ResubmitSpaceButton } from './resubmit-space-button'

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

// Every Verification status is written out, so no meaning depends on the badge
// color alone (design §3.2 and §3.6). The seat map page shows the same badge.
export const statusBadges: Record<
  SpaceStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' }
> = {
  pending: { label: 'Pending verification', variant: 'secondary' },
  verified: { label: 'Verified', variant: 'default' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  // STORY-20 (D-084).
  taken_down: { label: 'Taken down', variant: 'destructive' },
}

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

function SpaceCard({
  space,
  setup,
  metrics,
}: {
  space: SpaceListItem
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
}) {
  const status = statusBadges[space.status]
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const isPending = space.status === 'pending'
  const isAttention = space.status === 'rejected' || space.status === 'taken_down'
  const showChecklist =
    setup !== undefined &&
    (isPending || !setup.hasUnits || !setup.hasPhotos || !setup.hasTags)

  const actionLinkClass = cn(
    buttonVariants({ variant: 'outline' }),
    'h-auto min-h-12 max-w-full gap-1.5 rounded-xl border-border bg-card px-3.5 py-2 text-xs font-semibold whitespace-normal shadow-2xs hover:border-primary/45 hover:bg-surface-subtle',
  )

  return (
    <Card
      className={cn(
        'flex h-full flex-col rounded-3xl bg-card shadow-card transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover',
        isVerified && 'border-l-[5px] border-primary/35 border-l-primary',
        isPending &&
          'border-l-[5px] border-brass-border/75 border-l-brass-border bg-card',
        isAttention && 'border-l-[5px] border-destructive/40 border-l-destructive',
      )}
    >
      <CardHeader
        className={cn(
          'space-y-2 rounded-t-3xl border-b px-4 pb-4 sm:px-6',
          isVerified && 'border-primary/15 bg-secondary/45',
          isPending && 'border-brass-border/30 bg-brass-soft/65',
          isAttention && 'border-destructive/20 bg-destructive/[0.04]',
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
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
                ? 'Live on Discovery Map'
                : isPending
                  ? 'Awaiting Administrator Review'
                  : 'Hidden Until Fixed & Resubmitted'}
            </p>
            <CardTitle className="min-w-0">
              <h3 className="font-heading text-2xl font-bold tracking-[-0.02em] wrap-anywhere text-foreground">
                {space.name}
              </h3>
            </CardTitle>
          </div>
          <Badge
            variant={status.variant}
            className={cn(
              'max-w-full shrink rounded-full px-3 py-1 font-semibold whitespace-normal',
              isPending && 'border border-brass-border bg-brass text-brass-foreground',
            )}
          >
            {status.label}
          </Badge>
        </div>
        <CardDescription className="flex items-start gap-1.5 text-sm wrap-anywhere text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{space.address}</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-4 px-4 pt-5 sm:px-6">
        {space.description ? (
          <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-foreground/90">
            {space.description}
          </p>
        ) : null}

        {reasonLabel ? (
          <div className="rounded-xl border-l-4 border-destructive bg-destructive/5 px-3.5 py-2.5">
            <p className="text-sm font-semibold text-destructive">{reasonLabel}</p>
            <p className="text-sm wrap-anywhere whitespace-pre-line text-foreground/90">
              {space.status_reason}
            </p>
          </div>
        ) : null}

        {/* Verified hubs surface real-time floor load right inside the card */}
        {isVerified && metrics ? (
          <div className="rounded-2xl border border-primary/20 bg-secondary/45 p-3.5">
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
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/85"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${metrics.utilizationPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        <dl className="grid gap-2.5 rounded-2xl border border-border/70 bg-surface-subtle/85 p-3.5 text-sm sm:grid-cols-2">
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

        {showChecklist ? (
          <SpaceSetupChecklist spaceId={space.id} spaceName={space.name} setup={setup} />
        ) : null}
      </CardContent>

      <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border/70 bg-surface-subtle/60 pt-4">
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
                'h-auto min-h-12 max-w-full shrink-0 gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold whitespace-normal shadow-xs sm:flex-1',
              )}
            >
              <Users className="size-3.5 shrink-0" aria-hidden="true" />
              Occupancy<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/check-in`}
              className={cn(
                buttonVariants({ variant: 'brass' }),
                'h-auto min-h-12 max-w-full shrink-0 gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-normal shadow-xs sm:flex-1',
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
      </CardFooter>
    </Card>
  )
}

/**
 * Strongly segregated Host Space portfolio: renders Verified Study Hubs, Pending
 * Verification Queue, and Needs Action sections inside clearly separated visual
 * containers so Hosts never confuse live spaces with unverified drafts.
 */
export function SpaceList({
  spaces,
  canCreate,
  setupBySpaceId,
  analyticsBySpaceId,
}: {
  spaces: SpaceListItem[]
  canCreate: boolean
  setupBySpaceId?: Record<string, SpaceSetupStatus>
  analyticsBySpaceId?: Record<string, HostSpaceMetrics>
}) {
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
          <CardDescription>
            Use Create a Space above to add your first one. Walk through details, seat
            map, photos, and tags before sending it for Administrator verification.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const verifiedSpaces = spaces.filter((s) => s.status === 'verified')
  const pendingSpaces = spaces.filter((s) => s.status === 'pending')
  const attentionSpaces = spaces.filter(
    (s) => s.status === 'rejected' || s.status === 'taken_down',
  )

  return (
    <div className="space-y-8">
      {/* Section 1: Verified Study Hubs */}
      {verifiedSpaces.length > 0 && (
        <section
          aria-labelledby="verified-spaces-section-heading"
          className="space-y-5 rounded-3xl border border-primary/30 bg-card/85 p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-2xs">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id="verified-spaces-section-heading"
                  className="font-heading text-xl font-bold tracking-[-0.02em] text-foreground"
                >
                  Verified Spaces (Live on Map)
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Published and discoverable by Seekers with live floor controls and QR
                  check-ins.
                </p>
              </div>
            </div>
            <Badge className="rounded-full bg-primary px-3.5 py-1 font-mono text-xs font-bold text-primary-foreground">
              {verifiedSpaces.length} Live
            </Badge>
          </div>

          <ul className="grid gap-5 lg:grid-cols-2">
            {verifiedSpaces.map((space) => (
              <li key={space.id}>
                <SpaceCard
                  space={space}
                  setup={setupBySpaceId?.[space.id]}
                  metrics={analyticsBySpaceId?.[space.id]}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Section 2: Pending Verification Spaces — Distinct Dashed Lamp-Brass Queue */}
      {pendingSpaces.length > 0 && (
        <section
          aria-labelledby="pending-spaces-section-heading"
          className="space-y-5 rounded-3xl border-2 border-dashed border-brass-border bg-brass-soft/65 p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brass-border/35 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-brass-border bg-brass text-brass-foreground shadow-2xs">
                <Hourglass className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id="pending-spaces-section-heading"
                  className="font-heading text-xl font-bold tracking-[-0.02em] text-foreground"
                >
                  Pending Verification Queue
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Hidden from Seekers while Administrators verify your Space details, seat
                  map, photos, and tags.
                </p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className="rounded-full border border-brass-border bg-brass px-3.5 py-1 font-mono text-xs font-bold text-brass-foreground"
            >
              {pendingSpaces.length} Pending Review
            </Badge>
          </div>

          <ul className="grid gap-5 lg:grid-cols-2">
            {pendingSpaces.map((space) => (
              <li key={space.id}>
                <SpaceCard
                  space={space}
                  setup={setupBySpaceId?.[space.id]}
                  metrics={analyticsBySpaceId?.[space.id]}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Section 3: Rejected / Taken Down Spaces Requiring Host Action */}
      {attentionSpaces.length > 0 && (
        <section
          aria-labelledby="attention-spaces-section-heading"
          className="space-y-5 rounded-3xl border border-destructive/35 bg-destructive/[0.05] p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-destructive/20 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-destructive text-white shadow-2xs">
                <AlertTriangle className="size-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id="attention-spaces-section-heading"
                  className="font-heading text-xl font-bold tracking-[-0.02em] text-foreground"
                >
                  Needs Action (Rejected or Taken Down)
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Address the Administrator&apos;s notes and resubmit to return to the
                  verification queue.
                </p>
              </div>
            </div>
            <Badge
              variant="destructive"
              className="rounded-full px-3.5 py-1 font-mono text-xs font-bold"
            >
              {attentionSpaces.length} Needs Action
            </Badge>
          </div>

          <ul className="grid gap-5 lg:grid-cols-2">
            {attentionSpaces.map((space) => (
              <li key={space.id}>
                <SpaceCard
                  space={space}
                  setup={setupBySpaceId?.[space.id]}
                  metrics={analyticsBySpaceId?.[space.id]}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
