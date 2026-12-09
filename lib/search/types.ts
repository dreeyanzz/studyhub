/**
 * Shapes of one Smart Search suggestion and its preview, shared by the suggestion
 * builders in `lib/search/` and the panel in `components/search/` (STORY-17).
 */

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
