'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, History, Search, SearchX, Sparkles, Trash2, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function compactSearchText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Formats ISO timestamps into searchable month/date strings (e.g. "November 2026 Nov 28")
 * in Asia/Manila time so queries like "November" match dated records (#470, #471, #472).
 */
export function formatSearchableDates(
  ...isos: ReadonlyArray<string | null | undefined>
): string {
  const parts: string[] = []
  for (const iso of isos) {
    if (!iso) continue
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) continue
    try {
      const full = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
      const short = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
      parts.push(full, short)
    } catch {
      parts.push(iso)
    }
  }
  return parts.join(' ')
}

/**
 * Smart case-insensitive & punctuation-agnostic match (#470, #471, #472).
 * Handles:
 * - Standard substring match
 * - Hyphen/punctuation-agnostic match ("Espacio-Presso" <-> "Espacio Presso")
 * - Multi-token match across fields
 * - Compound brand-prefix match ("Espacio-Presso" matches "Espacio")
 * Empty or whitespace-only queries match every record.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  const rawNormalized = query.trim().toLowerCase()
  if (!rawNormalized) return true

  const validFields = fields.filter((f): f is string => Boolean(f))
  if (validFields.length === 0) return false

  // 1. Direct substring match
  if (validFields.some((f) => f.toLowerCase().includes(rawNormalized))) {
    return true
  }

  // 2. Normalized (punctuation/hyphen-agnostic) & compact match
  const normQuery = normalizeSearchText(query)
  const compactQuery = compactSearchText(query)
  if (!normQuery) return true

  const combinedNorm = normalizeSearchText(validFields.join(' '))
  const combinedCompact = compactSearchText(validFields.join(' '))

  if (combinedNorm.includes(normQuery) || combinedCompact.includes(compactQuery)) {
    return true
  }

  // 3. Multi-token match across combined fields
  const tokens = normQuery.split(' ').filter(Boolean)
  if (tokens.length > 1 && tokens.every((token) => combinedNorm.includes(token))) {
    return true
  }

  // 4. Compound query prefix match (e.g. "Espacio-Presso" matches title "Espacio")
  if (tokens.length > 1) {
    const primaryTitleNorm = normalizeSearchText(validFields[0] ?? '')
    const firstToken = tokens[0] ?? ''
    if (firstToken.length >= 4 && primaryTitleNorm.includes(firstToken)) {
      return true
    }
  }

  return false
}

/**
 * Highlights the first case-insensitive match of `query` inside `text` so users
 * can immediately see why a Smart Search result matched (#470, #471, #472).
 */
function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>

  const lowerText = text.toLowerCase()
  const lowerQuery = q.toLowerCase()
  let idx = lowerText.indexOf(lowerQuery)
  let matchLen = q.length

  if (idx === -1) {
    const firstToken = normalizeSearchText(q).split(' ')[0] ?? ''
    if (firstToken.length >= 1) {
      idx = lowerText.indexOf(firstToken)
      matchLen = firstToken.length
    }
  }

  if (idx === -1) return <>{text}</>

  const before = text.slice(0, idx)
  const match = text.slice(idx, idx + matchLen)
  const after = text.slice(idx + matchLen)

  return (
    <>
      {before}
      <mark className="rounded-xs bg-brass/40 px-0.5 font-bold text-foreground">
        {match}
      </mark>
      {after}
    </>
  )
}

export interface AdminSearchTab {
  value: string
  label: string
  href: string
  active: boolean
  testId?: string
}

export interface AdminSearchSuggestion {
  id: string
  title: string
  subtitle: string
  badge?: string
  meta?: string
  details: ReadonlyArray<{ label: string; value: string }>
  related?: ReadonlyArray<{ id: string; label: string; value: string }>
  onSelect?: () => void
}

export interface AdminSearchBarProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  resultCount: number
  totalCount: number
  /** Whether the server only loaded a partial page (e.g. Show more). */
  partial?: boolean
  /** Singular/plural noun for the summary line, e.g. "space" / "spaces". */
  itemLabel?: { singular: string; plural: string }
  /** Integrated status/filter tabs rendered inside the unified command bar. */
  tabs?: ReadonlyArray<AdminSearchTab>
  tabsLabel?: string
  /** Smart dropdown suggestions with nested hover preview details. */
  suggestions?: ReadonlyArray<AdminSearchSuggestion>
  /** Optional localStorage key for retaining recent searches per portal. */
  storageKey?: string
  testId?: string
  className?: string
}

const MAX_SEARCH_HISTORY = 20

function readStoredHistory(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    )
  } catch {
    return []
  }
}

function writeStoredHistory(key: string, items: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Unified Smart Command Search Bar shared across Admin console portals.
 * Combines integrated status filter pills, punctuation-agnostic / month-aware fuzzy
 * search, and an interactive dropdown with a 2nd-level nested hover preview panel.
 */
export function AdminSearchBar({
  value,
  onChange,
  label,
  placeholder,
  resultCount,
  totalCount,
  partial = false,
  itemLabel = { singular: 'result', plural: 'results' },
  tabs,
  tabsLabel = 'Status filters',
  suggestions = [],
  storageKey,
  testId = 'admin-search',
  className,
}: AdminSearchBarProps) {
  const inputId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const resolvedStorageKey = storageKey ?? `worq:admin-search-history:${testId}`
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [nestedExpandedId, setNestedExpandedId] = useState<string | null>(null)
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setHistory(readStoredHistory(resolvedStorageKey))
    })
    return () => cancelAnimationFrame(frameId)
  }, [resolvedStorageKey])

  const saveSearchTerm = useCallback(
    (term: string) => {
      const cleaned = term.trim()
      if (!cleaned) return
      setHistory((prev) => {
        const next = [
          cleaned,
          ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
        ].slice(0, MAX_SEARCH_HISTORY)
        writeStoredHistory(resolvedStorageKey, next)
        return next
      })
    },
    [resolvedStorageKey],
  )

  const removeHistoryItem = useCallback(
    (term: string) => {
      setHistory((prev) => {
        const next = prev.filter((item) => item !== term)
        writeStoredHistory(resolvedStorageKey, next)
        return next
      })
    },
    [resolvedStorageKey],
  )

  const clearHistory = useCallback(() => {
    setHistory([])
    writeStoredHistory(resolvedStorageKey, [])
  }, [resolvedStorageKey])

  // Retain completed searches automatically after a brief pause
  useEffect(() => {
    const trimmed = value.trim()
    if (!trimmed) return
    const timer = setTimeout(() => {
      saveSearchTerm(trimmed)
    }, 900)
    return () => clearTimeout(timer)
  }, [value, saveSearchTerm])

  const hasQuery = value.trim().length > 0
  const noun = totalCount === 1 ? itemLabel.singular : itemLabel.plural
  const visibleSuggestions = [...suggestions]
    .sort((a, b) => {
      const q = value.trim().toLowerCase()
      if (!q) return 0
      const score = (item: AdminSearchSuggestion) => {
        const title = item.title.toLowerCase()
        if (title.startsWith(q)) return 3
        if (title.split(/\s+/).some((word) => word.startsWith(q))) return 2
        if (title.includes(q)) return 1
        return 0
      }
      return score(b) - score(a)
    })
    .slice(0, 6)
  const activeSuggestion =
    visibleSuggestions.find((item) => item.id === hoveredId) ??
    visibleSuggestions[0] ??
    null

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const showSuggestionsDropdown =
    dropdownOpen && hasQuery && visibleSuggestions.length > 0
  const showHistoryDropdown = dropdownOpen && !hasQuery && history.length > 0
  const showDropdown = showSuggestionsDropdown || showHistoryDropdown

  return (
    <div ref={containerRef} className={cn('relative min-w-0 space-y-2.5', className)}>
      <div className="rounded-[20px] border border-[rgba(23,60,45,0.13)] bg-[#ffffff] p-2.5 shadow-[0_1px_2px_rgba(23,60,45,0.04)] transition-all focus-within:border-[#215c3f]/50">
        {/* Top Row: Smart Search Input + Connected Omnibox Dropdown */}
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <div className="relative">
          <div className="group relative flex min-w-0 items-center">
            <Search
              className="pointer-events-none absolute left-4 z-10 size-4 shrink-0 text-muted-foreground transition-colors group-focus-within:text-primary"
              aria-hidden="true"
            />
            <Input
              id={inputId}
              type="search"
              role="searchbox"
              value={value}
              onFocus={() => setDropdownOpen(true)}
              onChange={(event) => {
                onChange(event.target.value)
                setDropdownOpen(true)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setDropdownOpen(false)
                  return
                }
                if (!showDropdown || visibleSuggestions.length === 0) return
                const currentIndex = visibleSuggestions.findIndex(
                  (item) => item.id === activeSuggestion?.id,
                )
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  const next =
                    visibleSuggestions[(currentIndex + 1) % visibleSuggestions.length]
                  if (next) setHoveredId(next.id)
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  const prev =
                    visibleSuggestions[
                      (currentIndex - 1 + visibleSuggestions.length) %
                        visibleSuggestions.length
                    ]
                  if (prev) setHoveredId(prev.id)
                } else if (event.key === 'Enter') {
                  saveSearchTerm(value)
                  if (activeSuggestion?.onSelect) {
                    event.preventDefault()
                    activeSuggestion.onSelect()
                    setDropdownOpen(false)
                  }
                }
              }}
              placeholder={placeholder}
              aria-label={label}
              data-testid={`${testId}-input`}
              className={cn(
                'min-h-12 w-full min-w-0 bg-[#f8f9f3] pr-14 pl-11 text-sm text-[#173c2d] shadow-none transition-all [&::-webkit-search-cancel-button]:hidden',
                'placeholder:text-[#3c4d41]/70',
                'hover:bg-[#eff4e8]/75 focus-visible:bg-[#ffffff] focus-visible:ring-0',
                showDropdown
                  ? 'rounded-t-[14px] rounded-b-none border border-b-0 border-[#215c3f]/35 bg-[#ffffff]'
                  : 'rounded-[12px] border-transparent focus-visible:border-[#215c3f]/40',
              )}
            />
            {value.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  onChange('')
                  setDropdownOpen(false)
                }}
                aria-label="Clear search"
                data-testid={`${testId}-clear`}
                className="absolute right-1 z-10 min-h-12 min-w-12 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>

          {/* Connected Recent Searches History Dropdown (scrollable > 8 items) */}
          {showHistoryDropdown ? (
            <div
              data-testid={`${testId}-history-dropdown`}
              className="absolute top-full right-0 left-0 z-50 overflow-hidden rounded-t-none rounded-b-2xl border border-primary/35 border-t-border/70 bg-card shadow-[0_24px_60px_-12px_rgba(23,60,45,0.28)]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-surface-subtle/85 px-4 py-2 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <History className="size-3.5 text-primary" aria-hidden="true" />
                  <span>Recent searches ({history.length})</span>
                </span>
                <button
                  type="button"
                  onClick={clearHistory}
                  data-testid={`${testId}-history-clear-all`}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                  <span>Clear history</span>
                </button>
              </div>

              <ul
                aria-label="Recent searches"
                className="max-h-[384px] divide-y divide-border/50 overflow-y-auto"
              >
                {history.map((term) => (
                  <li
                    key={term}
                    className="flex items-center justify-between gap-2 px-2 py-1 hover:bg-surface-subtle/80"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onChange(term)
                        saveSearchTerm(term)
                        setDropdownOpen(true)
                      }}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-foreground"
                    >
                      <History
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="truncate">{term}</span>
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeHistoryItem(term)}
                      aria-label={`Remove "${term}" from history`}
                      data-testid={`${testId}-history-remove`}
                      className="min-h-11 min-w-11 shrink-0 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Connected Smart Matches Dropdown with Nested Hover Preview */}
          {showSuggestionsDropdown ? (
            <div
              data-testid={`${testId}-dropdown`}
              className="absolute top-full right-0 left-0 z-50 overflow-hidden rounded-t-none rounded-b-2xl border border-primary/35 border-t-border/70 bg-card shadow-[0_24px_60px_-12px_rgba(23,60,45,0.28)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(23,60,45,0.12)] bg-[#102b20] px-4 py-2.5 text-[11px] font-semibold text-[#f8f9f3]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-[#e7cb83]" aria-hidden="true" />
                  <span>
                    Smart Search · {suggestions.length}{' '}
                    {suggestions.length === 1 ? 'match' : 'matches'}
                  </span>
                </span>
                <span className="hidden text-[#f8f9f3]/75 sm:inline">
                  Hover or use ↑↓ arrows for nested preview
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Level 1: Matching Items */}
                <ul
                  role="listbox"
                  aria-label="Search suggestions"
                  className="divide-y divide-border/50 md:col-span-6 md:border-r md:border-border/80"
                >
                  {visibleSuggestions.map((item) => {
                    const isSelected = activeSuggestion?.id === item.id
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => {
                            setHoveredId(item.id)
                            setNestedExpandedId(null)
                          }}
                          onFocus={() => setHoveredId(item.id)}
                          onClick={() => {
                            saveSearchTerm(value)
                            item.onSelect?.()
                            setDropdownOpen(false)
                          }}
                          className={cn(
                            'flex min-h-12 w-full items-center justify-between gap-3 border-l-4 px-4 py-3 text-left transition-colors',
                            isSelected
                              ? 'border-l-primary bg-primary/8 text-foreground'
                              : 'border-l-transparent hover:bg-surface-subtle/80',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              <HighlightMatch text={item.title} query={value} />
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              <HighlightMatch text={item.subtitle} query={value} />
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {item.badge ? (
                              <Badge
                                variant="outline"
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              >
                                {item.badge}
                              </Badge>
                            ) : null}
                            <ChevronRight
                              className={cn(
                                'size-4 transition-transform',
                                isSelected
                                  ? 'translate-x-0.5 text-primary'
                                  : 'text-muted-foreground/60',
                              )}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>

                {/* Level 2 + Level 3: Nested Hover Preview Panel */}
                {activeSuggestion ? (
                  <div
                    data-testid={`${testId}-nested-preview`}
                    className="flex flex-col justify-between gap-4 bg-surface-subtle/45 p-4 md:col-span-6"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold tracking-wider text-primary uppercase">
                            Quick Preview
                          </p>
                          <p className="font-heading text-base font-bold wrap-anywhere text-foreground">
                            {activeSuggestion.title}
                          </p>
                        </div>
                        {activeSuggestion.meta ? (
                          <span className="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                            {activeSuggestion.meta}
                          </span>
                        ) : null}
                      </div>

                      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {activeSuggestion.details.map((detail) => (
                          <div
                            key={detail.label}
                            className="rounded-xl border border-border/70 bg-card px-3 py-2 shadow-2xs"
                          >
                            <dt className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                              {detail.label}
                            </dt>
                            <dd className="mt-0.5 text-xs font-semibold wrap-anywhere text-foreground">
                              {detail.value}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {/* Level 3: Nested Sub-dropdown on hover */}
                      {activeSuggestion.related && activeSuggestion.related.length > 0 ? (
                        <div
                          onMouseEnter={() => setNestedExpandedId(activeSuggestion.id)}
                          onMouseLeave={() => setNestedExpandedId(null)}
                          className="relative rounded-xl border border-border/80 bg-card/90 p-2.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                            <span>More context &amp; timeline</span>
                            <ChevronRight
                              className={cn(
                                'size-3.5 text-primary transition-transform',
                                nestedExpandedId === activeSuggestion.id && 'rotate-90',
                              )}
                              aria-hidden="true"
                            />
                          </div>
                          {nestedExpandedId === activeSuggestion.id ? (
                            <ul className="mt-2 space-y-1.5 border-t border-border/60 pt-2 text-xs">
                              {activeSuggestion.related.map((rel) => (
                                <li
                                  key={rel.id}
                                  className="flex items-baseline justify-between gap-2"
                                >
                                  <span className="text-muted-foreground">
                                    {rel.label}
                                  </span>
                                  <span className="font-medium wrap-anywhere text-foreground">
                                    {rel.value}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {activeSuggestion.onSelect ? (
                      <Button
                        type="button"
                        onClick={() => {
                          activeSuggestion.onSelect?.()
                          setDropdownOpen(false)
                        }}
                        className="min-h-12 w-full rounded-full font-semibold"
                      >
                        Open full details
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {/* Bottom Row: Integrated Status Filter Pills */}
        {tabs && tabs.length > 0 ? (
          <nav
            aria-label={tabsLabel}
            className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[rgba(23,60,45,0.1)] px-1 pt-2"
          >
            {tabs.map((tab) => (
              <Link
                key={tab.value}
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                data-testid={tab.testId}
                className={cn(
                  'inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[10px] px-4 py-1.5 text-xs font-semibold transition-colors',
                  tab.active
                    ? 'bg-[#215c3f] text-[#f8f9f3]'
                    : 'bg-[#eff4e8] text-[#3c4d41] hover:bg-[#e5eddc] hover:text-[#173c2d]',
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>

      {hasQuery && (
        <p
          data-testid={`${testId}-summary`}
          className="px-1 text-xs font-medium wrap-anywhere text-muted-foreground tabular-nums"
        >
          {partial
            ? `Showing ${resultCount} of the first ${totalCount} ${noun} loaded`
            : `Showing ${resultCount} of ${totalCount} ${noun}`}{' '}
          for &ldquo;{value.trim()}&rdquo;
        </p>
      )}
    </div>
  )
}

export interface AdminSearchEmptyStateProps {
  title: string
  query: string
  onReset: () => void
  loaded?: { count: number; noun: string }
  children?: ReactNode
  testId?: string
}

/**
 * Empty state shown when an Admin tab has records, but none match the search query
 * (#470, #471, #472, D-031).
 */
export function AdminSearchEmptyState({
  title,
  query,
  onReset,
  loaded,
  children,
  testId = 'admin-search-empty',
}: AdminSearchEmptyStateProps) {
  return (
    <Card
      data-testid={testId}
      className="flex min-w-0 flex-col items-center justify-center rounded-[20px] border border-dashed border-[rgba(23,60,45,0.22)] bg-[#ffffff] p-6 text-center shadow-none sm:p-10"
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-[14px] bg-[#eff4e8] text-[#215c3f]">
        <SearchX className="size-7" aria-hidden="true" />
      </div>
      <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-[#173c2d]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-[#3c4d41] sm:max-w-md">
        {loaded
          ? `None of the first ${loaded.count} ${loaded.noun} loaded matched “${query.trim()}”.`
          : `No results matched “${query.trim()}”.`}{' '}
        Try a different keyword or clear the search.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          data-testid={`${testId}-reset`}
          className="h-auto min-h-12 max-w-full min-w-12 rounded-[10px] border-[rgba(23,60,45,0.2)] px-6 py-2 font-semibold whitespace-normal text-[#173c2d] hover:bg-[#eff4e8]"
        >
          Clear search
        </Button>
        {children}
      </div>
    </Card>
  )
}
