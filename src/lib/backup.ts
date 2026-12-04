import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  type BackupFile,
  type Customer,
  type LedgerData,
  type Payment,
  type Settings,
  type Transaction,
} from '../types'
import { normalizeSettings } from './calculations'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())
}

function validCents(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0
}

function validText(value: unknown): value is string {
  return typeof value === 'string'
}

function isCustomer(value: unknown): value is Customer {
  return (
    isRecord(value) &&
    validId(value.id) &&
    validText(value.name) &&
    validText(value.createdAt)
  )
}

function isTransaction(value: unknown, customers: Customer[]): value is Transaction {
  if (!isRecord(value)) return false
  if (!validId(value.id) || !validCents(value.amountCents)) return false
  if (value.type !== 'sale' && value.type !== 'expense' && value.type !== 'credit_sale') return false
  if (!validText(value.item) || !validDate(value.date) || !validText(value.note)) return false
  if (!validText(value.createdAt)) return false
  if (value.customerId !== undefined && !validId(value.customerId)) return false
  if (value.type === 'credit_sale') {
    return typeof value.customerId === 'string' && customers.some((c) => c.id === value.customerId)
  }
  return true
}

function isPayment(value: unknown, customers: Customer[]): value is Payment {
  return (
    isRecord(value) &&
    validId(value.id) &&
    validId(value.customerId) &&
    customers.some((c) => c.id === value.customerId) &&
    validCents(value.amountCents) &&
    validDate(value.date) &&
    validText(value.note) &&
    validText(value.createdAt)
  )
}

function isSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false
  return (
    (value.language === 'en' || value.language === 'am') &&
    Number.isInteger(value.overdueDays) &&
    (value.overdueDays as number) >= 1 &&
    (value.overdueDays as number) <= 365 &&
    typeof value.reducedMotion === 'boolean'
  )
}

export function normalizeLedgerData(data: LedgerData): LedgerData {
  const sortById = <T extends { id: string }>(items: T[]): T[] =>
    [...items].sort((a, b) => a.id.localeCompare(b.id))
  return {
    customers: sortById(data.customers),
    transactions: sortById(data.transactions),
    payments: sortById(data.payments),
    settings: normalizeSettings(data.settings),
  }
}

export function createBackup(data: LedgerData, now = new Date()): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    data: normalizeLedgerData(data),
  }
}

export function parseBackup(text: string): BackupFile {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON backup')
  }

  if (!isRecord(value)) throw new Error('Invalid backup envelope')
  if (value.format !== BACKUP_FORMAT) throw new Error('Unsupported backup format')
  if (value.version !== BACKUP_VERSION) throw new Error('Unsupported backup version')
  if (!isRecord(value.data) || typeof value.exportedAt !== 'string') {
    throw new Error('Invalid backup contents')
  }

  const raw = value.data
  if (
    !Array.isArray(raw.customers) ||
    !Array.isArray(raw.transactions) ||
    !Array.isArray(raw.payments)
  ) {
    throw new Error('Invalid backup collections')
  }
  if (!raw.customers.every(isCustomer)) throw new Error('Invalid customer record')
  const customers = raw.customers as Customer[]
  if (!raw.transactions.every((item) => isTransaction(item, customers))) {
    throw new Error('Invalid transaction record')
  }
  if (!raw.payments.every((item) => isPayment(item, customers))) {
    throw new Error('Invalid payment record')
  }
  if (!isSettings(raw.settings)) throw new Error('Invalid settings record')

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: value.exportedAt,
    data: normalizeLedgerData({
      customers,
      transactions: raw.transactions as Transaction[],
      payments: raw.payments as Payment[],
      settings: raw.settings,
    }),
  }
}

export function csvEscape(value: string | number | boolean | undefined): string {
  const text = value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function exportCsv(data: LedgerData): string {
  const customerName = (id?: string): string =>
    id ? data.customers.find((c) => c.id === id)?.name ?? '' : ''
  const header = [
    'record_type',
    'id',
    'date',
    'type',
    'customer',
    'item',
    'amount_cents',
    'note',
    'created_at',
    'language',
    'overdue_days',
    'reduced_motion',
  ]
  const rows: (string | number | boolean | undefined)[][] = [header]

  for (const customer of data.customers) {
    rows.push([
      'customer', customer.id, customer.createdAt.slice(0, 10), '', customer.name, '',
      '', '', customer.createdAt, '', '', '',
    ])
  }
  for (const tx of data.transactions) {
    rows.push([
      'transaction', tx.id, tx.date, tx.type, customerName(tx.customerId), tx.item,
      tx.amountCents, tx.note, tx.createdAt, '', '', '',
    ])
  }
  for (const payment of data.payments) {
    rows.push([
      'payment', payment.id, payment.date, 'payment', customerName(payment.customerId), '',
      payment.amountCents, payment.note, payment.createdAt, '', '', '',
    ])
  }
  rows.push([
    'settings', 'app', '', '', '', '', '', '', '',
    data.settings.language, data.settings.overdueDays, data.settings.reducedMotion,
  ])

  return rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')
}

function downloadFile(filename: string, mime: string, contents: string): void {
  const blob = new Blob([contents], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function exportJson(data: LedgerData, now = new Date()): void {
  const stamp = toFileStamp(now)
  downloadFile(
    `haunted-harvest-ledger-${stamp}.json`,
    'application/json',
    JSON.stringify(createBackup(data, now), null, 2),
  )
}

export function downloadCsv(data: LedgerData, now = new Date()): void {
  const stamp = toFileStamp(now)
  downloadFile(
    `haunted-harvest-ledger-${stamp}.csv`,
    'text/csv;charset=utf-8',
    exportCsv(data),
  )
}

function toFileStamp(date: Date): string {
  return date.toISOString().slice(0, 10)
}
