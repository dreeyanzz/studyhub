'use client'

import { useEffect, useState } from 'react'

import { WorqMark } from '@/components/brand/worq-mark'

export function useNavScrollPct() {
  const [scrollPct, setScrollPct] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      setScrollPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return scrollPct
}

export function WorqBrandMark({
  scrollPct,
  className = 'size-7',
}: {
  scrollPct: number
  className?: string
}) {
  const detached = scrollPct > 0.5

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <WorqMark
        className={`size-full transition-all duration-200 ease-out ${
          detached
            ? 'translate-y-5 scale-50 opacity-0'
            : 'translate-y-0 scale-100 opacity-100'
        }`}
      />
    </span>
  )
}

export function NavScrollProgress({
  isDark,
  scrollPct,
}: {
  isDark: boolean
  scrollPct: number
}) {
  const detached = scrollPct > 0.5

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute right-6 bottom-0 left-6 h-[2.5px] rounded-full ${
        isDark ? 'bg-white/10' : 'bg-[#173c2d]/8'
      }`}
    >
      <div className="h-full w-full overflow-hidden rounded-full">
        <div
          className={`h-full rounded-full transition-[width] duration-75 ${
            isDark ? 'bg-[#e7cb83]' : 'bg-[#215c3f]'
          }`}
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <span
        className={`pointer-events-none absolute top-1/2 flex size-4 items-center justify-center transition-all duration-150 ease-out ${
          detached ? 'opacity-100' : '-translate-y-6 scale-125 opacity-0'
        }`}
        style={{
          left: `${scrollPct}%`,
          transform: detached
            ? `translate(-50%, -50%) rotate(${scrollPct * 7.2}deg)`
            : 'translate(-50%, -150%) scale(1.25) rotate(0deg)',
        }}
      >
        <WorqMark className="size-4 drop-shadow-[0_1px_4px_rgba(231,203,131,0.6)]" />
      </span>
    </div>
  )
}
