import type { ReactNode } from 'react'

type AuthStageVariant = 'login' | 'register' | 'onboarding'

const STAGE_PHOTO: Record<
  AuthStageVariant,
  { src: string; alt: string; width: number; height: number }
> = {
  login: {
    src: '/images/public-landing/workspace.webp',
    alt: 'Quiet study desks with individual task lamps inside a co-working room',
    width: 1600,
    height: 1067,
  },
  register: {
    src: '/images/public-landing/library.webp',
    alt: 'Long reading tables and warm pendant lighting in a study hall',
    width: 1600,
    height: 1067,
  },
  onboarding: {
    src: '/images/public-landing/cafe.webp',
    alt: 'Daylit cafe tables set for focused study and remote work',
    width: 1600,
    height: 2387,
  },
}

/**
 * Editorial single-screen split layout for /login, /register, and /choose-role
 * (STORY-17, STORY-21). Keeps equal .wrap edges and top-aligned columns, pairing
 * the auth form on span-5 with full-resolution study Space photography and a
 * grounded Worq live hold badge (.ly-float) on span-6 start-7.
 */
export function AuthShell({
  title,
  subtitle,
  variant = 'login',
  children,
}: {
  title: string
  subtitle: ReactNode
  variant?: AuthStageVariant
  children: ReactNode
}) {
  const photo = STAGE_PHOTO[variant]

  return (
    <section
      aria-labelledby="auth-title"
      className="hero hero--split wq-auth-hero"
      data-enter=""
    >
      <div className="wrap">
        <div className="hero-text hero__grid wq-auth-grid grid">
          <div className="hero__text span-5 wq-auth-form-col">
            <div className="wq-auth-head">
              <h1 id="auth-title" className="wq-auth-title">
                {title}
              </h1>
              <p className="wq-auth-sub">{subtitle}</p>
            </div>
            <div className="wq-auth-body">{children}</div>
          </div>

          <div className="hero__media span-6 wq-auth-stage start-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              className="wq-auth-stage__img"
            />
            <div className="ly-float wq-auth-float" aria-hidden="true">
              <div className="ly-float__row">
                <span className="ly-live">Host-updated · 4 min ago</span>
                <span>₱50 hold</span>
              </div>
              <div className="ly-float__title">Kapihan Study Hall · S6 open</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
