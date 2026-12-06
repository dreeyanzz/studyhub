'use client'

import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import {
  NavScrollProgress,
  WorqBrandMark,
  useNavScrollPct,
} from '@/components/nav/nav-scroll-progress'
import { LampPullChainToggle } from '@/components/theme/lamp-pull-chain-toggle'

import { useLandingTheme } from './landing-theme'

export function LandingNav() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isDark } = useLandingTheme()
  const scrollPct = useNavScrollPct()

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 px-3 sm:px-6">
      <a
        href="#top"
        className="pointer-events-auto sr-only min-h-12 min-w-12 items-center focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:inline-flex focus:rounded-none focus:bg-[#173c2d] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[#f8f9f3]"
      >
        Skip to content
      </a>

      <nav
        aria-label="Main"
        className={`pointer-events-auto relative mx-auto flex h-15 w-full max-w-7xl items-center justify-between gap-3 overflow-visible rounded-full border px-4 shadow-lg backdrop-blur-md transition-colors duration-300 sm:px-5 ${
          isDark
            ? 'border-white/15 bg-[#121720]/92 text-[#f8f9f3] shadow-black/45'
            : 'border-[#173c2d]/14 bg-[#f8f9f3]/90 text-[#173c2d] shadow-[#173c2d]/10'
        }`}
      >
        <a
          href="#top"
          className="inline-flex min-h-12 items-center gap-2.5 font-heading text-lg font-bold tracking-tight focus-visible:rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
        >
          <WorqBrandMark scrollPct={scrollPct} />
          <span>Worq</span>
        </a>

        <div className="hidden items-center gap-1 lg:flex">
          <div className="group relative">
            <Link
              href="/spaces"
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-none px-3.5 text-sm font-medium transition-colors ${
                isDark
                  ? 'text-white/85 hover:bg-white/10 hover:text-white'
                  : 'text-[#173c2d]/85 hover:bg-[#e5eddc] hover:text-[#173c2d]'
              } rounded-full`}
            >
              <span>Find</span>
              <ChevronDown
                className="size-3.5 transition-transform duration-200 group-hover:rotate-180"
                aria-hidden="true"
              />
            </Link>

            <div className="pointer-events-none invisible absolute top-full left-0 z-50 w-[460px] pt-3 opacity-0 transition-all duration-150 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100">
              <div
                className={`grid grid-cols-2 gap-4 rounded-none border p-5 shadow-xl ${
                  isDark
                    ? 'border-white/14 bg-[#151b23] text-[#f8f9f3] shadow-black/45'
                    : 'border-[#173c2d]/12 bg-white text-[#173c2d] shadow-[#173c2d]/12'
                }`}
              >
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--l-muted,#536356)] uppercase">
                    By the room
                  </p>
                  <div className="flex flex-col gap-1">
                    <Link
                      href="/spaces?tags=noise_silent"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Silent study</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        No talking or calls
                      </span>
                    </Link>
                    <Link
                      href="/spaces?tags=wifi_fast"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Fast Wi-Fi</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        50+ Mbps for video calls
                      </span>
                    </Link>
                    <Link
                      href="/spaces?tags=outlets_all"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Outlets at every seat</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        Power at each desk
                      </span>
                    </Link>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-[var(--l-muted,#536356)] uppercase">
                    By the clock
                  </p>
                  <div className="flex flex-col gap-1">
                    <Link
                      href="/spaces?hours=open_now"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Open now</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        Spaces you can walk into
                      </span>
                    </Link>
                    <Link
                      href="/spaces?hours=open_late"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Open late</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        For the evening shift
                      </span>
                    </Link>
                    <Link
                      href="/spaces?hours=open_24h"
                      className={`rounded-none px-3 py-2 text-sm transition-colors ${
                        isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
                      }`}
                    >
                      <span className="block font-medium">Open 24 hours</span>
                      <span className="block text-xs text-[var(--l-muted,#536356)]">
                        Any hour of the night
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <a
            href="#spaces"
            className={`inline-flex min-h-10 items-center rounded-none px-3.5 text-sm font-medium transition-colors ${
              isDark
                ? 'text-white/85 hover:bg-white/10 hover:text-white'
                : 'text-[#173c2d]/85 hover:bg-[#e5eddc] hover:text-[#173c2d]'
            }`}
          >
            Spaces
          </a>
          <a
            href="#how-it-works"
            className={`inline-flex min-h-10 items-center rounded-none px-3.5 text-sm font-medium transition-colors ${
              isDark
                ? 'text-white/85 hover:bg-white/10 hover:text-white'
                : 'text-[#173c2d]/85 hover:bg-[#e5eddc] hover:text-[#173c2d]'
            }`}
          >
            How it works
          </a>
          <Link
            href="/for-hosts"
            className={`inline-flex min-h-10 items-center rounded-none px-3.5 text-sm font-medium transition-colors ${
              isDark
                ? 'text-white/85 hover:bg-white/10 hover:text-white'
                : 'text-[#173c2d]/85 hover:bg-[#e5eddc] hover:text-[#173c2d]'
            }`}
          >
            Hosts
          </Link>
          <a
            href="#faq"
            className={`inline-flex min-h-10 items-center rounded-none px-3.5 text-sm font-medium transition-colors ${
              isDark
                ? 'text-white/85 hover:bg-white/10 hover:text-white'
                : 'text-[#173c2d]/85 hover:bg-[#e5eddc] hover:text-[#173c2d]'
            }`}
          >
            FAQ
          </a>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/login"
            className={`inline-flex min-h-10 items-center rounded-full border px-4 font-heading text-sm font-semibold transition-colors ${
              isDark
                ? 'border-white/20 bg-white/8 text-white hover:bg-white/16'
                : 'border-[#173c2d]/18 bg-white/80 text-[#173c2d] hover:bg-[#e5eddc]'
            }`}
          >
            Sign in
          </Link>
          <Link
            href="/spaces"
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4.5 font-heading text-sm font-semibold shadow-sm transition-colors ${
              isDark
                ? 'bg-[#e7cb83] text-[#173c2d] hover:bg-[#f0d797]'
                : 'bg-[#215c3f] text-[#f8f9f3] hover:bg-[#173c2d]'
            }`}
          >
            Find a seat
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <Link
            href="/spaces"
            className={`inline-flex min-h-12 items-center rounded-full px-3.5 font-heading text-xs font-semibold ${
              isDark ? 'bg-[#e7cb83] text-[#173c2d]' : 'bg-[#215c3f] text-[#f8f9f3]'
            }`}
          >
            Find a seat
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Menu"
            className={`inline-flex size-12 items-center justify-center rounded-full border ${
              isDark
                ? 'border-white/15 bg-white/10 text-white'
                : 'border-[#173c2d]/15 bg-white text-[#173c2d]'
            }`}
          >
            {mobileOpen ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Menu className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <NavScrollProgress isDark={isDark} scrollPct={scrollPct} />

        <LampPullChainToggle />
      </nav>

      {mobileOpen && (
        <div
          className={`pointer-events-auto mx-auto mt-2 w-full max-w-7xl rounded-none border p-4 shadow-xl lg:hidden ${
            isDark
              ? 'border-white/14 bg-[#151b23] text-[#f8f9f3] shadow-black/45'
              : 'border-[#173c2d]/14 bg-white text-[#173c2d] shadow-[#173c2d]/15'
          }`}
        >
          <div className="flex flex-col gap-1">
            <Link
              href="/spaces"
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-11 items-center rounded-none px-3 text-sm font-medium ${
                isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
              }`}
            >
              Find a Space
            </Link>
            <a
              href="#how-it-works"
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-11 items-center rounded-none px-3 text-sm font-medium ${
                isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
              }`}
            >
              How it works
            </a>
            <Link
              href="/for-hosts"
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-11 items-center rounded-none px-3 text-sm font-medium ${
                isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
              }`}
            >
              Hosts
            </Link>
            <a
              href="#faq"
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-11 items-center rounded-none px-3 text-sm font-medium ${
                isDark ? 'hover:bg-white/8' : 'hover:bg-[#f8f9f3]'
              }`}
            >
              FAQ
            </a>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className={`mt-2 flex min-h-11 items-center justify-center rounded-none border text-sm font-semibold ${
                isDark
                  ? 'border-white/20 text-white'
                  : 'border-[#173c2d]/18 text-[#173c2d]'
              }`}
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
