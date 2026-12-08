'use client'

import Link from 'next/link'
import { AlertTriangle, RotateCcw } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'

/**
 * Shared error boundary for the Host Portal (`app/(dashboard)/host/`).
 * Gives Hosts a clear recovery action without exposing raw error details.
 */
export default function HostError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="w-full pt-[calc(var(--wq-nav-h,72px)+32px)] pb-12">
      <section className="wrap" aria-labelledby="host-error-heading">
        <Alert
          variant="destructive"
          className="mx-auto max-w-xl rounded-[18px] border border-[#ad2929]/35 bg-[#fdf3f2] p-6 text-[#7a1a12] shadow-none"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div className="space-y-3">
              <h1
                id="host-error-heading"
                className="font-heading text-[22px] leading-snug font-semibold tracking-[-0.02em] text-[#7a1a12]"
              >
                Something went wrong loading this Host page
              </h1>
              <AlertDescription className="text-[15px] leading-relaxed text-[#7a1a12]">
                Your Spaces and active holds are safe. Try reloading this view or return
                to your Dashboard or Spaces.
              </AlertDescription>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={reset}
                  className="wq-hs-btn wq-hs-btn--primary"
                >
                  <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
                  <span>Try again</span>
                </button>
                <Link href="/host" className="wq-hs-btn wq-hs-btn--outline">
                  Dashboard
                </Link>
                <Link href="/host/spaces" className="wq-hs-btn wq-hs-btn--outline">
                  Back to Spaces
                </Link>
              </div>
            </div>
          </div>
        </Alert>
      </section>
    </div>
  )
}
