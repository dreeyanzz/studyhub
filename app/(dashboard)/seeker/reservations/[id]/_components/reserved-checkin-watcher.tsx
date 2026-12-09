'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

import { createClient } from '@/lib/supabase/client'

/**
 * Watches an active Reserved hold via Supabase Realtime (with a gentle fallback poll)
 * so the moment the Host scans the Seeker's QR code at the front desk, the Seeker's
 * page automatically updates/redirects to the Checked-In view & live stay timer ([S5]).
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

    const channel = supabase
      .channel(`seeker-reservation-${reservationId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'reservations',
          filter: `id=eq.${reservationId}`,
        },
        (payload) => {
          const nextStatus = (payload.new as { status?: string } | null)?.status
          if (nextStatus && nextStatus !== 'reserved') {
            handleStatusTransition()
          }
        },
      )
      .subscribe()

    // Gentle fallback poll in case Realtime websocket drops on mobile networks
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
      void supabase.removeChannel(channel)
    }
  }, [reservationId, router])

  return null
}
