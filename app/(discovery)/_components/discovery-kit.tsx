'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

// Identical taste-skill kit attributes to app/(landing)/_components/landing-kit.tsx
// so /spaces carries the exact Worq palette, soft radii, sage lit ground, tonal buttons,
// and motion/moment lifecycle without leaking onto other routes.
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

export function DiscoveryKit() {
  // /spaces and /spaces/[spaceId] share this layout, so the kit runs again for each page's own
  // <main id="top"> (its hero entrance, collage and moment) on a client-side visit (STORY-17).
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

    const win = window as KitWindow
    // The page's <main id="top"> may arrive after this runs: a loading.tsx fallback streams first
    // (the Space profile has one), so wait for it rather than miss the kit. A page that marks its
    // main data-kit-wait also waits for KitReady, so the kit never edits markup React has yet to
    // hydrate.
    const boot = (): boolean => {
      const main = document.querySelector<HTMLElement>('main#top')
      if (!main) return false
      if (main.hasAttribute('data-kit-wait') && !main.hasAttribute('data-hydrated'))
        return false
      if (main.dataset.kit) return true
      main.dataset.kit = '1'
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
      return true
    }
    let observer: MutationObserver | null = null
    if (!boot()) {
      observer = new MutationObserver(() => {
        if (boot()) observer?.disconnect()
      })
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-hydrated'],
      })
    }

    return () => {
      observer?.disconnect()
      if (resetFrame) cancelAnimationFrame(resetFrame)
      document.body.classList.remove('nav-locked')
      for (const name of [...Object.keys(HTML_ATTRIBUTES), ...KIT_MARKS])
        html.removeAttribute(name)
    }
  }, [pathname])

  return null
}
