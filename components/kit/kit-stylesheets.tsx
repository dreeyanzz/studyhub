import { KitStylesheetGate, KIT_PRECEDENCE } from './kit-stylesheet-gate'

import './kit-overrides.css'

/** The taste-skill kit's stylesheets in public/assets, in the order the kit expects. */
export const KIT_STYLESHEETS = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/icons/icon.css',
  '/assets/ui/base.css',
] as const

/** The landing and auth shells also draw the kit's window fragment. */
export const KIT_WINDOW_STYLESHEET = '/assets/ui/window/fragment.css'

/**
 * The kit's stylesheets for a route group built on it: / (landing), /spaces (discovery), /login,
 * /register and /choose-role (auth) (STORY-17).
 *
 * They are React stylesheet resources (`precedence`), not plain <link>s. Each route group used to
 * draw its own plain copies, which React removed and re-inserted on every client-side visit from
 * one group to another: the new page was painted for a few frames before the browser had applied
 * the new copies, unstyled (the nav dropped out of its fixed bar, the type fell back), and then
 * snapped into place. As resources, React keeps one copy of each in <head> across those visits,
 * and a first visit waits for them to load before it shows the page.
 *
 * React never removes a resource, and the kit's element rules (h1, body, a) must not style the
 * portals or the other public pages, so KitStylesheetGate turns them off when the visitor leaves
 * the kit's route groups and on again when they come back.
 */
export function KitStylesheets({ withWindow = false }: { withWindow?: boolean }) {
  const hrefs = withWindow ? [...KIT_STYLESHEETS, KIT_WINDOW_STYLESHEET] : KIT_STYLESHEETS
  return (
    <>
      {hrefs.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence={KIT_PRECEDENCE} />
      ))}
      <KitStylesheetGate />
    </>
  )
}
