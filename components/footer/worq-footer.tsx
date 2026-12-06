import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

export interface WorqFooterColumn {
  heading: string
  links: { label: string; href: string }[]
  note?: string
}

interface WorqFooterProps {
  tagline: string
  columns: WorqFooterColumn[]
  bottomNote?: string
}

export function WorqFooter({
  tagline,
  columns,
  bottomNote = '© 2026 Worq · Study & Co-Working Discovery',
}: WorqFooterProps) {
  return (
    <footer
      className="relative mt-auto bg-[#102b20] text-[#f8f9f3]"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-8 border-b border-white/12 pb-14 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-3">
            <h2
              id="close-h"
              className="font-heading text-3xl leading-tight font-bold tracking-tight !text-white sm:text-4xl"
            >
              Find an open seat before you leave
            </h2>
            <p className="text-base !text-white/75">
              Browse every Space without an account.
            </p>
          </div>
          <Link
            prefetch={false}
            href="/spaces"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e7cb83] px-6 py-3 font-heading text-sm font-bold !text-[#173c2d] shadow-md transition-colors hover:bg-[#f0d797] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83]"
          >
            Find a seat
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="!grid !grid-cols-1 gap-10 py-12 md:!grid-cols-[minmax(0,1.4fr)_minmax(0,3fr)]">
          <div className="space-y-3">
            <Link
              href="/"
              style={{ minHeight: 48 }}
              className="inline-flex min-h-12 items-center gap-2.5 font-heading text-xl font-bold tracking-tight !text-white transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83]"
            >
              <WorqMark className="size-7 shrink-0" />
              <span>Worq</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed !text-white/70">{tagline}</p>
          </div>

          <nav aria-label="Footer" className="!grid !grid-cols-2 gap-8 sm:!grid-cols-3">
            {columns.map((col) => (
              <div key={col.heading} className="space-y-3">
                <p className="font-mono text-xs font-semibold tracking-wider !text-[#e7cb83] uppercase">
                  {col.heading}
                </p>
                <ul className="space-y-2 text-sm">
                  {col.links.map((item) => (
                    <li key={item.href + item.label}>
                      <Link
                        prefetch={false}
                        href={item.href}
                        style={{ minHeight: 48, minWidth: 48 }}
                        className="inline-flex min-h-12 min-w-12 items-center font-medium !text-white/80 transition-colors hover:!text-[#e7cb83] focus-visible:underline focus-visible:outline-none"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                {col.note && (
                  <p className="text-xs leading-relaxed !text-white/65">{col.note}</p>
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-8 text-xs !text-white/60">
          <p>{bottomNote}</p>
          <p>Study &amp; Co-Working Seat Reservations</p>
        </div>
      </div>
    </footer>
  )
}
