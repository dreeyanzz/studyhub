'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef, type ReactNode } from 'react'

import { useLandingTheme } from './landing-theme'

export function LampScrollStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const { isDark } = useLandingTheme()

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'start 0.35'],
  })

  const y = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? [0, 0] : [28, 0])
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [1, 1] : [0.985, 1],
  )
  const beamOpacity = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    shouldReduceMotion ? [0.85, 0.85, 0.85] : [0.15, 0.75, 1],
  )

  return (
    <div ref={ref} className="relative">
      {/* Conical lamp beam spilling down from the Hero Study Lamp into #spaces */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: beamOpacity }}
        className={`pointer-events-none absolute -top-16 right-0 left-0 h-56 ${
          isDark
            ? 'bg-[radial-gradient(ellipse_55%_80%_at_68%_0%,rgba(231,203,131,0.22),rgba(33,92,63,0.12)_50%,transparent_78%)]'
            : 'bg-[radial-gradient(ellipse_55%_80%_at_68%_0%,rgba(231,203,131,0.28),rgba(33,92,63,0.08)_50%,transparent_78%)]'
        }`}
      />

      <motion.div style={{ y, scale }}>{children}</motion.div>
    </div>
  )
}
