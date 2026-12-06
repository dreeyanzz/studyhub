'use client'

import { WorqFloatingNav } from '@/components/nav/worq-floating-nav'

/**
 * Floating pill Worq header for /login, /register, and /choose-role,
 * matching LandingNav's exact visual system.
 */
export function AuthNav() {
  return (
    <WorqFloatingNav
      links={[
        { label: 'Spaces', href: '/spaces' },
        { label: 'How it works', href: '/#how-it-works' },
        { label: 'Hosts', href: '/for-hosts' },
        { label: 'FAQ', href: '/#faq' },
      ]}
      primaryAction={{ label: 'Find a seat', href: '/spaces' }}
    />
  )
}
