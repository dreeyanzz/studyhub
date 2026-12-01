import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AdminConsoleLink } from './admin-console-link'

describe('AdminConsoleLink (D-032, #481)', () => {
  it('links back to /admin with a 48 x 48 px target and a label that wraps', () => {
    const html = renderToStaticMarkup(<AdminConsoleLink />)
    expect(html).toContain('href="/admin"')
    expect(html.replace(/<[^>]+>/g, '')).toBe('Admin Console')
    expect(html).toContain('min-h-12')
    expect(html).toContain('min-w-12')
    expect(html).toContain('whitespace-normal')
  })
})
