const pulse = 'animate-pulse motion-reduce:animate-none'

/**
 * Tool-panel loading skeleton for `[spaceId]` Host workspaces (`edit`, `delete`, `packages`, `seat-map`, `photos`, `tags`, `check-in`).
 * The Space banner and `SpaceSubNav` remain mounted in `[spaceId]/layout.tsx`.
 */
export default function SpaceWorkspaceLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="w-full">
      <span className="sr-only">Loading Space workspace...</span>
      <div
        className={`h-80 w-full rounded-[18px] border border-[#173c2d]/10 bg-white ${pulse}`}
      />
    </div>
  )
}
