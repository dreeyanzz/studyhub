'use client'

import { useState } from 'react'
import { X } from 'lucide-react'

import { Alert, AlertTitle } from '@/components/ui/alert'

interface HostNoticeBannerProps {
  notice: string
}

/**
 * Dismissible status banner for Host Space lifecycle notices (created, updated,
 * reverify, resubmitted, deleted) rendered on /host/spaces.
 */
export function HostNoticeBanner({ notice }: HostNoticeBannerProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  function handleDismiss() {
    setDismissed(true)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      if (url.searchParams.has('notice')) {
        url.searchParams.delete('notice')
        const nextUrl = `${url.pathname}${url.search}${url.hash}`
        window.history.replaceState(null, '', nextUrl)
      }
    }
  }

  return (
    <Alert
      role="status"
      className="flex items-center justify-between gap-3 rounded-[14px] border border-[#215c3f]/28 bg-[#e3efd6] px-4 py-3 text-[#173c2d] shadow-none"
    >
      <AlertTitle className="text-[15px] font-semibold text-[#173c2d]">
        {notice}
      </AlertTitle>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss notification"
        className="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#173c2d]/75 transition-colors hover:bg-[#173c2d]/10 hover:text-[#173c2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </Alert>
  )
}
