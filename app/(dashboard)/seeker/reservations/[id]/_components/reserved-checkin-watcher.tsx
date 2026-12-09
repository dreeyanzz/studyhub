'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'

/**
 * Polls an active Reserved hold every 4.5 seconds so when the Host scans the
 * Seeker's QR code at the front desk, the Seeker's screen automatically updates
 * or redirects to the Checked-In view and live stay timer ([S5]).
 */
export function ReservedCheckInWatcher({ reservationId }: { reservationId: string }) {
  const router = useRouter()
  const redirectedRef = useRef(false)

  useEffect(() => {
    const supabase = createClient()

    function handleStatusTransition() {
      if (redirectedRef.current) return
      redirectedRef.current = true
      const target = `/seeker/reservations/${reservationId}`
      if (typeof window !== 'undefined' && window.location.pathname !== target) {
        router.replace(target)
      }
      router.refresh()
    }

    const poll = window.setInterval(async () => {
      if (redirectedRef.current) return
      const { data } = await supabase
        .from('reservations')
        .select('status')
        .eq('id', reservationId)
        .maybeSingle()
      if (data?.status && data.status !== 'reserved') {
        handleStatusTransition()
      }
    }, 4500)

    return () => {
      window.clearInterval(poll)
    }
  }, [reservationId, router])

  return null
}
