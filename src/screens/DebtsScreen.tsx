import { useMemo, useState } from 'react'
import AmountField from '../components/AmountField'
import GhostBadge from '../components/GhostBadge'
import type { ScreenProps } from '../app-types'
import { canRecordPayment, getCustomerDebts } from '../lib/calculations'
import { makeId, savePayment } from '../lib/db'
import { formatDate, formatMoney, parseAmountToCents, toDateKey } from '../lib/format'
import { translate, type TranslationKey } from '../lib/i18n'

export default function DebtsScreen({ data, settings, refresh, notify }: ScreenProps) {
  const language = settings.language
  const t = (key: TranslationKey, vars?: Record<string, string | number>) => translate(language, key, vars)
  const debts = useMemo(
    () =>
      getCustomerDebts(data, new Date(), settings.overdueDays).filter(
        (debt) => debt.creditTotalCents > 0 && debt.balanceCents > 0,
      ),
    [data, settings.overdueDays],
  )
  const [activeId, setActiveId] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(toDateKey(new Date()))
  const [note, setNote] = useState('')
  const [error, setError] = useState<TranslationKey | null>(null)

  async function handlePay(customerId: string) {
    const cents = parseAmountToCents(amount)
    if (cents === null || !canRecordPayment(data, customerId, cents)) {
      setError('debts.paymentError')
      return
    }
    await savePayment({
      id: makeId(),
      customerId,
      amountCents: cents,
      date,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    })
    setActiveId(null)
    setAmount('')
    setNote('')
    setError(null)
    await refresh()
    notify('debts.paymentSaved')
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-ember">{t('debts.title')}</h2>
        <p className="text-sm text-muted">{t('debts.description')}</p>
      </div>

      {debts.length === 0 ? (
        <div className="card text-center text-sm text-muted">{t('debts.empty')}</div>
      ) : (
        <div className="space-y-3">
          {debts.map((debt) => {
            const active = activeId === debt.customer.id
            return (
              <article key={debt.customer.id} className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-fog">{debt.customer.name}</h3>
                    <p className="text-xs text-muted">
                      {t('debts.creditTotal')}: {formatMoney(debt.creditTotalCents, language)} · {t('debts.paidTotal')}: {formatMoney(debt.paidCents, language)}
                    </p>
                  </div>
                  {debt.isOverdue && debt.ghostLevel > 0 && (
                    <GhostBadge level={debt.ghostLevel} days={debt.overdueDays} language={language} />
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl bg-night/60 p-3">
                  <span className="text-sm text-muted">{t('debts.balance')}</span>
                  <span className="text-xl font-bold tabular-nums text-ember">
                    {formatMoney(debt.balanceCents, language)}
                  </span>
                </div>
                {debt.oldestUnpaidDate && (
                  <p className="text-xs text-muted">{formatDate(debt.oldestUnpaidDate, language)}</p>
                )}

                <button
                  type="button"
                  aria-expanded={active}
                  className={active ? 'btn-secondary w-full' : 'btn-primary w-full'}
                  onClick={() => {
                    setActiveId(active ? null : debt.customer.id)
                    setAmount('')
                    setNote('')
                    setError(null)
                  }}
                >
                  {t('debts.recordPayment')}
                </button>

                {active && (
                  <div className="space-y-3 rounded-xl border border-wand/20 bg-night/50 p-3">
                    <p className="text-sm font-medium text-muted">
                      {t('debts.activePayment', { customer: debt.customer.name })}
                    </p>
                    <AmountField
                      id={`pay-${debt.customer.id}`}
                      label={t('debts.paymentAmount')}
                      value={amount}
                      onChange={setAmount}
                      error={error ? t(error) : undefined}
                    />
                    <div>
                      <label className="label" htmlFor={`pay-date-${debt.customer.id}`}>
                        {t('debts.paymentDate')}
                      </label>
                      <input
                        id={`pay-date-${debt.customer.id}`}
                        type="date"
                        className="input"
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor={`pay-note-${debt.customer.id}`}>
                        {t('debts.paymentNote')}
                      </label>
                      <input
                        id={`pay-note-${debt.customer.id}`}
                        className="input"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                      />
                    </div>
                    <button type="button" className="btn-primary w-full" onClick={() => handlePay(debt.customer.id)}>
                      {t('debts.pay')}
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
