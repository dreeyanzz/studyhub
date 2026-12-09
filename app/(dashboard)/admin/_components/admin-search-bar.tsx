'use client'

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import { Search, SearchX, X } from 'lucide-react'

import {
  SmartSearchPanel,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistoryTerm,
  saveSearchHistoryTerm,
  type SmartSearchSuggestion,
} from '@/components/search/smart-search-panel'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  formatSearchableDates as sharedFormatSearchableDates,
  matchesSmartQuery,
  scoreSmartMatch,
} from '@/lib/search/smart-match'
import { cn } from '@/lib/utils'

/**
 * Formats ISO timestamps into searchable month/date strings (e.g. "November 2026 Nov 28")
 * in Asia/Manila time so queries like "November" match dated records (#470, #471, #472).
 */
export function formatSearchableDates(
  ...isos: ReadonlyArray<string | null | undefined>
): string {
  return sharedFormatSearchableDates(...isos)
}

/**
 * Smart case-insensitive & punctuation-agnostic match (#470, #471, #472).
 * Empty or whitespace-only queries match every record.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  return matchesSmartQuery(query, fields)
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
  /** Smart dropdown suggestions with 3-stage hover pop-out preview. */
  suggestions?: ReadonlyArray<AdminSearchSuggestion>
  /** Optional localStorage key for retaining recent searches per portal. */
  storageKey?: string
  testId?: string
  className?: string
}

function badgeToneForAdmin(badge?: string): SmartSearchSuggestion['badgeTone'] {
  if (!badge) return 'neutral'
  const lower = badge.toLowerCase()
  if (
    lower.includes('verified') ||
    lower.includes('approved') ||
    lower.includes('paid') ||
    lower.includes('confirmed')
  ) {
    return 'emerald'
  }
  if (lower.includes('pending') || lower.includes('flagged') || lower.includes('hold')) {
    return 'brass'
  }
  if (
    lower.includes('rejected') ||
    lower.includes('taken') ||
    lower.includes('refunded') ||
    lower.includes('removed') ||
    lower.includes('cancelled')
  ) {
    return 'danger'
  }
  return 'neutral'
}

/**
 * Unified 3-Stage Hover Pop-Out Smart Command Search Bar shared across Admin console
 * portals (Verification, Moderation, Payments). Combines integrated status filter pills,
 * punctuation-agnostic / month-aware fuzzy search, and the shared 3-stage hover pop-out.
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
  const inputWrapRef = useRef<HTMLDivElement>(null)
  const resolvedStorageKey = storageKey ?? `worq:admin-search-history:${testId}`
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setHistory(readSearchHistory(resolvedStorageKey))
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [resolvedStorageKey])

  const saveSearchTerm = useCallback(
    (term: string) => {
      const cleaned = term.trim()
      if (!cleaned) return
      setHistory(saveSearchHistoryTerm(resolvedStorageKey, cleaned))
    },
    [resolvedStorageKey],
  )

  // Retain completed searches automatically after a brief pause
  useEffect(() => {
    const trimmed = value.trim()
    if (!trimmed) return
    const timer = window.setTimeout(() => {
      saveSearchTerm(trimmed)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [value, saveSearchTerm])

  const hasQuery = value.trim().length > 0
  const noun = totalCount === 1 ? itemLabel.singular : itemLabel.plural
  const categoryLabel =
    itemLabel.singular.charAt(0).toUpperCase() + itemLabel.singular.slice(1)

  const mappedSuggestions = useMemo<SmartSearchSuggestion[]>(() => {
    const trimmed = value.trim()
    const ranked = [...suggestions].sort((a, b) => {
      if (!trimmed) return 0
      const aScore = scoreSmartMatch(trimmed, [
        a.title,
        a.subtitle,
        a.badge ?? '',
        a.meta ?? '',
      ])
      const bScore = scoreSmartMatch(trimmed, [
        b.title,
        b.subtitle,
        b.badge ?? '',
        b.meta ?? '',
      ])
      return bScore - aScore
    })

    return ranked.slice(0, 6).map((item) => ({
      id: item.id,
      category: categoryLabel,
      title: item.title,
      subtitle: item.subtitle,
      badge: item.badge,
      badgeTone: badgeToneForAdmin(item.badge),
      meta: item.meta,
      details: item.details.map((d) => ({ label: d.label, value: d.value })),
      nestedTitle:
        item.related && item.related.length > 0 ? 'More context & timeline' : undefined,
      nestedItems: item.related?.map((rel) => ({
        id: rel.id,
        label: rel.label,
        value: rel.value,
      })),
      primaryAction: item.onSelect
        ? {
            label: 'Open full details',
            onClick: item.onSelect,
          }
        : undefined,
      onSelect: item.onSelect,
    }))
  }, [suggestions, value, categoryLabel])

  const featuredAdminItems = useMemo<SmartSearchSuggestion[]>(() => {
    return mappedSuggestions.slice(0, 5)
  }, [mappedSuggestions])

  const activeList = hasQuery ? mappedSuggestions : featuredAdminItems

  return (
    <div className={cn('relative min-w-0 space-y-2.5', className)}>
      <div className="rounded-[20px] border border-[rgba(23,60,45,0.13)] bg-[#ffffff] p-2.5 shadow-[0_1px_2px_rgba(23,60,45,0.04)] transition-all focus-within:border-[#215c3f]/50">
        {/* Top Row: Smart Search Input */}
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <div ref={inputWrapRef} className="relative">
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
                setActiveIndex(-1)
                setDropdownOpen(true)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setDropdownOpen(false)
                  setActiveIndex(-1)
                  return
                }
                if (event.key === 'ArrowDown') {
                  event.preventDefault()
                  setDropdownOpen(true)
                  if (activeList.length > 0) {
                    setActiveIndex((prev) =>
                      prev < 0 ? 0 : (prev + 1) % activeList.length,
                    )
                  }
                  return
                }
                if (event.key === 'ArrowUp') {
                  event.preventDefault()
                  setDropdownOpen(true)
                  if (activeList.length > 0) {
                    setActiveIndex((prev) =>
                      prev <= 0 ? activeList.length - 1 : prev - 1,
                    )
                  }
                  return
                }
                if (event.key === 'Enter') {
                  saveSearchTerm(value)
                  if (dropdownOpen && activeIndex >= 0 && activeList[activeIndex]) {
                    event.preventDefault()
                    activeList[activeIndex]?.onSelect?.()
                    setDropdownOpen(false)
                    setActiveIndex(-1)
                  }
                }
              }}
              autoComplete="off"
              placeholder={placeholder}
              aria-label={label}
              data-testid={`${testId}-input`}
              className={cn(
                'min-h-12 w-full min-w-0 rounded-[12px] border-transparent bg-[#f8f9f3] pr-14 pl-11 text-sm text-[#173c2d] shadow-none transition-all [&::-webkit-search-cancel-button]:hidden',
                'placeholder:text-[#3c4d41]/70',
                'hover:bg-[#eff4e8]/75 focus-visible:border-[#215c3f]/40 focus-visible:bg-[#ffffff] focus-visible:ring-0',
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
                  setActiveIndex(-1)
                }}
                aria-label="Clear search"
                data-testid={`${testId}-clear`}
                className="absolute right-1 z-10 min-h-12 min-w-12 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>

          <SmartSearchPanel
            open={
              dropdownOpen &&
              (hasQuery
                ? suggestions.length > 0
                : history.length > 0 || featuredAdminItems.length > 0)
            }
            query={value}
            anchorRef={inputWrapRef}
            suggestions={mappedSuggestions}
            featuredSuggestions={featuredAdminItems}
            featuredHeading={`Recent ${itemLabel.plural}`}
            totalMatchCount={suggestions.length}
            history={history}
            onSelectHistory={(term) => {
              onChange(term)
              saveSearchTerm(term)
              setActiveIndex(-1)
              setDropdownOpen(true)
            }}
            onRemoveHistory={(term) =>
              setHistory(removeSearchHistoryTerm(resolvedStorageKey, term))
            }
            onClearHistory={() => setHistory(clearSearchHistory(resolvedStorageKey))}
            onSaveQuery={saveSearchTerm}
            onClearQuery={() => {
              onChange('')
              setActiveIndex(-1)
            }}
            onClose={() => {
              setDropdownOpen(false)
              setActiveIndex(-1)
            }}
            activeIndex={activeIndex}
            onActiveIndexChange={setActiveIndex}
            align="left"
            testId={testId}
          />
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
