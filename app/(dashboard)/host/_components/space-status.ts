import type { Database } from '@/lib/supabase/database.types'

type SpaceStatus = Database['public']['Enums']['space_status']

// Every Verification status is written out, so no meaning depends on the badge
// color alone (design §3.2 and §3.6). The seat map, photos, and tags pages
// share this map from Server Components without importing the client SpaceList.
export const statusBadges: Record<
  SpaceStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' }
> = {
  pending: { label: 'Pending verification', variant: 'secondary' },
  verified: { label: 'Verified', variant: 'default' },
  rejected: { label: 'Rejected', variant: 'destructive' },
  // STORY-20 (D-084).
  taken_down: { label: 'Taken down', variant: 'destructive' },
}
