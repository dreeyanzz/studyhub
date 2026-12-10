import './seeker.css'

/**
 * Route-level loading skeleton for `/seeker` while active hold, history,
 * and verified Spaces are fetched on the server.
 */
export default function SeekerLoading() {
  return (
    <div className="wq-sk-page" aria-busy="true" data-testid="seeker-dashboard-loading">
      <span role="status" aria-live="polite" className="sr-only">
        Loading your Seeker dashboard…
      </span>
      <div className="wq-sk-bento" aria-hidden="true">
        <div className="wq-sk-bento__col wq-sk-bento__col--primary">
          <div className="card min-h-[260px] animate-pulse bg-[#173c2d]/5" />
          <div className="card min-h-[320px] animate-pulse bg-[#173c2d]/5" />
        </div>
        <div className="wq-sk-bento__col wq-sk-bento__col--secondary">
          <div className="card min-h-[220px] animate-pulse bg-[#173c2d]/5" />
          <div className="card min-h-[200px] animate-pulse bg-[#173c2d]/5" />
        </div>
      </div>
    </div>
  )
}
