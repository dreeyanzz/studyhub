'use client'

import { useEffect } from 'react'

/**
 * Marks a page's <main id="top" data-kit-wait> as hydrated, so DiscoveryKit starts the kit only
 * after React owns the page's markup. A page that streams behind a loading.tsx would otherwise
 * have the kit's classes and inline styles added to its server HTML before hydration, which React
 * reports as a mismatch and then throws away (STORY-17).
 */
export function KitReady() {
  useEffect(() => {
    document.querySelector('main#top')?.setAttribute('data-hydrated', '')
  }, [])
  return null
}
