import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import {
  SpacePhotoBackdrop,
  SpacePhotoControls,
  SpacePhotosProvider,
  type SpacePhoto,
} from './space-photo-gallery'

const spaceId = '50000000-0000-4000-8000-000000000002'
const spaceName = 'Kapihan Study Hall'

const photos: SpacePhoto[] = ['cover.jpg', 'interior.jpg', 'quiet-zone.jpg'].map(
  (name) => ({
    name,
    url: `https://example.supabase.co/storage/v1/object/public/space-photos/${name}`,
  }),
)

function render(list: SpacePhoto[]) {
  return renderToStaticMarkup(
    <SpacePhotosProvider
      spaceId={spaceId}
      spaceName={spaceName}
      tagIds={['noise_silent']}
      photos={list}
    >
      <SpacePhotoBackdrop />
      <SpacePhotoControls />
    </SpacePhotosProvider>,
  )
}

describe('Space photos behind the first screen (STORY-11 TSK-11.4, STORY-17)', () => {
  it("shows the Space's own artwork and no controls or viewer while it has no photos", () => {
    const html = render([])

    expect(html).toContain('sp-backdrop--ambient')
    expect(html).toContain('class="space-art"')
    expect(html).toContain('data-variant="backdrop"')
    // the silent tag picks the dot grid
    expect(html).toContain('data-pattern="dots"')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('<dialog')
    expect(html).not.toContain('See all')
  })

  it('stacks every photo behind the section, decorative, with the first one showing', () => {
    const html = render(photos)

    expect(html.match(/class="sp-backdrop__slide"/g)).toHaveLength(3)
    expect(html.match(/<img[^>]*alt=""/g)?.length).toBe(3)
    expect(html).toContain('class="sp-backdrop" aria-hidden="true"')
    expect(html).not.toContain('space-art')
  })

  it('offers the viewer and one dot per photo, the first pressed', () => {
    const html = render(photos)

    expect(html).toContain('See all 3 photos')
    expect(html).toContain(`aria-label="Photo behind this section of ${spaceName}"`)
    expect(html).toContain('aria-label="Show photo 1 of 3" aria-pressed="true"')
    expect(html).toContain('aria-label="Show photo 2 of 3" aria-pressed="false"')
    expect(html).toContain('aria-label="Show photo 3 of 3" aria-pressed="false"')
    expect(html).toContain(
      `<dialog class="sp-viewer" aria-label="Photos of ${spaceName}"`,
    )
  })

  it('names a single photo and draws no dots for it', () => {
    const html = render(photos.slice(0, 1))

    expect(html).toContain('See the photo')
    expect(html).not.toContain('Show photo 1 of 1')
  })
})
