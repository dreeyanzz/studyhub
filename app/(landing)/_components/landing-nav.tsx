import { PublicTopBar } from '@/components/nav/public-top-bar'

/**
 * Compatibility wrapper around the unified PublicTopBar for / (STORY-17).
 * Kept so existing imports (e.g. app/(landing)/page.test.tsx) remain valid.
 */
export function LandingNav() {
  return <PublicTopBar skipHref="#top" />
}
