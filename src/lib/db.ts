import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import {
  DEFAULT_SETTINGS,
  type Customer,
  type LedgerData,
  type Payment,
  type Settings,
  type SettingsRecord,
  type Transaction,
} from '../types'

interface LedgerDB extends DBSchema {
  customers: {
    key: string
    value: Customer
    indexes: { by_name: string }
  }
  transactions: {
    key: string
    value: Transaction
    indexes: { by_date: string; by_type: string; by_customer: string }
  }
  payments: {
    key: string
    value: Payment
    indexes: { by_customer: string; by_date: string }
  }
  settings: {
    key: string
    value: SettingsRecord
  }
}

let dbPromise: Promise<IDBPDatabase<LedgerDB>> | null = null

function getDb(): Promise<IDBPDatabase<LedgerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LedgerDB>('haunted-harvest-ledger', 1, {
      upgrade(db) {
        const customers = db.createObjectStore('customers', { keyPath: 'id' })
        customers.createIndex('by_name', 'name')

        const transactions = db.createObjectStore('transactions', { keyPath: 'id' })
        transactions.createIndex('by_date', 'date')
        transactions.createIndex('by_type', 'type')
        transactions.createIndex('by_customer', 'customerId')

        const payments = db.createObjectStore('payments', { keyPath: 'id' })
        payments.createIndex('by_customer', 'customerId')
        payments.createIndex('by_date', 'date')

        db.createObjectStore('settings', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export async function getAllData(): Promise<LedgerData> {
  const db = await getDb()
  const tx = db.transaction(['customers', 'transactions', 'payments', 'settings'], 'readonly')
  const [customers, transactions, payments, settingsRows] = await Promise.all([
    tx.objectStore('customers').getAll(),
    tx.objectStore('transactions').getAll(),
    tx.objectStore('payments').getAll(),
    tx.objectStore('settings').getAll(),
  ])
  const stored = settingsRows.find((row) => row.key === 'app')
  return {
    customers,
    transactions,
    payments,
    settings: stored
      ? {
          language: stored.language,
          overdueDays: stored.overdueDays,
          reducedMotion: stored.reducedMotion,
        }
      : { ...DEFAULT_SETTINGS },
  }
}

export async function saveCustomerIfMissing(customer: Customer): Promise<void> {
  const db = await getDb()
  await db.put('customers', customer)
}

export async function saveTransaction(transaction: Transaction): Promise<void> {
  const db = await getDb()
  await db.put('transactions', transaction)
}

export async function savePayment(payment: Payment): Promise<void> {
  const db = await getDb()
  await db.put('payments', payment)
}

export async function updateSettings(partial: Partial<Settings>): Promise<void> {
  const current = await getAllData()
  const db = await getDb()
  await db.put('settings', {
    key: 'app',
    ...current.settings,
    ...partial,
  })
}

export async function replaceAllData(data: LedgerData): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['customers', 'transactions', 'payments', 'settings'], 'readwrite')
  await Promise.all([
    tx.objectStore('customers').clear(),
    tx.objectStore('transactions').clear(),
    tx.objectStore('payments').clear(),
    tx.objectStore('settings').clear(),
  ])
  await Promise.all([
    ...data.customers.map((customer) => tx.objectStore('customers').put(customer)),
    ...data.transactions.map((transaction) => tx.objectStore('transactions').put(transaction)),
    ...data.payments.map((payment) => tx.objectStore('payments').put(payment)),
    tx.objectStore('settings').put({ key: 'app', ...data.settings }),
  ])
  await tx.done
}

export async function clearAll(): Promise<void> {
  const db = await getDb()
  const tx = db.transaction(['customers', 'transactions', 'payments', 'settings'], 'readwrite')
  await Promise.all([
    tx.objectStore('customers').clear(),
    tx.objectStore('transactions').clear(),
    tx.objectStore('payments').clear(),
    tx.objectStore('settings').clear(),
  ])
  await tx.done
}
