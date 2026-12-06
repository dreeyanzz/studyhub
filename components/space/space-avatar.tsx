import Image from 'next/image'

import { spaceFallbackArt } from '@/lib/space/fallback-art'
import { cn } from '@/lib/utils'

export type SpaceAvatarSize = 'sm' | 'md' | 'lg'
export type SpaceAvatarTone = 'sage' | 'inverse'

export interface SpaceAvatarProps {
  spaceId: string
  spaceName: string
  avatarUrl?: string | null
  size?: SpaceAvatarSize
  tone?: SpaceAvatarTone
  className?: string
}

const SIZE_STYLES: Record<
  SpaceAvatarSize,
  { box: string; text: string; sizesAttr: string }
> = {
  sm: {
    box: 'size-9 rounded-[9px]',
    text: 'text-[13px]',
    sizesAttr: '36px',
  },
  md: {
    box: 'size-11 rounded-[10px]',
    text: 'text-[15px]',
    sizesAttr: '44px',
  },
  lg: {
    box: 'size-[72px] rounded-2xl',
    text: 'text-[22px]',
    sizesAttr: '72px',
  },
}

const TONE_STYLES: Record<SpaceAvatarTone, string> = {
  sage: 'border-[#173c2d]/14 bg-[#e5eddc] text-[#173c2d]',
  inverse: 'border-white/30 bg-[#102b20]/80 text-[#f8f9f3] backdrop-blur-sm',
}

/**
 * Reusable square Space profile picture / logo component (STORY-17).
 * Renders the Space's dedicated `space-avatars` image when uploaded, and falls
 * back to a crisp 2-letter monogram (`WC`, `PS`, etc.) without touching venue
 * gallery photos (`space-photos`).
 */
export function SpaceAvatar({
  spaceId,
  spaceName,
  avatarUrl,
  size = 'md',
  tone = 'sage',
  className,
}: SpaceAvatarProps) {
  const { box, text, sizesAttr } = SIZE_STYLES[size]
  const initials = spaceFallbackArt({ id: spaceId, name: spaceName }).initials

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden border select-none',
        box,
        TONE_STYLES[tone],
        className,
      )}
    >
      {avatarUrl ? (
        <Image src={avatarUrl} alt="" fill sizes={sizesAttr} className="object-cover" />
      ) : (
        <span
          className={cn(
            'font-heading leading-none font-semibold tracking-[-0.02em]',
            text,
          )}
        >
          {initials}
        </span>
      )}
    </div>
  )
}
