import { WorqFooter } from '@/components/footer/worq-footer'

/**
 * Deep-pine footer for /login, /register, and /choose-role, matching LandingFooter and SiteFooter.
 */
export function AuthFooter() {
  return (
    <WorqFooter
      tagline="Study and co-working seats, held ahead."
      columns={[
        {
          heading: 'Find',
          links: [
            { label: 'All Spaces', href: '/spaces' },
            { label: 'Silent study', href: '/spaces?tags=noise_silent' },
          ],
        },
        {
          heading: 'How it works',
          links: [
            { label: 'Holding a unit', href: '/#how-it-works' },
            { label: 'Questions', href: '/#faq' },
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
