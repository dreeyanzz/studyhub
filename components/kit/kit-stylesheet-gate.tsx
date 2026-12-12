'use client'

import { useLayoutEffect } from 'react'

/** The precedence group the kit's stylesheets share; React writes it as data-precedence. */
export const KIT_PRECEDENCE = 'worq-kit'

const SELECTOR = `link[rel="stylesheet"][data-precedence="${KIT_PRECEDENCE}"]`

let activeKitGates = 0

function setKitStylesheets(on: boolean) {
  document.querySelectorAll<HTMLLinkElement>(SELECTOR).forEach((link) => {
    if (on) link.removeAttribute('media')
    else link.media = 'not all'
  })
}

/**
 * Turns the kit's stylesheets on while a route group built on the kit is mounted, and off when
 * the visitor leaves for a route that is not (see KitStylesheets). Ref-counting + microtask
 * teardown ensures a visit from one kit route group to another (e.g. / -> /spaces) never toggles
 * stylesheets off between unmount and mount, avoiding an unstyled flash or stuck nav hover.
 */
export function KitStylesheetGate() {
  useLayoutEffect(() => {
    activeKitGates += 1
    setKitStylesheets(true)
    return () => {
      activeKitGates = Math.max(0, activeKitGates - 1)
      queueMicrotask(() => {
        if (activeKitGates === 0) {
          setKitStylesheets(false)
        }
      })
    }
  }, [])
  return null
}
