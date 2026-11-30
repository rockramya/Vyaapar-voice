import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ExternalLink, Banknote, CalendarDays, CirclePlus, CreditCard, IndianRupee, RefreshCw, UsersRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback'
import { PageHeading } from '../../components/PageHeading'
import { TransactionTable } from '../../components/TransactionTable'
import { getAllTransactions, getCustomers, getDashboard, getErrorMessage, getTransactions } from '../../lib/api'
import { formatINR, localDateKey, todayLocalKey } from '../../lib/format'
import type { DashboardStats, Transaction } from '../../types/api'

type DashboardData = { stats: DashboardStats; recent: Transaction[]; all: Transaction[]; customerNames: Record<number, string> }

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [stats, recent, all, customers] = await Promise.all([getDashboard(), getTransactions({ limit: 6 }), getAllTransactions(), getCustomers()])
      setData({ stats, recent, all, customerNames: Object.fromEntries(customers.map(customer => [customer.id, customer.name])) })
    } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    void load()
    window.addEventListener('vyapaar:data-changed', load)
    return () => window.removeEventListener('vyapaar:data-changed', load)
  }, [load])

  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index))
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const sales = data?.all.filter(transaction => transaction.type === 'CASH_SALE' && localDateKey(transaction.created_at) === key).reduce((sum, transaction) => sum + Number(transaction.amount), 0) ?? 0
      return { key, day: new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(date), sales }
    })
    return days
  }, [data])
  const todaySales = data?.all.filter(transaction => transaction.type === 'CASH_SALE' && localDateKey(transaction.created_at) === todayLocalKey()).reduce((sum, transaction) => sum + Number(transaction.amount), 0) ?? 0

  return <>
    <PageHeading eyebrow={`${new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()} · YOUR BUSINESS AT A GLANCE`} title="Good to see you." description="Here's how things are moving in your shop today." action={<button className="button secondary refresh-button" onClick={() => void load()} disabled={loading}><RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh</button>} />
    {error && <ErrorState message={error} onRetry={() => void load()} />}
    {loading && !data ? <LoadingState label="Gathering your business activity…" /> : data && <>
      <section className="stat-grid" aria-label="Business statistics">
        <article className="stat-card stat-primary"><div className="stat-top"><span className="stat-label">Today's sales</span><span className="stat-icon"><Banknote size={18} /></span></div><strong>{formatINR(todaySales)}</strong><span className="stat-foot"><CalendarDays size={14} /> Cash sales recorded today</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Total credit</span><span className="stat-icon saffron"><ArrowUpRight size={18} /></span></div><strong>{formatINR(data.stats.credit_total)}</strong><span className="stat-foot">Credit given to customers</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Repayments</span><span className="stat-icon teal"><ArrowDownRight size={18} /></span></div><strong>{formatINR(data.stats.repayments_total)}</strong><span className="stat-foot">Collected from customers</span></article>
        <article className="stat-card stat-outstanding"><div className="stat-top"><span className="stat-label">Outstanding credit</span><span className="stat-icon white"><CreditCard size={18} /></span></div><strong>{formatINR(data.stats.outstanding_total)}</strong><span className="stat-foot"><UsersRound size={14} /> Across {data.stats.customer_count} customers</span></article>
      </section>

      <div className="dashboard-middle">
        <section className="panel sales-panel">
          <div className="panel-heading"><div><span className="eyebrow">LAST 7 DAYS</span><h2>Sales activity</h2><p>Cash sales recorded in your ledger</p></div><span className="chart-legend"><i /> Cash sales</span></div>
          {data.all.some(transaction => transaction.type === 'CASH_SALE') ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3d8064" stopOpacity={0.2} /><stop offset="100%" stopColor="#3d8064" stopOpacity={0.01} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="#e9e8e1" strokeDasharray="3 5" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#858b83', fontSize: 11 }} dy={9} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#858b83', fontSize: 11 }} tickFormatter={value => `₹${value}`} width={48} />
            <Tooltip formatter={(value) => [formatINR(Number(value)), 'Cash sales']} contentStyle={{ border: '1px solid #e8e7e0', borderRadius: 8, fontSize: 12 }} />
            <Area type="monotone" dataKey="sales" stroke="#2b6b52" strokeWidth={2.5} fill="url(#salesFill)" activeDot={{ r: 5, fill: '#e4a03a', stroke: '#fff', strokeWidth: 2 }} />
          </AreaChart></ResponsiveContainer></div> : <EmptyState title="Your sales will show up here" detail="Record your first cash sale to see activity over time." />}
        </section>
        <section className="panel quick-panel"><div className="panel-heading"><div><span className="eyebrow">QUICK ACTIONS</span><h2>Keep things moving</h2></div></div>
          <button className="quick-action" onClick={() => navigate('/transactions', { state: { open: 'CASH_SALE' } })}><span className="quick-icon sale"><IndianRupee size={18} /></span><span><b>Record a sale</b><small>Cash received from a customer</small></span><ExternalLink size={15} /></button>
          <button className="quick-action" onClick={() => navigate('/transactions', { state: { open: 'CREDIT' } })}><span className="quick-icon credit"><CreditCard size={18} /></span><span><b>Give credit</b><small>Add to a customer’s ledger</small></span><ExternalLink size={15} /></button>
          <button className="quick-action" onClick={() => navigate('/customers', { state: { openCreate: true } })}><span className="quick-icon customer"><CirclePlus size={18} /></span><span><b>Add a customer</b><small>Keep your ledger up to date</small></span><ExternalLink size={15} /></button>
          <div className="customer-count"><UsersRound size={16} /><span><b>{data.stats.customer_count}</b> customers in your book</span><Link to="/customers">View all <ExternalLink size={13} /></Link></div>
        </section>
      </div>

        <section className="panel recent-panel"><div className="panel-heading recent-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent transactions</h2><p>Your latest entries across the business</p></div><Link to="/transactions" className="button secondary small-button">All transactions <ExternalLink size={14} /></Link></div>
        {data.recent.length ? <TransactionTable transactions={data.recent} compact customerNames={data.customerNames} /> : <EmptyState title="No transactions yet" detail="Once you record a sale, credit, or repayment, your activity will appear here." action={<button className="button primary" onClick={() => navigate('/transactions', { state: { open: 'CASH_SALE' } })}>Record your first sale</button>} />}
      </section>
    </>}
  </>
}
