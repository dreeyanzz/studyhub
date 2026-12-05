import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SpaceAvatar } from './space-avatar'

describe('SpaceAvatar', () => {
  it('renders the uploaded square profile picture when avatarUrl is provided', () => {
    const html = renderToStaticMarkup(
      <SpaceAvatar
        spaceId="11111111-1111-4111-8111-111111111111"
        spaceName="Workplace Cafe - Banawa"
        avatarUrl="https://example.test/storage/v1/object/public/space-avatars/11111111/logo.png"
        size="lg"
      />,
    )

    expect(html).toContain('<img')
    expect(html).toContain('logo.png')
    expect(html).not.toContain('>WC<')
  })

  it('falls back to a 2-letter monogram when avatarUrl is null or omitted', () => {
    const html = renderToStaticMarkup(
      <SpaceAvatar
        spaceId="11111111-1111-4111-8111-111111111111"
        spaceName="Workplace Cafe - Banawa"
        avatarUrl={null}
        size="md"
      />,
    )

    expect(html).not.toContain('<img')
    expect(html).toContain('>WC<')
    expect(html).toContain('size-11')
  })

  it('supports sm size and inverse tone for dark headers', () => {
    const html = renderToStaticMarkup(
      <SpaceAvatar
        spaceId="22222222-2222-4222-8222-222222222222"
        spaceName="Productive Spaces - Banilad"
        size="sm"
        tone="inverse"
      />,
    )

    expect(html).toContain('>PS<')
    expect(html).toContain('size-9')
    expect(html).toContain('border-white/30')
  })
})
