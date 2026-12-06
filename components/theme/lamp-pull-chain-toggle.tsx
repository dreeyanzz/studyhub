'use client'

import { useWorqTheme } from './worq-theme'

export function LampPullChainToggle({ className = '' }: { className?: string }) {
  const { isDark, toggleMode } = useWorqTheme()

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    toggleMode({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={!isDark}
      aria-label={
        isDark
          ? 'Dimmed — pull chain to turn lamp on'
          : 'Lamp on — pull chain to dim lamp'
      }
      title={isDark ? 'Pull chain to turn lamp on' : 'Pull chain to dim lamp'}
      data-testid="nav-lamp-toggle"
      style={{ minHeight: 48, minWidth: 48 }}
      className={`group pointer-events-auto absolute top-full right-6 z-40 flex min-h-12 min-w-12 cursor-pointer flex-col items-center focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 ${
        isDark ? 'focus-visible:outline-[#e7cb83]' : 'focus-visible:outline-[#215c3f]'
      } sm:right-8 ${className}`}
    >
      <span
        className={`h-5 w-px transition-all group-hover:h-6 group-active:h-7 ${
          isDark
            ? 'bg-gradient-to-b from-[#e7cb83]/75 to-[#e7cb83]/40'
            : 'bg-gradient-to-b from-[#215c3f]/60 to-[#b79248]'
        }`}
      />
      <span
        className={`flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap transition-all focus-visible:outline-2 ${
          !isDark
            ? 'border-[#f7e7b6] bg-[#e7cb83] text-[#173c2d] shadow-[0_0_12px_rgba(231,203,131,0.65)]'
            : 'border-[#e7cb83]/45 bg-[#0e231a] text-[#f8f9f3] shadow-md shadow-black/40'
        }`}
      >
        {isDark ? 'Dimmed' : 'Lamp on'}
      </span>
    </button>
  )
}
