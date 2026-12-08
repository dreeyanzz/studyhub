'use client'

import type { ReactNode } from 'react'
import { MotionConfig, motion, useReducedMotion, type Variants } from 'framer-motion'

export const ADMIN_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 28,
  mass: 0.9,
}

export const ADMIN_INDICATOR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02,
    },
  },
}

const tileVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: ADMIN_SPRING,
  },
}

const reducedTileVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0 },
}

/**
 * Orchestrated Framer Motion container for the Administrator portal (STORY-17).
 * Single GPU-accelerated staggered entrance on mount, respecting prefers-reduced-motion.
 */
export function AdminMotionStack({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const shouldReduce = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        variants={shouldReduce ? undefined : containerVariants}
        initial={shouldReduce ? false : 'hidden'}
        animate="visible"
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}

/**
 * Individual section or KPI tile participating in the mount stagger sequence.
 */
export function AdminMotionTile({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const shouldReduce = useReducedMotion()

  return (
    <motion.div
      variants={shouldReduce ? reducedTileVariants : tileVariants}
      className={className}
    >
      {children}
    </motion.div>
  )
}
