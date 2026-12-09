'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  ExternalLink,
  LayoutGrid,
  ListChecks,
  Pencil,
  QrCode,
  Search,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react'

import {
  SmartSearchPanel,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistoryTerm,
  saveSearchHistoryTerm,
} from '@/components/search/smart-search-panel'
import {
  buildHostSpaceSuggestions,
  getHostSpaceSearchFields,
} from '@/components/search/space-suggestions'
import { SpaceAvatar } from '@/components/space/space-avatar'
import type { HostSpaceMetrics } from '@/lib/data/host-analytics'
import { scoreSmartMatch } from '@/lib/search/smart-match'
import { formatDateTime, formatOpeningHours } from '@/lib/space/format'
import type { Database } from '@/lib/supabase/database.types'

import { HOST_INDICATOR_SPRING, HOST_SPRING } from './host-motion'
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

/**
 * Smartly filters and ranks a Host's Spaces across name, address, description,
 * verification status, operating hours, and Manila dates (STORY-17).
 */
export function filterSpacesByQuery(
  spaces: readonly SpaceListItem[],
  query: string,
): SpaceListItem[] {
  const normalized = query.trim()
  if (!normalized) return [...spaces]
  return spaces
    .map((space) => ({
      space,
      score: scoreSmartMatch(normalized, getHostSpaceSearchFields(space)),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.space)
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

  const activeLayout =
    FLOOR_PLAN_LAYOUTS[reducedMotion ? 0 : step] ?? FLOOR_PLAN_LAYOUTS[0]!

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
  showStatusBadge,
}: {
  space: SpaceListItem
  avatarUrl?: string | null
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
  showStatusBadge: boolean
}) {
  const [detailsOpen, setDetailsOpen] = useState(false)
  const status = statusBadges[space.status]
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const statusTone = toneForStatus(space.status)
  const primaryHref = isVerified
    ? `/host/spaces/${space.id}/occupancy`
    : `/host/spaces/${space.id}/edit`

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
    <motion.article data-slot="card" className="card wq-hs-space-card">
      <Link
        href={primaryHref}
        className="group wq-hs-space-card__link focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#215c3f]"
      >
        {/* Left: Space Identity */}
        <div className="wq-hs-space-card__identity">
          <SpaceAvatar
            spaceId={space.id}
            spaceName={space.name}
            avatarUrl={avatarUrl}
            size="md"
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-[18px] leading-snug font-semibold tracking-[-0.02em] wrap-anywhere text-[#173c2d] transition-colors group-hover:text-[#215c3f]">
                {space.name}
              </h2>
              {showStatusBadge ? (
                <span className="wq-hs-status" data-tone={statusTone}>
                  <span aria-hidden="true" className="wq-hs-status-dot" />
                  {status.label}
                </span>
              ) : null}
            </div>
            <p className="truncate text-[14px] leading-snug text-[#3c4d41]">
              {space.address}
            </p>
          </div>
        </div>

        {/* Middle: Minimal Readout + Thin Bar */}
        <div className="wq-hs-space-card__meter" data-ui="space-occupancy">
          {isVerified && metrics ? (
            <div className="flex items-center justify-between gap-2 font-mono text-[13px] whitespace-nowrap tabular-nums">
              <span className="font-semibold text-[#173c2d]">
                {metrics.availableUnits}/{metrics.totalUnits} open
              </span>
              <span className="text-[#3c4d41]">{metrics.utilizationPercent}%</span>
            </div>
          ) : completedCount !== null ? (
            <div className="flex items-center justify-between gap-2 font-mono text-[13px] whitespace-nowrap tabular-nums">
              <span className="font-semibold text-[#173c2d]">
                {completedCount}/3 setup
              </span>
            </div>
          ) : null}
          <svg
            viewBox="0 0 220 8"
            role="img"
            aria-label={barLabel}
            className="h-2 w-full"
            preserveAspectRatio="none"
          >
            <rect x="0" y="1" width="220" height="6" rx="3" fill="#dce6d1" />
            {barFillW > 0 && (
              <rect
                x="0"
                y="1"
                width={barFillW}
                height="6"
                rx="3"
                fill={isVerified ? '#215c3f' : '#b79248'}
              />
            )}
          </svg>
        </div>

        {/* Right: Single Open Cue */}
        <span
          aria-hidden="true"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#173c2d]/16 bg-[#f8f9f3] text-[#215c3f] transition-all group-hover:border-[#215c3f] group-hover:bg-[#215c3f] group-hover:text-[#f8f9f3]"
        >
          <ChevronRight className="size-4.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>

      {/* Primary Action + Direct 1-Line Settings Strip + Details Toggle. Hidden on
          phones, where the card is one link to the Space and its workspace links
          reach the rest (Adrian, PR #505). */}
      <div className="hidden flex-col gap-2.5 border-t border-[#173c2d]/12 px-3 py-3 sm:flex sm:px-[18px]">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {isVerified ? (
            <>
              <Link
                href={`/host/spaces/${space.id}/occupancy`}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[9px] border border-[#215c3f] bg-[#215c3f] px-3 text-[13px] font-semibold whitespace-nowrap text-[#f8f9f3] transition-colors hover:bg-[#184730] sm:px-3.5"
              >
                <Users aria-hidden="true" className="size-3.5 shrink-0" />
                <span>Occupancy</span>
                <span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/check-in`}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[9px] border border-[#173c2d]/18 bg-[#f8f9f3] px-3 text-[13px] font-semibold whitespace-nowrap text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] sm:px-3.5"
              >
                <QrCode aria-hidden="true" className="size-3.5 shrink-0 text-[#215c3f]" />
                <span>Check-in desk</span>
                <span className="sr-only"> for {space.name}</span>
              </Link>
            </>
          ) : (
            <Link
              href={`/host/spaces/${space.id}/edit`}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[9px] border border-[#173c2d]/18 bg-[#f8f9f3] px-3 text-[13px] font-semibold whitespace-nowrap text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] sm:px-3.5"
            >
              <Pencil aria-hidden="true" className="size-3.5 shrink-0 text-[#215c3f]" />
              <span>Edit details</span>
              <span className="sr-only"> for {space.name}</span>
            </Link>
          )}

          {/* Direct 1-Line Settings Strip for fast 1-click access */}
          <div
            role="group"
            aria-label={`Space settings for ${space.name}`}
            className="wq-hs-space-card__links col-span-2 sm:col-span-1 sm:ml-2"
          >
            {isVerified ? (
              <Link href={`/host/spaces/${space.id}/edit`} className="wq-hs-action-link">
                <Pencil className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Edit<span className="sr-only"> {space.name}</span>
              </Link>
            ) : null}
            <Link
              href={`/host/spaces/${space.id}/seat-map`}
              className="wq-hs-action-link"
            >
              <LayoutGrid
                className="size-3.5 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              Seat map<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/host/spaces/${space.id}/photos`} className="wq-hs-action-link">
              <Camera className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
              Photos<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link href={`/host/spaces/${space.id}/tags`} className="wq-hs-action-link">
              <Tag className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
              Tags<span className="sr-only"> for {space.name}</span>
            </Link>
            <Link
              href={`/host/spaces/${space.id}/delete`}
              className="wq-hs-action-link wq-hs-action-link--danger"
            >
              <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
              Delete<span className="sr-only"> {space.name}</span>
            </Link>
          </div>

          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="col-span-2 inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[9px] border border-[#173c2d]/18 bg-white px-3.5 text-[13px] font-semibold whitespace-nowrap text-[#215c3f] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] sm:col-span-1 sm:ml-auto"
          >
            <ListChecks aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{detailsOpen ? 'Hide details' : 'Details & checklist'}</span>
            <span className="sr-only"> for {space.name}</span>
          </button>
        </div>
      </div>

      {/* Inline Missing-Step Chips for Non-Verified Spaces */}
      {!isVerified && setup && (!setup.hasUnits || !setup.hasPhotos || !setup.hasTags) ? (
        <div className="hidden flex-wrap items-center gap-2 border-t border-[#173c2d]/8 bg-[#faf3de]/45 px-3 py-2 text-[13px] sm:flex sm:px-[18px]">
          <span className="font-medium whitespace-nowrap text-[#45360b]">
            Next setup steps:
          </span>
          {!setup.hasUnits ? (
            <Link
              href={`/host/spaces/${space.id}/seat-map`}
              className="inline-flex min-h-12 items-center rounded-full border border-[#b79248]/45 bg-white px-3.5 font-semibold whitespace-nowrap text-[#45360b] hover:border-[#215c3f] hover:text-[#215c3f]"
            >
              Add seat map →
            </Link>
          ) : null}
          {!setup.hasPhotos ? (
            <Link
              href={`/host/spaces/${space.id}/photos`}
              className="inline-flex min-h-12 items-center rounded-full border border-[#b79248]/45 bg-white px-3.5 font-semibold whitespace-nowrap text-[#45360b] hover:border-[#215c3f] hover:text-[#215c3f]"
            >
              Add photos →
            </Link>
          ) : null}
          {!setup.hasTags ? (
            <Link
              href={`/host/spaces/${space.id}/tags`}
              className="inline-flex min-h-12 items-center rounded-full border border-[#b79248]/45 bg-white px-3.5 font-semibold whitespace-nowrap text-[#45360b] hover:border-[#215c3f] hover:text-[#215c3f]"
            >
              Add tags →
            </Link>
          ) : null}
        </div>
      ) : null}

      {detailsOpen ? (
        <div className="hidden space-y-4 border-t border-[#173c2d]/12 bg-[#f8f9f3]/75 px-3 py-4 sm:block sm:px-[18px]">
          <SpaceDetailsBody space={space} setup={setup} metrics={metrics} embedded />
        </div>
      ) : null}

      {/* Full-Width Reason + Resubmit Row (only on Rejected / Taken down / Resubmitted) */}
      {(reasonLabel || canResubmit(space.status)) && (
        <div className="flex flex-col gap-3 border-t border-[#173c2d]/10 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-[18px]">
          {reasonLabel ? (
            <div
              className={
                space.status === 'pending'
                  ? 'min-w-0 flex-1 rounded-[12px] border border-[#b79248]/40 bg-[#faf3de]/70 px-3.5 py-2.5 text-[14px]'
                  : 'min-w-0 flex-1 rounded-[12px] border border-[#ad2929]/35 bg-[#fdf3f2] px-3.5 py-2.5 text-[14px]'
              }
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p
                  className={
                    space.status === 'pending'
                      ? 'font-semibold text-[#45360b]'
                      : 'font-semibold text-[#7a1a12]'
                  }
                >
                  {reasonLabel}
                </p>
                {space.status === 'pending' ? (
                  <span className="text-[12px] font-medium text-[#45360b]">
                    In queue for Administrator review
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 break-words text-[#173c2d]">{space.status_reason}</p>
            </div>
          ) : null}

          {canResubmit(space.status) ? (
            <div className="shrink-0 self-start sm:self-center">
              <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
            </div>
          ) : null}
        </div>
      )}
    </motion.article>
  )
}

/**
 * Scrollable body of the Space details floating card (exported for SSR unit tests).
 */
export function SpaceDetailsBody({
  space,
  setup,
  metrics,
  embedded = false,
}: {
  space: SpaceListItem
  setup?: SpaceSetupStatus
  metrics?: HostSpaceMetrics
  embedded?: boolean
}) {
  const reasonLabel = statusReasonLabel(space.status, space.status_reason)
  const isVerified = space.status === 'verified'
  const isPending = space.status === 'pending'
  const showChecklist =
    setup !== undefined &&
    (isPending || !setup.hasUnits || !setup.hasPhotos || !setup.hasTags)

  return (
    <>
      <div
        className={embedded ? 'space-y-4' : 'flex-1 space-y-5 overflow-y-auto px-5 py-5'}
      >
        {!embedded && reasonLabel ? (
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
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#215c3f]/15 pt-2.5 text-[12px]">
              <div>
                <dt className="text-[#3c4d41]">Occupied</dt>
                <dd className="font-mono text-[14px] font-semibold text-[#173c2d] tabular-nums">
                  {metrics.occupiedUnits}
                </dd>
              </div>
              <div>
                <dt className="text-[#3c4d41]">Reserved / held</dt>
                <dd className="font-mono text-[14px] font-semibold text-[#173c2d] tabular-nums">
                  {metrics.reservedUnits + metrics.pendingPaymentUnits}
                </dd>
              </div>
              <div>
                <dt className="text-[#3c4d41]">Available</dt>
                <dd className="font-mono text-[14px] font-semibold text-[#173c2d] tabular-nums">
                  {metrics.availableUnits}
                </dd>
              </div>
            </dl>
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

      {/* Action Footer — Hidden when embedded inline since the card already renders primary actions + settings strip */}
      {!embedded ? (
        <div className="flex flex-col items-stretch gap-3.5 border-t border-[#173c2d]/12 bg-[#f8f9f3] px-5 py-4">
          {canResubmit(space.status) ? (
            <ResubmitSpaceButton spaceId={space.id} spaceName={space.name} />
          ) : null}

          <div role="group" aria-label="Live Operations" className="space-y-2">
            <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
              Live Operations
            </p>
            {isVerified ? (
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/host/spaces/${space.id}/seat-map`}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  <LayoutGrid
                    className="size-4 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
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
                <Link
                  href={`/spaces/${space.id}`}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  <ExternalLink
                    className="size-4 shrink-0 text-[#215c3f]"
                    aria-hidden="true"
                  />
                  View public Space<span className="sr-only"> for {space.name}</span>
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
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
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label="Space Settings"
            className="space-y-1.5 border-t border-[#173c2d]/12 pt-3"
          >
            <p className="font-mono text-[13px] font-medium text-[#3c4d41]">
              Space Settings
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link href={`/host/spaces/${space.id}/edit`} className="wq-hs-action-link">
                <Pencil className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Edit details<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/photos`}
                className="wq-hs-action-link"
              >
                <Camera className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Photos<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link href={`/host/spaces/${space.id}/tags`} className="wq-hs-action-link">
                <Tag className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                Tags<span className="sr-only"> for {space.name}</span>
              </Link>
              <Link
                href={`/host/spaces/${space.id}/delete`}
                className="wq-hs-action-link wq-hs-action-link--danger sm:ml-auto"
              >
                <Trash2 className="size-4 shrink-0" aria-hidden="true" />
                Delete<span className="sr-only"> {space.name}</span>
              </Link>
            </div>
          </div>
        </div>
      ) : isVerified ? (
        <div>
          <Link href={`/spaces/${space.id}`} className="wq-hs-action-link">
            <ExternalLink className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            View public Space<span className="sr-only"> for {space.name}</span>
          </Link>
        </div>
      ) : null}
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

  // Opens on All so the Space a notice just named (created, resubmitted or back to
  // Pending) and any Space that needs action are on screen without a click
  // (docs/flows/host-setup-journey.md: host-space-created-pending, host-sees-rejected).
  const [activeTab, setActiveTab] = useState<
    'all' | 'verified' | 'pending' | 'attention'
  >('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [searchHistory, setSearchHistory] = useState<string[]>([])
  const searchAnchorRef = useRef<HTMLDivElement>(null)
  const hostHistoryKey = 'worq:host-spaces-search-history'

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setSearchHistory(readSearchHistory(hostHistoryKey))
    })
    return () => window.cancelAnimationFrame(id)
  }, [])

  const smartResults = useMemo(
    () =>
      buildHostSpaceSuggestions(spaces, searchQuery, {
        setupBySpaceId,
        analyticsBySpaceId,
        canCreate,
        onSelectSpace: (space) => {
          setSearchQuery(space.name)
          setActiveTab('all')
          setSearchHistory(saveSearchHistoryTerm(hostHistoryKey, space.name))
        },
      }),
    [spaces, searchQuery, setupBySpaceId, analyticsBySpaceId, canCreate],
  )

  const featuredHostSpaces = useMemo(
    () =>
      buildHostSpaceSuggestions(spaces, '', {
        setupBySpaceId,
        analyticsBySpaceId,
        canCreate,
        limit: 5,
        onSelectSpace: (space) => {
          setSearchQuery(space.name)
          setActiveTab('all')
          setSearchHistory(saveSearchHistoryTerm(hostHistoryKey, space.name))
        },
      }).items,
    [spaces, setupBySpaceId, analyticsBySpaceId, canCreate],
  )

  if (spaces.length === 0 && !canCreate) {
    return (
      <div className="wq-hs-panel p-6">
        <h2 className="font-heading text-[20px] font-semibold text-[#173c2d]">
          You have no Spaces
        </h2>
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

  const matchingSpaces = filterSpacesByQuery(spaces, searchQuery)
  const verifiedSpaces = matchingSpaces.filter((s) => s.status === 'verified')
  const pendingSpaces = matchingSpaces.filter((s) => s.status === 'pending')
  const attentionSpaces = matchingSpaces.filter(
    (s) => s.status === 'rejected' || s.status === 'taken_down',
  )

  const tabs: ReadonlyArray<{
    key: 'all' | 'verified' | 'pending' | 'attention'
    label: string
    items: SpaceListItem[]
  }> = [
    { key: 'all', label: `All (${matchingSpaces.length})`, items: matchingSpaces },
    {
      key: 'verified',
      label: `Verified (${verifiedSpaces.length})`,
      items: verifiedSpaces,
    },
    { key: 'pending', label: `Pending (${pendingSpaces.length})`, items: pendingSpaces },
    {
      key: 'attention',
      label: `Needs action (${attentionSpaces.length})`,
      items: attentionSpaces,
    },
  ]

  const visibleSpaces = tabs.find((t) => t.key === activeTab)?.items ?? matchingSpaces
  const trimmedQuery = searchQuery.trim()
  const activeOptionList = trimmedQuery ? smartResults.items : featuredHostSpaces

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setDropdownOpen(true)
      if (activeOptionList.length > 0) {
        setActiveIndex((prev) => (prev < 0 ? 0 : (prev + 1) % activeOptionList.length))
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setDropdownOpen(true)
      if (activeOptionList.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? activeOptionList.length - 1 : prev - 1))
      }
    } else if (event.key === 'Enter') {
      if (dropdownOpen && activeIndex >= 0 && activeOptionList[activeIndex]) {
        event.preventDefault()
        if (trimmedQuery) {
          setSearchHistory(saveSearchHistoryTerm(hostHistoryKey, trimmedQuery))
        }
        activeOptionList[activeIndex]?.onSelect?.()
        setDropdownOpen(false)
        setActiveIndex(-1)
      } else if (trimmedQuery) {
        setSearchHistory(saveSearchHistoryTerm(hostHistoryKey, trimmedQuery))
        setDropdownOpen(false)
        setActiveIndex(-1)
      }
    } else if (event.key === 'Escape') {
      setDropdownOpen(false)
      setActiveIndex(-1)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4" data-ui="host-spaces-portfolio">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            ref={searchAnchorRef}
            className="relative w-full lg:order-2 lg:max-w-sm"
            data-testid="host-smart-search-wrap"
          >
            <label htmlFor="host-spaces-search" className="sr-only">
              Search your Spaces
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#215c3f]"
            />
            <input
              id="host-spaces-search"
              type="search"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(event) => {
                setSearchQuery(event.target.value)
                setActiveIndex(-1)
                setDropdownOpen(true)
              }}
              onKeyDown={handleSearchKeyDown}
              autoComplete="off"
              placeholder="Search Spaces, address, status…"
              className="h-12 w-full rounded-[12px] border border-[#173c2d]/22 bg-white pr-12 pl-10 text-[16px] text-[#173c2d] shadow-2xs transition-colors placeholder:text-[#4a5c4f] focus-visible:border-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] sm:text-[14px] [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear Space search"
                onClick={() => {
                  setSearchQuery('')
                  setActiveIndex(-1)
                }}
                className="absolute top-1/2 right-1 inline-grid size-12 -translate-y-1/2 place-items-center rounded-[8px] text-[#3c4d41] transition-colors hover:bg-[#eff4e8] hover:text-[#173c2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}

            <SmartSearchPanel
              open={dropdownOpen}
              query={searchQuery}
              anchorRef={searchAnchorRef}
              suggestions={smartResults.items}
              featuredSuggestions={featuredHostSpaces}
              featuredHeading="Your Spaces"
              totalMatchCount={smartResults.totalMatches}
              history={searchHistory}
              onSelectHistory={(term) => {
                setSearchQuery(term)
                setActiveIndex(-1)
                setDropdownOpen(true)
              }}
              onRemoveHistory={(term) =>
                setSearchHistory(removeSearchHistoryTerm(hostHistoryKey, term))
              }
              onClearHistory={() => setSearchHistory(clearSearchHistory(hostHistoryKey))}
              onSaveQuery={(term) =>
                setSearchHistory(saveSearchHistoryTerm(hostHistoryKey, term))
              }
              onClearQuery={() => {
                setSearchQuery('')
                setActiveIndex(-1)
              }}
              onClose={() => {
                setDropdownOpen(false)
                setActiveIndex(-1)
              }}
              activeIndex={activeIndex}
              onActiveIndexChange={setActiveIndex}
              align="right"
              emptyHint="Try a Space name, street, status (verified, pending), or hours."
              testId="host-smart-search"
            />
          </div>

          <div
            role="group"
            aria-label="Filter your Spaces by status"
            className="wq-hs-tabs lg:order-1"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  data-active={active}
                  aria-pressed={active}
                  onClick={() => setActiveTab(tab.key)}
                  className="wq-hs-tab"
                >
                  {active && (
                    <motion.span
                      layoutId="host-spaces-tab-bg"
                      aria-hidden="true"
                      transition={
                        shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                      }
                      className="wq-hs-tab__bg"
                    />
                  )}
                  <span className="relative z-10 tabular-nums">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {visibleSpaces.length === 0 ? (
            <motion.div
              key={`empty-${activeTab}-${trimmedQuery}`}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
              className="flex flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-[#173c2d]/22 bg-[#f8f9f3] px-4 py-8 text-center text-[15px] text-[#3c4d41]"
            >
              <p>
                {trimmedQuery
                  ? `No Spaces match “${trimmedQuery}”.`
                  : 'No Spaces in this status right now.'}
              </p>
              {trimmedQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="wq-hs-btn wq-hs-btn--outline"
                >
                  Clear search
                </button>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
              className="wq-hs-space-list"
            >
              {visibleSpaces.map((space) => (
                <CompactSpaceCard
                  key={space.id}
                  space={space}
                  avatarUrl={avatarUrlBySpaceId?.[space.id]}
                  setup={setupBySpaceId?.[space.id]}
                  metrics={analyticsBySpaceId?.[space.id]}
                  showStatusBadge={
                    activeTab === 'all' ||
                    space.status === 'rejected' ||
                    space.status === 'taken_down'
                  }
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
