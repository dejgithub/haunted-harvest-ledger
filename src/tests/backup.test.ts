import { describe, expect, it } from 'vitest'
import { createBackup, csvEscape, exportCsv, parseBackup } from '../lib/backup'
import { emptyLedgerData, type LedgerData } from '../types'

const sample: LedgerData = {
  ...emptyLedgerData(),
  customers: [{ id: 'c1', name: 'Aster, "the elder"', createdAt: '2026-11-01T09:00:00.000Z' }],
  transactions: [{
    id: 't1',
    type: 'credit_sale',
    amountCents: 12_345,
    item: 'Maize',
    customerId: 'c1',
    date: '2026-11-20',
    note: 'Line\nbreak',
    createdAt: '2026-11-20T09:00:00.000Z',
  }],
  payments: [{
    id: 'p1',
    customerId: 'c1',
    amountCents: 2_000,
    date: '2026-11-22',
    note: 'Partial',
    createdAt: '2026-11-22T09:00:00.000Z',
  }],
}

describe('backup', () => {
  it('round-trips JSON data exactly after normalization', () => {
    const backup = createBackup(sample)
    expect(parseBackup(JSON.stringify(backup)).data).toEqual(backup.data)
  })

  it('rejects unsupported versions without throwing on valid data', () => {
    const backup = createBackup(sample)
    expect(() => parseBackup(JSON.stringify({ ...backup, version: 2 }))).toThrow('Unsupported backup version')
  })

  it('escapes CSV values according to RFC 4180', () => {
    expect(csvEscape('a,"b"')).toBe('"a,""b"""')
  })

  it('exports customers, transactions, and payments in one CSV', () => {
    const csv = exportCsv(sample)
    expect(csv).toContain('record_type')
    expect(csv).toContain('customer,c1')
    expect(csv).toContain('transaction,t1')
    expect(csv).toContain('payment,p1')
    expect(csv).toContain('"Aster, ""the elder"""')
  })
})
