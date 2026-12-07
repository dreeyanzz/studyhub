'use client'

import type { ReactNode } from 'react'
import { MotionConfig, motion, useReducedMotion, type Variants } from 'framer-motion'

export const HOST_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 28,
  mass: 0.9,
}

export const HOST_INDICATOR_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 34,
  mass: 0.85,
}

export const HOST_INTERACTIVE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 24,
}

export const HOST_DRAWER_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.9,
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
}

const tileVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: HOST_SPRING,
  },
}

const reducedTileVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0 },
}

/**
 * Orchestrated Framer Motion container for the Host operational dashboard (STORY-17).
 * Single GPU-accelerated staggered entrance on mount (never scroll-triggered),
 * respecting prefers-reduced-motion via MotionConfig and useReducedMotion.
 */
export function HostMotionStack({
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
 * Individual dashboard section/tile participating in the mount stagger sequence.
 */
export function HostMotionTile({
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
