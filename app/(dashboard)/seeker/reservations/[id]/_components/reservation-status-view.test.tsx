import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

// WaitCountdown uses useRouter(); the Server Actions are only form targets here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}))
vi.mock('../actions', () => ({ startCheckout: vi.fn(), cancelHold: vi.fn() }))

import type { MyReservation } from '@/lib/data/reservations'

import { POLL_DELAYS_MS } from './confirmation-poller'
import {
  BookingToken,
  CancelConfirmation,
  CheckPaymentStatusLink,
  EndedView,
  HoldStatusBadge,
  PaymentActions,
  ReservedView,
  WRAPPING_BUTTON,
  buttonLinkClass,
} from './reservation-status-view'

const base: MyReservation = {
  id: '10000000-0000-4000-8000-000000000001',
  status: 'pending_payment',
  paymentStatus: 'pending',
  feeAmount: 5000,
  spaceId: 'e0000000-0000-4000-8000-000000000002',
  spaceName: 'Kapihan Study Hall',
  spaceAddress: '12 Mabini St',
  unitId: 'f0000000-0000-4000-8000-000000000017',
  unitLabel: 'S4',
  zoneName: 'Quiet desks',
  waitWindowMinutes: 60,
  paymentWindowEndsAt: '2026-11-14T07:42:00Z',
  waitWindowEndsAt: null,
  bookingToken: null,
  checkoutSessionId: null,
  checkoutUrl: null,
  checkedInAt: null,
  endedAt: null,
  cancelledByTakeDown: false,
}
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'")

describe('HoldStatusBadge', () => {
  it('names the status in words, beside its tile icon (never by colour alone)', () => {
    expect(text(renderToStaticMarkup(<HoldStatusBadge status="pending_payment" />))).toBe(
      'Pending Payment',
    )
    const reserved = renderToStaticMarkup(<HoldStatusBadge status="reserved" />)
    expect(text(reserved)).toBe('Reserved')
    expect(reserved).toContain('aria-hidden="true"')
  })
})

describe('BookingToken', () => {
  it('shows ABCD-EFGH-JKMN, each group in its own box so it wraps between groups', () => {
    const html = renderToStaticMarkup(<BookingToken token="ABCDEFGHJKMN" />)
    expect(text(html)).toBe('Booking token ABCD-EFGH-JKMN')
    expect(html.match(/whitespace-nowrap/g)).toHaveLength(3)
    // A paragraph can't take an aria-label, so the screen reader's label is hidden text.
    expect(html).toContain('<span class="sr-only">Booking token </span>')
    expect(html).not.toContain('aria-label')
  })
})

describe('Labels that wrap on a phone (design §3, Accessibility)', () => {
  // Every button and button-styled link, and the badge, must be able to wrap, or a
  // long Space name or 200% text runs off a 360 px screen (the PR #296 review).
  const classesOf = (html: string, marker: string) =>
    [...html.matchAll(/class="([^"]*)"/g)]
      .map((match) => match[1] ?? '')
      .filter((classes) => classes.includes(marker))

  const reserved: MyReservation = {
    ...base,
    status: 'reserved',
    paymentStatus: 'paid',
    bookingToken: 'ABCDEFGHJKMN',
    waitWindowEndsAt: '2026-11-14T08:42:00Z',
  }
  const views = {
    'the payment actions': <PaymentActions reservation={base} />,
    'the cancel step': <CancelConfirmation reservation={base} />,
    'the Reserved view': <ReservedView reservation={reserved} confirmingCancel={false} />,
    "the Reserved view's cancel step": (
      <ReservedView reservation={reserved} confirmingCancel />
    ),
    'a lapse': <EndedView reservation={{ ...base, status: 'expired' }} />,
    'a late payment': (
      <EndedView reservation={{ ...base, status: 'expired', paymentStatus: 'paid' }} />
    ),
    'a refunded late payment': (
      <EndedView
        reservation={{ ...base, status: 'expired', paymentStatus: 'refunded' }}
      />
    ),
    'a cancelled hold': <EndedView reservation={{ ...base, status: 'cancelled' }} />,
    'a take-down cancellation': (
      <EndedView
        reservation={{ ...base, status: 'cancelled', cancelledByTakeDown: true }}
      />
    ),
  }

  for (const [name, view] of Object.entries(views)) {
    it(`${name}: every button wraps`, () => {
      const buttons = classesOf(renderToStaticMarkup(view), 'group/button')
      expect(buttons.length).toBeGreaterThan(0)
      for (const classes of buttons) {
        expect(classes).toContain('whitespace-normal')
        expect(classes).toContain('h-auto min-h-12 max-w-full')
        expect(classes).not.toContain('whitespace-nowrap')
        expect(classes).not.toMatch(/(^| )h-12( |$)/)
      }
    })
  }

  it('the status badge wraps', () => {
    for (const status of ['pending_payment', 'reserved'] as const) {
      const [badge] = classesOf(
        renderToStaticMarkup(<HoldStatusBadge status={status} />),
        'group/badge',
      )
      expect(badge).toContain('whitespace-normal')
      expect(badge).toContain('h-auto')
      expect(badge).not.toContain('whitespace-nowrap')
    }
  })

  it('buttonLinkClass keeps the variant and lets the label wrap', () => {
    expect(buttonLinkClass('outline')).toContain('border-border')
    expect(buttonLinkClass()).toContain('bg-primary')
    expect(buttonLinkClass()).toContain(WRAPPING_BUTTON)
  })
})

describe('ReservedView', () => {
  const reserved: MyReservation = {
    ...base,
    status: 'reserved',
    paymentStatus: 'paid',
    bookingToken: 'ABCDEFGHJKMN',
    waitWindowEndsAt: '2026-11-14T08:42:00Z',
  }

  it('shows the unit, QR code above the token, copy button, countdown, directions, and check-in time', () => {
    const raw = renderToStaticMarkup(
      <ReservedView reservation={reserved} confirmingCancel={false} />,
    )
    const html = text(raw)
    expect(html).toContain('Reserved: S4')
    expect(raw).toContain('aria-label="Booking QR code for token ABCD-EFGH-JKMN"')
    expect(raw.indexOf('role="img"')).toBeLessThan(raw.indexOf('ABCD'))
    expect(html).toContain('ABCD-EFGH-JKMN')
    expect(html).toContain('Copy code')
    expect(html).toContain('Time remaining to check in:')
    expect(html).toContain('Check in by 4:42 PM.')
    expect(html).toContain('Get directions')
    expect(raw).toContain('https://www.google.com/maps/search/?api=1&amp;query=')
    expect(html).toContain('Cancel reservation')
    expect(raw).toContain('data-testid="reserved-space-highlight"')
    expect(raw).toContain('data-testid="unified-qr-wait-card"')
  })

  it('links "Cancel reservation" to the ?cancel=1 step (works without JavaScript) and opens the dialog when JS runs ([S4])', () => {
    const html = renderToStaticMarkup(
      <ReservedView reservation={reserved} confirmingCancel={false} />,
    )
    expect(html).toContain(`href="/seeker/reservations/${reserved.id}?cancel=1"`)
    expect(html).toContain('data-testid="cancel-reservation-trigger"')
    expect(html).toContain('Cancel reservation')
  })

  it('asks before forfeiting the fee (R8)', () => {
    const html = text(
      renderToStaticMarkup(<ReservedView reservation={reserved} confirmingCancel />),
    )
    expect(html).toContain('Cancel your reservation?')
    expect(html).toContain(
      'Your ₱50.00 fee will be forfeited, and S4 will be released at once.',
    )
    expect(html).toContain('Keep my reservation')
  })
})

describe('CheckPaymentStatusLink (#486)', () => {
  it('shows nothing before a checkout session exists', () => {
    expect(renderToStaticMarkup(<CheckPaymentStatusLink reservation={base} />)).toBe('')
  })

  it('links to the return page once checkout has started, with a 48 px target', () => {
    const html = renderToStaticMarkup(
      <CheckPaymentStatusLink
        reservation={{
          ...base,
          checkoutSessionId: 'cs_test_1',
          checkoutUrl: 'https://x',
        }}
      />,
    )
    expect(text(html)).toBe(
      'Paid in another tab or on another device? Check payment status',
    )
    expect(html).toContain(`href="/seeker/reservations/${base.id}/confirmation"`)
    expect(html).toContain('min-h-12 min-w-12')
  })
})

describe('CancelConfirmation for an unpaid hold', () => {
  it('says nothing has been charged, with "Cancel hold" and "Keep my hold"', () => {
    const html = text(renderToStaticMarkup(<CancelConfirmation reservation={base} />))
    expect(html).toContain('Cancel your hold on S4?')
    expect(html).toContain('Nothing has been charged.')
    expect(html).toContain('Cancel hold')
    expect(html).toContain('Keep my hold')
  })
})

describe('EndedView (flow §5, states 3 to 5)', () => {
  const ended = (overrides: Partial<MyReservation>) =>
    text(renderToStaticMarkup(<EndedView reservation={{ ...base, ...overrides }} />))

  it("is the hold page's h1 unless the /seeker card asks for an h2", () => {
    const expired = { ...base, status: 'expired' as const }
    expect(renderToStaticMarkup(<EndedView reservation={expired} />)).toContain(
      '<h1 class="font-heading text-2xl',
    )
    const inCard = renderToStaticMarkup(
      <EndedView reservation={expired} headingLevel="h2" headingId="card-heading" />,
    )
    expect(inCard).toContain('<h2 id="card-heading"')
    expect(inCard).not.toContain('<h1')
  })

  it('a late payment (P2): recorded, and an Administrator can refund it', () => {
    const html = ended({ status: 'expired', paymentStatus: 'paid' })
    expect(html).toContain(
      'Your payment window ran out before Stripe confirmed your payment, so S4 was released. Your ₱50.00 payment was recorded, and an Administrator can refund it.',
    )
    expect(html).toContain('Find another Space')
  })

  it('a refunded late payment (P2 + P1): says the fee was refunded (STORY-14 §0, §3 Screen 4)', () => {
    const html = ended({ status: 'expired', paymentStatus: 'refunded' })
    expect(html).toContain('Your payment window ran out')
    expect(html).toContain('Your ₱50.00 payment was refunded.')
    expect(html).not.toContain('nothing was charged')
    expect(html).toContain('Back to Kapihan Study Hall')
  })

  it('a lapse with no payment: nothing was charged', () => {
    const html = ended({ status: 'expired', paymentStatus: 'pending' })
    expect(html).toContain(
      'Your payment window ran out, and nothing was charged. S4 is open again.',
    )
    expect(html).toContain('Back to Kapihan Study Hall')
  })

  it('a cancelled hold says what happened to the fee', () => {
    expect(ended({ status: 'cancelled', paymentStatus: 'pending' })).toContain(
      'Nothing was charged.',
    )
    expect(ended({ status: 'cancelled', paymentStatus: 'forfeited' })).toContain(
      'Your ₱50.00 fee was forfeited.',
    )
    expect(ended({ status: 'cancelled', paymentStatus: 'paid' })).toContain(
      'Your ₱50.00 payment was recorded, and an Administrator can refund it.',
    )
    expect(ended({ status: 'cancelled', paymentStatus: 'refunded' })).toContain(
      'Your ₱50.00 payment was refunded.',
    )
    expect(ended({ status: 'cancelled' })).toContain('Your hold on S4 has ended.')
  })
})

describe('EndedView after a take-down (R13, R14, STORY-20 design §3, D-085)', () => {
  const takenDown = (overrides: Partial<MyReservation>) =>
    renderToStaticMarkup(
      <EndedView
        reservation={{
          ...base,
          status: 'cancelled',
          cancelledByTakeDown: true,
          ...overrides,
        }}
      />,
    )

  it('says the Space was taken down and which hold was cancelled', () => {
    const html = text(takenDown({}))
    expect(html).toContain('This Space was taken down')
    expect(html).toContain(
      'An Administrator took Kapihan Study Hall down, so your hold on S4 was cancelled.',
    )
    expect(html).not.toContain('Your hold on S4 has ended.')
  })

  it('says what happened to the fee', () => {
    // R13: an unpaid hold.
    expect(text(takenDown({ paymentStatus: 'pending' }))).toContain(
      'Nothing was charged.',
    )
    // R14: refunded automatically.
    expect(text(takenDown({ paymentStatus: 'refunded' }))).toContain(
      'Your ₱50.00 payment was refunded.',
    )
    // R14: the automatic refund failed and waits on /admin/payments.
    expect(text(takenDown({ paymentStatus: 'paid' }))).toContain(
      'Your ₱50.00 payment was recorded, and an Administrator will finish refunding it.',
    )
  })

  it('links to every Space, never to the hidden one (D-055)', () => {
    const html = takenDown({})
    expect(text(html)).toContain('Find another Space')
    expect(html).toContain('href="/spaces"')
    expect(html).not.toContain(`href="/spaces/${base.spaceId}"`)
  })

  it('is the h1 on the hold page, and the h2 the /seeker card asks for', () => {
    expect(takenDown({})).toContain('<h1 class="font-heading text-2xl')
    const inCard = renderToStaticMarkup(
      <EndedView
        reservation={{ ...base, status: 'cancelled', cancelledByTakeDown: true }}
        headingLevel="h2"
        headingId="card-heading"
      />,
    )
    expect(inCard).toContain('<h2 id="card-heading"')
  })
})

describe('ConfirmationPoller', () => {
  it('reloads after 1.5, 3, 5, 8 and 13 seconds, about 30 seconds in all', () => {
    expect(POLL_DELAYS_MS).toEqual([1500, 3000, 5000, 8000, 13000])
    expect(POLL_DELAYS_MS.reduce((sum, ms) => sum + ms, 0)).toBe(30500)
  })
})
