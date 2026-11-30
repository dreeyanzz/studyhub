import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}))

vi.mock('../actions', () => ({
  refundPaymentAction: vi.fn(),
}))

import type { AdminPaymentRecordItem } from '@/lib/data/admin'
import { filterPaymentRecords, PaymentsList, paymentsCountLabel } from './payments-list'
import { RefundForm } from './refund-dialog'

const PAYMENT_1 = '11111111-1111-4111-8111-111111111111'
const PAYMENT_2 = '22222222-2222-4222-8222-222222222222'

function samplePayment(
  overrides: Partial<AdminPaymentRecordItem> = {},
): AdminPaymentRecordItem {
  return {
    paymentId: PAYMENT_1,
    paymentStatus: 'paid',
    feeAmount: 5000,
    paidAt: '2026-11-24T02:00:00Z',
    paymentIntentId: 'pi_test_14_01',
    refundId: null,
    refundedAt: null,
    refundedBy: null,
    refundedByFullName: null,
    refundReason: null,
    reservationId: '33333333-3333-4333-8333-333333333333',
    reservationStatus: 'cancelled',
    unitLabel: 'S4',
    checkedInAt: null,
    endedAt: '2026-11-24T02:15:00Z',
    spaceId: '44444444-4444-4444-8444-444444444444',
    spaceName: 'Kapihan Study Hall',
    seekerFullName: 'Sam Dela Cruz',
    refundable: true,
    ...overrides,
  }
}

describe('PaymentsList and RefundForm (STORY-14, TSK-14.4)', () => {
  it('renders filter tabs with aria-current, status words, fee, payment intent, and Refund button only when refundable', () => {
    const refunded = samplePayment({
      paymentId: PAYMENT_2,
      paymentStatus: 'refunded',
      refundable: false,
      refundId: 're_test_14_02',
      refundedAt: '2026-11-24T03:00:00Z',
      refundedBy: 'admin-1',
      refundedByFullName: 'Alma Reyes',
      refundReason: 'Host overrode the hold.',
    })

    const html = renderToStaticMarkup(
      <PaymentsList
        items={[samplePayment(), refunded]}
        filter="all"
        shown={25}
        hasMore={false}
      />,
    )

    const allTab =
      html.match(/<a\b[^>]*data-testid="payments-filter-all"[^>]*>/)?.[0] ?? ''
    expect(allTab).toContain('aria-current="page"')
    expect(html).toContain('Payment Records')
    expect(html).toContain('Paid')
    expect(html).toContain('Refunded')
    expect(html).toContain('₱50.00')
    expect(html).toContain('pi_test_14_01')
    expect(html).toContain('re_test_14_02')
    expect(html).toContain('Alma Reyes')
    expect(html).toContain('Host overrode the hold.')
    expect(html).toContain(`data-testid="payment-refund-trigger-${PAYMENT_1}"`)
    expect(html).not.toContain(`data-testid="payment-refund-trigger-${PAYMENT_2}"`)
    expect(html).toContain('role="status"')
    expect(html).toContain('aria-live="polite"')
  })

  it('renders the search bar across all five tabs and filters by Space, Seeker, unit, or Stripe ID (#472)', () => {
    for (const filter of [
      'all',
      'paid',
      'forfeited',
      'refunded',
      'refundable',
    ] as const) {
      const html = renderToStaticMarkup(
        <PaymentsList
          items={[samplePayment()]}
          filter={filter}
          shown={25}
          hasMore={false}
        />,
      )
      expect(html).toContain('data-testid="payments-search-input"')
      expect(html).toContain(
        'Search payments by Space, Seeker, unit, Stripe ID, or month',
      )
    }

    const records: AdminPaymentRecordItem[] = [
      samplePayment({
        paymentId: 'p-1',
        spaceName: 'Kapihan Study Hall',
        seekerFullName: 'Sam Dela Cruz',
        unitLabel: 'Desk S4',
        paymentIntentId: 'pi_test_alpha_01',
        refundId: null,
      }),
      samplePayment({
        paymentId: 'p-2',
        spaceName: 'Lumina Co-Working',
        seekerFullName: 'Ana Reyes',
        unitLabel: 'Booth B2',
        paymentIntentId: 'pi_test_beta_02',
        refundId: 're_test_refund_99',
      }),
    ]

    expect(filterPaymentRecords(records, '').map((r) => r.paymentId)).toEqual([
      'p-1',
      'p-2',
    ])
    expect(filterPaymentRecords(records, 'kapihan').map((r) => r.paymentId)).toEqual([
      'p-1',
    ])
    expect(filterPaymentRecords(records, 'ANA REYES').map((r) => r.paymentId)).toEqual([
      'p-2',
    ])
    expect(filterPaymentRecords(records, 'booth b2').map((r) => r.paymentId)).toEqual([
      'p-2',
    ])
    expect(
      filterPaymentRecords(records, 'pi_test_alpha').map((r) => r.paymentId),
    ).toEqual(['p-1'])
    expect(
      filterPaymentRecords(records, 're_test_refund_99').map((r) => r.paymentId),
    ).toEqual(['p-2'])
    expect(filterPaymentRecords(records, 'no-match')).toEqual([])
  })

  it('names the Refund button after its payment, so repeated cards stay distinguishable (#431, D-031)', () => {
    const html = renderToStaticMarkup(
      <PaymentsList
        items={[samplePayment()]}
        filter="refundable"
        shown={25}
        hasMore={false}
      />,
    )
    const button =
      html.match(
        new RegExp(
          `<button\\b[^>]*data-testid="payment-refund-trigger-${PAYMENT_1}"[^>]*>.*?</button>`,
        ),
      )?.[0] ?? ''

    expect(button).toContain(
      '>Refund<span class="sr-only"> Kapihan Study Hall · S4, paid by Sam Dela Cruz</span></button>',
    )
  })

  it('renders empty state and Show more / 100-item cap copy', () => {
    expect(
      renderToStaticMarkup(
        <PaymentsList items={[]} filter="refundable" shown={25} hasMore={false} />,
      ),
    ).toContain('No payments match this filter.')

    const withMore = renderToStaticMarkup(
      <PaymentsList items={[samplePayment()]} filter="paid" shown={25} hasMore={true} />,
    )
    expect(withMore).toContain('href="/admin/payments?status=paid&amp;show=50"')
    expect(withMore).toContain('Show more')

    const atCap = renderToStaticMarkup(
      <PaymentsList items={[samplePayment()]} filter="all" shown={100} hasMore={true} />,
    )
    expect(atCap).toContain('Showing the first 100 payments for this filter.')
    expect(atCap).not.toContain('Show more')
  })

  it('renders RefundForm with full refund amount, 300-char counter, Confirm refund, and Cancel', () => {
    const html = renderToStaticMarkup(
      <RefundForm
        payment={samplePayment()}
        idPrefix="refund-test"
        onSuccess={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(html).toContain('Kapihan Study Hall · S4')
    expect(html).toContain('Sam Dela Cruz')
    expect(html).toContain('Full refund: ₱50.00')
    expect(html).toContain('Reason')
    expect(html).toContain('maxLength="300"')
    expect(html).toContain('300 / 300 characters remaining')
    expect(html).toContain('Confirm refund')
    expect(html).toContain('Cancel')
    expect(html).toContain('min-h-12')
    expect(html).toContain(`value="${PAYMENT_1}"`)
  })

  it('words the count like /admin, never "3 all", and adds + when Show more has more (#448)', () => {
    expect(paymentsCountLabel(3, false, 'all')).toBe('3 payments')
    expect(paymentsCountLabel(1, false, 'all')).toBe('1 payment')
    expect(paymentsCountLabel(25, true, 'all')).toBe('25+ payments')
    expect(paymentsCountLabel(1, false, 'refundable')).toBe('1 refundable')

    const html = renderToStaticMarkup(
      <PaymentsList items={[samplePayment()]} filter="all" shown={25} hasMore={false} />,
    )
    expect(html).toMatch(/data-testid="payments-count"[^>]*>1 payment</)
  })
})
