'use client'

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import type { RegistrationRole } from '@/lib/validation/auth'

import { LoginForm } from '../login/_components/login-form'
import { RegisterForm } from '../register/_components/register-form'
import { GoogleAuthButton } from './google-auth-button'

export type AuthMode = 'login' | 'register'

export interface AuthNotice {
  variant: 'default' | 'destructive'
  role: 'status' | 'alert'
  message: string
}

const TAB_SPRING = { type: 'spring' as const, stiffness: 480, damping: 34 }

const STAGE_SLIDES = [
  {
    name: 'Kapihan Study Hall',
    src: '/images/public-landing/workspace.webp',
    alt: 'Quiet study desks with individual task lamps inside a co-working room',
    width: 1600,
    height: 1067,
  },
  {
    name: 'Sync Hub',
    src: '/images/public-landing/library.webp',
    alt: 'Long reading tables and warm pendant lighting in a study hall',
    width: 1600,
    height: 1067,
  },
  {
    name: 'Study Nook',
    src: '/images/public-landing/cafe.webp',
    alt: 'Daylit cafe tables set for focused study and remote work',
    width: 1600,
    height: 2387,
  },
] as const

const MODE_COPY: Record<AuthMode, { title: string; subtitle: string }> = {
  login: {
    title: 'Your study spot awaits',
    subtitle:
      'Pick up where you left off—hold your next desk across Cebu in seconds, or manage your Space’s live seat map.',
  },
  register: {
    title: 'A quieter desk is waiting',
    subtitle:
      'Join as a Seeker to reserve your exact study spot before you head out, or as a Host to keep your Space’s live seat map current.',
  },
}

/**
 * Unified single-screen Sign in / Create account experience shared by both
 * /login and /register (STORY-03, STORY-17, STORY-21). Switching tabs swaps
 * between login and registration in place with Framer Motion transitions and
 * updates the URL via history.replaceState while keeping returnUrl and role intact.
 */
export function AuthAccess({
  initialMode,
  returnUrl = '',
  defaultRole,
  notice = null,
}: {
  initialMode: AuthMode
  returnUrl?: string
  defaultRole?: RegistrationRole
  notice?: AuthNotice | null
}) {
  const shouldReduceMotion = useReducedMotion()
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [slideIndex, setSlideIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  // Choosing a photo stops the rotation for good: the dots are the pause control (WCAG 2.2.2).
  const [stopped, setStopped] = useState(false)
  // Each Space name's own width, read from hidden copies, so the pill animates its real width
  // between names. A Framer layout animation stretched the whole pill with scaleX instead,
  // pulling its border, padding and dots out of shape mid-change (STORY-17).
  const nameSizerRefs = useRef<(HTMLSpanElement | null)[]>([])
  const [nameWidths, setNameWidths] = useState<number[] | null>(null)

  useEffect(() => {
    const sizers = nameSizerRefs.current.filter(
      (el): el is HTMLSpanElement => el !== null,
    )
    const measure = () =>
      setNameWidths(
        nameSizerRefs.current.map((el) =>
          el ? Math.ceil(el.getBoundingClientRect().width) : 0,
        ),
      )
    measure()
    // Fonts arriving late and 200% text both change the widths.
    const observer = new ResizeObserver(measure)
    sizers.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (shouldReduceMotion || paused || stopped) return
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % STAGE_SLIDES.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [shouldReduceMotion, paused, stopped])

  const copy = MODE_COPY[mode]
  const slide = STAGE_SLIDES[slideIndex] ?? STAGE_SLIDES[0]

  function switchMode(next: AuthMode) {
    if (next === mode) return
    setMode(next)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams()
      if (returnUrl) params.set('returnUrl', returnUrl)
      if (next === 'register' && defaultRole) params.set('role', defaultRole)
      const qs = params.toString()
      const nextPath = next === 'login' ? '/login' : '/register'
      window.history.replaceState(null, '', qs ? `${nextPath}?${qs}` : nextPath)
    }
  }

  return (
    <section
      aria-labelledby="auth-title"
      className="hero hero--split wq-auth-hero"
      data-enter=""
    >
      <div className="wrap">
        <div className="hero-text hero__grid wq-auth-grid grid">
          <div className="hero__text span-5 wq-auth-form-col">
            <div className="wq-auth-head">
              <h1 id="auth-title" className="wq-auth-title">
                {copy.title}
              </h1>
              <p className="wq-auth-sub">{copy.subtitle}</p>
            </div>

            <div className="wq-auth-body">
              <div className="wq-auth-stack wq-auth-stack--compact">
                <LayoutGroup id="auth-mode-tabs">
                  <div
                    className="wq-auth-tabs"
                    role="tablist"
                    aria-label="Account access mode"
                  >
                    {(
                      [
                        { id: 'login', label: 'Sign in' },
                        { id: 'register', label: 'Create account' },
                      ] as const
                    ).map((tab) => {
                      const selected = mode === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => switchMode(tab.id)}
                          className={
                            selected ? 'wq-auth-tab wq-auth-tab--active' : 'wq-auth-tab'
                          }
                        >
                          {selected && (
                            <motion.span
                              layoutId="wq-auth-mode-pill"
                              className="wq-auth-tab__pill"
                              transition={
                                shouldReduceMotion ? { duration: 0 } : TAB_SPRING
                              }
                            />
                          )}
                          <span className="wq-auth-tab__label">{tab.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </LayoutGroup>

                {notice && (
                  <Alert
                    variant={notice.variant}
                    role={notice.role}
                    className={
                      notice.variant === 'destructive'
                        ? 'wq-auth-alert wq-auth-alert--error'
                        : 'wq-auth-alert'
                    }
                  >
                    <AlertDescription>{notice.message}</AlertDescription>
                  </Alert>
                )}

                <GoogleAuthButton
                  source={mode === 'login' ? '/login' : '/register'}
                  returnUrl={returnUrl}
                  defaultRole={mode === 'register' ? defaultRole : undefined}
                />

                <AnimatePresence mode="wait" initial={false}>
                  {mode === 'login' ? (
                    <motion.div
                      key="mode-login"
                      role="tabpanel"
                      initial={shouldReduceMotion ? false : { opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <LoginForm returnUrl={returnUrl} />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="mode-register"
                      role="tabpanel"
                      initial={shouldReduceMotion ? false : { opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <RegisterForm returnUrl={returnUrl} defaultRole={defaultRole} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div
            className="hero__media span-6 wq-auth-stage start-7"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {STAGE_SLIDES.map((item, idx) => {
              const isCurrent = idx === slideIndex
              return (
                <motion.img
                  key={item.src}
                  src={item.src}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  aria-hidden={!isCurrent}
                  className="wq-auth-stage__img"
                  initial={false}
                  animate={{
                    opacity: isCurrent ? 1 : 0,
                    scale: shouldReduceMotion ? 1 : isCurrent ? 1 : 1.03,
                  }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.65,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ zIndex: isCurrent ? 1 : 0 }}
                />
              )
            })}
            <div className="ly-float wq-auth-float">
              {STAGE_SLIDES.map((item, idx) => (
                <span
                  key={item.name}
                  ref={(el) => {
                    nameSizerRefs.current[idx] = el
                  }}
                  aria-hidden="true"
                  className="ly-float__title wq-auth-float__sizer"
                >
                  {item.name}
                </span>
              ))}
              <div className="wq-auth-float__row">
                <motion.div
                  className="wq-auth-float__name-wrap"
                  initial={false}
                  animate={nameWidths ? { width: nameWidths[slideIndex] } : undefined}
                  transition={shouldReduceMotion ? { duration: 0 } : TAB_SPRING}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={slide.name}
                      className="ly-float__title"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {slide.name}
                    </motion.span>
                  </AnimatePresence>
                </motion.div>
                <div className="wq-auth-dots" role="tablist" aria-label="Featured Spaces">
                  {STAGE_SLIDES.map((item, idx) => (
                    <motion.button
                      key={item.name}
                      type="button"
                      role="tab"
                      aria-selected={idx === slideIndex}
                      aria-label={item.name}
                      onClick={() => {
                        setSlideIndex(idx)
                        setStopped(true)
                      }}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.85 }}
                      transition={shouldReduceMotion ? { duration: 0 } : TAB_SPRING}
                      className={
                        idx === slideIndex
                          ? 'wq-auth-dot wq-auth-dot--active'
                          : 'wq-auth-dot'
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
