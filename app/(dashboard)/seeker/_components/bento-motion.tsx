'use client'

import type { ReactNode } from 'react'
import Link, { type LinkProps } from 'next/link'
import { MotionConfig, motion, useReducedMotion, type Variants } from 'framer-motion'

export const BENTO_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 28,
  mass: 0.9,
}

export const TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 32,
  mass: 0.8,
}

export const INTERACTIVE_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 24,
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

const columnVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
}

const tileVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: BENTO_SPRING,
  },
}

const reducedTileVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  visible: { opacity: 1, y: 0 },
}

const BaseMotionLink = motion.create(Link)

/**
 * Orchestrated Framer Motion Bento container (STORY-17).
 * Runs a single GPU-accelerated staggered entrance on mount (never scroll-triggered,
 * respecting prefers-reduced-motion via MotionConfig and useReducedMotion).
 */
export function SeekerBentoGrid({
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
 * Column wrapper that propagates the parent stagger sequence on desktop and
 * dissolves via `display: contents` on tablet/mobile for priority ordering.
 */
export function BentoColumn({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const shouldReduce = useReducedMotion()

  return (
    <motion.div
      variants={shouldReduce ? undefined : columnVariants}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/**
 * Individual Bento tile participating in the parent stagger sequence.
 */
export function BentoTile({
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

/**
 * Spring-animated Next.js Link: applies tactile GPU hover/tap micro-interactions
 * directly to the <a> element without adding a wrapper <div> or extra tab stop.
 */
export function MotionLink({
  children,
  className,
  lift = -1.5,
  ...props
}: LinkProps & {
  children: ReactNode
  className?: string
  lift?: number
  'aria-label'?: string
  title?: string
}) {
  const shouldReduce = useReducedMotion()

  return (
    <BaseMotionLink
      {...props}
      whileHover={shouldReduce ? undefined : { y: lift }}
      whileTap={shouldReduce ? undefined : { scale: 0.985 }}
      transition={INTERACTIVE_SPRING}
      className={className}
    >
      {children}
    </BaseMotionLink>
  )
}
