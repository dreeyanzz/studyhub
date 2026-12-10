import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { SpaceInspectionDialog } from './space-inspection-dialog'
import type { VerificationCardItem } from './verification-card'

// A Base UI Dialog renders into a portal, which server rendering leaves empty. Render
// its parts inline so these tests can read the drawer's content. Base UI's own role,
// aria-modal, focus trap and inert page are checked in the browser by
// e2e/space-verification.spec.ts (#510).
vi.mock('@base-ui/react/dialog', () => {
  type PartProps = { render: ReactElement; children?: ReactNode } & Record<
    string,
    unknown
  >
  const Part = ({ render, ...props }: PartProps) => cloneElement(render, props)
  const Pass = ({ children }: { children?: ReactNode }) => <>{children}</>
  return { Dialog: { Root: Pass, Portal: Pass, Backdrop: Part, Popup: Part } }
})

const sampleSpace: VerificationCardItem = {
  id: 'e0000000-0000-4000-8000-000000000001',
  name: 'Cebu City Study Loft',
  description: 'Quiet sanctuary with power outlets and ergonomic chairs.',
  address: '456 Mango Ave, Cebu City',
  opens_at: '07:00:00',
  closes_at: '23:00:00',
  status: 'pending',
  status_reason: null,
  status_changed_at: '2026-11-01T08:00:00Z',
  created_at: '2026-11-01T08:00:00Z',
  updated_at: '2026-11-01T08:00:00Z',
  host_name: 'Maria Santos',
  photos: [],
  origin: null,
  events: [],
}

describe('SpaceInspectionDialog right slide-over drawer (STORY-15, STORY-17)', () => {
  it('returns empty markup when closed or space is null', () => {
    expect(
      renderToStaticMarkup(
        <SpaceInspectionDialog
          space={sampleSpace}
          isOpen={false}
          onClose={() => {}}
          onApprove={async () => {}}
          onReject={async () => {}}
        />,
      ),
    ).toBe('')

    expect(
      renderToStaticMarkup(
        <SpaceInspectionDialog
          space={null}
          isOpen={true}
          onClose={() => {}}
          onApprove={async () => {}}
          onReject={async () => {}}
        />,
      ),
    ).toBe('')
  })

  it('renders right slide-over drawer with full Space details and Reject/Approve controls', () => {
    const html = renderToStaticMarkup(
      <SpaceInspectionDialog
        space={sampleSpace}
        isOpen={true}
        onClose={() => {}}
        onApprove={async () => {}}
        onReject={async () => {}}
      />,
    )

    expect(html).toContain('data-testid="space-inspection-drawer"')
    expect(html).toMatch(/aria-labelledby="[^"]+"/)
    expect(html).toMatch(/aria-describedby="[^"]+"/)

    // Name, address, host, description, hours, changes
    expect(html).toContain('Cebu City Study Loft')
    expect(html).toContain('456 Mango Ave, Cebu City')
    expect(html).toContain('Maria Santos')
    expect(html).toContain('Quiet sanctuary with power outlets and ergonomic chairs.')
    expect(html).toContain('Daily hours')
    expect(html).toContain('Waiting since')
    expect(html).toContain('No changes recorded yet.')

    // Empty photo state
    expect(html).toContain('No photos uploaded yet')

    // Decision buttons inside drawer
    expect(html).toContain(`data-testid="drawer-reject-${sampleSpace.id}"`)
    expect(html).toContain(`data-testid="drawer-approve-${sampleSpace.id}"`)
    expect(html).toContain('Reject')
    expect(html).toContain('Approve')
  })

  it('renders real uploaded photos with carousel navigation when photos exist', () => {
    const html = renderToStaticMarkup(
      <SpaceInspectionDialog
        space={{
          ...sampleSpace,
          photos: [
            'https://example.test/space-photos/photo-1.webp',
            'https://example.test/space-photos/photo-2.webp',
          ],
        }}
        isOpen={true}
        onClose={() => {}}
        onApprove={async () => {}}
        onReject={async () => {}}
      />,
    )

    expect(html).toContain('https://example.test/space-photos/photo-1.webp')
    expect(html).toContain('Photo 1 of 2')
    expect(html).toContain('aria-label="Previous photo"')
    expect(html).toContain('aria-label="Next photo"')
    expect(html).not.toContain('No photos uploaded yet')
  })

  it('renders an honest unavailable notice when photo lookup fails', () => {
    const html = renderToStaticMarkup(
      <SpaceInspectionDialog
        space={{ ...sampleSpace, photos: null }}
        isOpen={true}
        onClose={() => {}}
        onApprove={async () => {}}
        onReject={async () => {}}
      />,
    )

    expect(html).toContain('Photos could not be loaded')
    expect(html).not.toContain('No photos uploaded yet')
  })

  it('renders Take down, Undo, and Put back controls for non-pending Spaces', () => {
    expect(
      renderToStaticMarkup(
        <SpaceInspectionDialog
          space={{ ...sampleSpace, status: 'verified' }}
          isOpen={true}
          onClose={() => {}}
          onApprove={async () => {}}
          onReject={async () => {}}
        />,
      ),
    ).toContain(`data-testid="drawer-take-down-${sampleSpace.id}"`)

    expect(
      renderToStaticMarkup(
        <SpaceInspectionDialog
          space={{ ...sampleSpace, status: 'rejected' }}
          isOpen={true}
          onClose={() => {}}
          onApprove={async () => {}}
          onReject={async () => {}}
        />,
      ),
    ).toContain(`data-testid="drawer-undo-${sampleSpace.id}"`)

    expect(
      renderToStaticMarkup(
        <SpaceInspectionDialog
          space={{ ...sampleSpace, status: 'taken_down' }}
          isOpen={true}
          onClose={() => {}}
          onApprove={async () => {}}
          onReject={async () => {}}
        />,
      ),
    ).toContain(`data-testid="drawer-put-back-${sampleSpace.id}"`)
  })
})
