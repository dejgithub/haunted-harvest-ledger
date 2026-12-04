export type TransactionType = 'sale' | 'expense' | 'credit_sale'
export type Language = 'en' | 'am'
export type Screen = 'dashboard' | 'record' | 'debts' | 'graveyard' | 'settings'
export type GhostLevel = 0 | 1 | 2 | 3
export type CandleLevel = 0 | 1 | 2 | 3

export interface Customer {
  id: string
  name: string
  createdAt: string
}

export interface Transaction {
  id: string
  type: TransactionType
  amountCents: number
  item: string
  customerId?: string
  date: string
  note: string
  createdAt: string
}

export interface Payment {
  id: string
  customerId: string
  amountCents: number
  date: string
  note: string
  createdAt: string
}

export interface Settings {
  language: Language
  overdueDays: number
  reducedMotion: boolean
}

export interface LedgerData {
  customers: Customer[]
  transactions: Transaction[]
  payments: Payment[]
  settings: Settings
}

export interface BackupFile {
  format: 'haunted-harvest-ledger'
  version: 1
  exportedAt: string
  data: LedgerData
}

export interface CustomerDebt {
  customer: Customer
  balanceCents: number
  creditTotalCents: number
  paidCents: number
  oldestUnpaidDate?: string
  overdueDays: number
  isOverdue: boolean
  ghostLevel: GhostLevel
  settledAt?: string
}

export interface PeriodTotals {
  incomeCents: number
  expenseCents: number
  profitCents: number
  count: number
}

export interface TopItem {
  item: string
  amountCents: number
  count: number
}

export interface DashboardSummary {
  today: PeriodTotals
  week: PeriodTotals
  month: PeriodTotals
  totalOwedCents: number
  topItems: TopItem[]
  litCandles: CandleLevel
}

export interface SettingsRecord extends Settings {
  key: 'app'
}

export const BACKUP_FORMAT = 'haunted-harvest-ledger' as const
export const BACKUP_VERSION = 1 as const
export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  overdueDays: 14,
  reducedMotion: false,
}

export function emptyLedgerData(): LedgerData {
  return {
    customers: [],
    transactions: [],
    payments: [],
    settings: { ...DEFAULT_SETTINGS },
  }
}
