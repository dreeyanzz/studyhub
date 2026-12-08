import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'

/**
 * Loading skeleton for `/admin/moderation` (STORY-14 design §3 Screen 2, TSK-14.3).
 */
export default function AdminModerationLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="wq-ad-header">
        <div className="space-y-1.5">
          <p className="wq-ad-eyebrow">Administration · Moderation</p>
          <h1 className="wq-ad-title">Review Moderation</h1>
          <p className="wq-ad-sub">Review reports and manage hidden reviews.</p>
        </div>
      </div>

      <div className="h-28 animate-pulse rounded-[20px] border border-[rgba(23,60,45,0.12)] bg-[#ffffff] p-4" />

      <div className="space-y-4">
        {[1, 2, 3].map((placeholderId) => (
          <Card
            key={placeholderId}
            className="animate-pulse overflow-hidden rounded-[20px] border border-[rgba(23,60,45,0.12)] bg-[#ffffff] shadow-none"
          >
            <CardHeader className="space-y-2 border-b border-[rgba(23,60,45,0.08)] bg-[#f8f9f3]/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="h-6 w-48 rounded-[8px] bg-[#e5eddc]" />
                <div className="h-6 w-28 rounded-full bg-[#e5eddc]" />
              </div>
              <div className="h-4 w-64 rounded bg-[#eff4e8]" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[1, 2, 3, 4].map((cell) => (
                  <div key={cell} className="h-12 rounded-[10px] bg-[#f8f9f3]" />
                ))}
              </div>
              <div className="h-14 w-full rounded-[10px] bg-[#f8f9f3]" />
            </CardContent>
            <CardFooter className="flex flex-wrap justify-end gap-2 border-t border-[rgba(23,60,45,0.08)] bg-[#f8f9f3]/70 px-6 py-4">
              <div className="h-11 w-28 rounded-full bg-[#e5eddc]" />
              <div className="h-11 w-24 rounded-full bg-[#e5eddc]" />
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
