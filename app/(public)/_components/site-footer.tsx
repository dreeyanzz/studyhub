import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

import { FooterHowItWorksLink } from './footer-how-it-works-link'

/**
 * Deep-pine studio footer matching LandingFooter (STORY-02, STORY-17).
 * Honest about sandbox payments (D-005) and preserves Find a Space discovery entry (FR-1.1).
 */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto bg-[#102b20] text-[#f8f9f3]">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 pb-10 wrap-anywhere md:grid-cols-[minmax(0,1.5fr)_minmax(0,3fr)]">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex min-h-12 items-center gap-2.5 font-heading text-2xl font-bold tracking-tight text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83]"
            >
              <WorqMark className="size-8" />
              <span>Worq</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-white/70">
              Find a study seat near you and hold it before you go.
            </p>
          </div>

          {/* The link columns stay one Footer landmark (STORY-02, STORY-21 privacy link). */}
          <nav aria-label="Footer" className="grid gap-10 sm:grid-cols-3">
            {/* Explore */}
            <div className="space-y-2.5">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#e7cb83] uppercase">
                Explore
              </p>
              <ul className="space-y-0.5 text-sm">
                <li>
                  <Link
                    href="/spaces"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    Find a Space
                  </Link>
                </li>
                <FooterHowItWorksLink className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none" />
                <li>
                  <Link
                    href="/for-hosts"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    For Hosts
                  </Link>
                </li>
              </ul>
            </div>

            {/* Account */}
            <div className="space-y-2.5">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#e7cb83] uppercase">
                Account
              </p>
              <ul className="space-y-0.5 text-sm">
                <li>
                  <Link
                    href="/login"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    Log in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    Sign up
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register?role=host"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    Become a Host
                  </Link>
                </li>
              </ul>
            </div>

            {/* Trust & Legal */}
            <div className="space-y-2.5">
              <p className="font-mono text-xs font-semibold tracking-wider text-[#e7cb83] uppercase">
                Trust
              </p>
              <ul className="space-y-0.5 text-sm">
                <li>
                  <Link
                    href="/privacy"
                    className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-medium text-white/80 transition-colors hover:text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                  >
                    Privacy policy
                  </Link>
                </li>
              </ul>
              <p className="text-xs leading-relaxed text-white/65">
                Every Space is verified before it goes live.
              </p>
            </div>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-4 border-t border-white/12 pt-6 text-xs text-white/60">
          <p>&copy; 2026 Worq · Study &amp; Co-Working Discovery</p>
        </div>
      </div>
    </footer>
  )
}
