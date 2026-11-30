import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownWideNarrow, CirclePlus, Download, Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback'
import { PageHeading } from '../../components/PageHeading'
import { TransactionDialog } from '../../components/TransactionDialog'
import { TransactionTable } from '../../components/TransactionTable'
import { getAllTransactions, getCustomers, getErrorMessage } from '../../lib/api'
import type { Customer, Transaction, TransactionType } from '../../types/api'

const options: { value: 'ALL' | TransactionType; label: string }[] = [
  { value: 'ALL', label: 'All activity' }, { value: 'CASH_SALE', label: 'Cash sales' },
  { value: 'CREDIT', label: 'Credit given' }, { value: 'REPAYMENT', label: 'Repayments' },
]

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'ALL' | TransactionType>('ALL')
  const [query, setQuery] = useState('')
  const [dialogType, setDialogType] = useState<TransactionType | null>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [rows, people] = await Promise.all([getAllTransactions(), getCustomers()]); setTransactions(rows); setCustomers(people) } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) } }, [])
  useEffect(() => { void load(); window.addEventListener('vyapaar:data-changed', load); return () => window.removeEventListener('vyapaar:data-changed', load) }, [load])
  useEffect(() => { const open = location.state?.open as TransactionType | undefined; if (open) { setDialogType(open); navigate(location.pathname, { replace: true, state: null }) } }, [location, navigate])

  const customerNames = useMemo(() => Object.fromEntries(customers.map(customer => [customer.id, customer.name])), [customers])
  const filtered = useMemo(() => transactions.filter(transaction => {
    const customer = transaction.customer_id ? customerNames[transaction.customer_id] : 'Walk-in'
    const matchesType = filter === 'ALL' || transaction.type === filter
    const matchesQuery = `${customer} ${transaction.note ?? ''} ${transaction.id}`.toLowerCase().includes(query.trim().toLowerCase())
    return matchesType && matchesQuery
  }), [transactions, filter, query, customerNames])

  function downloadCsv() {
    const lines = [['ID', 'Type', 'Customer', 'Amount (INR)', 'Note', 'Date'], ...filtered.map(item => [String(item.id), item.type, item.customer_id ? customerNames[item.customer_id] ?? `Customer #${item.customer_id}` : 'Walk-in', String(item.amount), item.note ?? '', item.created_at])]
    const csv = lines.map(line => line.map(value => `"${value.replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'vyapaar-transactions.csv'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <>
    <PageHeading eyebrow="YOUR BOOKS, IN ORDER" title="Transactions" description="Every sale, credit, and repayment in one place." action={<div className="heading-buttons"><button className="button secondary" onClick={downloadCsv} disabled={!filtered.length}><Download size={16} /> Export CSV</button><button className="button primary" onClick={() => setDialogType('CASH_SALE')}><CirclePlus size={17} /> Record transaction</button></div>} />
    <section className="panel transaction-panel"><div className="list-toolbar transaction-toolbar"><div><h2>Activity history <span className="count-badge">{filtered.length}</span></h2><p>Showing your recorded business activity</p></div><div className="filters"><label className="search-box"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a transaction" aria-label="Search transactions" /></label><label className="filter-select"><ArrowDownWideNarrow size={15} /><select value={filter} onChange={event => setFilter(event.target.value as typeof filter)} aria-label="Filter by transaction type">{options.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label></div></div>
      {loading && !transactions.length ? <LoadingState label="Loading transaction history…" /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : filtered.length ? <TransactionTable transactions={filtered} customerNames={customerNames} /> : transactions.length ? <EmptyState title="No matching activity" detail="Choose another activity type or search term." /> : <EmptyState title="Your transaction history is empty" detail="Record a cash sale, give credit, or add a repayment to get started." action={<button className="button primary" onClick={() => setDialogType('CASH_SALE')}><CirclePlus size={16} /> Record a sale</button>} />}
    </section>
    {dialogType && <TransactionDialog type={dialogType} onClose={() => setDialogType(null)} onSaved={() => void load()} />}
  </>
}
