import { LandingFooter } from './_components/landing-footer'
import { LandingNav } from './_components/landing-nav'
import { LandingThemeProvider } from './_components/landing-theme'

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <LandingThemeProvider>
      <LandingNav />
      {children}
      <LandingFooter />
    </LandingThemeProvider>
  )
}
