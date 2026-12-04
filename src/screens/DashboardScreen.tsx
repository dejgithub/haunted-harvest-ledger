import { useMemo } from 'react'
import CandleRow from '../components/CandleRow'
import SummaryCard from '../components/SummaryCard'
import type { ScreenProps } from '../app-types'
import { getDashboardSummary } from '../lib/calculations'
import { formatMoney } from '../lib/format'
import { translate } from '../lib/i18n'
import type { PeriodTotals } from '../types'

interface PeriodBlockProps {
  label: string
  totals: PeriodTotals
  language: ScreenProps['settings']['language']
}

function PeriodBlock({ label, totals, language }: PeriodBlockProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  return (
    <div className="soft-card">
      <p className="mb-2 text-sm font-semibold text-ember">{label}</p>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">{t('common.income')}</dt>
          <dd className="tabular-nums text-fog">{formatMoney(totals.incomeCents, language)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">{t('common.expenses')}</dt>
          <dd className="tabular-nums text-danger">{formatMoney(totals.expenseCents, language)}</dd>
        </div>
        <div className="flex justify-between gap-2 border-t border-wand/20 pt-1">
          <dt className="font-medium text-muted">{t('common.profit')}</dt>
          <dd className={`tabular-nums font-semibold ${totals.profitCents < 0 ? 'text-danger' : 'text-ember'}`}>
            {formatMoney(totals.profitCents, language)}
          </dd>
        </div>
      </dl>
    </div>
  )
}

export default function DashboardScreen({ data, settings }: ScreenProps) {
  const summary = useMemo(() => getDashboardSummary(data, new Date()), [data])
  const language = settings.language
  const t = (key: Parameters<typeof translate>[1], vars?: Parameters<typeof translate>[2]) =>
    translate(language, key, vars)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-ember">{t('dashboard.title')}</h2>
        <p className="text-sm text-muted">{t('dashboard.description')}</p>
      </div>

      {data.transactions.length === 0 && (
        <div className="card text-center text-sm text-muted">{t('dashboard.empty')}</div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <PeriodBlock label={t('common.today')} totals={summary.today} language={language} />
        <PeriodBlock label={t('common.week')} totals={summary.week} language={language} />
        <PeriodBlock label={t('common.month')} totals={summary.month} language={language} />
      </div>

      <SummaryCard
        label={t('common.totalOwed')}
        value={formatMoney(summary.totalOwedCents, language)}
        detail={`${data.transactions.length} ${t('dashboard.transactions')}`}
        tone="good"
      />

      <CandleRow lit={summary.litCandles} language={language} />

      <section className="card">
        <h2 className="section-title">{t('common.topItems')}</h2>
        {summary.topItems.length === 0 ? (
          <p className="text-sm text-muted">{t('dashboard.topItemsEmpty')}</p>
        ) : (
          <ul className="divide-y divide-wand/15">
            {summary.topItems.map((item) => (
              <li key={item.item.toLocaleLowerCase()} className="flex items-center justify-between gap-3 py-2">
                <span className="truncate text-sm text-fog">{item.item}</span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-semibold tabular-nums text-ember">
                    {formatMoney(item.amountCents, language)}
                  </span>
                  <span className="block text-[11px] text-muted">
                    {item.count} {t('common.count')}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
