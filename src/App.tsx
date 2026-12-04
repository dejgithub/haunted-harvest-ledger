import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import AppShell from './components/AppShell'
import type { ScreenProps } from './app-types'
import { getAllData, updateSettings } from './lib/db'
import { useOnline } from './lib/connectivity'
import { translate, type TranslationKey, type TranslationVars } from './lib/i18n'
import { emptyLedgerData, type LedgerData, type Screen } from './types'

const DashboardScreen = lazy(() => import('./screens/DashboardScreen'))
const RecordScreen = lazy(() => import('./screens/RecordScreen'))
const DebtsScreen = lazy(() => import('./screens/DebtsScreen'))
const GraveyardScreen = lazy(() => import('./screens/GraveyardScreen'))
const SettingsScreen = lazy(() => import('./screens/SettingsScreen'))

interface Toast {
  key: TranslationKey
  vars?: TranslationVars
}

export default function App() {
  const [data, setData] = useState<LedgerData | null>(null)
  const [screen, setScreen] = useState<Screen>('dashboard')
  const [toast, setToast] = useState<Toast | null>(null)
  const online = useOnline()

  const refresh = useCallback(async () => {
    setData(await getAllData())
  }, [])

  const notify = useCallback((key: TranslationKey, vars?: TranslationVars) => {
    setToast({ key, vars })
  }, [])

  useEffect(() => {
    refresh().catch(() => setData(emptyLedgerData()))
  }, [refresh])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const language = data?.settings.language ?? 'en'
    document.documentElement.classList.toggle('reduce-motion', Boolean(data?.settings.reducedMotion))
    document.documentElement.lang = language
    document.title = translate(language, 'app.title')
  }, [data?.settings.language, data?.settings.reducedMotion])

  async function changeLanguage(language: 'en' | 'am') {
    if (!data) return
    await updateSettings({ language })
    await refresh()
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-night text-fog">
        {translate('en', 'common.loading')}
      </div>
    )
  }

  const screenProps: ScreenProps = { data, settings: data.settings, refresh, notify }

  return (
    <AppShell
      screen={screen}
      onNavigate={setScreen}
      language={data.settings.language}
      onLanguageChange={changeLanguage}
      online={online}
    >
      <Suspense fallback={<p className="text-sm text-muted">{translate(data.settings.language, 'common.loading')}</p>}>
        {screen === 'dashboard' && <DashboardScreen {...screenProps} />}
        {screen === 'record' && <RecordScreen {...screenProps} />}
        {screen === 'debts' && <DebtsScreen {...screenProps} />}
        {screen === 'graveyard' && <GraveyardScreen {...screenProps} />}
        {screen === 'settings' && <SettingsScreen {...screenProps} />}
      </Suspense>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full border border-flame/40 bg-crypt px-4 py-2 text-sm text-ember shadow-candle"
        >
          {translate(data.settings.language, toast.key, toast.vars)}
        </div>
      )}
    </AppShell>
  )
}
