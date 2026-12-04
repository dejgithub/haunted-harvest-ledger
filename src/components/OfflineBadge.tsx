import { translate } from '../lib/i18n'
import type { Language } from '../types'

interface Props {
  online: boolean
  language: Language
}

export default function OfflineBadge({ online, language }: Props) {
  const text = translate(language, online ? 'status.onlineLocal' : 'status.offline')
  return (
    <span
      className={`chip whitespace-nowrap ${
        online ? 'border-wand/40 bg-wand/10 text-fog' : 'border-danger/50 bg-danger/15 text-danger'
      }`}
      role="status"
      aria-live="polite"
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${online ? 'bg-wand' : 'bg-danger animate-flicker'}`}
      />
      {text}
    </span>
  )
}
