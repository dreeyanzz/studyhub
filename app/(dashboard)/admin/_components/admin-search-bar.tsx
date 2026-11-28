'use client'

import { useId } from 'react'
import { Search, SearchX, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

/**
 * Case-insensitive substring match against one or more candidate fields (#470, #471, #472).
 * Empty or whitespace-only queries match every record.
 */
export function matchesSearchQuery(
  query: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return true
  return fields.some((field) => field?.toLowerCase().includes(normalized) ?? false)
}

export interface AdminSearchBarProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  resultCount: number
  totalCount: number
  /** Singular/plural noun for the summary line, e.g. "space" / "spaces". */
  itemLabel?: { singular: string; plural: string }
  testId?: string
  className?: string
}

/**
 * Accessible, touch-friendly search bar shared across Admin console tabs
 * (#470, #471, #472, D-031). Min 48 px height and clear button, wraps cleanly
 * at 360 px with 200% text.
 */
export function AdminSearchBar({
  value,
  onChange,
  label,
  placeholder,
  resultCount,
  totalCount,
  itemLabel = { singular: 'result', plural: 'results' },
  testId = 'admin-search',
  className,
}: AdminSearchBarProps) {
  const inputId = useId()
  const hasQuery = value.trim().length > 0
  const noun = totalCount === 1 ? itemLabel.singular : itemLabel.plural

  return (
    <div className={cn('min-w-0 space-y-2', className)}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="group relative flex min-w-0 items-center">
        <Search
          className="pointer-events-none absolute left-4 size-4 shrink-0 text-muted-foreground transition-colors group-focus-within:text-primary"
          aria-hidden="true"
        />
        <Input
          id={inputId}
          type="text"
          role="searchbox"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={label}
          data-testid={`${testId}-input`}
          className={cn(
            'min-h-12 w-full min-w-0 rounded-2xl border-border/80 bg-card pr-14 pl-11 text-sm shadow-2xs transition-all',
            'placeholder:text-muted-foreground/80',
            'hover:border-primary/40 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/25',
          )}
        />
        {value.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange('')}
            aria-label="Clear search"
            data-testid={`${testId}-clear`}
            className="absolute right-1 min-h-12 min-w-12 rounded-xl text-muted-foreground hover:bg-muted/60 hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {hasQuery && (
        <p
          data-testid={`${testId}-summary`}
          className="px-1 text-xs font-medium wrap-anywhere text-muted-foreground tabular-nums"
        >
          Showing {resultCount} of {totalCount} {noun} for &ldquo;{value.trim()}&rdquo;
        </p>
      )}
    </div>
  )
}

export interface AdminSearchEmptyStateProps {
  title: string
  query: string
  onReset: () => void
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
  testId = 'admin-search-empty',
}: AdminSearchEmptyStateProps) {
  return (
    <Card
      data-testid={testId}
      className="flex min-w-0 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-border/80 bg-surface-subtle/75 p-6 text-center shadow-card sm:p-10"
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-card text-primary shadow-2xs">
        <SearchX className="size-7" aria-hidden="true" />
      </div>
      <h2 className="max-w-full font-heading text-xl font-semibold wrap-anywhere text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 max-w-full text-sm wrap-anywhere text-muted-foreground sm:max-w-md">
        No results matched &ldquo;{query.trim()}&rdquo;. Try a different keyword or clear
        the search.
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onReset}
        data-testid={`${testId}-reset`}
        className="mt-5 h-auto min-h-12 max-w-full min-w-12 rounded-full px-6 py-2 font-semibold whitespace-normal"
      >
        Clear search
      </Button>
    </Card>
  )
}
