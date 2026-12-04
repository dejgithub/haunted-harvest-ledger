import { formatDate, formatMoney } from '../lib/format'
import { translate } from '../lib/i18n'
import type { CustomerDebt, Language } from '../types'

interface Props {
  debt: CustomerDebt
  language: Language
}

export default function TombstoneCard({ debt, language }: Props) {
  return (
    <article className="rounded-t-[45%] rounded-b-2xl border border-wand/30 bg-gradient-to-b from-crypt to-night px-5 pb-4 pt-9 text-center shadow-candle">
      <p className="text-xs tracking-[0.2em] text-wand">{translate(language, 'graveyard.rip')}</p>
      <h3 className="mt-1 truncate text-lg font-bold text-ember">{debt.customer.name}</h3>
      <div className="mt-3 grid grid-cols-2 gap-2 text-left">
        <div className="soft-card">
          <p className="text-[11px] text-muted">{translate(language, 'graveyard.creditTotal')}</p>
          <p className="text-sm font-semibold tabular-nums text-fog">
            {formatMoney(debt.creditTotalCents, language)}
          </p>
        </div>
        <div className="soft-card">
          <p className="text-[11px] text-muted">{translate(language, 'graveyard.paidTotal')}</p>
          <p className="text-sm font-semibold tabular-nums text-fog">
            {formatMoney(debt.paidCents, language)}
          </p>
        </div>
      </div>
      {debt.settledAt && (
        <p className="mt-3 text-xs text-muted">
          {translate(language, 'graveyard.settledOn')}: {formatDate(debt.settledAt, language)}
        </p>
      )}
    </article>
  )
}
