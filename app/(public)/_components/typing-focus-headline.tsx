'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

import { cn } from '@/lib/utils'

const PHRASE = 'Lock in your focus.'

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getServerReducedMotionSnapshot() {
  return false
}

/**
 * Centered typewriter sub-headline for the landing hero (STORY-17).
 * Renders the live typed substring centered with a blinking typewriter caret,
 * keeping vertical height locked (`min-h-[1.08em]` + `\u200B` + `sm:whitespace-nowrap`)
 * so surrounding hero copy never jumps vertically.
 */
export function TypingFocusHeadline() {
  const [visibleCount, setVisibleCount] = useState(PHRASE.length)
  const [caretOn, setCaretOn] = useState(true)
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot,
  )

  useEffect(() => {
    if (reducedMotion) return
    const blinkId = setInterval(() => {
      setCaretOn((prev) => !prev)
    }, 530)
    return () => clearInterval(blinkId)
  }, [reducedMotion])

  useEffect(() => {
    if (reducedMotion) return

    let timeoutId: ReturnType<typeof setTimeout>
    let phase: 'holding' | 'deleting' | 'paused' | 'typing' = 'holding'
    let count = PHRASE.length

    const tick = () => {
      if (phase === 'holding') {
        phase = 'deleting'
        timeoutId = setTimeout(tick, 3600)
        return
      }

      if (phase === 'deleting') {
        count = Math.max(0, count - 1)
        setVisibleCount(count)
        if (count === 0) {
          phase = 'paused'
          timeoutId = setTimeout(tick, 550)
        } else {
          timeoutId = setTimeout(tick, 48)
        }
        return
      }

      if (phase === 'paused') {
        phase = 'typing'
        timeoutId = setTimeout(tick, 220)
        return
      }

      count = Math.min(PHRASE.length, count + 1)
      setVisibleCount(count)
      if (count === PHRASE.length) {
        phase = 'holding'
        timeoutId = setTimeout(tick, 3600)
      } else {
        const justTyped = PHRASE[count - 1]
        const delay = justTyped === ' ' ? 140 : 95
        timeoutId = setTimeout(tick, delay)
      }
    }

    timeoutId = setTimeout(tick, 2000)
    return () => clearTimeout(timeoutId)
  }, [reducedMotion])

  const typedText = reducedMotion ? PHRASE : PHRASE.slice(0, visibleCount)

  return (
    <>
      <span className="sr-only">{PHRASE}</span>
      <span
        aria-hidden="true"
        className="inline-block min-h-[1.08em] text-center sm:whitespace-nowrap"
      >
        <span className="aurora-gradient-text">{typedText || '\u200B'}</span>
        {!reducedMotion && (
          <span
            aria-hidden="true"
            className={cn(
              '-mr-[3px] ml-0.5 inline-block h-[0.78em] w-[3px] translate-y-[0.06em] rounded-[1px] bg-primary align-baseline',
              caretOn ? 'opacity-100' : 'opacity-0',
            )}
          />
        )}
      </span>
    </>
  )
}
