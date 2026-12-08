'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { WorqMark } from '@/components/brand/worq-mark'
import {
  NotificationBell,
  type PortalNotificationItem,
} from '@/components/notifications/notification-bell'
import { cn } from '@/lib/utils'

interface AdminMobileHeaderProps {
  pendingCount: number
  notifications?: PortalNotificationItem[]
}

/**
 * Mobile-responsive top navigation header for Administrators on viewports < 1024px.
 * Preserves 48x48 px touch targets and accessible navigation across Administrator routes.
 */
export function AdminMobileHeader({
  pendingCount,
  notifications = [],
}: AdminMobileHeaderProps) {
  const pathname = usePathname()

  // Each role's root is its dashboard (D-099); the queue lives at /admin/verification.
  const isDashboard = pathname === '/admin'
  const isVerification = pathname.startsWith('/admin/verification')
  const isModeration = pathname.startsWith('/admin/moderation')
  const isPayments = pathname.startsWith('/admin/payments')

  return (
    <header className="wq-ad-mobile sticky top-0 z-20 border-b border-white/10 bg-[#102b20] px-4 py-3 text-[#f8f9f3] lg:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="flex min-h-[48px] max-w-full min-w-[48px] items-center gap-2.5 rounded-[10px] px-1 py-1 transition-colors hover:bg-white/8"
        >
          <div
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-[#f8f9f3]"
          >
            <WorqMark className="size-6.5" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="truncate font-heading text-lg leading-none font-semibold tracking-[-0.02em] text-[#f8f9f3]">
              Worq
            </p>
            <p className="truncate text-[11px] leading-tight font-medium text-[#e7cb83]/90">
              Administrator Console
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <NotificationBell items={notifications} portalKey="admin" align="right" />
          <Link
            href="/admin/map"
            aria-label="View Discovery Map"
            title="View Discovery Map"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-[10px] border border-white/16 bg-white/6 px-3.5 text-xs font-semibold text-[#f8f9f3] transition hover:border-[#e7cb83]/60 hover:bg-white/12"
          >
            <MapPin className="size-3.5 text-[#e7cb83]" aria-hidden="true" />
            <span className="hidden sm:inline">Map</span>
          </Link>

          <LogoutButton
            variant="outline"
            className="min-h-[48px] min-w-[48px] gap-1.5 rounded-[10px] border-white/16 bg-white/6 px-4 text-xs font-semibold text-[#f8f9f3] hover:border-red-400/60 hover:bg-red-500/20 hover:text-white active:scale-[0.98]"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Log out</span>
          </LogoutButton>
        </div>
      </div>

      {/* Mobile Tab Bar */}
      <nav
        aria-label="Mobile administrator navigation"
        className="mt-3 flex flex-wrap items-center gap-1.5 pb-0.5"
      >
        <Link
          href="/admin"
          className={cn(
            'flex min-h-[48px] max-w-full min-w-[48px] items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-semibold whitespace-normal transition',
            isDashboard
              ? 'bg-[#e7cb83] text-[#173c2d]'
              : 'border border-white/14 bg-white/6 text-[#f8f9f3]/85 hover:bg-white/12 hover:text-[#f8f9f3]',
          )}
          aria-current={isDashboard ? 'page' : undefined}
        >
          <LayoutDashboard className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>

        <Link
          href="/admin/verification"
          className={cn(
            'flex min-h-[48px] max-w-full min-w-[48px] items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-semibold whitespace-normal transition',
            isVerification
              ? 'bg-[#e7cb83] text-[#173c2d]'
              : 'border border-white/14 bg-white/6 text-[#f8f9f3]/85 hover:bg-white/12 hover:text-[#f8f9f3]',
          )}
          aria-current={isVerification ? 'page' : undefined}
        >
          <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Verification ({pendingCount})</span>
        </Link>

        <Link
          href="/admin/moderation"
          className={cn(
            'flex min-h-[48px] max-w-full min-w-[48px] items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-semibold whitespace-normal transition',
            isModeration
              ? 'bg-[#e7cb83] text-[#173c2d]'
              : 'border border-white/14 bg-white/6 text-[#f8f9f3]/85 hover:bg-white/12 hover:text-[#f8f9f3]',
          )}
          aria-current={isModeration ? 'page' : undefined}
        >
          <MessageSquare className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Moderation</span>
        </Link>

        <Link
          href="/admin/payments"
          className={cn(
            'flex min-h-[48px] max-w-full min-w-[48px] items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-xs font-semibold whitespace-normal transition',
            isPayments
              ? 'bg-[#e7cb83] text-[#173c2d]'
              : 'border border-white/14 bg-white/6 text-[#f8f9f3]/85 hover:bg-white/12 hover:text-[#f8f9f3]',
          )}
          aria-current={isPayments ? 'page' : undefined}
        >
          <CreditCard className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Payments</span>
        </Link>
      </nav>
    </header>
  )
}
