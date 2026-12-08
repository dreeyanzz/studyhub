'use client'

import { useEffect } from 'react'

import { writeCachedViewer, type ResolvedViewer } from './top-bar-viewer-cache'

/**
 * Hands the portal header's already-checked identity to PublicTopBar (STORY-17).
 *
 * A Host who clicks Discovery map in /host, or a Seeker who clicks Spaces in /seeker,
 * lands on /spaces, whose PublicTopBar resolves the session in the browser. Without
 * this its first frame is the visitor's bar (Spaces / How it works / For Hosts), then
 * it swaps to the portal bar. HostHeader and SeekerHeader render this with the profile
 * they read on the server (D-095), so the bar on /spaces is right from its first frame.
 * PublicTopBar still checks the session again on mount and replaces it if it changed.
 */
export function PrimeTopBarViewer({ viewer }: { viewer: ResolvedViewer }) {
  useEffect(() => {
    writeCachedViewer(viewer)
  }, [viewer])
  return null
}
