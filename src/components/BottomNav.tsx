import { translate, type TranslationKey } from '../lib/i18n'
import type { Language, Screen } from '../types'

interface Props {
  screen: Screen
  onNavigate: (screen: Screen) => void
  language: Language
}

const items: { id: Screen; label: TranslationKey; icon: string }[] = [
  { id: 'dashboard', label: 'nav.dashboard', icon: 'M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z' },
  { id: 'record', label: 'nav.record', icon: 'M12 5v14M5 12h14' },
  { id: 'debts', label: 'nav.debts', icon: 'M4 7h16M4 12h10M4 17h7' },
  { id: 'graveyard', label: 'nav.graveyard', icon: 'M6 21V9a6 6 0 0 1 12 0v12M4 21h16M9 9h6' },
  { id: 'settings', label: 'nav.settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8-3l2 1-2 3-2-1-2 1v2h-4v-2l-2-1-2 1-2-3 2-1v-2l-2-1 2-3 2 1 2-1v-2h4v2l2 1 2-1 2 3-2 1z' },
]

export default function BottomNav({ screen, onNavigate, language }: Props) {
  return (
    <nav
      aria-label={translate(language, 'nav.main')}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-wand/25 bg-night/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-[640px] grid-cols-5">
        {items.map((item) => {
          const active = item.id === screen
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ember ${
                active ? 'text-ember' : 'text-muted hover:text-fog'
              }`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              <span>{translate(language, item.label)}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
