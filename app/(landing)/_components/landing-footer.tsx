import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

export function LandingFooter() {
  return (
    <footer
      className="bg-[#102b20] text-[#f8f9f3]"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-white/12 pb-14 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <h2
              id="close-h"
              className="font-heading text-3xl leading-tight font-bold tracking-tight text-white sm:text-4xl"
            >
              Find an open seat before you leave
            </h2>
            <p className="text-base text-white/75">
              Browse every Space without an account.
            </p>
          </div>
          <Link
            prefetch={false}
            href="/spaces"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e7cb83] px-6 py-3 font-heading text-sm font-bold text-[#173c2d] shadow-md transition-colors hover:bg-[#f0d797] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83]"
          >
            Find a seat
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-10 py-12 sm:grid-cols-4 lg:grid-cols-12">
          <div className="col-span-2 space-y-3 lg:col-span-4">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 font-heading text-xl font-bold text-white"
            >
              <WorqMark className="size-7 shrink-0" />
              <span>Worq</span>
            </a>
            <p className="max-w-xs text-sm leading-relaxed text-white/70">
              Study and co-working seats, held ahead.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-white/60 uppercase">
              Find
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  prefetch={false}
                  href="/spaces"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Find a Space
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href="/spaces?tags=noise_silent"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Silent study
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href="/spaces?hours=open_now"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Open now
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-white/60 uppercase">
              How it works
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="#how-it-works"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Holding a unit
                </a>
              </li>
              <li>
                <a
                  href="#filters"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Filters
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-white/60 uppercase">
              Hosts
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  prefetch={false}
                  href="/for-hosts"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  For Hosts
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href="/register?role=host"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Become a Host
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-mono text-xs font-semibold tracking-wider text-white/60 uppercase">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  prefetch={false}
                  href="/login"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  prefetch={false}
                  href="/register"
                  className="text-white/85 transition-colors hover:text-[#e7cb83]"
                >
                  Create an account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-8 text-xs text-white/65">
          <span>&copy; 2026 Worq</span>
          <Link prefetch={false} href="/privacy" className="hover:text-white">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  )
}
