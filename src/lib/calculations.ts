import type {
  CandleLevel,
  Customer,
  CustomerDebt,
  DashboardSummary,
  GhostLevel,
  LedgerData,
  Payment,
  PeriodTotals,
  Settings,
  TopItem,
  Transaction,
} from '../types'
import { addDays, toDateKey } from './format'

const DAY_MS = 86_400_000

function safeSum(values: number[]): number {
  return values.reduce((total, value) => {
    const safe = Number.isFinite(value) ? value : 0
    const next = total + safe
    return Number.isFinite(next) && next >= 0 ? next : total
  }, 0)
}

function byDateThenId<T extends { date: string; id: string }>(a: T, b: T): number {
  return a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
}

export function customerBalanceCents(data: LedgerData, customerId: string): number {
  const credit = safeSum(
    data.transactions
      .filter((t) => t.type === 'credit_sale' && t.customerId === customerId)
      .map((t) => t.amountCents),
  )
  const paid = safeSum(
    data.payments.filter((p) => p.customerId === customerId).map((p) => p.amountCents),
  )
  return Math.max(0, credit - paid)
}

export function canRecordPayment(data: LedgerData, customerId: string, amountCents: number): boolean {
  return (
    Number.isSafeInteger(amountCents) &&
    amountCents > 0 &&
    amountCents <= customerBalanceCents(data, customerId)
  )
}

function ghostLevelFor(overdueDays: number, threshold: number): GhostLevel {
  if (overdueDays <= threshold) return 0
  const excess = overdueDays - threshold
  if (excess <= 6) return 1
  if (excess <= 30) return 2
  return 3
}

export function getCustomerDebts(
  data: LedgerData,
  now: Date = new Date(),
  threshold = data.settings.overdueDays,
): CustomerDebt[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  return data.customers
    .map((customer): CustomerDebt => {
      const creditSales = data.transactions
        .filter((t) => t.type === 'credit_sale' && t.customerId === customer.id)
        .sort(byDateThenId)
      const payments = data.payments
        .filter((p) => p.customerId === customer.id)
        .sort(byDateThenId)

      const creditTotalCents = safeSum(creditSales.map((t) => t.amountCents))
      const paidCents = safeSum(payments.map((p) => p.amountCents))
      const balanceCents = Math.max(0, creditTotalCents - paidCents)

      let paymentIndex = 0
      let paymentRemaining = payments[paymentIndex]?.amountCents ?? 0
      let oldestUnpaidDate: string | undefined

      for (const sale of creditSales) {
        let allocated = 0
        while (paymentRemaining > 0 && allocated < sale.amountCents) {
          const take = Math.min(paymentRemaining, sale.amountCents - allocated)
          allocated += take
          paymentRemaining -= take
          if (paymentRemaining === 0) {
            paymentIndex += 1
            paymentRemaining = payments[paymentIndex]?.amountCents ?? 0
          }
        }
        if (allocated < sale.amountCents && !oldestUnpaidDate) {
          oldestUnpaidDate = sale.date
        }
      }

      const overdueDays = oldestUnpaidDate
        ? Math.max(0, Math.floor((today.getTime() - new Date(`${oldestUnpaidDate}T00:00:00`).getTime()) / DAY_MS))
        : 0
      const isOverdue = balanceCents > 0 && overdueDays > threshold
      const ghostLevel = isOverdue ? ghostLevelFor(overdueDays, threshold) : 0
      const paymentDates = payments.map((p) => p.date).sort()
      const creditDates = creditSales.map((t) => t.date).sort()
      const settledAt = creditTotalCents > 0 && balanceCents === 0
        ? paymentDates[paymentDates.length - 1] ?? creditDates[creditDates.length - 1]
        : undefined

      return {
        customer,
        balanceCents,
        creditTotalCents,
        paidCents,
        oldestUnpaidDate,
        overdueDays,
        isOverdue,
        ghostLevel,
        settledAt,
      }
    })
    .sort((a, b) => a.customer.name.localeCompare(b.customer.name))
}

function periodTotals(data: LedgerData, startKey: string, endKey: string): PeriodTotals {
  const inPeriod = data.transactions.filter((t) => t.date >= startKey && t.date <= endKey)
  const incomeCents = safeSum(
    inPeriod
      .filter((t) => t.type === 'sale' || t.type === 'credit_sale')
      .map((t) => t.amountCents),
  )
  const expenseCents = safeSum(
    inPeriod.filter((t) => t.type === 'expense').map((t) => t.amountCents),
  )
  return {
    incomeCents,
    expenseCents,
    profitCents: incomeCents - expenseCents,
    count: inPeriod.length,
  }
}

function candlesFor(profitCents: number, incomeCents: number): CandleLevel {
  if (profitCents > 0 && incomeCents > 0 && profitCents >= incomeCents / 4) return 3
  if (profitCents > 0) return 2
  if (profitCents === 0) return 1
  return 0
}

export function getDashboardSummary(
  data: LedgerData,
  now: Date = new Date(),
): DashboardSummary {
  const nowKey = toDateKey(now)
  const weekStart = addDays(now, -((now.getDay() + 6) % 7))
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  const today = periodTotals(data, nowKey, nowKey)
  const week = periodTotals(data, toDateKey(weekStart), nowKey)
  const month = periodTotals(data, toDateKey(monthStart), nowKey)

  const grouped = new Map<string, TopItem>()
  for (const tx of data.transactions) {
    if (tx.type === 'expense') continue
    const key = tx.item.trim().toLocaleLowerCase()
    const existing = grouped.get(key)
    if (existing) {
      existing.amountCents += tx.amountCents
      existing.count += 1
    } else {
      grouped.set(key, { item: tx.item.trim(), amountCents: tx.amountCents, count: 1 })
    }
  }

  const topItems = [...grouped.values()]
    .sort((a, b) => b.amountCents - a.amountCents || a.item.localeCompare(b.item))
    .slice(0, 5)

  const totalOwedCents = safeSum(
    getCustomerDebts(data, now).map((debt) => debt.balanceCents),
  )

  return {
    today,
    week,
    month,
    totalOwedCents,
    topItems,
    litCandles: candlesFor(month.profitCents, month.incomeCents),
  }
}

export function getRecentTransactions(data: LedgerData, limit = 8): Transaction[] {
  return [...data.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}

export function applyTransaction(data: LedgerData, transaction: Transaction): LedgerData {
  return { ...data, transactions: [...data.transactions, transaction] }
}

export function reverseTransaction(data: LedgerData, transactionId: string): LedgerData {
  return {
    ...data,
    transactions: data.transactions.filter((t) => t.id !== transactionId),
  }
}

export function applyPayment(data: LedgerData, payment: Payment): LedgerData {
  return { ...data, payments: [...data.payments, payment] }
}

export function reversePayment(data: LedgerData, paymentId: string): LedgerData {
  return { ...data, payments: data.payments.filter((p) => p.id !== paymentId) }
}

export function ensureCustomer(data: LedgerData, customer: Customer): LedgerData {
  if (data.customers.some((c) => c.id === customer.id)) return data
  return { ...data, customers: [...data.customers, customer] }
}

export function normalizeSettings(settings: Settings): Settings {
  return {
    language: settings.language === 'am' ? 'am' : 'en',
    overdueDays:
      Number.isInteger(settings.overdueDays) && settings.overdueDays >= 1 && settings.overdueDays <= 365
        ? settings.overdueDays
        : 14,
    reducedMotion: Boolean(settings.reducedMotion),
  }
}
