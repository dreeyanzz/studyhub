import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PROGRESSIVE_STAGES, useProgressiveActionLabel } from './use-progressive-action'

function Harness({ pending, stages }: { pending: boolean; stages: readonly string[] }) {
  const label = useProgressiveActionLabel(pending, stages)
  return createElement('span', null, label)
}

describe('useProgressiveActionLabel & PROGRESSIVE_STAGES (O1)', () => {
  it('exposes multi-stage copy presets for Auth, Seeker, Host, and Admin portals', () => {
    expect(PROGRESSIVE_STAGES.authSignIn.length).toBeGreaterThanOrEqual(3)
    expect(PROGRESSIVE_STAGES.seekerHold.length).toBeGreaterThanOrEqual(2)
    expect(PROGRESSIVE_STAGES.seekerConfirm.length).toBeGreaterThanOrEqual(3)
    expect(PROGRESSIVE_STAGES.hostCreateSpace.length).toBeGreaterThanOrEqual(4)
    expect(PROGRESSIVE_STAGES.adminDecision.length).toBeGreaterThanOrEqual(3)
  })

  it('renders empty string when idle and first stage immediately when pending', () => {
    const idleHtml = renderToStaticMarkup(
      createElement(Harness, { pending: false, stages: PROGRESSIVE_STAGES.authSignIn }),
    )
    expect(idleHtml).toBe('<span></span>')

    const activeHtml = renderToStaticMarkup(
      createElement(Harness, { pending: true, stages: PROGRESSIVE_STAGES.authSignIn }),
    )
    expect(activeHtml).toContain(PROGRESSIVE_STAGES.authSignIn[0])
  })
})
