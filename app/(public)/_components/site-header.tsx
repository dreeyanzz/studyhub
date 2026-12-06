'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import {
  NavScrollProgress,
  WorqBrandMark,
  useNavScrollPct,
} from '@/components/nav/nav-scroll-progress'
import { LampPullChainToggle } from '@/components/theme/lamp-pull-chain-toggle'
import { useWorqTheme } from '@/components/theme/worq-theme'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { SiteHeaderNav } from './site-header-nav'

const headerFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid'

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isDark } = useWorqTheme()
  const scrollPct = useNavScrollPct()

  return (
    <header className="pointer-events-none sticky top-3 z-50 px-3 pt-3 sm:px-6">
      <div
        className={`pointer-events-auto relative mx-auto flex h-15 w-full max-w-7xl items-center justify-between gap-2 overflow-visible rounded-full border px-4 shadow-lg backdrop-blur-md transition-colors duration-300 sm:px-5 ${
          isDark
            ? 'border-white/15 bg-[#121720]/92 text-[#f8f9f3] shadow-black/45'
            : 'border-[#173c2d]/14 bg-[#f8f9f3]/92 text-[#173c2d] shadow-[#173c2d]/10'
        }`}
      >
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            headerFocus,
            `h-auto min-h-11 gap-2 rounded-none px-2 py-1 font-heading text-lg font-bold tracking-tight whitespace-normal hover:bg-transparent sm:gap-2.5 sm:text-xl ${
              isDark
                ? 'text-[#f8f9f3] hover:text-[#e7cb83]'
                : 'text-[#173c2d] hover:text-[#215c3f]'
            }`,
          )}
        >
          <WorqBrandMark scrollPct={scrollPct} />
          Worq
        </Link>

        <div className="hidden lg:flex">
          <SiteHeaderNav />
        </div>

        <div className="flex items-center gap-1.5 lg:hidden">
          <Link
            href="/spaces"
            className={`inline-flex min-h-10 items-center rounded-full px-3.5 font-heading text-xs font-semibold ${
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
            className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-full border ${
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
      </div>

      {mobileOpen && (
        <div
          className={`pointer-events-auto mx-auto mt-2 w-full max-w-7xl rounded-none border p-4 shadow-xl lg:hidden ${
            isDark
              ? 'border-white/14 bg-[#151b23] text-[#f8f9f3] shadow-black/45'
              : 'border-[#173c2d]/14 bg-white text-[#173c2d] shadow-[#173c2d]/15'
          }`}
        >
          <SiteHeaderNav />
        </div>
      )}
    </header>
  )
}
