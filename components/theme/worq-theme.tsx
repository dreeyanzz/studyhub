'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type WorqThemeMode = 'light' | 'dark'

interface PulseOrigin {
  x: number
  y: number
}

const STORAGE_KEY = 'worq:lamp-theme'

interface WorqThemeContextValue {
  mode: WorqThemeMode
  isDark: boolean
  toggleMode: (origin?: PulseOrigin) => void
  setMode: (mode: WorqThemeMode) => void
}

const WorqThemeContext = createContext<WorqThemeContextValue>({
  mode: 'light',
  isDark: false,
  toggleMode: () => {},
  setMode: () => {},
})

const DARK_VARS = {
  '--l-bg': '#0d1117',
  '--l-card': '#151b23',
  '--l-surface': '#1b1f29',
  '--l-section-spaces': '#141922',
  '--l-section-how': '#1b1815',
  '--l-section-faq': '#131a24',
  '--l-ink': '#f8f9f3',
  '--l-muted': '#b8c2cf',
  '--l-accent': '#e7cb83',
  '--l-accent-ink': '#11161d',
  '--l-border': 'rgba(248, 249, 243, 0.14)',
  '--l-hero-bg':
    'linear-gradient(110deg, rgba(13,17,23,0.94) 0%, rgba(22,20,18,0.84) 52%, rgba(16,28,36,0.82) 100%)',
  '--l-hero-ink': '#ffffff',
  '--l-hero-accent': '#e7cb83',
  '--l-hero-muted': 'rgba(255, 255, 255, 0.82)',
  '--l-hero-pill-bg': 'rgba(255, 255, 255, 0.1)',
  '--l-hero-pill-border': 'rgba(255, 255, 255, 0.22)',
  '--l-hero-cta-bg': '#e7cb83',
  '--l-hero-cta-ink': '#11161d',
  /* Shared Tailwind semantic tokens for (public) and (dashboard) */
  '--background': '#0d1117',
  '--foreground': '#f8f9f3',
  '--card': '#151b23',
  '--card-foreground': '#f8f9f3',
  '--popover': '#151b23',
  '--popover-foreground': '#f8f9f3',
  '--primary': '#e7cb83',
  '--primary-hover': '#f0d797',
  '--primary-foreground': '#11161d',
  '--secondary': '#1b1f29',
  '--secondary-foreground': '#f8f9f3',
  '--muted': '#161b22',
  '--muted-foreground': '#b8c2cf',
  '--accent': '#1e2631',
  '--accent-foreground': '#f8f9f3',
  '--border': 'rgba(248, 249, 243, 0.14)',
  '--surface-subtle': '#151a22',
  '--surface-elevated': '#1b222c',
  /* Taste-skill kit tokens for (discovery) and (auth) */
  '--p-bg': '#0d1117',
  '--p-surface': '#1b1f29',
  '--p-ink': '#f8f9f3',
  '--p-muted': '#b8c2cf',
  '--p-accent': '#e7cb83',
  '--p-accent-ink': '#11161d',
  '--p-action': '#e7cb83',
  '--p-action-ink': '#11161d',
  '--bg': '#0d1117',
  '--surface': '#1b1f29',
  '--ink': '#f8f9f3',
  '--action': '#e7cb83',
  '--action-ink': '#11161d',
  '--line': 'rgba(248, 249, 243, 0.14)',
} as React.CSSProperties

const LIGHT_VARS = {
  '--l-bg': '#f8f9f3',
  '--l-card': '#ffffff',
  '--l-surface': '#e5eddc',
  '--l-section-spaces': '#ffffff',
  '--l-section-how': 'rgba(229, 237, 220, 0.7)',
  '--l-section-faq': '#ffffff',
  '--l-ink': '#173c2d',
  '--l-muted': '#4a5b4e',
  '--l-accent': '#215c3f',
  '--l-accent-ink': '#f8f9f3',
  '--l-border': 'rgba(23, 60, 45, 0.14)',
  '--l-hero-bg':
    'linear-gradient(105deg, rgba(255,255,255,0.92) 0%, rgba(248,249,243,0.82) 48%, rgba(248,249,243,0.68) 100%)',
  '--l-hero-ink': '#173c2d',
  '--l-hero-accent': '#215c3f',
  '--l-hero-muted': '#4a5b4e',
  '--l-hero-pill-bg': 'rgba(255, 255, 255, 0.92)',
  '--l-hero-pill-border': 'rgba(23, 60, 45, 0.18)',
  '--l-hero-cta-bg': '#215c3f',
  '--l-hero-cta-ink': '#f8f9f3',
} as React.CSSProperties

export function WorqThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<WorqThemeMode>('light')
  const [pulse, setPulse] = useState<{
    id: number
    kind: 'dimming' | 'lighting'
    x: number
    y: number
  } | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved === 'dark' || saved === 'light') {
        const id = window.requestAnimationFrame(() => setModeState(saved))
        return () => window.cancelAnimationFrame(id)
      }
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const setMode = useCallback((next: WorqThemeMode) => {
    setModeState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }, [])

  const toggleMode = useCallback(
    (origin?: PulseOrigin) => {
      const next: WorqThemeMode = mode === 'light' ? 'dark' : 'light'
      setMode(next)

      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduced || typeof window === 'undefined') return

      const x = origin?.x ?? window.innerWidth - 96
      const y = origin?.y ?? 92

      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      setPulse({
        id: Date.now(),
        kind: next === 'dark' ? 'dimming' : 'lighting',
        x,
        y,
      })
      timerRef.current = window.setTimeout(() => {
        setPulse(null)
      }, 680)
    },
    [mode, setMode],
  )

  return (
    <WorqThemeContext.Provider
      value={{
        mode,
        isDark: mode === 'dark',
        toggleMode,
        setMode,
      }}
    >
      <div
        data-landing-theme={mode}
        style={mode === 'dark' ? DARK_VARS : LIGHT_VARS}
        className="min-h-screen bg-[var(--l-bg)] text-[var(--l-ink)] antialiased transition-colors duration-500 ease-out"
      >
        {children}

        {pulse && (
          <div
            key={pulse.id}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
          >
            <div
              className={
                pulse.kind === 'dimming' ? 'worq-suck-light' : 'worq-bloom-light'
              }
              style={
                {
                  '--worq-lx': `${pulse.x}px`,
                  '--worq-ly': `${pulse.y}px`,
                } as React.CSSProperties
              }
            />
          </div>
        )}
      </div>
    </WorqThemeContext.Provider>
  )
}

export function useWorqTheme() {
  return useContext(WorqThemeContext)
}
