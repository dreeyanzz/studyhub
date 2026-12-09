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
 */
export function HeroParallaxPhoto() {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 720], [0, 64])
  const scale = useTransform(scrollY, [0, 720], [1.02, 1.08])

  return (
    <motion.div
      className="wq-lp-hero__photo"
      aria-hidden="true"
      style={shouldReduceMotion ? undefined : { y, scale }}
    />
  )
}

/**
 * Preserves the exact `.wq-hero-media > .wq-window` + `.ly-float` DOM structure of the
 * existing Worq UI while adding a gentle entrance and subtle scroll depth.
 */
export function HeroMediaMotion({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 640], [0, -16])

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={shouldReduceMotion ? false : { opacity: 0.35, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT_EXPO }}
        style={shouldReduceMotion ? undefined : { y }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}

/**
 * Smooth, restrained scroll-triggered reveal that never leaves blank space
 * (starts at opacity 0.35 and triggers 180px before entering the viewport).
 */
export function ScrollReveal({
  children,
  className,
  delay = 0,
  y = 14,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
  as?: 'div' | 'article'
}) {
  const shouldReduceMotion = useReducedMotion()
  const Comp = as === 'article' ? motion.article : motion.div

  return (
    <MotionConfig reducedMotion="user">
      <Comp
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
      </Comp>
    </MotionConfig>
  )
}

/**
 * Scroll-linked gentle settle for large existing Worq UI frames (`SpacesAppFrame`, `HostBuilder`)
 * without adding extra wrapper styling.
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
    <motion.div
      ref={ref}
      className={className}
      style={shouldReduceMotion ? undefined : { y, scale, opacity }}
    >
      {children}
    </motion.div>
  )
}
