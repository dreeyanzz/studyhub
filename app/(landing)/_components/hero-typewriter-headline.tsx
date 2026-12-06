'use client'

import { useEffect, useState } from 'react'

const PREFIX = 'Study seats for students '
const ACCENT = 'and remote workers'
const FULL_TEXT = `${PREFIX}${ACCENT}`
const DURATION_MS = 900

export function HeroTypewriterHeadline() {
  const [count, setCount] = useState<number>(FULL_TEXT.length)

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced) return

    let frameId = 0
    let startTime = 0
    let lastCount = -1

    const tick = (now: number) => {
      if (startTime === 0) startTime = now
      const progress = Math.min(1, (now - startTime) / DURATION_MS)
      const nextCount = Math.floor(progress * FULL_TEXT.length)

      if (nextCount !== lastCount) {
        lastCount = nextCount
        setCount(nextCount)
      }

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick)
      }
    }

    frameId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frameId)
  }, [])

  const typedPrefix = FULL_TEXT.slice(0, Math.min(count, PREFIX.length))
  const typedAccent = count > PREFIX.length ? FULL_TEXT.slice(PREFIX.length, count) : ''

  return (
    <h1
      id="hero-h"
      aria-label={FULL_TEXT}
      style={{ fontFamily: 'var(--font-libre-franklin), system-ui, sans-serif' }}
      className="relative font-heading text-4xl leading-[1.05] font-extrabold tracking-[-0.035em] text-balance text-[var(--l-hero-ink,#173c2d)] sm:text-5xl lg:text-[3.25rem]"
    >
      <span className="sr-only">{FULL_TEXT}</span>
      <span aria-hidden="true" className="invisible block select-none">
        {PREFIX}
        <span>{ACCENT}</span>
      </span>
      <span aria-hidden="true" className="absolute inset-0 block">
        {typedPrefix}
        {typedAccent && (
          <span className="text-[var(--l-hero-accent,#215c3f)]">{typedAccent}</span>
        )}
        <span className="ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.06em] rounded-none bg-[var(--l-hero-accent,#215c3f)] motion-safe:animate-pulse" />
      </span>
    </h1>
  )
}
