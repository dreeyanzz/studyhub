'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  History,
  Info,
  SearchX,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'

import { getHighlightSegments } from '@/lib/search/smart-match'
import type { SmartSearchDetail, SmartSearchSuggestion } from '@/lib/search/types'
import { cn } from '@/lib/utils'

import './smart-search.css'

export type {
  SmartSearchAction,
  SmartSearchDetail,
  SmartSearchNestedItem,
  SmartSearchSuggestion,
} from '@/lib/search/types'

const MAX_HISTORY = 10
const POPOUT_WIDTH = 360
const POPOUT_GAP = 10
const CLOSE_GRACE_MS = 260
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]'

function focusablesIn(container: HTMLElement | null): HTMLElement[] {
  return container ? Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)) : []
}

export function readSearchHistory(storageKey: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    )
  } catch {
    return []
  }
}

export function saveSearchHistoryTerm(storageKey: string, term: string): string[] {
  const cleaned = term.trim()
  if (!cleaned || typeof window === 'undefined') return readSearchHistory(storageKey)
  const prev = readSearchHistory(storageKey)
  const next = [
    cleaned,
    ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
  ].slice(0, MAX_HISTORY)
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    // Ignore storage quota or private browsing errors
  }
  return next
}

export function removeSearchHistoryTerm(storageKey: string, term: string): string[] {
  if (typeof window === 'undefined') return []
  const next = readSearchHistory(storageKey).filter((item) => item !== term)
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
  return next
}

export function clearSearchHistory(storageKey: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    window.localStorage.removeItem(storageKey)
  } catch {
    // Ignore storage quota errors
  }
  return []
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = getHighlightSegments(text, query)
  return (
    <>
      {segments.map((seg, index) =>
        seg.match ? (
          <mark
            key={`${index}-${seg.text}`}
            className="rounded-[3px] bg-[#e7cb83]/60 px-0.5 font-semibold text-[#102b20]"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={`${index}-${seg.text}`}>{seg.text}</span>
        ),
      )}
    </>
  )
}

function badgeToneClass(tone: SmartSearchSuggestion['badgeTone']): string {
  switch (tone) {
    case 'emerald':
      return 'border-[#215c3f]/25 bg-[#eef5ef] text-[#173c2d]'
    case 'brass':
      return 'border-[#b98a22]/30 bg-[#faf3de] text-[#6d4c08]'
    case 'danger':
      return 'border-[#ad2929]/30 bg-[#fdf3f2] text-[#7a1a12]'
    default:
      return 'border-[#173c2d]/16 bg-[#f8f9f3] text-[#3c4d41]'
  }
}

function detailValueToneClass(tone: SmartSearchDetail['tone']): string {
  switch (tone) {
    case 'emerald':
      return 'text-[#215c3f]'
    case 'brass':
      return 'text-[#7a5407]'
    case 'muted':
      return 'text-[#4a5c4f]'
    default:
      return 'text-[#173c2d]'
  }
}

export interface SmartSearchPanelProps {
  open: boolean
  query: string
  anchorRef: RefObject<HTMLElement | null>
  suggestions: ReadonlyArray<SmartSearchSuggestion>
  totalMatchCount: number
  history: ReadonlyArray<string>
  onSelectHistory: (term: string) => void
  onRemoveHistory: (term: string) => void
  onClearHistory: () => void
  onClose: () => void
  onClearQuery?: () => void
  onSaveQuery?: (term: string) => void
  /**
   * Active previewed item index (`-1` means no Quick Preview pop-out is shown yet;
   * hovering a row or pressing ArrowDown/ArrowUp activates the pop-out cleanly).
   */
  activeIndex?: number
  onActiveIndexChange?: (index: number) => void
  align?: 'left' | 'right'
  emptyHint?: string
  testId?: string
}

interface PanelGeometry {
  listTop: number
  listLeft: number
  listWidth: number
  listMaxHeight: number
  popoutSide: 'right' | 'left' | 'inside-right' | 'inline'
  popoutLeft: number
  popoutTop: number
  popoutWidth: number
  popoutMaxHeight: number
}

/**
 * Portal-anchored Progressive 3-Stage Hover Pop-Out Smart Search Panel (STORY-17):
 * - Stage 1 (Default on focus/typing): Clean, compact single-column list matching the
 *   search bar width so the map and dashboard remain unobstructed.
 * - Stage 2 (Appears ONLY on hover or ↑↓ arrow key): Floating Quick Preview pop-out
 *   card smoothly positioned beside the list (right on Seeker/Discovery, left on Host),
 *   with a hover bridge & 180ms grace timer so diagonal pointer movement never closes it.
 * - Stage 3 (Hover/tap inside Quick Preview): Expands deeper context, curated amenity
 *   tags, full address/hours, and 1-click workspace shortcuts.
 */
export function SmartSearchPanel({
  open,
  query,
  anchorRef,
  suggestions,
  totalMatchCount,
  history,
  onSelectHistory,
  onRemoveHistory,
  onClearHistory,
  onClose,
  onClearQuery,
  onSaveQuery,
  activeIndex,
  onActiveIndexChange,
  align = 'left',
  emptyHint = 'Try a Space name, district, campus, or amenity like Wi-Fi.',
  testId = 'smart-search',
}: SmartSearchPanelProps) {
  const listPanelRef = useRef<HTMLDivElement>(null)
  const popoutPanelRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<number | null>(null)
  // The list's and preview's key handlers, kept current for the document listener.
  const keyHandlersRef = useRef<{
    list: (event: globalThis.KeyboardEvent) => void
    popout: (event: globalThis.KeyboardEvent) => void
  }>({ list: () => {}, popout: () => {} })

  const [geo, setGeo] = useState<PanelGeometry | null>(null)
  const [internalIndex, setInternalIndex] = useState(-1)
  const [nestedExpandedId, setNestedExpandedId] = useState<string | null>(null)

  const trimmedQuery = query.trim()
  const hasQuery = trimmedQuery.length > 0
  // History-first UX: only show Space/record matches once the user starts typing.
  // Before typing, clicking the search bar shows only the vertical Recent searches list
  // (or stays cleanly closed if there is no search history yet).
  const displayedSuggestions = hasQuery ? suggestions.slice(0, 6) : []

  const rawIndex = activeIndex ?? internalIndex
  const hasActivePreview =
    rawIndex >= 0 &&
    rawIndex < displayedSuggestions.length &&
    displayedSuggestions.length > 0
  const activeSuggestion = hasActivePreview
    ? (displayedSuggestions[rawIndex] ?? null)
    : null

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const setPreviewIndex = useCallback(
    (next: number) => {
      cancelCloseTimer()
      if (onActiveIndexChange) {
        onActiveIndexChange(next)
      } else {
        setInternalIndex(next)
      }
      setNestedExpandedId(null)
    },
    [cancelCloseTimer, onActiveIndexChange],
  )

  const schedulePreviewDismiss = useCallback(() => {
    cancelCloseTimer()
    closeTimerRef.current = window.setTimeout(() => {
      // Keep the preview while keyboard focus is inside it.
      if (popoutPanelRef.current?.contains(document.activeElement)) return
      if (onActiveIndexChange) {
        onActiveIndexChange(-1)
      } else {
        setInternalIndex(-1)
      }
      setNestedExpandedId(null)
    }, CLOSE_GRACE_MS)
  }, [cancelCloseTimer, onActiveIndexChange])

  useEffect(() => {
    return () => cancelCloseTimer()
  }, [cancelCloseTimer])

  const measureGeometry = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor || typeof window === 'undefined') return
    const box = anchor.getBoundingClientRect()
    const vpW = window.innerWidth
    const vpH = window.innerHeight
    const margin = 12
    const isDesktop = vpW >= 768

    // Stage 1: Match the search bar width 1:1 on desktop (minimum 360px for legibility)
    // and stretch to full mobile width with balanced margins below 768px.
    const targetListW = isDesktop ? Math.max(box.width, 360) : vpW - margin * 2
    const listWidth = Math.min(targetListW, vpW - margin * 2)

    let listLeft =
      isDesktop && box.width < 360 && align === 'right' ? box.right - listWidth : box.left
    listLeft = Math.max(margin, Math.min(listLeft, vpW - listWidth - margin))

    const listTop = Math.max(margin, box.bottom + 8)
    const listMaxHeight = Math.max(240, vpH - listTop - 16)

    // Stage 2: Floating Quick Preview pop-out positioned beside Stage 1 when space
    // permits, or anchored cleanly inside the right edge on wide search bars (Option 1).
    let popoutSide: PanelGeometry['popoutSide'] = 'inline'
    let popoutLeft = listLeft
    let popoutTop = listTop
    let popoutWidth = Math.min(POPOUT_WIDTH, vpW - margin * 2)

    if (isDesktop) {
      const spaceRight = vpW - (listLeft + listWidth) - margin
      const spaceLeft = listLeft - margin
      const preferLeft = align === 'right'

      if (preferLeft) {
        if (spaceLeft >= popoutWidth + POPOUT_GAP) {
          popoutSide = 'left'
          popoutLeft = listLeft - POPOUT_GAP - popoutWidth
        } else if (spaceRight >= popoutWidth + POPOUT_GAP) {
          popoutSide = 'right'
          popoutLeft = listLeft + listWidth + POPOUT_GAP
        }
      } else {
        if (spaceRight >= popoutWidth + POPOUT_GAP) {
          popoutSide = 'right'
          popoutLeft = listLeft + listWidth + POPOUT_GAP
        } else if (spaceLeft >= popoutWidth + POPOUT_GAP) {
          popoutSide = 'left'
          popoutLeft = listLeft - POPOUT_GAP - popoutWidth
        }
      }

      // Wide search bar (e.g. Admin full-width bar): anchor elevated floating card
      // inside the right edge over trailing row whitespace with zero row reflow.
      if (popoutSide === 'inline' && listWidth >= 600) {
        popoutSide = 'inside-right'
        popoutWidth = Math.min(390, Math.max(320, Math.floor(listWidth * 0.44)))
        popoutLeft = listLeft + listWidth - popoutWidth - 10
        popoutTop = listTop + 44
      }
    }

    const popoutMaxHeight = Math.max(240, vpH - popoutTop - 16)

    setGeo({
      listTop,
      listLeft,
      listWidth,
      listMaxHeight,
      popoutSide,
      popoutLeft,
      popoutTop,
      popoutWidth,
      popoutMaxHeight,
    })
  }, [align, anchorRef])

  useLayoutEffect(() => {
    if (!open) return
    const frameId = window.requestAnimationFrame(measureGeometry)
    const handleReposition = () => measureGeometry()
    window.addEventListener('resize', handleReposition, { passive: true })
    window.addEventListener('scroll', handleReposition, { passive: true, capture: true })
    const anchorEl = anchorRef.current
    const ro =
      typeof ResizeObserver !== 'undefined' && anchorEl
        ? new ResizeObserver(() => measureGeometry())
        : null
    if (ro && anchorEl) ro.observe(anchorEl)
    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
      ro?.disconnect()
    }
  }, [open, anchorRef, measureGeometry, query, displayedSuggestions.length])

  const isInsideSearch = useCallback(
    (target: Node | null) =>
      Boolean(
        target &&
        (anchorRef.current?.contains(target) ||
          listPanelRef.current?.contains(target) ||
          popoutPanelRef.current?.contains(target)),
      ),
    [anchorRef],
  )

  const focusSearchInput = useCallback(() => {
    anchorRef.current?.querySelector<HTMLInputElement>('input')?.focus()
  }, [anchorRef])

  /** The rows' main controls (a result or a recent search), top to bottom. */
  const rowControls = useCallback(
    () =>
      Array.from(
        listPanelRef.current?.querySelectorAll<HTMLElement>('[data-smart-row]') ?? [],
      ),
    [],
  )

  // Close on outside click, on Escape, or when focus leaves the search.
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (isInsideSearch(event.target as Node)) return
      onClose()
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as Node
      if (event.key !== 'Escape') {
        if (listPanelRef.current?.contains(target)) keyHandlersRef.current.list(event)
        else if (popoutPanelRef.current?.contains(target)) {
          keyHandlersRef.current.popout(event)
        }
        return
      }
      // Focus the input first: its onFocus may reopen the panel, and onClose wins.
      if (isInsideSearch(document.activeElement)) focusSearchInput()
      onClose()
    }
    const handleFocusIn = (event: FocusEvent) => {
      if (!isInsideSearch(event.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('focusin', handleFocusIn)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('focusin', handleFocusIn)
    }
  }, [open, isInsideSearch, focusSearchInput, onClose])

  // ↓ / ↑ in the search input move focus to the first / last row (D-031, STORY-17
  // keyboard-only audit). A native listener runs before the portal's own React
  // handlers and before the input's onKeyDown, which only opens the panel.
  useEffect(() => {
    const anchor = anchorRef.current
    if (!open || !anchor) return
    const handleAnchorKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      if (!(event.target instanceof HTMLInputElement)) return
      const rows = rowControls()
      const row = event.key === 'ArrowDown' ? rows[0] : rows[rows.length - 1]
      if (!row) return
      event.preventDefault()
      row.focus()
    }
    anchor.addEventListener('keydown', handleAnchorKeyDown)
    return () => anchor.removeEventListener('keydown', handleAnchorKeyDown)
  }, [open, anchorRef, rowControls])

  /** Keys inside the list: ↑↓ between rows, → into the preview, Tab never falls off the page. */
  const handleListKeyDown = (event: globalThis.KeyboardEvent) => {
    const rows = rowControls()
    const active = document.activeElement as HTMLElement | null
    const rowIndex = rows.findIndex((row) => row === active)

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const current =
        rowIndex >= 0
          ? rowIndex
          : rows.findIndex((r) => r.closest('li')?.contains(active))
      if (event.key === 'ArrowDown') {
        rows[Math.min(current + 1, rows.length - 1)]?.focus()
      } else if (current <= 0) {
        focusSearchInput()
      } else {
        rows[current - 1]?.focus()
      }
      return
    }

    if (event.key === 'ArrowRight' && rowIndex >= 0 && popoutPanelRef.current) {
      const first = focusablesIn(popoutPanelRef.current)[0]
      if (first) {
        event.preventDefault()
        first.focus()
      }
      return
    }

    if (event.key === 'Tab') {
      const items = focusablesIn(listPanelRef.current)
      const atStart = items[0] === active
      const atEnd = items[items.length - 1] === active
      if (event.shiftKey && atStart) {
        event.preventDefault()
        focusSearchInput()
      } else if (!event.shiftKey && atEnd && !popoutPanelRef.current) {
        // The panel sits at the end of the page: hand focus back to the input.
        event.preventDefault()
        focusSearchInput()
        onClose()
      }
    }
  }

  /** Keys inside the floating preview: ← or Tab past either end returns to its row. */
  const handlePopoutKeyDown = (event: globalThis.KeyboardEvent) => {
    const backToRow = () => {
      const row = rowControls()[rawIndex]
      if (row) row.focus()
      else focusSearchInput()
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      backToRow()
      return
    }
    if (event.key === 'Tab') {
      const items = focusablesIn(popoutPanelRef.current)
      const active = document.activeElement
      if (
        (event.shiftKey && items[0] === active) ||
        (!event.shiftKey && items[items.length - 1] === active)
      ) {
        event.preventDefault()
        backToRow()
      }
    }
  }

  useLayoutEffect(() => {
    keyHandlersRef.current = { list: handleListKeyDown, popout: handlePopoutKeyDown }
  })

  if (!open || typeof document === 'undefined' || !geo) return null

  const showHistoryBar = !hasQuery && history.length > 0
  const showEmptyNoMatches = hasQuery && displayedSuggestions.length === 0
  const showList = hasQuery && displayedSuggestions.length > 0

  if (!showHistoryBar && !showEmptyNoMatches && !showList) {
    return null
  }

  const headerLabel = hasQuery
    ? totalMatchCount === 0
      ? `No matches for "${trimmedQuery}"`
      : `${totalMatchCount} ${totalMatchCount === 1 ? 'match' : 'matches'} for "${trimmedQuery}"`
    : 'Recent searches'

  const popoutOpensLeft = geo.popoutSide === 'left'

  const renderPreviewCardContent = (suggestion: SmartSearchSuggestion) => {
    const hasNested =
      (suggestion.nestedItems && suggestion.nestedItems.length > 0) ||
      (suggestion.nestedTags && suggestion.nestedTags.length > 0) ||
      (suggestion.quickLinks && suggestion.quickLinks.length > 0)
    const isNestedOpen = nestedExpandedId === suggestion.id

    return (
      <div className="flex flex-col justify-between gap-3 bg-[#f8f9f3] p-4">
        <div className="space-y-3">
          {/* Stage 2 Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#e7cb83]" />
                <span>{suggestion.category ?? 'Details'}</span>
              </p>
              <p className="mt-0.5 font-heading text-[16px] leading-snug font-semibold wrap-anywhere text-[#173c2d]">
                {suggestion.title}
              </p>
            </div>
            {suggestion.meta ? (
              <span className="shrink-0 rounded-full border border-[#173c2d]/15 bg-[#ffffff] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#173c2d]">
                {suggestion.meta}
              </span>
            ) : null}
          </div>

          {/* Stage 2 Structured 2x2 Grid */}
          <dl className="wq-smart-details">
            {suggestion.details.map((detail) => (
              <div
                key={detail.label}
                className="rounded-[10px] border border-[#173c2d]/10 bg-[#ffffff] px-2.5 py-2 shadow-[0_1px_2px_rgba(16,43,32,0.03)]"
              >
                <dt className="font-mono text-[9.5px] font-semibold tracking-[0.08em] text-[#4a5c4f] uppercase">
                  {detail.label}
                </dt>
                <dd
                  className={cn(
                    'mt-0.5 text-[12px] leading-snug font-semibold wrap-anywhere',
                    detailValueToneClass(detail.tone),
                  )}
                >
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Stage 3: Deeper Nested Details on Hover / Tap */}
          {hasNested ? (
            <div
              data-testid={`${testId}-nested-trigger`}
              onMouseEnter={() => {
                cancelCloseTimer()
                setNestedExpandedId(suggestion.id)
              }}
              onMouseLeave={() => setNestedExpandedId(null)}
              className={cn(
                'rounded-[12px] border transition-colors',
                isNestedOpen
                  ? 'border-[#215c3f]/35 bg-[#ffffff] shadow-xs'
                  : 'border-[#173c2d]/14 bg-[#ffffff]/85 hover:border-[#215c3f]/30',
              )}
            >
              <button
                type="button"
                aria-expanded={isNestedOpen}
                onClick={() =>
                  setNestedExpandedId((prev) =>
                    prev === suggestion.id ? null : suggestion.id,
                  )
                }
                className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] font-semibold text-[#173c2d]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[#e7cb83] ring-2 ring-[#102b20]/20"
                  />
                  <span>{suggestion.nestedTitle ?? 'More details & context'}</span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    'size-3.5 shrink-0 text-[#215c3f] transition-transform',
                    isNestedOpen && 'rotate-90',
                  )}
                />
              </button>

              {isNestedOpen ? (
                <div
                  data-testid={`${testId}-nested-content`}
                  className="space-y-2.5 border-t border-[#173c2d]/10 px-3 pt-2.5 pb-3"
                >
                  {suggestion.nestedTags && suggestion.nestedTags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {suggestion.nestedTags.slice(0, 6).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-[#215c3f]/18 bg-[#eef5ef] px-2 py-0.5 text-[11px] font-medium text-[#173c2d]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {suggestion.nestedItems && suggestion.nestedItems.length > 0 ? (
                    <ul className="space-y-1.5 text-[12px]">
                      {suggestion.nestedItems.map((rel) => (
                        <li
                          key={rel.id}
                          className="flex items-baseline justify-between gap-3"
                        >
                          <span className="shrink-0 text-[#4a5c4f]">{rel.label}</span>
                          {rel.href ? (
                            <Link
                              href={rel.href}
                              onClick={() => {
                                if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                                onClose()
                              }}
                              className="truncate font-semibold text-[#215c3f] underline underline-offset-2 hover:text-[#102b20]"
                            >
                              {rel.value}
                            </Link>
                          ) : (
                            <span className="text-right font-medium wrap-anywhere text-[#173c2d]">
                              {rel.value}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {suggestion.quickLinks && suggestion.quickLinks.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 border-t border-[#173c2d]/8 pt-2">
                      {suggestion.quickLinks.map((ql) => (
                        <Link
                          key={ql.href}
                          href={ql.href}
                          onClick={() => {
                            if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                            onClose()
                          }}
                          className="wq-smart-quick-link inline-flex min-h-12 items-center rounded-[10px] border border-[#173c2d]/16 bg-[#f8f9f3] px-3 text-[11.5px] font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f]/35 hover:bg-[#eef5ef]"
                        >
                          {ql.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Stage 2 Primary CTA */}
        {suggestion.primaryAction ? (
          suggestion.primaryAction.href ? (
            <Link
              href={suggestion.primaryAction.href}
              onClick={() => {
                if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                onClose()
              }}
              className="wq-smart-cta inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#102b20] px-4 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#173c2d]"
            >
              <span>{suggestion.primaryAction.label}</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                suggestion.primaryAction?.onClick?.()
                onClose()
              }}
              className="wq-smart-cta inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#102b20] px-4 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#173c2d]"
            >
              <span>{suggestion.primaryAction.label}</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </button>
          )
        ) : null}
      </div>
    )
  }

  return createPortal(
    <>
      {/* STAGE 1: Sleek Single-Column Smart Dropdown */}
      <div
        ref={listPanelRef}
        data-testid={`${testId}-panel`}
        role="group"
        aria-label="Search suggestions"
        onMouseEnter={cancelCloseTimer}
        onMouseLeave={() => {
          if (geo.popoutSide !== 'inline') {
            schedulePreviewDismiss()
          }
        }}
        style={{
          position: 'fixed',
          top: geo.listTop,
          left: geo.listLeft,
          width: geo.listWidth,
          maxHeight: geo.listMaxHeight,
          zIndex: 1200,
        }}
        className="flex flex-col overflow-hidden rounded-[16px] border border-[#173c2d]/18 bg-[#ffffff] text-[#173c2d] shadow-[0_20px_46px_-14px_rgba(16,43,32,0.26)]"
      >
        {/* Top Deep Pine Telemetry Strip */}
        <div className="flex shrink-0 items-center justify-between gap-2 bg-[#102b20] px-3.5 py-2 text-[11px] font-semibold tracking-[0.08em] text-[#f8f9f3] uppercase">
          <span className="inline-flex min-w-0 items-center gap-2 py-0.5">
            {showHistoryBar ? (
              <History className="size-3.5 shrink-0 text-[#e7cb83]" aria-hidden="true" />
            ) : (
              <Sparkles className="size-3.5 shrink-0 text-[#e7cb83]" aria-hidden="true" />
            )}
            <span role="status" className="truncate">
              {headerLabel}
              {showList || showHistoryBar ? (
                <span className="sr-only">
                  {showList
                    ? '. Press the down arrow to browse, and the right arrow for details.'
                    : '. Press the down arrow to browse.'}
                </span>
              ) : null}
            </span>
          </span>
          {showHistoryBar ? (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-[8px] bg-white/10 px-2.5 text-[11px] font-semibold tracking-normal text-[#f8d7da] normal-case transition-colors hover:bg-white/18 hover:text-white"
            >
              <Trash2 className="size-3" aria-hidden="true" />
              <span>Clear all</span>
            </button>
          ) : null}
        </div>

        {/* Scrollable Stage 1 Body */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {showHistoryBar ? (
            <ul
              aria-label="Recent searches"
              data-testid={`${testId}-history`}
              className="wq-smart-list divide-y divide-[#173c2d]/8"
            >
              {history.slice(0, 6).map((term) => (
                <li key={term}>
                  <div className="flex items-stretch">
                    <button
                      type="button"
                      data-smart-row=""
                      onClick={() => onSelectHistory(term)}
                      className="flex min-h-12 min-w-0 flex-1 items-center gap-3 border-l-[3px] border-l-transparent bg-[#ffffff] px-3.5 py-2 text-left text-[13.5px] font-medium text-[#173c2d] transition-colors hover:border-l-[#215c3f] hover:bg-[#f3f6ee] hover:font-semibold hover:text-[#102b20]"
                    >
                      <span className="inline-grid size-7 shrink-0 place-items-center rounded-[8px] bg-[#f3f6ee] text-[#215c3f]">
                        <History className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove "${term}" from recent searches`}
                      onClick={() => onRemoveHistory(term)}
                      className="inline-grid min-h-12 min-w-12 shrink-0 place-items-center text-[#4a5c4f] transition-colors hover:bg-[#eff4e8] hover:text-[#102b20]"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {showEmptyNoMatches ? (
            <div
              data-testid={`${testId}-empty`}
              className="flex flex-col items-center gap-2.5 px-5 py-7 text-center"
            >
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-[#f3f5ec] text-[#215c3f]">
                <SearchX className="size-5" aria-hidden="true" />
              </span>
              <p className="font-heading text-[15px] font-semibold text-[#173c2d]">
                No matching Spaces for &ldquo;{trimmedQuery}&rdquo;
              </p>
              <p className="max-w-[38ch] text-[13px] leading-relaxed text-[#3c4d41]">
                {emptyHint}
              </p>
              {onClearQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearQuery()
                    onClose()
                  }}
                  className="mt-1 inline-flex min-h-12 items-center justify-center rounded-[10px] border border-[#173c2d]/20 bg-[#f8f9f3] px-4 text-[13px] font-semibold text-[#173c2d] transition-colors hover:bg-[#eff4e8]"
                >
                  Clear search
                </button>
              ) : null}
            </div>
          ) : null}

          {showList ? (
            <ul
              aria-label="Smart search results"
              className="wq-smart-list divide-y divide-[#173c2d]/8"
            >
              {displayedSuggestions.map((item, idx) => {
                const isSelected = activeSuggestion?.id === item.id
                const rowClass = cn(
                  'wq-smart-row-link flex min-h-13 w-full items-center justify-between gap-2.5 border-l-[3px] px-3.5 py-2.5 text-left transition-colors',
                  isSelected
                    ? 'border-l-[#102b20] bg-[#f3f6ee]'
                    : 'border-l-transparent bg-[#ffffff] hover:bg-[#f8f9f3]',
                )
                const ArrowHint = popoutOpensLeft ? ChevronLeft : ChevronRight
                const rowContent = (
                  <>
                    <div className="min-w-0 flex-1">
                      {item.category ? (
                        <span className="block font-mono text-[10px] font-semibold tracking-[0.08em] text-[#215c3f] uppercase">
                          {item.category}
                        </span>
                      ) : null}
                      <p className="truncate text-[13.5px] font-semibold text-[#173c2d]">
                        <HighlightedText text={item.title} query={trimmedQuery} />
                      </p>
                      <p className="truncate text-[12px] text-[#3c4d41]">
                        <HighlightedText text={item.subtitle} query={trimmedQuery} />
                      </p>
                    </div>

                    <div
                      className={cn(
                        'flex shrink-0 items-center gap-1.5 transition-opacity',
                        geo.popoutSide === 'inside-right' && activeSuggestion
                          ? 'opacity-20'
                          : 'opacity-100',
                      )}
                    >
                      {item.badge ? (
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap',
                            badgeToneClass(item.badgeTone),
                          )}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                      <ArrowHint
                        aria-hidden="true"
                        className={cn(
                          'hidden size-4 shrink-0 transition-transform md:block',
                          isSelected
                            ? popoutOpensLeft
                              ? '-translate-x-0.5 text-[#102b20]'
                              : 'translate-x-0.5 text-[#102b20]'
                            : 'text-[#3c4d41]/45',
                        )}
                      />
                    </div>
                  </>
                )

                return (
                  <li key={item.id}>
                    <div className="flex items-stretch">
                      <div className="min-w-0 flex-1">
                        {!item.onSelect && item.href ? (
                          <Link
                            href={item.href}
                            data-smart-row=""
                            data-testid={`${testId}-option-${idx}`}
                            onMouseEnter={() => setPreviewIndex(idx)}
                            onFocus={() => setPreviewIndex(idx)}
                            onClick={() => {
                              if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                              onClose()
                            }}
                            className={rowClass}
                          >
                            {rowContent}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            data-smart-row=""
                            data-testid={`${testId}-option-${idx}`}
                            onMouseEnter={() => setPreviewIndex(idx)}
                            onFocus={() => setPreviewIndex(idx)}
                            onClick={() => {
                              if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                              if (item.onSelect) {
                                item.onSelect()
                                onClose()
                              } else if (item.primaryAction?.onClick) {
                                item.primaryAction.onClick()
                                onClose()
                              }
                            }}
                            className={rowClass}
                          >
                            {rowContent}
                          </button>
                        )}
                      </div>

                      {/* Mobile-only inline preview toggle button (no hover on phones) */}
                      {geo.popoutSide === 'inline' ? (
                        <button
                          type="button"
                          aria-label={`Preview details for ${item.title}`}
                          aria-expanded={isSelected}
                          onClick={() => setPreviewIndex(isSelected ? -1 : idx)}
                          className={cn(
                            'inline-flex min-h-12 w-12 shrink-0 items-center justify-center border-l border-[#173c2d]/8 transition-colors',
                            isSelected
                              ? 'bg-[#102b20] text-[#e7cb83]'
                              : 'bg-[#f8f9f3] text-[#215c3f] hover:bg-[#eef5ef]',
                          )}
                        >
                          <Info className="size-4" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>

                    {/* Inline Stage 2 + Stage 3 on Mobile when tapped */}
                    {geo.popoutSide === 'inline' && isSelected ? (
                      <div
                        data-testid={`${testId}-preview`}
                        className="border-t border-[#173c2d]/12"
                      >
                        {renderPreviewCardContent(item)}
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </div>

      {/* Invisible sibling hover-bridge spanning the 10px gap for outside pop-outs */}
      {activeSuggestion && (geo.popoutSide === 'left' || geo.popoutSide === 'right') ? (
        <div
          aria-hidden="true"
          onMouseEnter={cancelCloseTimer}
          style={{
            position: 'fixed',
            top: geo.popoutTop,
            left: popoutOpensLeft
              ? geo.popoutLeft + geo.popoutWidth
              : geo.listLeft + geo.listWidth,
            width: POPOUT_GAP + 4,
            height: Math.min(420, geo.listMaxHeight),
            zIndex: 1204,
          }}
        />
      ) : null}

      {/* STAGE 2 + STAGE 3: Floating Quick Preview Pop-Out (Desktop, ONLY when hovered / ↑↓) */}
      {activeSuggestion && geo.popoutSide !== 'inline' ? (
        <div
          ref={popoutPanelRef}
          data-testid={`${testId}-preview`}
          data-popout-side={geo.popoutSide}
          role="group"
          aria-label={`Details for ${activeSuggestion.title}`}
          onMouseEnter={cancelCloseTimer}
          onMouseLeave={schedulePreviewDismiss}
          style={{
            position: 'fixed',
            top: geo.popoutTop,
            left: geo.popoutLeft,
            width: geo.popoutWidth,
            maxHeight: geo.popoutMaxHeight,
            zIndex: 1205,
          }}
          className={cn(
            'wq-smart-popout-enter flex flex-col overflow-hidden rounded-[16px] bg-[#f8f9f3] text-[#173c2d]',
            geo.popoutSide === 'inside-right'
              ? 'border border-[#173c2d]/22 shadow-[0_24px_54px_-12px_rgba(16,43,32,0.36),0_0_0_1px_rgba(231,203,131,0.35)]'
              : 'border border-[#173c2d]/18 shadow-[0_24px_54px_-14px_rgba(16,43,32,0.32)]',
          )}
        >
          {/* Subtle Deep Pine + Brass Accent Top Strip */}
          <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#102b20] via-[#215c3f] to-[#e7cb83]" />

          <div className="min-h-0 flex-1 overflow-y-auto">
            {renderPreviewCardContent(activeSuggestion)}
          </div>
        </div>
      ) : null}
    </>,
    document.body,
  )
}
