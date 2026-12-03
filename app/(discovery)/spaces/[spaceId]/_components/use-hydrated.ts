'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * False on the server and during hydration, true afterwards. Motion entrances start hidden only
 * once this is true, so the server HTML (and a visit without JavaScript) always shows the content
 * and hydration never sees an opacity it did not render (STORY-17).
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
