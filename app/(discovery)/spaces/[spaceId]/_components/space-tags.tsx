import { cn } from '@/lib/utils'

export interface CuratedTagData {
  id: string
  label: string
  category?: string
}

export interface SpaceTagsProps {
  curatedTags: CuratedTagData[]
  customTags: string[]
  className?: string
}

const CATEGORY_NAMES: Record<string, string> = {
  wifi: 'Wi-Fi',
  power: 'Power',
  noise: 'Noise',
  ac: 'Air',
}

/** "Wi-Fi: Fast (50+ Mbps)" reads as the row "Wi-Fi" with the value "Fast (50+ Mbps)". */
function splitLabel(tag: CuratedTagData): { name: string; value: string } {
  const at = tag.label.indexOf(': ')
  if (at > 0) {
    return { name: tag.label.slice(0, at), value: tag.label.slice(at + 2) }
  }
  return {
    name: (tag.category && CATEGORY_NAMES[tag.category]) || 'Amenity',
    value: tag.label,
  }
}

/**
 * Curated amenity tags and the Host's own tags (STORY-11 design §3 Screen 1, TSK-11.6, D-006).
 * Curated tags read as a spec sheet (`.rows--spec`: the amenity left, what it is right), because
 * an Administrator checked them; the Host's own tags stay visibly apart under their own label, as
 * plain text with no link or filter (D-006).
 */
export function SpaceTags({ curatedTags, customTags, className }: SpaceTagsProps) {
  const hasCurated = curatedTags.length > 0
  const hasCustom = customTags.length > 0

  if (!hasCurated && !hasCustom) {
    return null
  }

  return (
    <div
      aria-label="Amenities and Tags"
      role="group"
      data-testid="space-tags"
      className={cn('sp-tags', className)}
    >
      {hasCurated && (
        <div data-testid="curated-tags" className="sp-tags__block">
          <h3 className="sp-tags__head">Wi-Fi, power and noise specs</h3>
          <ul className="rows rows--spec" aria-label="Curated amenity tags">
            {curatedTags.map((tag) => {
              const { name, value } = splitLabel(tag)
              return (
                <li key={tag.id}>
                  <span className="rows__name">{name}</span>
                  <span className="rows__value">{value}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {hasCustom && (
        <div data-testid="custom-tags" className="sp-tags__block">
          <h3 className="sp-tags__head">Features the Host tagged</h3>
          <ul className="sp-tags__custom" aria-label="Host custom tags">
            {customTags.map((tag) => (
              <li key={tag} className="sp-tags__chip">
                <span aria-hidden="true">#</span>
                {tag}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
