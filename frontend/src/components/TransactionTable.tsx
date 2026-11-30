import { ArrowDownLeft, ArrowUpRight, CircleDollarSign } from 'lucide-react'
import type { Transaction } from '../types/api'
import { formatDate, formatINR, transactionLabel } from '../lib/format'

export function TransactionTable({ transactions, compact = false, customerNames = {} }: { transactions: Transaction[]; compact?: boolean; customerNames?: Record<number, string> }) {
  return <div className="table-scroll"><table className="data-table"><thead><tr><th>Activity</th><th>Customer</th><th>Date & time</th><th className="amount-col">Amount</th></tr></thead><tbody>
    {transactions.map(transaction => {
      const isInflow = transaction.type === 'CASH_SALE' || transaction.type === 'REPAYMENT'
      const Icon = transaction.type === 'CASH_SALE' ? CircleDollarSign : isInflow ? ArrowDownLeft : ArrowUpRight
      return <tr key={transaction.id}><td><span className={`transaction-icon ${transaction.type.toLowerCase()}`}><Icon size={16} /></span><span className="transaction-name"><b>{transactionLabel(transaction.type)}</b>{!compact && transaction.note && <small>{transaction.note}</small>}</span></td><td>{transaction.customer_id ? customerNames[transaction.customer_id] || `Customer #${transaction.customer_id}` : <span className="muted">Walk-in</span>}</td><td className="date-cell">{formatDate(transaction.created_at)}</td><td className={`amount-col amount ${transaction.type.toLowerCase()}`}>{transaction.type === 'CREDIT' ? '− ' : '+ '}{formatINR(transaction.amount)}</td></tr>
    })}
  </tbody></table></div>
}
