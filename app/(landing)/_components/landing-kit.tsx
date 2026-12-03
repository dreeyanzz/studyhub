'use client'

import { useEffect } from 'react'

// The landing page is built on the taste-skill kit in public/assets (STORY-17): its CSS and
// scripts read these attributes on <html>. The root layout's <html> is shared with every
// other route, so the landing page sets them while it is mounted and removes them when the
// visitor moves on; KitStylesheets turns the kit's stylesheets off the same way.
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

// Plain files in public/assets, loaded by the browser at run time: the bundler and TypeScript
// leave these URLs alone.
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

// moments.js (loaded by system.js) mounts the page's moment once and keeps that promise, so a later
// visit's init() would only wait on the old one: forget the old markup and mount the new.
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

export function LandingKit() {
  useEffect(() => {
    const html = document.documentElement
    for (const [name, value] of Object.entries(HTML_ATTRIBUTES))
      html.setAttribute(name, value)

    // Client-side navigation to / from another scrolled route can stall mid-page while
    // the kit's stylesheets apply or while html.scroll-smooth animates; snap to the hero
    // unless the URL targets an explicit hash anchor (/#how-it-works, /#faq).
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
    // React's dev Strict Mode mounts twice on the same markup: start the kit once per page.
    // Share the import promise on window across route groups (/ and /spaces) so client
    // navigation between them always re-runs init() on the newly mounted <header class="nav">.
    if (main && !main.dataset.kit) {
      main.dataset.kit = '1'
      if (win.__worqKitImported) {
        void win.__worqKitImported.then((modules) => {
          modules.forEach((m) => m.default?.init?.())
          remountMoments()
        })
      } else {
        win.__worqKitImported = importKit()
        win.__worqKitImported.catch(() => {
          // Without the kit's scripts the page stays readable: words and pictures are in
          // the HTML, and the 700 ms mark in the head shows the hero's words.
          html.classList.add('m-enter-done')
        })
      }
    }

    // The entrance classes (m-enter, mo-js) stay: dev Strict Mode runs this cleanup between its
    // two mounts, and without the kit's stylesheets the classes style nothing.
    // The kit's own marks on <html> (its ground's tone, drawn, moments mounted) go too; a visit back
    // sets them again.
    return () => {
      if (resetFrame) cancelAnimationFrame(resetFrame)
      document.body.classList.remove('nav-locked')
      for (const name of [...Object.keys(HTML_ATTRIBUTES), ...KIT_MARKS])
        html.removeAttribute(name)
    }
  }, [])

  return null
}
