import {
  DEFAULT_SETTINGS,
  type Customer,
  type LedgerData,
  type Payment,
  type Transaction,
  type TransactionType,
} from '../types'
import { addDays, toDateKey } from './format'

export function buildDemoData(now = new Date()): LedgerData {
  const day = (offset: number) => toDateKey(addDays(now, offset))
  const stamp = (offset: number) => new Date(`${day(offset)}T09:00:00`).toISOString()

  const customers: Customer[] = [
    { id: 'demo-c1', name: 'Aster', createdAt: stamp(-53) },
    { id: 'demo-c2', name: 'Biruk', createdAt: stamp(-38) },
    { id: 'demo-c3', name: 'Chala', createdAt: stamp(-7) },
    { id: 'demo-c4', name: 'Desta', createdAt: stamp(-3) },
  ]

  const makeTx = (
    id: string,
    type: TransactionType,
    amountCents: number,
    item: string,
    offset: number,
    customerId?: string,
    note = '',
  ): Transaction => ({
    id,
    type,
    amountCents,
    item,
    customerId,
    date: day(offset),
    note,
    createdAt: stamp(offset),
  })

  const transactions: Transaction[] = [
    makeTx('demo-t01', 'sale', 125000, 'Teff', -7),
    makeTx('demo-t02', 'sale', 80000, 'Onion', -6),
    makeTx('demo-t03', 'credit_sale', 240000, 'Maize', -53, 'demo-c1', 'Old market debt'),
    makeTx('demo-t04', 'credit_sale', 180000, 'Coffee', -38, 'demo-c2', 'Harvest credit'),
    makeTx('demo-t05', 'credit_sale', 90000, 'Potato', -7, 'demo-c3'),
    makeTx('demo-t06', 'expense', 45000, 'Transport', -5, undefined, 'Market delivery'),
    makeTx('demo-t07', 'sale', 160000, 'Tomato', -4),
    makeTx('demo-t08', 'credit_sale', 120000, 'Pepper', -3, 'demo-c4'),
    makeTx('demo-t09', 'expense', 30000, 'Packaging', -3),
    makeTx('demo-t10', 'sale', 95000, 'Banana', -2),
    makeTx('demo-t11', 'credit_sale', 70000, 'Beans', -2, 'demo-c1'),
    makeTx('demo-t12', 'sale', 210000, 'Maize', -1),
    makeTx('demo-t13', 'expense', 60000, 'Labor', -1),
    makeTx('demo-t14', 'sale', 135000, 'Onion', 0),
    makeTx('demo-t15', 'credit_sale', 50000, 'Cassava', 0, 'demo-c3'),
  ]

  const payments: Payment[] = [
    { id: 'demo-p1', customerId: 'demo-c1', amountCents: 50000, date: day(-17), note: 'Partial', createdAt: stamp(-17) },
    { id: 'demo-p2', customerId: 'demo-c2', amountCents: 30000, date: day(-26), note: 'Partial', createdAt: stamp(-26) },
    { id: 'demo-p3', customerId: 'demo-c4', amountCents: 120000, date: day(-1), note: 'Full payment', createdAt: stamp(-1) },
  ]

  return {
    customers,
    transactions,
    payments,
    settings: { ...DEFAULT_SETTINGS },
  }
}
