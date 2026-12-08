import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertCircle } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getPaymentRecords } from '@/lib/data/admin'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { paymentRecordsSchema, type PaymentRecordFilter } from '@/lib/validation/admin'
import { PaymentsList } from './_components/payments-list'

export const metadata: Metadata = {
  title: 'Payment Records',
}

const FILTER_TABS: ReadonlyArray<{ value: PaymentRecordFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'forfeited', label: 'Forfeited' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'refundable', label: 'Refundable' },
]

interface AdminPaymentsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * Administration Payment Records page (`/admin/payments`, STORY-14 design §3
 * Screen 3, TSK-14.4, FR-5.3, D-088).
 *
 * Enforces the Administrator role check (matching `/admin`), parses `?status=`
 * and `?show=` via `paymentRecordsSchema`, and loads sandbox payment records.
 */
export default async function AdminPaymentsPage({
  searchParams,
}: AdminPaymentsPageProps) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin%2Fpayments')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const rawParams = await searchParams
  const { status, show } = paymentRecordsSchema.parse(rawParams)

  const records = await getPaymentRecords(supabase, { filter: status, shown: show })

  if (!records) {
    return (
      <div className="space-y-6">
        <div className="wq-ad-header">
          <div className="space-y-1.5">
            <p className="wq-ad-eyebrow">Administration · Ledger</p>
            <h1 className="wq-ad-title">Payment Records</h1>
            <p className="wq-ad-sub">Review fees and issue refunds.</p>
          </div>
        </div>

        <nav aria-label="Payment filters" className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
            const active = status === tab.value
            return (
              <Link
                key={tab.value}
                href={`/admin/payments?status=${tab.value}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[10px] border px-4 py-2 text-sm font-semibold whitespace-normal transition-colors',
                  active
                    ? 'border-[#215c3f] bg-[#215c3f] text-[#f8f9f3]'
                    : 'border-[rgba(23,60,45,0.15)] bg-[#ffffff] text-[#173c2d] hover:bg-[#eff4e8]',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>

        <Alert
          variant="destructive"
          role="alert"
          data-testid="payments-load-error"
          className="rounded-2xl border-destructive/30 shadow-xs"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <AlertTitle className="font-semibold">Error loading payment records</AlertTitle>
          <AlertDescription>
            We couldn&apos;t load payment records. Refresh the page to try again.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <PaymentsList
      items={records.items}
      filter={status}
      shown={show}
      hasMore={records.hasMore}
    />
  )
}
