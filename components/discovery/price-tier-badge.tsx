import { cn } from '@/lib/utils'
import type { PriceTier } from '@/lib/validation/search'

export const PRICE_TIER_LABELS: Record<PriceTier, string> = {
  free: 'Free',
  budget: 'Budget',
  standard: 'Standard',
  premium: 'Premium',
}

export const PRICE_TIER_SYMBOLS: Record<PriceTier, string> = {
  free: 'Free',
  budget: '₱',
  standard: '₱₱',
  premium: '₱₱₱',
}

interface PriceTierBadgeProps {
  tier: PriceTier
  className?: string
  /** If true, appends currency symbol indicator (e.g. "Budget (₱)") */
  showSymbol?: boolean
}

/**
 * PriceTierBadge displays the curated price tier of a Space (STORY-08, D-027).
 * Uses Worq's Botanical Emerald, Coastal Slate, Lamp Brass, and Deep Pine tokens
 * (zero violet/purple; every pair meets WCAG 2.1 AA 4.5:1 on light ground, D-031).
 */
export function PriceTierBadge({
  tier,
  className,
  showSymbol = false,
}: PriceTierBadgeProps) {
  const label = PRICE_TIER_LABELS[tier] ?? tier
  const symbol = PRICE_TIER_SYMBOLS[tier]
  const displayText = showSymbol && tier !== 'free' ? `${label} (${symbol})` : label

  const colorStyles: Record<PriceTier, string> = {
    free: 'border-[#4f8a5f]/55 bg-[#e3efd6] text-[#173c2d]',
    budget: 'border-[#4c7499]/55 bg-[#e1edf5] text-[#173a52]',
    standard: 'border-[#b79248]/60 bg-[#faf3de] text-[#523c10]',
    premium: 'border-[#173c2d] bg-[#173c2d] text-[#f8f9f3]',
  }

  return (
    <span
      data-testid={`price-tier-badge-${tier}`}
      data-tier={tier}
      className={cn(
        'wq-tier-badge inline-flex items-center rounded-[8px] border px-2.5 py-0.5 text-[13px] leading-tight font-medium tracking-tight whitespace-nowrap',
        colorStyles[tier],
        className,
      )}
    >
      {displayText}
    </span>
  )
}
