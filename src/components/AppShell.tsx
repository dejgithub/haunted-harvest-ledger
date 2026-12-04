import type { ReactNode } from 'react'
import { translate } from '../lib/i18n'
import type { Language, Screen } from '../types'
import BottomNav from './BottomNav'
import OfflineBadge from './OfflineBadge'

interface Props {
  children: ReactNode
  screen: Screen
  onNavigate: (screen: Screen) => void
  language: Language
  onLanguageChange: (language: Language) => void
  online: boolean
}

export default function AppShell({
  children,
  screen,
  onNavigate,
  language,
  onLanguageChange,
  online,
}: Props) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-wand/20 bg-night/95 backdrop-blur">
        <div className="mx-auto flex max-w-[640px] items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-ember">
              {translate(language, 'app.title')}
            </h1>
            <p className="truncate text-xs text-muted">{translate(language, 'app.tagline')}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <OfflineBadge online={online} language={language} />
            <button
              type="button"
              className="btn-secondary min-w-0 px-2 text-xs"
              aria-label={translate(language, 'header.language')}
              onClick={() => onLanguageChange(language === 'en' ? 'am' : 'en')}
            >
              {translate(language, language === 'en' ? 'language.en' : 'language.am')}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[640px] flex-1 px-4 pb-28 pt-5">{children}</main>

      <BottomNav screen={screen} onNavigate={onNavigate} language={language} />
    </div>
  )
}
