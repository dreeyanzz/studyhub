'use client'

import { useRef, type ReactNode } from 'react'
import {
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const

/**
 * Razor-thin Emerald-to-Brass scroll progress bar along the top edge of the viewport.
 */
export function LandingScrollProgress() {
  const shouldReduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  })

  if (shouldReduceMotion) return null

  return <motion.div aria-hidden="true" className="wq-lp-progress" style={{ scaleX }} />
}

/**
 * Subtle scroll-linked parallax for the hero's sunlit study-hall background photo.
 * Moves gently downward and zooms slightly as the user scrolls past the hero.
 */
export function HeroParallaxPhoto() {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 720], [0, 72])
  const scale = useTransform(scrollY, [0, 720], [1.02, 1.09])

  return (
    <motion.div
      className="wq-lp-hero__photo"
      aria-hidden="true"
      style={shouldReduceMotion ? undefined : { y, scale }}
    />
  )
}

/**
 * Hero entrance + subtle scroll depth for the floor-plan showcase & floating hold ticket.
 */
export function HeroStageMotion({
  children,
  floatTicket,
  className,
}: {
  children: ReactNode
  floatTicket: ReactNode
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const frameY = useTransform(scrollY, [0, 640], [0, -18])
  const ticketY = useTransform(scrollY, [0, 640], [0, -34])

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.12, ease: EASE_OUT_EXPO }}
      >
        <motion.div
          className="wq-lp-stage__frame"
          style={shouldReduceMotion ? undefined : { y: frameY }}
        >
          {children}
        </motion.div>
        <motion.div
          className="ly-float wq-lp-float"
          aria-hidden="true"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.3, ease: EASE_OUT_EXPO }}
          style={shouldReduceMotion ? undefined : { y: ticketY }}
        >
          {floatTicket}
        </motion.div>
      </motion.div>
    </MotionConfig>
  )
}

/**
 * Smooth, restrained scroll-triggered reveal for section headers, cards, and frames.
 * Uses GPU-composited opacity + translateY only, fires once per element on scroll.
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 14,
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={shouldReduceMotion ? false : { opacity: 0.35, y }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.01, margin: '0px 0px 180px 0px' }}
        transition={{
          duration: 0.48,
          delay,
          ease: EASE_OUT_EXPO,
        }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}

/**
 * Scroll-linked gentle elevation & scale settle for large product showcase frames
 * (e.g. SpacesAppFrame and HostBuilder) as they enter the center of the viewport.
 */
export function ScrollShowcaseFrame({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shouldReduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [16, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [0.985, 1])
  const opacity = useTransform(scrollYProgress, [0, 0.35], [0.82, 1])

  return (
    <div ref={ref} className={className}>
      <motion.div style={shouldReduceMotion ? undefined : { y, scale, opacity }}>
        {children}
      </motion.div>
    </div>
  )
}
