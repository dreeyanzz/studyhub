'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Shield,
  ShieldCheck,
} from 'lucide-react'

import { LogoutButton } from '@/components/auth/logout-button'
import { WorqMark } from '@/components/brand/worq-mark'
import { NavLinkPendingIcon } from '@/components/nav/nav-link-pending-icon'
import {
  NotificationBell,
  type PortalNotificationItem,
} from '@/components/notifications/notification-bell'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AdminSidebarProps {
  pendingCount: number
  notifications?: PortalNotificationItem[]
}

/**
 * Unified Administrator Navigation & Context Sidebar (STORY-17).
 * Open by default when an administrator logs in. Can be collapsed into
 * a sleek icon-only rail at any time to maximize screen space.
 */
export function AdminSidebar({ pendingCount, notifications = [] }: AdminSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const pathname = usePathname()

  // Each role's root is its dashboard (D-099); the queue lives at /admin/verification.
  const isDashboard = pathname === '/admin'
  const isVerification = pathname.startsWith('/admin/verification')
  const isModeration = pathname.startsWith('/admin/moderation')
  const isPayments = pathname.startsWith('/admin/payments')
  const isMap = pathname.startsWith('/admin/map')

  // Global power-user keyboard shortcut (Ctrl+B / Cmd+B) to toggle the sidebar
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey || !(event.metaKey || event.ctrlKey)) return
      if (event.key.toLowerCase() !== 'b') return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return
      }
      event.preventDefault()
      setIsCollapsed((prev) => !prev)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <aside
      className={cn(
        'wq-ad-sidebar sticky top-0 z-30 hidden h-screen shrink-0 flex-col justify-between overflow-y-auto border-r border-white/10 bg-[#102b20] text-[#f8f9f3] transition-[width,padding] duration-200 ease-in-out motion-reduce:transition-none lg:flex',
        isCollapsed ? 'w-20 p-3' : 'w-72 p-5',
      )}
    >
      <div className="space-y-4">
        {/* Brand & Identity + Persistent Collapse Toggle (keeps focus on toggle) */}
        <div
          className={cn(
            'flex items-center border-b border-white/10 pb-4',
            isCollapsed ? 'flex-col gap-2.5' : 'justify-between gap-2',
          )}
        >
          <Link
            href="/admin"
            aria-label={isCollapsed ? 'Worq Administrator home' : undefined}
            title={isCollapsed ? 'Worq Administrator home' : undefined}
            className={cn(
              'flex min-h-[48px] min-w-[48px] items-center rounded-[10px] transition-colors hover:bg-white/8',
              isCollapsed ? 'justify-center p-1' : 'gap-2.5 px-1.5 py-1',
            )}
          >
            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-[#f8f9f3]"
            >
              <WorqMark className="size-6.5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0 space-y-0.5">
                <div className="font-heading text-[19px] leading-none font-semibold tracking-[-0.02em] text-[#f8f9f3]">
                  Worq
                </div>
                <p className="truncate text-[11px] leading-tight font-medium text-[#e7cb83]/90">
                  Administrator Console
                </p>
              </div>
            )}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed((prev) => !prev)}
            className="group min-h-[48px] min-w-[48px] shrink-0 rounded-full p-0 text-[#f8f9f3]/55 hover:bg-transparent hover:text-[#e7cb83]"
            title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
            aria-label={
              isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'
            }
          >
            <span className="flex size-7 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-white/10">
              {isCollapsed ? (
                <ChevronsRight className="size-4" aria-hidden="true" />
              ) : (
                <ChevronsLeft className="size-4" aria-hidden="true" />
              )}
            </span>
          </Button>
        </div>

        {/* Portal Notifications */}
        {isCollapsed ? (
          <div className="flex justify-center py-0.5">
            <NotificationBell items={notifications} portalKey="admin" align="left" />
          </div>
        ) : (
          <NotificationBell
            items={notifications}
            portalKey="admin"
            align="left"
            layout="row"
            rowLabel="Alerts & Updates"
          />
        )}
        {/* Navigation Sections */}
        <nav aria-label="Administrator navigation" className="space-y-1">
          {!isCollapsed && (
            <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#e7cb83] uppercase">
              Management Portals
            </p>
          )}

          {/* Dashboard Link */}
          <Link
            href="/admin"
            className={cn(
              'flex items-center rounded-[10px] transition-colors duration-150',
              isCollapsed
                ? 'size-12 justify-center'
                : 'min-h-[48px] justify-between px-3 py-2.5 text-[13px] font-medium',
              isDashboard
                ? 'bg-[#e7cb83] font-semibold text-[#173c2d]'
                : 'text-[#f8f9f3]/82 hover:bg-white/8 hover:text-[#f8f9f3]',
            )}
            title={isCollapsed ? 'Dashboard' : undefined}
            aria-label={isCollapsed ? 'Dashboard' : undefined}
            aria-current={isDashboard ? 'page' : undefined}
          >
            <div className="flex items-center gap-2.5">
              <NavLinkPendingIcon
                icon={LayoutDashboard}
                className={cn('shrink-0', isCollapsed ? 'size-5' : 'size-4')}
              />
              {!isCollapsed && <span>Dashboard</span>}
            </div>
          </Link>

          {/* Space Verification Link */}
          <Link
            href="/admin/verification"
            className={cn(
              'flex items-center rounded-[10px] transition-colors duration-150',
              isCollapsed
                ? 'size-12 justify-center'
                : 'min-h-[48px] justify-between px-3 py-2.5 text-[13px] font-medium',
              isVerification
                ? 'bg-[#e7cb83] font-semibold text-[#173c2d]'
                : 'text-[#f8f9f3]/82 hover:bg-white/8 hover:text-[#f8f9f3]',
            )}
            title={
              isCollapsed ? `Space Verification (${pendingCount} pending)` : undefined
            }
            aria-label={
              isCollapsed ? `Space Verification (${pendingCount} pending)` : undefined
            }
            aria-current={isVerification ? 'page' : undefined}
          >
            <div className="relative flex items-center gap-2.5">
              <NavLinkPendingIcon
                icon={ShieldCheck}
                className={cn('shrink-0', isCollapsed ? 'size-5' : 'size-4')}
              />
              {!isCollapsed && <span>Space Verification</span>}
              {isCollapsed && pendingCount > 0 && (
                <span
                  className={cn(
                    'absolute -top-1.5 -right-2 flex min-h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 font-mono text-[11px] leading-none font-bold shadow-2xs',
                    isVerification
                      ? 'bg-[#102b20] text-[#e7cb83] ring-2 ring-[#e7cb83]'
                      : 'bg-[#e7cb83] text-[#173c2d]',
                  )}
                >
                  {pendingCount}
                </span>
              )}
            </div>
            {!isCollapsed && (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 font-mono text-xs font-bold tabular-nums',
                  isVerification
                    ? 'bg-[#173c2d]/15 text-[#173c2d]'
                    : 'bg-white/12 text-[#f8f9f3]',
                )}
              >
                {pendingCount}
              </span>
            )}
          </Link>

          {/* Review Moderation Link */}
          <Link
            href="/admin/moderation"
            className={cn(
              'flex items-center rounded-[10px] transition-colors duration-150',
              isCollapsed
                ? 'size-12 justify-center'
                : 'min-h-[48px] justify-between px-3 py-2.5 text-[13px] font-medium',
              isModeration
                ? 'bg-[#e7cb83] font-semibold text-[#173c2d]'
                : 'text-[#f8f9f3]/82 hover:bg-white/8 hover:text-[#f8f9f3]',
            )}
            title={isCollapsed ? 'Review Moderation' : undefined}
            aria-label={isCollapsed ? 'Review Moderation' : undefined}
            aria-current={isModeration ? 'page' : undefined}
          >
            <div className="flex items-center gap-2.5">
              <NavLinkPendingIcon
                icon={MessageSquare}
                className={cn('shrink-0', isCollapsed ? 'size-5' : 'size-4')}
              />
              {!isCollapsed && <span>Review Moderation</span>}
            </div>
          </Link>

          {/* Payments & Refunds Link */}
          <Link
            href="/admin/payments"
            className={cn(
              'flex items-center rounded-[10px] transition-colors duration-150',
              isCollapsed
                ? 'size-12 justify-center'
                : 'min-h-[48px] justify-between px-3 py-2.5 text-[13px] font-medium',
              isPayments
                ? 'bg-[#e7cb83] font-semibold text-[#173c2d]'
                : 'text-[#f8f9f3]/82 hover:bg-white/8 hover:text-[#f8f9f3]',
            )}
            title={isCollapsed ? 'Payments & Refunds' : undefined}
            aria-label={isCollapsed ? 'Payments & Refunds' : undefined}
            aria-current={isPayments ? 'page' : undefined}
          >
            <div className="flex items-center gap-2.5">
              <NavLinkPendingIcon
                icon={CreditCard}
                className={cn('shrink-0', isCollapsed ? 'size-5' : 'size-4')}
              />
              {!isCollapsed && <span>Payments & Refunds</span>}
            </div>
          </Link>
        </nav>

        {/* Verification Checklist (Collapsible on /admin/verification so sidebar never overflows) */}
        {!isCollapsed && isVerification && (
          <details className="group rounded-[12px] border border-white/10 bg-white/5">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-[#f8f9f3] [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <Shield className="size-4 shrink-0 text-[#e7cb83]" aria-hidden="true" />
                <span>Verification Standards</span>
              </span>
              <ChevronDown
                className="size-4 shrink-0 text-[#f8f9f3]/65 transition-transform duration-150 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="space-y-2.5 border-t border-white/10 px-3 pt-2.5 pb-3">
              <p className="text-[11px] leading-relaxed text-[#f8f9f3]/72">
                Criteria before public map publish:
              </p>

              <ul className="space-y-2 text-[11px] text-[#f8f9f3]/90">
                <li className="flex items-start gap-2">
                  <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#e7cb83]/18 font-mono text-[10px] font-bold text-[#e7cb83]">
                    1
                  </span>
                  <div>
                    <strong className="font-semibold text-[#f8f9f3]">
                      Campus vicinity:
                    </strong>{' '}
                    <span className="text-[#f8f9f3]/72">
                      Accessible near recognized student hubs.
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#e7cb83]/18 font-mono text-[10px] font-bold text-[#e7cb83]">
                    2
                  </span>
                  <div>
                    <strong className="font-semibold text-[#f8f9f3]">
                      Operating hours:
                    </strong>{' '}
                    <span className="text-[#f8f9f3]/72">
                      Valid daily schedule &amp; times.
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-[#e7cb83]/18 font-mono text-[10px] font-bold text-[#e7cb83]">
                    3
                  </span>
                  <div>
                    <strong className="font-semibold text-[#f8f9f3]">
                      Space profile:
                    </strong>{' '}
                    <span className="text-[#f8f9f3]/72">
                      Legitimate name, address, and Host details.
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </details>
        )}

        {/* Shortcuts */}
        <div className="space-y-1 pt-1">
          {!isCollapsed && (
            <p className="mb-1.5 px-2.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#e7cb83] uppercase">
              Shortcuts
            </p>
          )}
          <Link
            href="/admin/map"
            aria-current={isMap ? 'page' : undefined}
            className={cn(
              'flex items-center rounded-[10px] text-[13px] font-medium transition-colors duration-150',
              isMap
                ? 'bg-[#e7cb83] font-semibold text-[#173c2d]'
                : 'text-[#f8f9f3]/82 hover:bg-white/8 hover:text-[#f8f9f3]',
              isCollapsed
                ? 'size-12 justify-center'
                : 'min-h-[48px] justify-between px-3 py-2',
            )}
            title="View Discovery Map"
            aria-label="View Discovery Map"
          >
            <span className="flex items-center gap-2.5">
              <NavLinkPendingIcon
                icon={MapPin}
                className={cn(
                  isMap ? 'text-[#173c2d]' : 'text-[#e7cb83]',
                  isCollapsed ? 'size-5' : 'size-4',
                )}
              />
              {!isCollapsed && <span>View Discovery Map</span>}
            </span>
          </Link>
        </div>
      </div>

      {/* [O2] Unified Vertical Account & Log Out Stack */}
      <div className="border-t border-white/10 pt-3">
        {!isCollapsed && (
          <div className="mb-2 rounded-[12px] border border-white/10 bg-white/5 px-3 py-2">
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#e7cb83] uppercase">
              Account
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#f8f9f3]">
              Administrator Console
            </p>
          </div>
        )}
        <div
          className={cn(
            !isCollapsed &&
              'flex flex-col divide-y divide-white/10 overflow-hidden rounded-[12px] border border-white/12 bg-white/5',
          )}
        >
          <LogoutButton
            variant="outline"
            className={cn(
              'border-0 bg-transparent text-xs font-semibold text-[#ffd7d2] shadow-none hover:bg-red-500/20 hover:text-white active:scale-[0.98]',
              isCollapsed
                ? 'size-12 justify-center rounded-[10px] border border-white/16 bg-white/5 p-0'
                : 'min-h-12 w-full justify-start gap-2.5 rounded-none px-3.5',
            )}
            title={isCollapsed ? 'Log out' : undefined}
            aria-label={isCollapsed ? 'Log out' : undefined}
          >
            <LogOut
              className={cn('shrink-0', isCollapsed ? 'size-4.5' : 'size-4')}
              aria-hidden="true"
            />
            {!isCollapsed && <span>Log out</span>}
          </LogoutButton>
        </div>
      </div>
    </aside>
  )
}
