import { useMemo } from 'react'
import TombstoneCard from '../components/TombstoneCard'
import type { ScreenProps } from '../app-types'
import { getCustomerDebts } from '../lib/calculations'
import { translate } from '../lib/i18n'

export default function GraveyardScreen({ data, settings }: ScreenProps) {
  const language = settings.language
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const settled = useMemo(
    () =>
      getCustomerDebts(data, new Date(), settings.overdueDays).filter(
        (debt) => debt.creditTotalCents > 0 && debt.balanceCents === 0,
      ),
    [data, settings.overdueDays],
  )

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-ember">{t('graveyard.title')}</h2>
        <p className="text-sm text-muted">{t('graveyard.description')}</p>
      </div>

      {settled.length === 0 ? (
        <div className="card text-center text-sm text-muted">{t('graveyard.empty')}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {settled.map((debt) => (
            <TombstoneCard key={debt.customer.id} debt={debt} language={language} />
          ))}
        </div>
      )}
    </div>
  )
}
