'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'

const emptySubscribe = () => () => {}
import {
  type ActiveFilterState,
  CURATED_TAG_GROUPS,
  HOURS_FILTER_OPTIONS,
  PRICE_TIER_FILTER_OPTIONS,
  UNIT_TYPE_FILTER_OPTIONS,
  countActiveFilters,
} from './filter-panel'
import { cn } from '@/lib/utils'
import type { HoursFilter, PriceTier, UnitTypeFilter } from '@/lib/validation/search'

const SHEET_SPRING = { type: 'spring' as const, stiffness: 360, damping: 32 }
const CHIP_SPRING = { type: 'spring' as const, stiffness: 500, damping: 28 }

export interface FilterDrawerProps {
  filters: ActiveFilterState
  resultCount: number
  onToggleTag: (tagId: string) => void
  onTogglePrice: (tier: PriceTier) => void
  onToggleHours: (hours: HoursFilter) => void
  onToggleUnitType: (unitType: UnitTypeFilter) => void
  onClearAll: () => void
  /** Optional sibling control rendered beside the mobile Filters trigger (e.g. List/Map toggle). */
  trailingControl?: ReactNode
  defaultOpen?: boolean
  className?: string
}

/**
 * FilterDrawer provides the mobile responsive bottom-sheet filter drawer (<1024px)
 * with spring slide-up transitions and 48x48px touch targets (STORY-08, FR-1.2, D-031, STORY-17).
 */
export function FilterDrawer({
  filters,
  resultCount,
  onToggleTag,
  onTogglePrice,
  onToggleHours,
  onToggleUnitType,
  onClearAll,
  trailingControl,
  defaultOpen = false,
  className,
}: FilterDrawerProps) {
  const shouldReduceMotion = useReducedMotion()
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const activeCount = countActiveFilters(filters)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const closeDrawer = useCallback(() => {
    setIsOpen(false)
    triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = dialogRef.current
    dialog?.querySelector<HTMLElement>('[data-testid="filter-drawer-close"]')?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDrawer()
        return
      }
      if (event.key !== 'Tab' || !dialog) return

      const controls = dialog.querySelectorAll<HTMLElement>('button:not([disabled])')
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (!first || !last) return

      const focusInside = dialog.contains(document.activeElement)
      if (event.shiftKey && (!focusInside || document.activeElement === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!focusInside || document.activeElement === last)) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, closeDrawer])

  return (
    <div data-testid="filter-drawer-wrapper" className={cn('wq-drawer-wrap', className)}>
      <div aria-live="polite" className="sr-only">
        {activeCount} active {activeCount === 1 ? 'filter' : 'filters'} applied
      </div>

      <div className="wq-drawer-bar">
        <div className="wq-drawer-bar__left">
          <motion.button
            ref={triggerRef}
            type="button"
            onClick={() => setIsOpen(true)}
            aria-expanded={isOpen}
            aria-controls="mobile-filter-drawer"
            data-testid="filter-drawer-trigger"
            data-active={activeCount > 0 ? 'true' : undefined}
            className={cn(
              'btn wq-filter-trigger',
              activeCount > 0 ? 'btn--primary' : 'btn--secondary',
            )}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            transition={CHIP_SPRING}
          >
            <SlidersHorizontal className="wq-filter-trigger__icon" aria-hidden="true" />
            <span>Filters</span>
            <AnimatePresence mode="popLayout">
              {activeCount > 0 && (
                <motion.span
                  key={activeCount}
                  data-testid="mobile-active-filter-count"
                  className="wq-filter-trigger__count"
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

          <button
            type="button"
            aria-pressed={filters.hours.includes('open_now')}
            onClick={() => onToggleHours('open_now')}
            className="wq-search__quick-chip"
          >
            Open now
          </button>

          <AnimatePresence>
            {activeCount > 0 && (
              <motion.button
                key="mobile-reset"
                type="button"
                onClick={onClearAll}
                data-testid="mobile-clear-all-filters"
                className="wq-filter-bar__clear"
                initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset ({activeCount})</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {trailingControl}
      </div>

      {(() => {
        const modal = (
          <AnimatePresence>
            {isOpen && (
              <div className="wq-drawer-portal">
                <motion.button
                  type="button"
                  tabIndex={-1}
                  aria-label="Close filter drawer overlay"
                  data-testid="filter-drawer-backdrop"
                  onClick={closeDrawer}
                  className="wq-drawer-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                />
                <motion.div
                  ref={dialogRef}
                  id="mobile-filter-drawer"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="filter-drawer-title"
                  data-testid="filter-drawer-dialog"
                  className="wq-drawer-sheet"
                  initial={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0.4, y: '100%' }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0.4, y: '100%' }}
                  transition={shouldReduceMotion ? { duration: 0.12 } : SHEET_SPRING}
                >
                  <div className="wq-drawer-sheet__head">
                    <div>
                      <h2 id="filter-drawer-title" className="wq-drawer-sheet__title">
                        Filter study Spaces
                      </h2>
                      <p className="wq-drawer-sheet__sub">
                        One choice per amenity group; combine with hours, price, or unit.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeDrawer}
                      aria-label="Close filter drawer"
                      data-testid="filter-drawer-close"
                      className="wq-drawer-sheet__close"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="wq-drawer-sheet__body">
                    {CURATED_TAG_GROUPS.map((group) => (
                      <div
                        key={group.category}
                        role="group"
                        aria-label={group.title}
                        className="wq-drawer-group"
                      >
                        <p className="wq-drawer-group__label">{group.title}</p>
                        <div className="wq-drawer-group__chips">
                          {group.options.map((opt) => {
                            const isSelected = filters.tags.includes(opt.id)
                            return (
                              <motion.button
                                key={opt.id}
                                type="button"
                                aria-pressed={isSelected}
                                data-testid={`drawer-filter-tag-${opt.id}`}
                                data-selected={isSelected ? 'true' : undefined}
                                onClick={() => onToggleTag(opt.id)}
                                className="wq-drawer-chip"
                                whileTap={
                                  shouldReduceMotion ? undefined : { scale: 0.95 }
                                }
                                transition={CHIP_SPRING}
                              >
                                {opt.shortLabel}
                              </motion.button>
                            )
                          })}
                        </div>
                      </div>
                    ))}

                    <div
                      role="group"
                      aria-label="Operating hours"
                      className="wq-drawer-group"
                    >
                      <p className="wq-drawer-group__label">Operating hours</p>
                      <div className="wq-drawer-group__chips">
                        {HOURS_FILTER_OPTIONS.map((opt) => {
                          const isSelected = filters.hours.includes(opt.id)
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-testid={`drawer-filter-hours-${opt.id}`}
                              data-selected={isSelected ? 'true' : undefined}
                              onClick={() => onToggleHours(opt.id)}
                              className="wq-drawer-chip"
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                              transition={CHIP_SPRING}
                            >
                              {opt.label}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>

                    <div role="group" aria-label="Price tier" className="wq-drawer-group">
                      <p className="wq-drawer-group__label">Price tier</p>
                      <div className="wq-drawer-group__chips">
                        {PRICE_TIER_FILTER_OPTIONS.map((opt) => {
                          const isSelected = filters.price.includes(opt.id)
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-testid={`drawer-filter-price-${opt.id}`}
                              data-selected={isSelected ? 'true' : undefined}
                              onClick={() => onTogglePrice(opt.id)}
                              className="wq-drawer-chip"
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                              transition={CHIP_SPRING}
                            >
                              {opt.label}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>

                    <div role="group" aria-label="Unit type" className="wq-drawer-group">
                      <p className="wq-drawer-group__label">Unit or room type</p>
                      <div className="wq-drawer-group__chips">
                        {UNIT_TYPE_FILTER_OPTIONS.map((opt) => {
                          const isSelected = filters.unitType.includes(opt.id)
                          return (
                            <motion.button
                              key={opt.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-testid={`drawer-filter-unit-${opt.id}`}
                              data-selected={isSelected ? 'true' : undefined}
                              onClick={() => onToggleUnitType(opt.id)}
                              className="wq-drawer-chip"
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
                              transition={CHIP_SPRING}
                            >
                              {opt.label}
                            </motion.button>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="wq-drawer-sheet__foot">
                    <motion.button
                      type="button"
                      disabled={activeCount === 0}
                      onClick={onClearAll}
                      data-testid="drawer-clear-all"
                      className="btn btn--secondary"
                      whileTap={
                        shouldReduceMotion || activeCount === 0
                          ? undefined
                          : { scale: 0.96 }
                      }
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      <span>Reset all</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      onClick={closeDrawer}
                      data-testid="drawer-apply-button"
                      className="btn btn--primary wq-drawer-sheet__apply"
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                      Show {resultCount} {resultCount === 1 ? 'Space' : 'Spaces'}
                    </motion.button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        )
        return isClient ? createPortal(modal, document.body) : modal
      })()}
    </div>
  )
}
