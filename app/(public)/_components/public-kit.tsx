'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

// Identical taste-skill kit attributes to LandingKit, DiscoveryKit, and AuthKit so
// /for-hosts and /privacy carry the exact Worq visual system, motion layer, and
// dealt moment lifecycle (D-100). Re-initialises on pathname change between /for-hosts
// and /privacy so moments and hero entrance run cleanly on client navigation.
const HTML_ATTRIBUTES: Record<string, string> = {
  'data-type': 'software',
  'data-radius': 'soft',
  'data-ground': 'sage',
  'data-buttons': 'tonal',
  'data-motion': '',
}

const KIT_MARKS = ['data-tone', 'data-ready', 'data-moments-ready']

type KitModule = { default?: { init?: () => void } }
type KitWindow = Window & { __worqKitImported?: Promise<KitModule[]> }

const KIT_SCRIPTS = [
  '/assets/system.js',
  '/assets/motion/motion.js',
  '/assets/layout/layout.js',
]
const MOMENTS_SCRIPT = '/assets/moments/moments.js'

function importKit(): Promise<KitModule[]> {
  return Promise.all(
    KIT_SCRIPTS.map(
      (url) =>
        import(
          /* webpackIgnore: true */ /* turbopackIgnore: true */ url
        ) as Promise<KitModule>,
    ),
  )
}

type MomentsModule = { default?: { mountAll?: () => unknown; unmountAll?: () => void } }

function remountMoments() {
  void (
    import(
      /* webpackIgnore: true */ /* turbopackIgnore: true */ MOMENTS_SCRIPT
    ) as Promise<MomentsModule>
  ).then((m) => {
    m.default?.unmountAll?.()
    m.default?.mountAll?.()
  })
}

export function PublicKit() {
  const pathname = usePathname()

  useEffect(() => {
    const html = document.documentElement
    for (const [name, value] of Object.entries(HTML_ATTRIBUTES))
      html.setAttribute(name, value)

    let resetFrame = 0
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      resetFrame = requestAnimationFrame(() => {
        if (!window.location.hash) {
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
      })
    }

    const main = document.querySelector<HTMLElement>('main#top')
    const win = window as KitWindow
    if (main && main.dataset.kit !== pathname) {
      main.dataset.kit = pathname ?? '1'
      if (win.__worqKitImported) {
        void win.__worqKitImported.then((modules) => {
          modules.forEach((m) => m.default?.init?.())
          remountMoments()
        })
      } else {
        win.__worqKitImported = importKit()
        win.__worqKitImported.catch(() => {
          html.classList.add('m-enter-done')
        })
      }
    }

    return () => {
      if (resetFrame) cancelAnimationFrame(resetFrame)
      document.body.classList.remove('nav-locked')
      for (const name of [...Object.keys(HTML_ATTRIBUTES), ...KIT_MARKS])
        html.removeAttribute(name)
    }
  }, [pathname])

  return null
}
