import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface WorkspaceWindowProps {
  /** The last item of the window bar's small trail, such as the Space's name or "Seat map". */
  here: string
  /** Controls at the right of the bar, such as a view switcher and Refresh. */
  tools?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

/**
 * A Host tool drawn as an app window (STORY-17): a bar with three dots, a "Host / here" trail and
 * the tool's own controls, over the tool itself. Luke's #496 framed the seat map, the seat map
 * builder and the check-in scanner this way; this is the same frame on the portal's Worq kit,
 * the window the landing page's product mockups use. The dots and trail are decoration.
 */
export function WorkspaceWindow({
  here,
  tools,
  children,
  className,
  bodyClassName,
}: WorkspaceWindowProps) {
  return (
    <div className={cn('wq-ws-window', className)}>
      <div className="wq-ws-window__bar">
        <div className="wq-ws-window__trail">
          <span className="wq-ws-window__dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="wq-ws-window__crumb" aria-hidden="true">
            Host <span className="wq-ws-window__sep">/</span> <b>{here}</b>
          </span>
        </div>
        {tools ? <div className="wq-ws-window__tools">{tools}</div> : null}
      </div>
      <div className={cn('wq-ws-window__body', bodyClassName)}>{children}</div>
    </div>
  )
}
