'use client'

import { useEffect, useLayoutEffect } from 'react'

import { writeCachedViewer, type ResolvedViewer } from './top-bar-viewer-cache'

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

/**
 * Hands the portal header's already-checked identity to PublicTopBar via the external
 * viewer store (STORY-17).
 *
 * Runs synchronously before paint (`useLayoutEffect` on the client) so hard refreshes on
 * `/seeker*` and transitions from `/host` to `/spaces` immediately display the server-verified
 * profile and notifications (D-095) without flashing the guest bar.
 */
export function PrimeTopBarViewer({ viewer }: { viewer: ResolvedViewer }) {
  useIsomorphicLayoutEffect(() => {
    writeCachedViewer(viewer)
  }, [viewer])

  return null
}
