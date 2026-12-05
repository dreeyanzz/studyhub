'use client'

import { PublicTopBar } from '@/components/nav/public-top-bar'

/**
 * Compatibility wrapper around the unified PublicTopBar for /for-hosts and /privacy.
 */
export function PublicNav() {
  return <PublicTopBar skipHref="#top" />
}
