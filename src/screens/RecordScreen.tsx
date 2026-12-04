import { useState } from 'react'
import AmountField from '../components/AmountField'
import type { ScreenProps } from '../app-types'
import { getRecentTransactions } from '../lib/calculations'
import { makeId, saveCustomerIfMissing, saveTransaction } from '../lib/db'
import { formatDate, parseAmountToCents, toDateKey } from '../lib/format'
import { translate, type TranslationKey, type TranslationVars } from '../lib/i18n'
import type { TransactionType } from '../types'

const types: { id: TransactionType; label: TranslationKey }[] = [
  { id: 'sale', label: 'record.sale' },
  { id: 'expense', label: 'record.expense' },
  { id: 'credit_sale', label: 'record.creditSale' },
]

const typeLabels: Record<TransactionType, TranslationKey> = {
  sale: 'record.sale',
  expense: 'record.expense',
  credit_sale: 'record.creditSale',
}

export default function RecordScreen({ data, settings, refresh, notify }: ScreenProps) {
  const language = settings.language
  const t = (key: TranslationKey, vars?: TranslationVars) => translate(language, key, vars)
  const [type, setType] = useState<TransactionType>('sale')
  const [amount, setAmount] = useState('')
  const [item, setItem] = useState('')
  const [customer, setCustomer] = useState('')
  const [date, setDate] = useState(toDateKey(new Date()))
  const [note, setNote] = useState('')
  const [error, setError] = useState<{ key: TranslationKey; vars?: TranslationVars } | null>(null)

  const recent = getRecentTransactions(data, 8)

  async function handleSave() {
    setError(null)
    const amountCents = parseAmountToCents(amount)
    if (amountCents === null) return setError({ key: 'record.errorAmount' })
    if (!item.trim()) return setError({ key: 'record.errorItem' })
    if (type === 'credit_sale' && !customer.trim()) return setError({ key: 'record.errorCustomer' })

    let customerId: string | undefined
    if (type === 'credit_sale') {
      const name = customer.trim()
      const existing = data.customers.find(
        (c) => c.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
      if (existing) {
        customerId = existing.id
      } else {
        customerId = makeId()
        await saveCustomerIfMissing({ id: customerId, name, createdAt: new Date().toISOString() })
      }
    }

    await saveTransaction({
      id: makeId(),
      type,
      amountCents,
      item: item.trim(),
      customerId,
      date,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    })

    setAmount('')
    setItem('')
    setCustomer('')
    setNote('')
    await refresh()
    notify('common.saved')
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-ember">{t('record.title')}</h2>
        <p className="text-sm text-muted">{t('record.description')}</p>
      </div>

      <section className="card space-y-4">
        <div>
          <p className="label">{t('record.type')}</p>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('record.type')}>
            {types.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={type === option.id}
                onClick={() => setType(option.id)}
                className={`btn min-h-12 px-2 text-xs sm:text-sm ${
                  type === option.id
                    ? 'bg-flame text-night'
                    : 'border border-wand/30 bg-night/50 text-muted hover:text-fog'
                }`}
              >
                {t(option.label)}
              </button>
            ))}
          </div>
        </div>

        <AmountField
          id="tx-amount"
          label={t('common.amount')}
          value={amount}
          onChange={setAmount}
          placeholder={t('record.amountPlaceholder')}
          error={error?.key === 'record.errorAmount' ? t(error.key, error.vars) : undefined}
        />

        <div>
          <label className="label" htmlFor="tx-item">
            {t('common.item')}
          </label>
          <input
            id="tx-item"
            className={`input ${error?.key === 'record.errorItem' ? 'border-danger' : ''}`}
            value={item}
            onChange={(event) => setItem(event.target.value)}
            placeholder={t('record.itemPlaceholder')}
            aria-invalid={error?.key === 'record.errorItem'}
            aria-describedby={error?.key === 'record.errorItem' ? 'tx-item-error' : undefined}
          />
          {error?.key === 'record.errorItem' && (
            <p id="tx-item-error" className="mt-1 text-sm text-danger">{t(error.key, error.vars)}</p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="tx-customer">
            {t('common.customer')}
            {type !== 'credit_sale' && <span className="text-muted"> · {t('common.optional')}</span>}
          </label>
          <input
            id="tx-customer"
            list="customer-options"
            className={`input ${error?.key === 'record.errorCustomer' ? 'border-danger' : ''}`}
            value={customer}
            onChange={(event) => setCustomer(event.target.value)}
            placeholder={t('record.customerPlaceholder')}
            aria-invalid={error?.key === 'record.errorCustomer'}
            aria-describedby={error?.key === 'record.errorCustomer' ? 'tx-customer-error' : undefined}
          />
          <datalist id="customer-options">
            {data.customers.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          {type === 'credit_sale' && <p className="mt-1 text-xs text-muted">{t('record.customerHint')}</p>}
          {error?.key === 'record.errorCustomer' && (
            <p id="tx-customer-error" className="mt-1 text-sm text-danger">{t(error.key, error.vars)}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="tx-date">
              {t('common.date')}
            </label>
            <input
              id="tx-date"
              type="date"
              className="input"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="tx-note">
              {t('common.note')}
            </label>
            <input
              id="tx-note"
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('record.notePlaceholder')}
            />
          </div>
        </div>

        <button type="button" className="btn-primary w-full" onClick={handleSave}>
          {t('common.save')}
        </button>
      </section>

      <section className="card">
        <h2 className="section-title">{t('record.recent')}</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">{t('record.empty')}</p>
        ) : (
          <ul className="divide-y divide-wand/15">
            {recent.map((tx) => {
              const customerName = data.customers.find((c) => c.id === tx.customerId)?.name
              return (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-fog">{tx.item}</p>
                    <p className="truncate text-xs text-muted">
                      {t(typeLabels[tx.type])} · {formatDate(tx.date, language)}
                      {customerName ? ` · ${customerName}` : ''}
                    </p>
                  </div>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${tx.type === 'expense' ? 'text-danger' : 'text-ember'}`}>
                    {tx.type === 'expense' ? '−' : ''}
                    {(tx.amountCents / 100).toLocaleString(language === 'am' ? 'am-ET' : 'en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
