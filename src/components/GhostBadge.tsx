import { translate } from '../lib/i18n'
import type { GhostLevel, Language } from '../types'

interface Props {
  level: GhostLevel
  days: number
  language: Language
}

const levelClasses: Record<Exclude<GhostLevel, 0>, string> = {
  1: 'opacity-80 drop-shadow-[0_0_6px_rgba(185,139,255,0.55)]',
  2: 'opacity-60 drop-shadow-[0_0_12px_rgba(185,139,255,0.85)]',
  3: 'opacity-45 drop-shadow-[0_0_18px_rgba(185,139,255,1)]',
}

export default function GhostBadge({ level, days, language }: Props) {
  if (level === 0) return null
  const glowClass = levelClasses[level as 1 | 2 | 3]
  return (
    <span className="chip border-wand/40 bg-wand/15">
      <svg
        role="img"
        aria-label={translate(language, 'debts.ghostLabel', { days })}
        viewBox="0 0 24 24"
        className={`h-5 w-5 text-wand animate-hover ${glowClass}`}
        fill="currentColor"
      >
        <path d="M12 2a7 7 0 0 0-7 7v11l2.4-1.8L9.8 20l2.2-1.8L14.2 20l2.4-1.8L19 20V9a7 7 0 0 0-7-7zm-2.5 8a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zm5 0a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z" />
      </svg>
      <span className="text-xs text-fog">{translate(language, 'debts.overdueDays', { days })}</span>
    </span>
  )
}
