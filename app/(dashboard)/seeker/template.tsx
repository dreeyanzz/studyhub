'use client'

import type { ReactNode } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'

import { BENTO_SPRING } from './_components/bento-motion'

/**
 * Route-level page transition for Seeker portal routes (`/seeker`,
 * `/seeker/reservations`, `/seeker/reservations/[id]`).
 * Uses GPU-only properties (`opacity`, `y`) and respects `prefers-reduced-motion`.
 */
export default function SeekerTemplate({ children }: { children: ReactNode }) {
  const shouldReduce = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={shouldReduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={shouldReduce ? { duration: 0 } : BENTO_SPRING}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}
