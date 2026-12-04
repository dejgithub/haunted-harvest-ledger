import { describe, expect, it } from 'vitest'
import {
  canRecordPayment,
  customerBalanceCents,
  getCustomerDebts,
  getDashboardSummary,
} from '../lib/calculations'
import { emptyLedgerData, type LedgerData, type TransactionType } from '../types'

const CUSTOMER = { id: 'c1', name: 'Aster', createdAt: '2026-01-01T00:00:00.000Z' }
const NOW = new Date('2026-11-27T12:00:00')

function sale(id: string, amountCents: number, date: string, customerId = CUSTOMER.id): LedgerData['transactions'][number] {
  return { id, type: 'credit_sale', amountCents, item: 'Maize', customerId, date, note: '', createdAt: `${date}T09:00:00.000Z` }
}

function payment(id: string, amountCents: number, date: string): LedgerData['payments'][number] {
  return { id, customerId: CUSTOMER.id, amountCents, date, note: '', createdAt: `${date}T09:00:00.000Z` }
}

function tx(id: string, type: TransactionType, amountCents: number, date: string, item = 'Maize'): LedgerData['transactions'][number] {
  return { id, type, amountCents, item, date, note: '', createdAt: `${date}T09:00:00.000Z` }
}

describe('customer balances', () => {
  it('subtracts partial and full payments from credit sales', () => {
    const data: LedgerData = {
      ...emptyLedgerData(),
      customers: [CUSTOMER],
      transactions: [sale('s1', 10_000, '2026-11-01')],
      payments: [payment('p1', 3_000, '2026-11-10'), payment('p2', 7_000, '2026-11-20')],
    }

    expect(customerBalanceCents(data, CUSTOMER.id)).toBe(0)
    const debt = getCustomerDebts(data, NOW)[0]
    expect(debt.creditTotalCents).toBe(10_000)
    expect(debt.paidCents).toBe(10_000)
    expect(debt.settledAt).toBe('2026-11-20')
  })

  it('rejects a payment larger than the balance', () => {
    const data: LedgerData = {
      ...emptyLedgerData(),
      customers: [CUSTOMER],
      transactions: [sale('s1', 5_000, '2026-11-01')],
    }

    expect(canRecordPayment(data, CUSTOMER.id, 5_000)).toBe(true)
    expect(canRecordPayment(data, CUSTOMER.id, 5_001)).toBe(false)
    expect(canRecordPayment(data, CUSTOMER.id, 0)).toBe(false)
  })

  it('classifies overdue debt from the oldest unallocated credit sale', () => {
    const data: LedgerData = {
      ...emptyLedgerData(),
      customers: [CUSTOMER],
      transactions: [sale('old', 10_000, '2026-10-18'), sale('new', 5_000, '2026-11-22')],
      payments: [payment('p1', 3_000, '2026-11-25')],
    }

    const debt = getCustomerDebts(data, NOW, 14)[0]
    expect(debt.balanceCents).toBe(12_000)
    expect(debt.oldestUnpaidDate).toBe('2026-10-18')
    expect(debt.overdueDays).toBe(40)
    expect(debt.isOverdue).toBe(true)
    expect(debt.ghostLevel).toBe(2)
  })

  it('does not mark recent debt as overdue', () => {
    const data: LedgerData = {
      ...emptyLedgerData(),
      customers: [CUSTOMER],
      transactions: [sale('s1', 4_000, '2026-11-22')],
    }

    const debt = getCustomerDebts(data, NOW, 14)[0]
    expect(debt.overdueDays).toBe(5)
    expect(debt.isOverdue).toBe(false)
    expect(debt.ghostLevel).toBe(0)
  })
})

describe('dashboard totals', () => {
  const data: LedgerData = {
    ...emptyLedgerData(),
    customers: [CUSTOMER],
    transactions: [
      tx('t1', 'sale', 1_000, '2026-11-27', 'Teff'),
      tx('t2', 'expense', 200, '2026-11-27', 'Transport'),
      tx('t3', 'sale', 1_500, '2026-11-24', 'Onion'),
      tx('t4', 'sale', 2_500, '2026-11-10', 'Maize'),
      sale('t5', 3_000, '2026-11-02'),
    ],
    payments: [payment('p1', 1_000, '2026-11-20')],
  }

  it('calculates today, week, and month periods', () => {
    const summary = getDashboardSummary(data, NOW)
    expect(summary.today).toMatchObject({ incomeCents: 1_000, expenseCents: 200, profitCents: 800 })
    expect(summary.week).toMatchObject({ incomeCents: 2_500, expenseCents: 200, profitCents: 2_300 })
    expect(summary.month).toMatchObject({ incomeCents: 8_000, expenseCents: 200, profitCents: 7_800 })
    expect(summary.totalOwedCents).toBe(2_000)
  })

  it('ranks top items by sales amount', () => {
    const summary = getDashboardSummary(data, NOW)
    expect(summary.topItems[0]).toMatchObject({ item: 'Maize', amountCents: 5_500, count: 2 })
  })

  it('dims candles as monthly profit falls', () => {
    expect(getDashboardSummary(data, NOW).litCandles).toBe(3)

    const modest: LedgerData = {
      ...data,
      transactions: [...data.transactions, tx('e1', 'expense', 7_000, '2026-11-26', 'Labor')],
    }
    expect(getDashboardSummary(modest, NOW).litCandles).toBe(2)

    const flat: LedgerData = {
      ...modest,
      transactions: [...modest.transactions, tx('e2', 'expense', 800, '2026-11-26', 'Labor')],
    }
    expect(getDashboardSummary(flat, NOW).litCandles).toBe(1)

    const loss: LedgerData = {
      ...flat,
      transactions: [...flat.transactions, tx('e3', 'expense', 100, '2026-11-26', 'Labor')],
    }
    expect(getDashboardSummary(loss, NOW).litCandles).toBe(0)
  })

  it('returns finite zero totals for empty data', () => {
    const summary = getDashboardSummary(emptyLedgerData(), NOW)
    expect(summary.today.profitCents).toBe(0)
    expect(summary.totalOwedCents).toBe(0)
    expect(summary.topItems).toEqual([])
    expect(Number.isFinite(summary.month.profitCents)).toBe(true)
  })
})
