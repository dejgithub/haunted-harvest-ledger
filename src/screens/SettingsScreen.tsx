import type { ChangeEvent } from 'react'
import { useState } from 'react'
import ConfirmModal from '../components/ConfirmModal'
import type { ScreenProps } from '../app-types'
import { downloadCsv, exportJson, parseBackup } from '../lib/backup'
import { buildDemoData } from '../lib/demo'
import { replaceAllData, updateSettings } from '../lib/db'
import { translate, type TranslationKey } from '../lib/i18n'
import type { Language } from '../types'

export default function SettingsScreen({ data, settings, refresh, notify }: ScreenProps) {
  const language = settings.language
  const t = (key: TranslationKey, vars?: Record<string, string | number>) => translate(language, key, vars)
  const [showConfirmDemo, setShowConfirmDemo] = useState(false)

  async function changeLanguage(next: Language) {
    await updateSettings({ language: next })
    await refresh()
  }

  async function changeOverdueDays(event: ChangeEvent<HTMLInputElement>) {
    const value = Number(event.target.value)
    if (Number.isInteger(value) && value >= 1 && value <= 365) {
      await updateSettings({ overdueDays: value })
      await refresh()
    }
  }

  async function changeMotion(event: ChangeEvent<HTMLInputElement>) {
    await updateSettings({ reducedMotion: event.target.checked })
    await refresh()
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const backup = parseBackup(await file.text())
      await replaceAllData(backup.data)
      await refresh()
      notify('settings.importSuccess')
    } catch {
      notify('settings.importInvalid')
    } finally {
      event.target.value = ''
    }
  }

  async function loadDemo() {
    setShowConfirmDemo(true)
  }

  async function confirmLoadDemo() {
    setShowConfirmDemo(false)
    await replaceAllData(buildDemoData())
    await refresh()
    notify('settings.demoLoaded')
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-ember">{t('settings.title')}</h2>
        <p className="text-sm text-muted">{t('settings.description')}</p>
      </div>

      <section className="card space-y-4">
        <h3 className="section-title">{t('settings.appearance')}</h3>
        <div>
          <p className="label">{t('settings.language')}</p>
          <div className="grid grid-cols-2 gap-2">
            {(['en', 'am'] as Language[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={language === option}
                onClick={() => changeLanguage(option)}
                className={language === option ? 'btn-primary' : 'btn-secondary'}
              >
                {t(option === 'en' ? 'language.en' : 'language.am')}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="overdue-days">
            {t('settings.overdueDays')}
          </label>
          <input
            id="overdue-days"
            type="number"
            min={1}
            max={365}
            inputMode="numeric"
            className="input"
            value={settings.overdueDays}
            onChange={changeOverdueDays}
          />
          <p className="mt-1 text-xs text-muted">{t('settings.overdueHelp')}</p>
        </div>
        <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-wand/25 bg-night/50 px-3">
          <span className="text-sm text-fog">{t('settings.reducedMotion')}</span>
          <input
            type="checkbox"
            className="h-6 w-6 accent-flame"
            checked={settings.reducedMotion}
            onChange={changeMotion}
          />
        </label>
      </section>

      <section className="card space-y-3">
        <h3 className="section-title">{t('settings.backup')}</h3>
        <button type="button" className="btn-secondary w-full" onClick={() => exportJson(data)}>
          {t('settings.exportJson')}
        </button>
        <button type="button" className="btn-secondary w-full" onClick={() => downloadCsv(data)}>
          {t('settings.exportCsv')}
        </button>
        <label htmlFor="import-json" className="btn-secondary w-full cursor-pointer">
          {t('settings.importJson')}
        </label>
        <input
          id="import-json"
          type="file"
          accept="application/json,.json"
          className="sr-only"
          onChange={handleImport}
        />
      </section>

      <section className="card space-y-3">
        <h3 className="section-title">{t('settings.demo')}</h3>
        <button type="button" className="btn-primary w-full" onClick={loadDemo}>
          {t('settings.loadDemo')}
        </button>
      </section>

      <ConfirmModal
        isOpen={showConfirmDemo}
        title={t('settings.loadDemo')}
        message={t('settings.confirmDemo')}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmLoadDemo}
        onCancel={() => setShowConfirmDemo(false)}
      />
    </div>
  )
}
