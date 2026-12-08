import { Card, CardContent, CardHeader } from '@/components/ui/card'

/**
 * Loading state for the Administration verification queue (STORY-15 design §3).
 * Renders Worq-styled card placeholder skeletons while queue data loads.
 */
export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="wq-ad-header">
        <div className="space-y-1.5">
          <p className="wq-ad-eyebrow">Administration · Queue</p>
          <h1 className="wq-ad-title">Space Verification</h1>
          <p className="wq-ad-sub">Review Pending Spaces and manage Verified ones.</p>
        </div>
      </div>

      <div className="h-28 animate-pulse rounded-[20px] border border-[rgba(23,60,45,0.12)] bg-[#ffffff] p-4" />

      <div className="space-y-4">
        {[1, 2, 3].map((placeholderId) => (
          <Card
            key={placeholderId}
            className="animate-pulse overflow-hidden rounded-[20px] border border-[rgba(23,60,45,0.12)] bg-[#ffffff] shadow-none"
          >
            <CardHeader className="space-y-2 pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="h-6 w-48 rounded-[8px] bg-[#e5eddc]" />
                <div className="h-10 w-24 rounded-full bg-[#e5eddc]" />
              </div>
              <div className="h-4 w-72 rounded bg-[#eff4e8]" />
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-10 w-full max-w-md rounded-[10px] bg-[#f8f9f3]" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
