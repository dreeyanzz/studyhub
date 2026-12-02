'use client'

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

let kitImported: Promise<KitModule[]> | null = null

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
    if (main && !main.dataset.kit) {
      main.dataset.kit = '1'
      if (kitImported) {
        void kitImported.then((modules) => {
          modules.forEach((m) => m.default?.init?.())
          remountMoments()
        })
      } else {
        kitImported = importKit()
        kitImported.catch(() => {
          html.classList.add('m-enter-done')
        })
      }
    }

    return () => {
      if (resetFrame) cancelAnimationFrame(resetFrame)
      for (const name of [...Object.keys(HTML_ATTRIBUTES), ...KIT_MARKS])
        html.removeAttribute(name)
    }
  }, [])

  return null
}
