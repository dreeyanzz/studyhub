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
 * A Host tool workspace frame: a header bar with a "Host / here" trail and
 * the tool's own controls, over the tool itself.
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
          <span
            className="inline-block size-2 shrink-0 rounded-full bg-[#215c3f]"
            aria-hidden="true"
          />
          <span className="wq-ws-window__crumb" aria-hidden="true">
            <b>{here}</b>
          </span>
        </div>
        {tools ? <div className="wq-ws-window__tools">{tools}</div> : null}
      </div>
      <div className={cn('wq-ws-window__body', bodyClassName)}>{children}</div>
    </div>
  )
}
