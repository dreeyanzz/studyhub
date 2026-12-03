'use client'

import { useLayoutEffect } from 'react'

/** The precedence group the kit's stylesheets share; React writes it as data-precedence. */
export const KIT_PRECEDENCE = 'worq-kit'

const SELECTOR = `link[rel="stylesheet"][data-precedence="${KIT_PRECEDENCE}"]`

function setKitStylesheets(on: boolean) {
  document.querySelectorAll<HTMLLinkElement>(SELECTOR).forEach((link) => {
    if (on) link.removeAttribute('media')
    else link.media = 'not all'
  })
}

/**
 * Turns the kit's stylesheets on while a route group built on the kit is mounted, and off when
 * the visitor leaves for a route that is not (see KitStylesheets). It runs as a layout effect:
 * on a visit from one kit route group to another, the old group's cleanup (off) and the new
 * group's effect (on) run in the same commit, before the browser paints, so no frame is drawn
 * without them.
 */
export function KitStylesheetGate() {
  useLayoutEffect(() => {
    setKitStylesheets(true)
    return () => setKitStylesheets(false)
  }, [])
  return null
}
