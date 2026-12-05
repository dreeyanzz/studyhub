'use client'

import { PublicTopBar } from '@/components/nav/public-top-bar'

/**
 * Compatibility wrapper around the unified PublicTopBar for /login, /register, and /choose-role.
 */
export function AuthNav() {
  return <PublicTopBar skipHref="#main-content" />
}
