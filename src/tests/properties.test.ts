import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  applyTransaction,
  customerBalanceCents,
  getCustomerDebts,
  getDashboardSummary,
  normalizeSettings,
  reverseTransaction,
} from '../lib/calculations'
import { createBackup, normalizeLedgerData, parseBackup } from '../lib/backup'
import {
  emptyLedgerData,
  type Customer,
  type LedgerData,
  type Payment,
  type Settings,
  type Transaction,
  type TransactionType,
} from '../types'

const customer: Customer = { id: 'c1', name: 'Aster', createdAt: '2026-01-01T00:00:00.000Z' }
const dateFor = (day: number) => `2026-11-${String(((day % 28) + 1)).padStart(2, '0')}`
const idArb = fc.stringOf(fc.constantFrom('a', 'b', 'c', '1', '2', '3'), { minLength: 1, maxLength: 8 })

function creditSale(id: string, amountCents: number, date: string): Transaction {
  return { id, type: 'credit_sale', amountCents, item: 'Maize', customerId: customer.id, date, note: '', createdAt: `${date}T09:00:00.000Z` }
}

function anyTransaction(id: string, type: TransactionType, amountCents: number, date: string): Transaction {
  return {
    id,
    type,
    amountCents,
    item: 'Crop',
    customerId: type === 'credit_sale' ? customer.id : undefined,
    date,
    note: '',
    createdAt: `${date}T09:00:00.000Z`,
  }
}

describe('property invariants', () => {
  it('balance always equals credit sales minus payments', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1_000, max: 5_000 }), { minLength: 1, maxLength: 6 }),
        fc.array(fc.integer({ min: 1, max: 100 }), { maxLength: 8 }),
        (saleAmounts, paymentAmounts) => {
          const data: LedgerData = {
            ...emptyLedgerData(),
            customers: [customer],
            transactions: saleAmounts.map((amount, i) => creditSale(`s${i}`, amount, dateFor(i))),
            payments: paymentAmounts.map((amount, i): Payment => ({
              id: `p${i}`,
              customerId: customer.id,
              amountCents: amount,
              date: dateFor(i + 10),
              note: '',
              createdAt: '2026-11-27T09:00:00.000Z',
            })),
          }
          const expected =
            saleAmounts.reduce((sum, amount) => sum + amount, 0) -
            paymentAmounts.reduce((sum, amount) => sum + amount, 0)
          const debt = getCustomerDebts(data)[0]
          return debt.balanceCents === expected && debt.paidCents === paymentAmounts.reduce((sum, amount) => sum + amount, 0)
        },
      ),
      { numRuns: 200 },
    )
  })

  it('applying then reversing a transaction restores the original balance', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 10_000 }), { maxLength: 6 }),
        fc.constantFrom<TransactionType>('sale', 'expense', 'credit_sale'),
        fc.integer({ min: 1, max: 10_000 }),
        (amounts, type, amount) => {
          const data: LedgerData = {
            ...emptyLedgerData(),
            customers: [customer],
            transactions: amounts.map((value, i) => creditSale(`s${i}`, value, dateFor(i))),
          }
          const before = customerBalanceCents(data, customer.id)
          const transaction = anyTransaction('new', type, amount, dateFor(20))
          const applied = applyTransaction(data, transaction)
          const reversed = reverseTransaction(applied, transaction.id)
          return customerBalanceCents(reversed, customer.id) === before
        },
      ),
      { numRuns: 200 },
    )
  })

  it('totals stay finite and non-negative for valid sequences', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.constantFrom<TransactionType>('sale', 'expense', 'credit_sale'),
            fc.integer({ min: 1, max: 5_000 }),
            fc.integer({ min: 0, max: 27 }),
          ),
          { maxLength: 20 },
        ),
        fc.array(fc.integer({ min: 1, max: 50 }), { maxLength: 8 }),
        (inputs, paymentAmounts) => {
          const data: LedgerData = {
            ...emptyLedgerData(),
            customers: [customer],
            transactions: [
              creditSale('base', 10_000, '2026-11-01'),
              ...inputs.map(([type, amount, day], i) => anyTransaction(`t${i}`, type, amount, dateFor(day))),
            ],
            payments: paymentAmounts.map((amount, i): Payment => ({
              id: `p${i}`,
              customerId: customer.id,
              amountCents: amount,
              date: dateFor(20),
              note: '',
              createdAt: '2026-11-27T09:00:00.000Z',
            })),
          }
          const summary = getDashboardSummary(data, new Date('2026-11-27T12:00:00'))
          const balance = customerBalanceCents(data, customer.id)
          return (
            Number.isFinite(summary.today.incomeCents) &&
            Number.isFinite(summary.week.expenseCents) &&
            Number.isFinite(summary.month.profitCents) &&
            Number.isFinite(summary.totalOwedCents) &&
            summary.today.incomeCents >= 0 &&
            summary.week.expenseCents >= 0 &&
            summary.totalOwedCents >= 0 &&
            balance >= 0 &&
            Number.isFinite(balance)
          )
        },
      ),
      { numRuns: 200 },
    )
  })

  it('JSON export then import returns identical data', () => {
    const settingsArb: fc.Arbitrary<Settings> = fc.record({
      language: fc.constantFrom<'en' | 'am'>('en', 'am'),
      overdueDays: fc.integer({ min: 1, max: 365 }),
      reducedMotion: fc.boolean(),
    })
    const txArb: fc.Arbitrary<Transaction> = fc.record({
      id: idArb,
      type: fc.constantFrom<TransactionType>('sale', 'expense', 'credit_sale'),
      amountCents: fc.integer({ min: 1, max: 100_000 }),
      item: fc.string({ maxLength: 12 }),
      date: fc.integer({ min: 1, max: 28 }).map(dateFor),
      note: fc.string({ maxLength: 12 }),
      createdAt: fc.constant('2026-11-27T09:00:00.000Z'),
      customerId: fc.constantFrom('pc1', 'pc2', 'pc3'),
    })
    const paymentArb: fc.Arbitrary<Payment> = fc.record({
      id: idArb,
      customerId: fc.constantFrom('pc1', 'pc2', 'pc3'),
      amountCents: fc.integer({ min: 1, max: 100_000 }),
      date: fc.integer({ min: 1, max: 28 }).map(dateFor),
      note: fc.string({ maxLength: 12 }),
      createdAt: fc.constant('2026-11-27T09:00:00.000Z'),
    })
    const customersArb: fc.Arbitrary<Customer[]> = fc.constant([
      { id: 'pc1', name: 'Aster', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'pc2', name: 'Biruk', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'pc3', name: 'Chala', createdAt: '2026-01-01T00:00:00.000Z' },
    ])

    fc.assert(
      fc.property(
        customersArb,
        fc.array(txArb, { maxLength: 8 }),
        fc.array(paymentArb, { maxLength: 8 }),
        settingsArb,
        (customers, transactions, payments, settings) => {
          const data: LedgerData = { customers, transactions, payments, settings: normalizeSettings(settings) }
          const backup = createBackup(data)
          const restored = parseBackup(JSON.stringify(backup)).data
          expect(restored).toEqual(normalizeLedgerData(data))
          return true
        },
      ),
      { numRuns: 200 },
    )
  })
})
