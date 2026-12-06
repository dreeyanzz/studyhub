'use client'

import { usePathname } from 'next/navigation'

import { WorqFooter } from '@/components/footer/worq-footer'

/**
 * Deep-pine footer for /spaces and /spaces/[spaceId], matching LandingFooter and SiteFooter.
 */
export function DiscoveryFooter() {
  const onDirectory = usePathname() === '/spaces'
  const directoryHref = onDirectory ? '#directory' : '/spaces#directory'

  return (
    <WorqFooter
      tagline="Study and co-working seats, held ahead."
      columns={[
        {
          heading: 'Find',
          links: [
            { label: 'All Spaces', href: directoryHref },
            { label: 'Silent study', href: '/spaces?tags=noise_silent' },
          ],
        },
        {
          heading: 'How it works',
          links: [
            {
              label: 'Host-updated maps',
              href: onDirectory ? '#host-updated' : '/spaces#host-updated',
            },
            { label: 'FAQ', href: '/#faq' },
          ],
        },
        {
          heading: 'Hosts',
          links: [
            { label: 'For Hosts', href: '/for-hosts' },
            { label: 'Become a Host', href: '/register?role=host' },
            { label: 'Privacy policy', href: '/privacy' },
          ],
        },
      ]}
    />
  )
}
