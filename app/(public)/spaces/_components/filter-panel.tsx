'use client'

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { HoursFilter, PriceTier, UnitTypeFilter } from '@/lib/validation/search'

const POPOVER_SPRING = { type: 'spring' as const, stiffness: 440, damping: 32 }
const CHIP_SPRING = { type: 'spring' as const, stiffness: 520, damping: 28 }
const TAB_SPRING = { type: 'spring' as const, stiffness: 480, damping: 34 }

type FilterTab = 'amenities' | 'space'

export interface CuratedTagOption {
  id: string
  category: 'wifi' | 'power' | 'noise' | 'ac'
  label: string
  shortLabel: string
}

export interface CuratedTagCategoryGroup {
  category: 'wifi' | 'power' | 'noise' | 'ac'
  title: string
  options: readonly CuratedTagOption[]
}

/**
 * Platform-curated amenity tag catalog across the four static amenity categories
 * (STORY-08 §2, FR-1.2, D-006). Custom tags are never offered as filters (FR-1.3).
 */
export const CURATED_TAG_GROUPS: readonly CuratedTagCategoryGroup[] = [
  {
    category: 'wifi',
    title: 'Wi-Fi',
    options: [
      {
        id: 'wifi_basic',
        category: 'wifi',
        label: 'Wi-Fi: Standard (10+ Mbps)',
        shortLabel: '10+ Mbps',
      },
      {
        id: 'wifi_fast',
        category: 'wifi',
        label: 'Wi-Fi: Fast (50+ Mbps)',
        shortLabel: '50+ Mbps',
      },
      {
        id: 'wifi_ultrafast',
        category: 'wifi',
        label: 'Wi-Fi: Ultra-Fast (100+ Mbps)',
        shortLabel: '100+ Mbps',
      },
    ],
  },
  {
    category: 'power',
    title: 'Outlets',
    options: [
      {
        id: 'outlets_all',
        category: 'power',
        label: 'Outlets: Every Seat',
        shortLabel: 'Every seat',
      },
      {
        id: 'outlets_some',
        category: 'power',
        label: 'Outlets: Shared / Common',
        shortLabel: 'Shared',
      },
    ],
  },
  {
    category: 'noise',
    title: 'Noise',
    options: [
      {
        id: 'noise_silent',
        category: 'noise',
        label: 'Noise: Silent Study',
        shortLabel: 'Silent',
      },
      {
        id: 'noise_quiet',
        category: 'noise',
        label: 'Noise: Quiet Focus',
        shortLabel: 'Quiet',
      },
      {
        id: 'noise_moderate',
        category: 'noise',
        label: 'Noise: Collaborative',
        shortLabel: 'Collaborative',
      },
    ],
  },
  {
    category: 'ac',
    title: 'Cooling',
    options: [
      {
        id: 'ac_full',
        category: 'ac',
        label: 'Air Conditioning',
        shortLabel: 'AC',
      },
      {
        id: 'ac_natural',
        category: 'ac',
        label: 'Natural Ventilation',
        shortLabel: 'Natural',
      },
    ],
  },
] as const

export const HOURS_FILTER_OPTIONS: ReadonlyArray<{
  id: HoursFilter
  label: string
}> = [
  { id: 'open_now', label: 'Open now' },
  { id: 'open_late', label: 'Past 10 PM' },
  { id: 'open_24h', label: '24 hours' },
]

export const PRICE_TIER_FILTER_OPTIONS: ReadonlyArray<{
  id: PriceTier
  label: string
}> = [
  { id: 'free', label: 'Free' },
  { id: 'budget', label: '₱ Budget' },
  { id: 'standard', label: '₱₱ Standard' },
  { id: 'premium', label: '₱₱₱ Premium' },
]

export const UNIT_TYPE_FILTER_OPTIONS: ReadonlyArray<{
  id: UnitTypeFilter
  label: string
}> = [
  { id: 'seat', label: 'Seat' },
  { id: 'standing_desk', label: 'Standing desk' },
  { id: 'room', label: 'Room' },
]

export interface ActiveFilterState {
  tags: string[]
  price: PriceTier[]
  hours: HoursFilter[]
  unitType: UnitTypeFilter[]
}

export function countActiveFilters(filters: ActiveFilterState): number {
  return (
    filters.tags.length +
    filters.price.length +
    filters.hours.length +
    filters.unitType.length
  )
}

export function toggleFilterValue<T extends string>(
  current: readonly T[],
  value: T,
): T[] {
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value]
}

/**
 * Single-select toggle within mutually exclusive amenity groups (Wi-Fi, Outlets,
 * Noise, Cooling) so Seekers cannot accidentally combine incompatible tags like
 * AC + Natural Ventilation into a guaranteed 0-result query.
 */
export function toggleCategoryTag(current: readonly string[], tagId: string): string[] {
  if (current.includes(tagId)) {
    return current.filter((item) => item !== tagId)
  }
  const group = CURATED_TAG_GROUPS.find((g) => g.options.some((o) => o.id === tagId))
  if (!group) {
    return [...current, tagId]
  }
  const siblingIds = new Set(group.options.map((o) => o.id))
  return [...current.filter((item) => !siblingIds.has(item)), tagId]
}

export interface FilterPanelProps {
  filters: ActiveFilterState
  resultCount?: number
  onToggleTag: (tagId: string) => void
  onTogglePrice: (tier: PriceTier) => void
  onToggleHours: (hours: HoursFilter) => void
  onToggleUnitType: (unitType: UnitTypeFilter) => void
  onClearAll: () => void
  className?: string
}

/**
 * FilterPanel renders a compact inline "Filters" trigger inside the search box
 * that opens a minimalist 2-tab animated popover across all 7 curated criteria
 * (STORY-08, FR-1.2, D-006, STORY-17).
 */
export function FilterPanel({
  filters,
  resultCount,
  onToggleTag,
  onTogglePrice,
  onToggleHours,
  onToggleUnitType,
  onClearAll,
  className,
}: FilterPanelProps) {
  const shouldReduceMotion = useReducedMotion()
  const activeCount = countActiveFilters(filters)
  const amenitiesCount = filters.tags.length
  const spaceCount = filters.hours.length + filters.price.length + filters.unitType.length

  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<FilterTab>('amenities')
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<Record<FilterTab, HTMLButtonElement | null>>({
    amenities: null,
    space: null,
  })

  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Curated Space filters"
      data-testid="filter-panel"
      onBlur={(event) => {
        if (
          isOpen &&
          event.relatedTarget &&
          !containerRef.current?.contains(event.relatedTarget as Node)
        ) {
          setIsOpen(false)
        }
      }}
      className={cn('wq-filter-popover-wrap', className)}
    >
      <div aria-live="polite" className="sr-only">
        {activeCount} active {activeCount === 1 ? 'filter' : 'filters'} applied
      </div>

      <motion.button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="desktop-filter-popover"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'wq-filter-inline-trigger',
          (isOpen || activeCount > 0) && 'wq-filter-inline-trigger--active',
        )}
        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
        transition={CHIP_SPRING}
      >
        <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
        <span>Filters</span>
        <AnimatePresence mode="popLayout">
          {activeCount > 0 && (
            <motion.span
              key={activeCount}
              data-testid="active-filter-count"
              className="wq-filter-inline-trigger__count"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
              transition={CHIP_SPRING}
            >
              {activeCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="desktop-filter-popover"
            className="wq-filter-popover"
            role="dialog"
            aria-label="Filter study Spaces"
            initial={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }
            }
            transition={shouldReduceMotion ? { duration: 0.12 } : POPOVER_SPRING}
            style={{ transformOrigin: 'top left' }}
          >
            <div className="wq-filter-popover__head">
              <LayoutGroup id="filter-popover-tabs">
                <div
                  className="wq-filter-tabs"
                  role="tablist"
                  aria-label="Filter categories"
                >
                  {(
                    [
                      { id: 'amenities', label: 'Amenities', count: amenitiesCount },
                      { id: 'space', label: 'Hours & Price', count: spaceCount },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        ref={(node) => {
                          tabRefs.current[tab.id] = node
                        }}
                        id={`filter-tab-${tab.id}`}
                        type="button"
                        role="tab"
                        tabIndex={selected ? 0 : -1}
                        aria-selected={selected}
                        aria-controls={`filter-tabpanel-${tab.id}`}
                        onClick={() => setActiveTab(tab.id)}
                        onKeyDown={(event) => {
                          if (
                            event.key === 'ArrowRight' ||
                            event.key === 'ArrowLeft' ||
                            event.key === 'Home' ||
                            event.key === 'End'
                          ) {
                            event.preventDefault()
                            const nextTab: FilterTab =
                              event.key === 'Home'
                                ? 'amenities'
                                : event.key === 'End'
                                  ? 'space'
                                  : tab.id === 'amenities'
                                    ? 'space'
                                    : 'amenities'
                            setActiveTab(nextTab)
                            tabRefs.current[nextTab]?.focus()
                          }
                        }}
                        className={cn(
                          'wq-filter-tab',
                          selected && 'wq-filter-tab--active',
                        )}
                      >
                        {selected && (
                          <motion.span
                            layoutId="wq-filter-tab-pill"
                            className="wq-filter-tab__pill"
                            transition={shouldReduceMotion ? { duration: 0 } : TAB_SPRING}
                          />
                        )}
                        <span className="wq-filter-tab__label">
                          {tab.label}
                          {tab.count > 0 && (
                            <span className="wq-filter-tab__dot">{tab.count}</span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </LayoutGroup>

              <motion.button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  triggerRef.current?.focus()
                }}
                aria-label="Close filters"
                className="wq-filter-popover__close"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
              >
                <X className="size-4" aria-hidden="true" />
              </motion.button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {activeTab === 'amenities' ? (
                <motion.div
                  key="tab-amenities"
                  id="filter-tabpanel-amenities"
                  role="tabpanel"
                  aria-labelledby="filter-tab-amenities"
                  className="wq-filter-popover__rows"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="wq-drawer-sheet__sub">One choice per amenity group.</p>
                  {CURATED_TAG_GROUPS.map((group) => (
                    <div
                      key={group.category}
                      role="group"
                      aria-label={group.title}
                      className="wq-filter-row"
                    >
                      <span className="wq-filter-row__label">{group.title}</span>
                      <div className="wq-filter-row__chips">
                        {group.options.map((opt) => {
                          const isSelected = filters.tags.includes(opt.id)
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-testid={`filter-tag-${opt.id}`}
                              data-selected={isSelected ? 'true' : undefined}
                              onClick={() => onToggleTag(opt.id)}
                              className="wq-filter-chip"
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                              transition={CHIP_SPRING}
                            >
                              {opt.shortLabel}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="tab-space"
                  id="filter-tabpanel-space"
                  role="tabpanel"
                  aria-labelledby="filter-tab-space"
                  className="wq-filter-popover__rows"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div
                    role="group"
                    aria-label="Operating hours"
                    className="wq-filter-row"
                  >
                    <span className="wq-filter-row__label">Hours</span>
                    <div className="wq-filter-row__chips">
                      {HOURS_FILTER_OPTIONS.map((opt) => {
                        const isSelected = filters.hours.includes(opt.id)
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`filter-hours-${opt.id}`}
                            data-selected={isSelected ? 'true' : undefined}
                            onClick={() => onToggleHours(opt.id)}
                            className="wq-filter-chip"
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                            transition={CHIP_SPRING}
                          >
                            {opt.label}
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>

                  <div role="group" aria-label="Price tier" className="wq-filter-row">
                    <span className="wq-filter-row__label">Price</span>
                    <div className="wq-filter-row__chips">
                      {PRICE_TIER_FILTER_OPTIONS.map((opt) => {
                        const isSelected = filters.price.includes(opt.id)
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`filter-price-${opt.id}`}
                            data-selected={isSelected ? 'true' : undefined}
                            onClick={() => onTogglePrice(opt.id)}
                            className="wq-filter-chip"
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                            transition={CHIP_SPRING}
                          >
                            {opt.label}
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>

                  <div role="group" aria-label="Unit type" className="wq-filter-row">
                    <span className="wq-filter-row__label">Unit</span>
                    <div className="wq-filter-row__chips">
                      {UNIT_TYPE_FILTER_OPTIONS.map((opt) => {
                        const isSelected = filters.unitType.includes(opt.id)
                        return (
                          <motion.button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            data-testid={`filter-unit-${opt.id}`}
                            data-selected={isSelected ? 'true' : undefined}
                            onClick={() => onToggleUnitType(opt.id)}
                            className="wq-filter-chip"
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                            transition={CHIP_SPRING}
                          >
                            {opt.label}
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Only while there is something to reset: the popover closes on an outside click, on
                Escape, from its toggle and from its close button. */}
            <AnimatePresence initial={false}>
              {activeCount > 0 || resultCount !== undefined ? (
                <motion.div
                  key="filter-foot"
                  className="wq-filter-popover__foot"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                >
                  {activeCount > 0 ? (
                    <motion.button
                      type="button"
                      onClick={onClearAll}
                      data-testid="clear-all-filters"
                      className="wq-filter-bar__clear"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      <span>Reset ({activeCount})</span>
                    </motion.button>
                  ) : (
                    <span />
                  )}
                  {resultCount !== undefined && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpen(false)
                        triggerRef.current?.focus()
                      }}
                      className="btn btn--primary"
                    >
                      Show {resultCount} {resultCount === 1 ? 'Space' : 'Spaces'}
                    </button>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
