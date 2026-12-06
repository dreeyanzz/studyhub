'use client'

import { ArrowRight, Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

import {
  NavScrollProgress,
  WorqBrandMark,
  useNavScrollPct,
} from '@/components/nav/nav-scroll-progress'
import { LampPullChainToggle } from '@/components/theme/lamp-pull-chain-toggle'
import { useWorqTheme } from '@/components/theme/worq-theme'

export interface WorqNavLink {
  label: string
  href: string
}

interface WorqFloatingNavProps {
  links: WorqNavLink[]
  secondaryAction?: {
    label: string
    href: string
  }
  primaryAction: {
    label: string
    href: string
  }
  extraDesktopActions?: ReactNode
}

export function WorqFloatingNav({
  links,
  secondaryAction,
  primaryAction,
  extraDesktopActions,
}: WorqFloatingNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isDark } = useWorqTheme()
  const scrollPct = useNavScrollPct()

  return (
    <header className="pointer-events-none sticky top-3 z-50 px-3 pt-3 sm:px-6">
      <nav
        aria-label="Main"
        className={`pointer-events-auto relative mx-auto flex h-15 w-full max-w-7xl items-center justify-between gap-3 overflow-visible rounded-full border px-4 shadow-lg backdrop-blur-md transition-colors duration-300 sm:px-5 ${
          isDark
            ? 'border-white/15 bg-[#121720]/92 text-[#f8f9f3] shadow-black/45'
            : 'border-[#173c2d]/14 bg-[#f8f9f3]/92 text-[#173c2d] shadow-[#173c2d]/10'
        }`}
      >
        <Link
          href="/"
          style={{ minHeight: 48 }}
          className={`inline-flex min-h-12 items-center gap-2.5 font-heading text-lg font-bold tracking-tight focus-visible:rounded-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] ${
            isDark ? '!text-[#f8f9f3]' : '!text-[#173c2d]'
          }`}
        >
          <WorqBrandMark scrollPct={scrollPct} />
          <span>Worq</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={`inline-flex min-h-10 items-center rounded-none px-3.5 text-sm font-medium transition-colors ${
                isDark
                  ? '!text-white/90 hover:bg-white/10 hover:!text-white'
                  : '!text-[#173c2d]/90 hover:bg-[#e5eddc] hover:!text-[#173c2d]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {extraDesktopActions}
          {secondaryAction && (
            <Link
              href={secondaryAction.href}
              className={`inline-flex min-h-10 items-center rounded-full border px-4 font-heading text-sm font-semibold transition-colors ${
                isDark
                  ? 'border-white/20 bg-white/8 !text-white hover:bg-white/16'
                  : 'border-[#173c2d]/18 bg-white/80 !text-[#173c2d] hover:bg-[#e5eddc]'
              }`}
            >
              {secondaryAction.label}
            </Link>
          )}
          <Link
            href={primaryAction.href}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4.5 font-heading text-sm font-semibold shadow-sm transition-colors ${
              isDark
                ? 'bg-[#e7cb83] !text-[#173c2d] hover:bg-[#f0d797]'
                : 'bg-[#215c3f] !text-[#f8f9f3] hover:bg-[#173c2d]'
            }`}
          >
            {primaryAction.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <Link
            href={primaryAction.href}
            style={{ minHeight: 48 }}
            className={`inline-flex min-h-12 items-center rounded-full px-3.5 font-heading text-xs font-semibold ${
              isDark ? 'bg-[#e7cb83] !text-[#173c2d]' : 'bg-[#215c3f] !text-[#f8f9f3]'
            }`}
          >
            {primaryAction.label}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Menu"
            style={{ minHeight: 48, minWidth: 48 }}
            className={`inline-flex size-12 cursor-pointer items-center justify-center rounded-full border ${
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
            {links.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-11 items-center rounded-none px-3 text-sm font-medium ${
                  isDark
                    ? '!text-[#f8f9f3] hover:bg-white/8'
                    : '!text-[#173c2d] hover:bg-[#f8f9f3]'
                }`}
              >
                {item.label}
              </Link>
            ))}
            {secondaryAction && (
              <Link
                href={secondaryAction.href}
                onClick={() => setMobileOpen(false)}
                className={`mt-2 flex min-h-11 items-center justify-center rounded-none border text-sm font-semibold ${
                  isDark
                    ? 'border-white/20 !text-white'
                    : 'border-[#173c2d]/18 !text-[#173c2d]'
                }`}
              >
                {secondaryAction.label}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
