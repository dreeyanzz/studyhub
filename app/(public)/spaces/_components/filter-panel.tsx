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

export interface FilterPanelProps {
  filters: ActiveFilterState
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

  useEffect(() => {
    if (!isOpen) return
    const handlePointerDown = (event: MouseEvent) => {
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
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Curated Space filters"
      data-testid="filter-panel"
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
            style={{ transformOrigin: 'top right' }}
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
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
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
                onClick={() => setIsOpen(false)}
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
                  role="tabpanel"
                  className="wq-filter-popover__rows"
                  initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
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
                  role="tabpanel"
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

            <div className="wq-filter-popover__foot">
              <AnimatePresence>
                {activeCount > 0 ? (
                  <motion.button
                    key="reset-filters"
                    type="button"
                    onClick={onClearAll}
                    data-testid="clear-all-filters"
                    className="wq-filter-bar__clear"
                    initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }
                    }
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    <span>Reset ({activeCount})</span>
                  </motion.button>
                ) : (
                  <span className="wq-filter-popover__hint">
                    Spaces match every selected filter
                  </span>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                onClick={() => setIsOpen(false)}
                className="btn btn--primary wq-filter-popover__done"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              >
                Done
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
