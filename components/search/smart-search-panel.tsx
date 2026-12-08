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
  ChevronRight,
  History,
  SearchX,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'

import { getHighlightSegments } from '@/lib/search/smart-match'
import { cn } from '@/lib/utils'

import './smart-search.css'

export interface SmartSearchDetail {
  label: string
  value: string
  tone?: 'default' | 'emerald' | 'brass' | 'muted'
}

export interface SmartSearchNestedItem {
  id: string
  label: string
  value: string
  href?: string
}

export interface SmartSearchAction {
  label: string
  href?: string
  onClick?: () => void
}

export interface SmartSearchSuggestion {
  id: string
  title: string
  subtitle: string
  category?: string
  badge?: string
  badgeTone?: 'emerald' | 'brass' | 'neutral' | 'danger'
  meta?: string
  details: ReadonlyArray<SmartSearchDetail>
  nestedTitle?: string
  nestedItems?: ReadonlyArray<SmartSearchNestedItem>
  nestedTags?: ReadonlyArray<string>
  primaryAction?: SmartSearchAction
  quickLinks?: ReadonlyArray<{ label: string; href: string }>
  href?: string
  onSelect?: () => void
}

const MAX_HISTORY = 10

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
  /** Shown when focused with an empty query (below recent searches, if any). */
  featuredSuggestions?: ReadonlyArray<SmartSearchSuggestion>
  featuredHeading?: string
  totalMatchCount: number
  history: ReadonlyArray<string>
  onSelectHistory: (term: string) => void
  onRemoveHistory: (term: string) => void
  onClearHistory: () => void
  onClose: () => void
  onClearQuery?: () => void
  onSaveQuery?: (term: string) => void
  activeIndex?: number
  onActiveIndexChange?: (index: number) => void
  align?: 'left' | 'right'
  emptyHint?: string
  testId?: string
}

interface FloatingRect {
  top: number
  left: number
  width: number
  maxHeight: number
}

/**
 * Portal-anchored 3-Level Smart Search Panel (STORY-17):
 * - Level 1: Ranked matching items with brass highlight & availability/status pills.
 * - Level 2: Hover / arrow-key Quick Preview with structured key-value cards + primary CTA.
 * - Level 3: Hover / tap nested card inside Level 2 expanding deeper context, tags, and shortcuts.
 */
export function SmartSearchPanel({
  open,
  query,
  anchorRef,
  suggestions,
  featuredSuggestions = [],
  featuredHeading = 'Quick explore',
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
  const panelRef = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<FloatingRect | null>(null)
  const [internalIndex, setInternalIndex] = useState(0)
  const [nestedExpandedId, setNestedExpandedId] = useState<string | null>(null)

  const trimmedQuery = query.trim()
  const hasQuery = trimmedQuery.length > 0
  const displayedSuggestions = (hasQuery ? suggestions : featuredSuggestions).slice(0, 6)

  const rawIndex = activeIndex ?? internalIndex
  const safeIndex =
    displayedSuggestions.length > 0
      ? Math.max(0, Math.min(rawIndex, displayedSuggestions.length - 1))
      : 0
  const activeSuggestion = displayedSuggestions[safeIndex] ?? null

  const setSelectedIndex = useCallback(
    (next: number) => {
      if (onActiveIndexChange) {
        onActiveIndexChange(next)
      } else {
        setInternalIndex(next)
      }
      setNestedExpandedId(null)
    },
    [onActiveIndexChange],
  )

  const measureAnchor = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor || typeof window === 'undefined') return
    const box = anchor.getBoundingClientRect()
    const viewportW = window.innerWidth
    const viewportH = window.innerHeight
    const margin = 12
    const preferredWidth =
      viewportW >= 768 ? Math.max(box.width, 700) : viewportW - margin * 2
    const width = Math.min(preferredWidth, viewportW - margin * 2)

    let left = align === 'right' ? box.right - width : box.left
    left = Math.max(margin, Math.min(left, viewportW - width - margin))

    const top = Math.max(margin, box.bottom + 8)
    const maxHeight = Math.max(260, viewportH - top - 16)

    setRect({ top, left, width, maxHeight })
  }, [align, anchorRef])

  useLayoutEffect(() => {
    if (!open) return
    const frameId = window.requestAnimationFrame(measureAnchor)
    const handleReposition = () => measureAnchor()
    window.addEventListener('resize', handleReposition, { passive: true })
    window.addEventListener('scroll', handleReposition, { passive: true, capture: true })
    return () => {
      window.cancelAnimationFrame(frameId)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open, measureAnchor, query, displayedSuggestions.length])

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (anchorRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return
      }
      onClose()
    }
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, anchorRef, onClose])

  if (!open || typeof document === 'undefined' || !rect) return null

  const showHistoryBar = !hasQuery && history.length > 0
  const showEmptyNoMatches = hasQuery && displayedSuggestions.length === 0
  const showSplitPreview = displayedSuggestions.length > 0

  if (!showHistoryBar && !showEmptyNoMatches && !showSplitPreview) {
    return null
  }

  const headerLabel = hasQuery
    ? totalMatchCount === 0
      ? `No matches for "${trimmedQuery}"`
      : `${totalMatchCount} ${totalMatchCount === 1 ? 'match' : 'matches'} for "${trimmedQuery}"`
    : featuredHeading

  return createPortal(
    <div
      ref={panelRef}
      data-testid={`${testId}-panel`}
      style={{
        position: 'fixed',
        top: rect.top,
        left: rect.left,
        width: rect.width,
        maxHeight: rect.maxHeight,
        zIndex: 1200,
      }}
      className="flex flex-col overflow-hidden rounded-[16px] border border-[#173c2d]/18 bg-[#ffffff] text-[#173c2d] shadow-[0_22px_50px_-14px_rgba(16,43,32,0.28)]"
    >
      {/* Top Deep Pine Telemetry Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 bg-[#102b20] px-4 py-2.5 text-[11px] font-semibold tracking-[0.08em] text-[#f8f9f3] uppercase">
        <span className="inline-flex min-w-0 items-center gap-2">
          <Sparkles className="size-3.5 shrink-0 text-[#e7cb83]" aria-hidden="true" />
          <span className="truncate">{headerLabel}</span>
        </span>
        <span className="hidden shrink-0 font-mono text-[10px] tracking-[0.06em] text-[#e7cb83]/90 sm:inline">
          Hover or ↑↓ to preview
        </span>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* Recent Search Chips when focused with empty query */}
        {showHistoryBar ? (
          <div
            data-testid={`${testId}-history`}
            className="border-b border-[#173c2d]/10 bg-[#f8f9f3] px-4 py-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#3c4d41] uppercase">
                <History className="size-3.5 text-[#215c3f]" aria-hidden="true" />
                <span>Recent searches</span>
              </span>
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-semibold text-[#7a1a12] transition-colors hover:bg-[#fdf3f2]"
              >
                <Trash2 className="size-3" aria-hidden="true" />
                <span>Clear all</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {history.slice(0, 6).map((term) => (
                <span
                  key={term}
                  className="inline-flex items-center rounded-full border border-[#173c2d]/16 bg-[#ffffff] text-[12px] font-medium text-[#173c2d]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectHistory(term)}
                    className="py-1 pr-1.5 pl-3 transition-colors hover:text-[#215c3f]"
                  >
                    {term}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove "${term}" from recent searches`}
                    onClick={() => onRemoveHistory(term)}
                    className="inline-flex size-6 items-center justify-center rounded-full text-[#4a5c4f] transition-colors hover:bg-[#eff4e8] hover:text-[#173c2d]"
                  >
                    <X className="size-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* Empty No-Match State */}
        {showEmptyNoMatches ? (
          <div
            data-testid={`${testId}-empty`}
            className="flex flex-col items-center gap-2.5 px-6 py-8 text-center"
          >
            <span className="inline-flex size-10 items-center justify-center rounded-full bg-[#f3f5ec] text-[#215c3f]">
              <SearchX className="size-5" aria-hidden="true" />
            </span>
            <p className="font-heading text-[15px] font-semibold text-[#173c2d]">
              No matching Spaces for &ldquo;{trimmedQuery}&rdquo;
            </p>
            <p className="max-w-[42ch] text-[13px] leading-relaxed text-[#3c4d41]">
              {emptyHint}
            </p>
            {onClearQuery ? (
              <button
                type="button"
                onClick={() => {
                  onClearQuery()
                  onClose()
                }}
                className="mt-1 inline-flex min-h-10 items-center justify-center rounded-[10px] border border-[#173c2d]/20 bg-[#f8f9f3] px-4 text-[13px] font-semibold text-[#173c2d] transition-colors hover:bg-[#eff4e8]"
              >
                Clear search
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Split 2-Column Smart Preview (Level 1 Left + Level 2 & Level 3 Right) */}
        {showSplitPreview ? (
          <div className="wq-smart-split">
            {/* Level 1: Matching List */}
            <ul
              role="listbox"
              aria-label="Smart search results"
              className="wq-smart-list divide-y divide-[#173c2d]/8"
            >
              {displayedSuggestions.map((item, idx) => {
                const isSelected = activeSuggestion?.id === item.id
                const rowClass = cn(
                  'flex min-h-12 w-full items-center justify-between gap-2.5 border-l-[3px] px-3.5 py-2 text-left transition-colors',
                  isSelected
                    ? 'border-l-[#102b20] bg-[#f3f6ee]'
                    : 'border-l-transparent bg-[#ffffff] hover:bg-[#f8f9f3]',
                )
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

                    <div className="flex shrink-0 items-center gap-1.5">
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
                      <ChevronRight
                        aria-hidden="true"
                        className={cn(
                          'size-4 shrink-0 transition-transform',
                          isSelected
                            ? 'translate-x-0.5 text-[#102b20]'
                            : 'text-[#3c4d41]/45',
                        )}
                      />
                    </div>
                  </>
                )

                return (
                  <li key={item.id} role="option" aria-selected={isSelected}>
                    {!item.onSelect && item.href ? (
                      <Link
                        href={item.href}
                        data-testid={`${testId}-option-${idx}`}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onFocus={() => setSelectedIndex(idx)}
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
                        data-testid={`${testId}-option-${idx}`}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onFocus={() => setSelectedIndex(idx)}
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
                  </li>
                )
              })}
            </ul>

            {/* Level 2 + Level 3: Quick Preview & Nested Hover Expansion */}
            {activeSuggestion ? (
              <div
                data-testid={`${testId}-preview`}
                className="flex flex-col justify-between gap-3 bg-[#f8f9f3] p-3.5"
              >
                <div className="space-y-2.5">
                  {/* Level 2 Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                        Quick Preview
                      </p>
                      <p className="mt-0.5 font-heading text-[15px] leading-snug font-semibold wrap-anywhere text-[#173c2d]">
                        {activeSuggestion.title}
                      </p>
                    </div>
                    {activeSuggestion.meta ? (
                      <span className="shrink-0 rounded-full border border-[#173c2d]/15 bg-[#ffffff] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#173c2d]">
                        {activeSuggestion.meta}
                      </span>
                    ) : null}
                  </div>

                  {/* Level 2 Structured Key-Value Grid */}
                  <dl className="wq-smart-details">
                    {activeSuggestion.details.map((detail) => (
                      <div
                        key={detail.label}
                        className="rounded-[9px] border border-[#173c2d]/10 bg-[#ffffff] px-2.5 py-1.5"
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

                  {/* Level 3: Nested Sub-Card Expanding on Hover (or Tap on Touch) */}
                  {(activeSuggestion.nestedItems &&
                    activeSuggestion.nestedItems.length > 0) ||
                  (activeSuggestion.nestedTags &&
                    activeSuggestion.nestedTags.length > 0) ||
                  (activeSuggestion.quickLinks &&
                    activeSuggestion.quickLinks.length > 0) ? (
                    <div
                      data-testid={`${testId}-nested-trigger`}
                      onMouseEnter={() => setNestedExpandedId(activeSuggestion.id)}
                      onMouseLeave={() => setNestedExpandedId(null)}
                      className={cn(
                        'rounded-[12px] border transition-colors',
                        nestedExpandedId === activeSuggestion.id
                          ? 'border-[#215c3f]/35 bg-[#ffffff] shadow-xs'
                          : 'border-[#173c2d]/14 bg-[#ffffff]/85 hover:border-[#215c3f]/30',
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={nestedExpandedId === activeSuggestion.id}
                        onClick={() =>
                          setNestedExpandedId((prev) =>
                            prev === activeSuggestion.id ? null : activeSuggestion.id,
                          )
                        }
                        className="flex min-h-10 w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] font-semibold text-[#173c2d]"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-[#e7cb83] ring-2 ring-[#102b20]/20"
                          />
                          <span>
                            {activeSuggestion.nestedTitle ?? 'More details & context'}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#3c4d41]">
                          <span className="hidden sm:inline">
                            {nestedExpandedId === activeSuggestion.id
                              ? 'Expanded'
                              : 'Hover'}
                          </span>
                          <ChevronRight
                            aria-hidden="true"
                            className={cn(
                              'size-3.5 text-[#215c3f] transition-transform',
                              nestedExpandedId === activeSuggestion.id && 'rotate-90',
                            )}
                          />
                        </span>
                      </button>

                      {nestedExpandedId === activeSuggestion.id ? (
                        <div
                          data-testid={`${testId}-nested-content`}
                          className="space-y-2.5 border-t border-[#173c2d]/10 px-3 pt-2.5 pb-3"
                        >
                          {activeSuggestion.nestedTags &&
                          activeSuggestion.nestedTags.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {activeSuggestion.nestedTags.slice(0, 6).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full border border-[#215c3f]/18 bg-[#eef5ef] px-2 py-0.5 text-[11px] font-medium text-[#173c2d]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          ) : null}

                          {activeSuggestion.nestedItems &&
                          activeSuggestion.nestedItems.length > 0 ? (
                            <ul className="space-y-1.5 text-[12px]">
                              {activeSuggestion.nestedItems.map((rel) => (
                                <li
                                  key={rel.id}
                                  className="flex items-baseline justify-between gap-3"
                                >
                                  <span className="shrink-0 text-[#4a5c4f]">
                                    {rel.label}
                                  </span>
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

                          {activeSuggestion.quickLinks &&
                          activeSuggestion.quickLinks.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 border-t border-[#173c2d]/8 pt-2">
                              {activeSuggestion.quickLinks.map((ql) => (
                                <Link
                                  key={ql.href}
                                  href={ql.href}
                                  onClick={() => {
                                    if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                                    onClose()
                                  }}
                                  className="inline-flex min-h-8 items-center rounded-[8px] border border-[#173c2d]/16 bg-[#f8f9f3] px-2.5 text-[11.5px] font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f]/35 hover:bg-[#eef5ef]"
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

                {/* Level 2 Primary Action */}
                {activeSuggestion.primaryAction ? (
                  activeSuggestion.primaryAction.href ? (
                    <Link
                      href={activeSuggestion.primaryAction.href}
                      onClick={() => {
                        if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                        onClose()
                      }}
                      className="wq-smart-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#102b20] px-4 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#173c2d]"
                    >
                      <span>{activeSuggestion.primaryAction.label}</span>
                      <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (trimmedQuery) onSaveQuery?.(trimmedQuery)
                        activeSuggestion.primaryAction?.onClick?.()
                        onClose()
                      }}
                      className="wq-smart-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#102b20] px-4 text-[13px] font-semibold text-[#f8f9f3] transition-colors hover:bg-[#173c2d]"
                    >
                      <span>{activeSuggestion.primaryAction.label}</span>
                      <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  )
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
