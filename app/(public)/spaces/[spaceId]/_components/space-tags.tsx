export interface CuratedTagData {
  id: string
  category: string
  label: string
}

export interface SpaceTagsProps {
  curatedTags: CuratedTagData[]
  customTags: string[]
}

/**
 * Curated amenity tags vs Host custom tags strip (STORY-11, D-006).
 * Flush-left on .wrap so every spec line aligns strictly with the hero column.
 */
export function SpaceTags({ curatedTags, customTags }: SpaceTagsProps) {
  if (curatedTags.length === 0 && customTags.length === 0) {
    return null
  }

  return (
    <div className="wq-sp-tags" aria-label="Space amenities and tags">
      {curatedTags.length > 0 ? (
        <p className="wq-sp-tags__line">
          <span className="wq-sp-tags__label">Amenities</span>
          {curatedTags.map((tag) => tag.label).join(' · ')}
        </p>
      ) : null}

      {customTags.length > 0 ? (
        <p className="wq-sp-tags__line">
          <span className="wq-sp-tags__label">Host tags</span>
          {customTags.join(' · ')}
        </p>
      ) : null}
    </div>
  )
}
