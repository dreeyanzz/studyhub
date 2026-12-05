'use client'

import { PublicTopBar } from '@/components/nav/public-top-bar'

/**
 * Compatibility wrapper around the unified PublicTopBar for /spaces and /spaces/[spaceId].
 * Signed-in Seekers automatically receive SeekerTopBar; Hosts and Admins get a portal link.
 */
export function DiscoveryNav() {
  return <PublicTopBar skipHref="#top" />
}
