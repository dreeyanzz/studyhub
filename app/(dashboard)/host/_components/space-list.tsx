'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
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

import { HOST_INTERACTIVE_SPRING, HOST_SPRING } from './host-motion'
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

function toneForStatus(status: SpaceStatus): 'verified' | 'pending' | 'attention' {
  if (status === 'verified') return 'verified'
  if (status === 'pending') return 'pending'
  return 'attention'
}

type FloorPlanTileId = 'sage-a' | 'sage-b' | 'brass' | 'room' | 'slot'

type FloorPlanLayout = Record<FloorPlanTileId, { gridColumn: string; gridRow: string }>

const FLOOR_PLAN_LAYOUTS: readonly FloorPlanLayout[] = [
  // 0. Standard hall: wide 2x1 emerald room on bottom-left
  {
    'sage-a': { gridColumn: '1 / 2', gridRow: '1 / 2' },
    'sage-b': { gridColumn: '2 / 3', gridRow: '1 / 2' },
    brass: { gridColumn: '3 / 4', gridRow: '1 / 2' },
    room: { gridColumn: '1 / 3', gridRow: '2 / 3' },
    slot: { gridColumn: '3 / 4', gridRow: '2 / 3' },
  },
  // 1. Quiet booth: tall 1x2 emerald booth on left, 2x2 desks on right
  {
    room: { gridColumn: '1 / 2', gridRow: '1 / 3' },
    'sage-a': { gridColumn: '2 / 3', gridRow: '1 / 2' },
    brass: { gridColumn: '3 / 4', gridRow: '1 / 2' },
    slot: { gridColumn: '2 / 3', gridRow: '2 / 3' },
    'sage-b': { gridColumn: '3 / 4', gridRow: '2 / 3' },
  },
  // 2. Shared study table: wide 2x1 sage table on top, emerald shrinks to 1x1 desk
  {
    'sage-a': { gridColumn: '1 / 3', gridRow: '1 / 2' },
    slot: { gridColumn: '3 / 4', gridRow: '1 / 2' },
    brass: { gridColumn: '1 / 2', gridRow: '2 / 3' },
    'sage-b': { gridColumn: '2 / 3', gridRow: '2 / 3' },
    room: { gridColumn: '3 / 4', gridRow: '2 / 3' },
  },
  // 3. Lounge bay: tall 1x2 brass lounge on right, open slot hops to top-left
  {
    slot: { gridColumn: '1 / 2', gridRow: '1 / 2' },
    room: { gridColumn: '2 / 3', gridRow: '1 / 2' },
    brass: { gridColumn: '3 / 4', gridRow: '1 / 3' },
    'sage-a': { gridColumn: '1 / 2', gridRow: '2 / 3' },
    'sage-b': { gridColumn: '2 / 3', gridRow: '2 / 3' },
  },
] as const

const FLOOR_PLAN_TILES: ReadonlyArray<{
  id: FloorPlanTileId
  className: string
}> = [
  {
    id: 'sage-a',
    className: 'rounded-[6px] border border-[#215c3f]/30 bg-[#e3efd6]',
  },
  {
    id: 'sage-b',
    className: 'rounded-[6px] border border-[#215c3f]/30 bg-[#e3efd6]',
  },
  {
    id: 'brass',
    className: 'rounded-[6px] border border-[#b79248]/40 bg-[#faf3de]',
  },
  {
    id: 'room',
    className: 'rounded-[6px] bg-[#215c3f]',
  },
  {
    id: 'slot',
    className: 'rounded-[6px] border border-dashed border-[#173c2d]/26 bg-[#f8f9f3]',
  },
]

const BENTO_MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 24,
  mass: 0.9,
}

function MorphingFloorPlanEmblem({ reducedMotion }: { reducedMotion: boolean | null }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % FLOOR_PLAN_LAYOUTS.length)
    }, 2200)
    return () => window.clearInterval(timer)
  }, [reducedMotion, step])

  const activeLayout = FLOOR_PLAN_LAYOUTS[reducedMotion ? 0 : step]

  return (
    <motion.button
      type="button"
      aria-label="Preview another seat map layout"
      onClick={() => setStep((prev) => (prev + 1) % FLOOR_PLAN_LAYOUTS.length)}
      whileHover={reducedMotion ? undefined : { scale: 1.03 }}
      whileTap={reducedMotion ? undefined : { scale: 0.97 }}
      transition={BENTO_MORPH_SPRING}
      className="mb-5 grid h-[78px] w-[144px] cursor-pointer grid-cols-3 grid-rows-2 gap-1.5 rounded-[14px] border border-[#173c2d]/15 bg-white p-2.5 shadow-[0_6px_20px_-10px_rgba(23,60,45,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
    >
      {FLOOR_PLAN_TILES.map((tile) => (
        <motion.span
          key={tile.id}
          layout={!reducedMotion}
          transition={BENTO_MORPH_SPRING}
          style={{ ...activeLayout[tile.id], borderRadius: 6 }}
          className={`block h-full w-full ${tile.className}`}
        />
      ))}
    </motion.button>
  )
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
    <div className="rounded-[14px] border border-[#b79248]/35 bg-[#faf3de]/65 p-4">
      <p className="font-mono text-[13px] font-medium text-[#45360b]">Setup checklist</p>
      <ul className="mt-2.5 space-y-1.5 text-[15px]">
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex flex-wrap items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              {step.done ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-[#215c3f]"
                />
              ) : (
                <Circle aria-hidden="true" className="size-4 shrink-0 text-[#3c4d41]" />
              )}
              <span className="font-medium text-[#173c2d]">{step.label}</span>
            </span>
            {step.done ? (
              <span className="rounded-[8px] bg-[#e3efd6] px-2.5 py-0.5 font-mono text-[13px] font-medium text-[#173c2d]">
                Done
              </span>
            ) : (
              <Link
                href={`/host/spaces/${spaceId}/${step.key}`}
                className="wq-hs-action-link"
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
 * Full-width operational Space Row Card for /host (STORY-17, D-031, D-100):
 * Horizontal operational layout eliminates orphan half-empty grid rows at any
 * Space count, showing <SpaceAvatar />, written status, live SVG occupancy bar,
 * primary operational actions (Open occupancy, Check in), and quick links
 * (Seat map, Photos, Edit, See details).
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
  const shouldReduceMotion = useReducedMotion()
  const status = statusBadges[space.status]
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const statusTone = toneForStatus(space.status)

  const completedCount = setup
    ? [setup.hasUnits, setup.hasPhotos, setup.hasTags].filter(Boolean).length
    : null

  const barRatio =
    isVerified && metrics
      ? metrics.utilizationPercent / 100
      : completedCount !== null
        ? completedCount / 3
        : 0
  const barFillW = Math.max(barRatio > 0 ? 10 : 0, Math.round(barRatio * 220))
  const barLabel =
    isVerified && metrics
      ? `${space.name}: ${metrics.availableUnits} of ${metrics.totalUnits} units open (${metrics.utilizationPercent}% engaged)`
      : `${space.name}: ${completedCount ?? 0} of 3 setup steps complete`

  return (
    <motion.article
      data-slot="card"
      data-selected={isSelected ? 'true' : undefined}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      transition={HOST_INTERACTIVE_SPRING}
      className="card wq-hs-space-card"
    >
      {/* Left: Space Identity */}
      <div className="wq-hs-space-card__identity">
        <SpaceAvatar
          spaceId={space.id}
          spaceName={space.name}
          avatarUrl={avatarUrl}
          size="md"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] wrap-anywhere text-[#173c2d]">
              {space.name}
            </h3>
            <span className="wq-hs-status" data-tone={statusTone}>
              <span aria-hidden="true" className="wq-hs-status-dot" />
              {status.label}
            </span>
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] leading-snug text-[#3c4d41]">
            <span className="inline-flex items-center gap-1 wrap-anywhere">
              <MapPin className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              {space.address}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              {formatOpeningHours(space.opens_at, space.closes_at)}
            </span>
          </p>
        </div>
      </div>

      {/* Middle: Live Occupancy / Setup Visual Meter */}
      <div className="wq-hs-space-card__meter" data-ui="space-occupancy">
        <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#3c4d41]">
          <span>{isVerified ? 'Live occupancy' : 'Setup status'}</span>
          {isVerified && metrics ? (
            <span className="font-mono font-semibold text-[#173c2d] tabular-nums">
              {metrics.availableUnits}/{metrics.totalUnits} open ·{' '}
              {metrics.utilizationPercent}%
            </span>
          ) : completedCount !== null ? (
            <span className="font-mono font-semibold text-[#173c2d] tabular-nums">
              {completedCount}/3 complete
            </span>
          ) : null}
        </div>
        <svg
          viewBox="0 0 220 20"
          role="img"
          aria-label={barLabel}
          className="h-5 w-full"
          preserveAspectRatio="none"
        >
          <rect x="0" y="6" width="220" height="8" rx="4" fill="#e5eddc" />
          {barFillW > 0 && (
            <rect
              x="0"
              y="6"
              width={barFillW}
              height="8"
              rx="4"
              fill={isVerified ? '#215c3f' : '#b79248'}
            />
          )}
        </svg>
      </div>

      {/* Right: 1-Click Operational Buttons + Quiet Utility Links */}
      <div className="wq-hs-space-card__ops">
        <div className="wq-hs-space-card__btn-pair">
          <Link
            href={`/host/spaces/${space.id}/occupancy`}
            className={cn(
              'wq-hs-btn',
              isVerified ? 'wq-hs-btn--primary' : 'wq-hs-btn--outline',
            )}
          >
            <Users className="size-4 shrink-0" aria-hidden="true" />
            <span>Open occupancy</span>
            <span className="sr-only"> for {space.name}</span>
          </Link>

          <Link
            href={`/host/spaces/${space.id}/check-in`}
            className="wq-hs-btn wq-hs-btn--outline"
          >
            <QrCode className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>Check in</span>
            <span className="sr-only"> for {space.name}</span>
          </Link>
        </div>

        <div className="wq-hs-space-card__links">
          <Link href={`/host/spaces/${space.id}/seat-map`} className="wq-hs-action-link">
            <LayoutGrid className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>Seat map</span>
            <span className="sr-only"> for {space.name}</span>
          </Link>

          <Link href={`/host/spaces/${space.id}/photos`} className="wq-hs-action-link">
            <Camera className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>Photos</span>
            <span className="sr-only"> for {space.name}</span>
          </Link>

          <Link href={`/host/spaces/${space.id}/edit`} className="wq-hs-action-link">
            <Pencil className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>Edit</span>
            <span className="sr-only"> {space.name}</span>
          </Link>

          <button
            type="button"
            onClick={onSelect}
            aria-haspopup="dialog"
            aria-expanded={isSelected}
            className="wq-hs-action-link"
          >
            <span>See details</span>
            <span className="sr-only"> for {space.name}</span>
            <ArrowUpRight className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-Width Reason + Resubmit Row (only on Rejected / Taken down / Resubmitted) */}
      {(reasonLabel || canResubmit(space.status)) && (
        <div className="col-span-full flex flex-wrap items-center justify-between gap-3 pt-1">
          {reasonLabel ? (
            <div className="min-w-0 flex-1 rounded-[12px] border border-[#ad2929]/35 bg-[#fdf3f2] px-3.5 py-2.5 text-[14px]">
              <p className="font-semibold text-[#7a1a12]">{reasonLabel}</p>
              <p className="mt-0.5 wrap-anywhere text-[#173c2d]">{space.status_reason}</p>
            </div>
          ) : null}

          {canResubmit(space.status) ? (
            <div className="shrink-0">
              <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
            </div>
          ) : null}
        </div>
      )}
    </motion.article>
  )
}

/**
 * Light Worq Space Details Dialog (STORY-17, D-031, D-100):
 * Opens on /host when a Host chooses "See details", surfacing description, live
 * occupancy bar, setup checklist, public Space link, and all Space actions.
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
  const statusTone = toneForStatus(space.status)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] flex-col overflow-hidden rounded-[20px] border border-[#173c2d]/16 bg-white p-0 text-[#173c2d] shadow-hero sm:max-w-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#173c2d]/12 bg-[#f8f9f3] px-5 py-4 text-[#173c2d]">
          <div className="flex min-w-0 items-start gap-3.5">
            <SpaceAvatar
              spaceId={space.id}
              spaceName={space.name}
              avatarUrl={avatarUrl}
              size="md"
              tone="sage"
              className="mt-0.5"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="wq-hs-status" data-tone={statusTone}>
                  <span aria-hidden="true" className="wq-hs-status-dot" />
                  {status.label}
                </span>
              </div>
              <DialogTitle className="font-heading text-[22px] leading-snug font-semibold wrap-anywhere text-[#173c2d]">
                {space.name}
              </DialogTitle>
              <DialogDescription className="flex items-start gap-1.5 text-[14px] wrap-anywhere text-[#3c4d41]">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                  aria-hidden="true"
                />
                <span>{space.address}</span>
              </DialogDescription>
            </div>
          </div>

          <DialogClose
            render={
              <button type="button" className="wq-hs-btn wq-hs-btn--outline shrink-0">
                <X aria-hidden="true" className="size-4" />
                <span>Close</span>
              </button>
            }
          />
        </div>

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

  return (
    <>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        {reasonLabel ? (
          <div className="rounded-[14px] border border-[#ad2929]/35 bg-[#fdf3f2] px-4 py-3">
            <p className="text-[14px] font-semibold text-[#7a1a12]">{reasonLabel}</p>
            <p className="mt-0.5 text-[15px] wrap-anywhere whitespace-pre-line text-[#173c2d]">
              {space.status_reason}
            </p>
          </div>
        ) : null}

        {isVerified && metrics ? (
          <div className="rounded-[14px] border border-[#215c3f]/22 bg-[#eff4e8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[13px] font-medium text-[#173c2d]">
                Live Space occupancy
              </span>
              <span className="font-mono text-[14px] font-semibold text-[#173c2d] tabular-nums">
                {metrics.availableUnits} of {metrics.totalUnits} open (
                {metrics.utilizationPercent}% used)
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white"
            >
              <div
                className="h-full rounded-full bg-[#215c3f] transition-[width] duration-300"
                style={{ width: `${metrics.utilizationPercent}%` }}
              />
            </div>
          </div>
        ) : null}

        {space.description ? (
          <div className="space-y-1">
            <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
              Description
            </p>
            <p className="text-[15px] leading-relaxed wrap-anywhere whitespace-pre-line text-[#173c2d]">
              {space.description}
            </p>
          </div>
        ) : null}

        <dl className="grid gap-3 rounded-[14px] border border-[#173c2d]/12 bg-[#f8f9f3] p-4 text-[15px] sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-[13px] font-medium text-[#3c4d41]">
              <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              Daily hours
            </dt>
            <dd className="mt-0.5 font-medium text-[#173c2d]">
              {formatOpeningHours(space.opens_at, space.closes_at)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[13px] font-medium text-[#3c4d41]">Last updated</dt>
            <dd className="mt-0.5 font-medium text-[#173c2d]">
              <time dateTime={space.updated_at}>{formatDateTime(space.updated_at)}</time>
            </dd>
          </div>
        </dl>

        {showChecklist && setup ? (
          <SpaceSetupChecklist spaceId={space.id} spaceName={space.name} setup={setup} />
        ) : null}
      </div>

      {/* Action Footer */}
      <div className="flex flex-col items-stretch gap-3 border-t border-[#173c2d]/12 bg-[#f8f9f3] px-5 py-4">
        {canResubmit(space.status) ? (
          <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
        ) : null}

        {isVerified ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/host/spaces/${space.id}/seat-map`}
              className="wq-hs-btn wq-hs-btn--outline"
            >
              <LayoutGrid className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              Seat map<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/occupancy`}
              className="wq-hs-btn wq-hs-btn--primary flex-1"
            >
              <Users className="size-4 shrink-0" aria-hidden="true" />
              Occupancy<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/check-in`}
              className="wq-hs-btn wq-hs-btn--outline flex-1"
            >
              <QrCode className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
              Check-in desk<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/spaces/${space.id}`} className="wq-hs-btn wq-hs-btn--outline">
              <ExternalLink
                className="size-4 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              View public Space<span className="sr-only"> for {space.name}</span>
            </Link>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {!isVerified && (
            <>
              <Link
                href={`/host/spaces/${space.id}/seat-map`}
                className="wq-hs-action-link"
              >
                <LayoutGrid
                  className="size-4 shrink-0 text-[#215c3f]"
                  aria-hidden="true"
                />
                Seat map<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className="wq-hs-action-link"
              >
                <Users className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Occupancy<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/check-in`}
                className="wq-hs-action-link"
              >
                <QrCode className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Check-in desk<span className="sr-only"> for {space.name}</span>
              </Link>
            </>
          )}
          <Link href={`/host/spaces/${space.id}/photos`} className="wq-hs-action-link">
            <Camera className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            Photos<span className="sr-only"> for {space.name}</span>
          </Link>
          <Link href={`/host/spaces/${space.id}/tags`} className="wq-hs-action-link">
            <Tag className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            Tags<span className="sr-only"> for {space.name}</span>
          </Link>
          <Link href={`/host/spaces/${space.id}/edit`} className="wq-hs-action-link">
            <Pencil className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            Edit<span className="sr-only"> {space.name}</span>
          </Link>
          <Link
            href={`/host/spaces/${space.id}/delete`}
            className="wq-hs-action-link wq-hs-action-link--danger"
          >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            Delete<span className="sr-only"> {space.name}</span>
          </Link>
        </div>
      </div>
    </>
  )
}

/**
 * Segregated Host Space portfolio (STORY-05, STORY-17, STORY-20):
 * Groups Verified Spaces, Pending verification, and Needs action (Rejected / Taken
 * down) flush to the 1280px .wrap edges with full-width operational Space rows.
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
  const shouldReduceMotion = useReducedMotion()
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
      <div className="wq-hs-panel p-6">
        <h3 className="font-heading text-[20px] font-semibold text-[#173c2d]">
          You have no Spaces
        </h3>
        <p className="mt-1 text-[15px] text-[#3c4d41]">
          Spaces belong to the Hosts who create them.
        </p>
      </div>
    )
  }

  if (spaces.length === 0) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          data-ui="host-empty-spaces"
          className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#173c2d]/22 bg-[#f8f9f3] px-6 py-16 text-center"
          style={{
            backgroundImage:
              'radial-gradient(rgba(23, 60, 45, 0.14) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <MorphingFloorPlanEmblem reducedMotion={shouldReduceMotion} />

          <h2 className="font-heading text-[22px] font-semibold tracking-[-0.02em] text-[#173c2d]">
            You have no Spaces yet
          </h2>
          <p className="mt-1.5 max-w-[40ch] text-[15px] leading-relaxed text-[#3c4d41]">
            Use Add a Space to set up your seat map, photos, and tags.
          </p>
        </div>
      </MotionConfig>
    )
  }

  const toggleSection = (key: 'verified' | 'pending' | 'attention') => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) ?? null

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-3" data-ui="host-spaces-portfolio">
        {/* Group 1: Verified Spaces */}
        {verifiedSpaces.length > 0 && (
          <div
            role="region"
            aria-labelledby="verified-spaces-section-heading"
            className="wq-hs-group"
          >
            <button
              type="button"
              aria-expanded={openSections.verified}
              onClick={() => toggleSection('verified')}
              className="wq-hs-section-toggle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#e3efd6] text-[#215c3f]">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </div>
                <span
                  id="verified-spaces-section-heading"
                  className="font-heading text-[18px] font-semibold tracking-[-0.01em] text-[#173c2d]"
                >
                  Verified Spaces
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="wq-hs-status" data-tone="verified">
                  <span aria-hidden="true" className="wq-hs-status-dot" />
                  <span className="tabular-nums">{verifiedSpaces.length} verified</span>
                </span>
                {openSections.verified ? (
                  <ChevronUp aria-hidden="true" className="size-5 text-[#215c3f]" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-5 text-[#215c3f]" />
                )}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {openSections.verified && (
                <motion.div
                  key="verified-spaces-body"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                  className="wq-hs-space-list"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Group 2: Pending Verification */}
        {pendingSpaces.length > 0 && (
          <div
            role="region"
            aria-labelledby="pending-spaces-section-heading"
            className="wq-hs-group"
          >
            <button
              type="button"
              aria-expanded={openSections.pending}
              data-tone="pending"
              onClick={() => toggleSection('pending')}
              className="wq-hs-section-toggle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-[#b79248]/35 bg-[#faf3de] text-[#45360b]">
                  <Hourglass aria-hidden="true" className="size-5" />
                </div>
                <span
                  id="pending-spaces-section-heading"
                  className="font-heading text-[18px] font-semibold tracking-[-0.01em] text-[#173c2d]"
                >
                  Pending verification
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="wq-hs-status" data-tone="pending">
                  <span aria-hidden="true" className="wq-hs-status-dot" />
                  <span className="tabular-nums">{pendingSpaces.length} pending</span>
                </span>
                {openSections.pending ? (
                  <ChevronUp aria-hidden="true" className="size-5 text-[#45360b]" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-5 text-[#45360b]" />
                )}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {openSections.pending && (
                <motion.div
                  key="pending-spaces-body"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                  className="wq-hs-space-list"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Group 3: Rejected / Taken Down */}
        {attentionSpaces.length > 0 && (
          <div
            role="region"
            aria-labelledby="attention-spaces-section-heading"
            className="wq-hs-group"
          >
            <button
              type="button"
              aria-expanded={openSections.attention}
              data-tone="attention"
              onClick={() => toggleSection('attention')}
              className="wq-hs-section-toggle"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-[#ad2929]/35 bg-[#fdf3f2] text-[#7a1a12]">
                  <AlertTriangle aria-hidden="true" className="size-5" />
                </div>
                <span
                  id="attention-spaces-section-heading"
                  className="font-heading text-[18px] font-semibold tracking-[-0.01em] text-[#173c2d]"
                >
                  Needs action (Rejected or Taken down)
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="wq-hs-status" data-tone="attention">
                  <span aria-hidden="true" className="wq-hs-status-dot" />
                  <span className="tabular-nums">
                    {attentionSpaces.length}{' '}
                    {attentionSpaces.length === 1 ? 'needs action' : 'need action'}
                  </span>
                </span>
                {openSections.attention ? (
                  <ChevronUp aria-hidden="true" className="size-5 text-[#7a1a12]" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-5 text-[#7a1a12]" />
                )}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {openSections.attention && (
                <motion.div
                  key="attention-spaces-body"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                  className="wq-hs-space-list"
                >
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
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
    </MotionConfig>
  )
}
