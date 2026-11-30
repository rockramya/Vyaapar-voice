import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Banknote, BarChart3, HandCoins } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback'
import { PageHeading } from '../../components/PageHeading'
import { getAllTransactions, getDashboard, getErrorMessage } from '../../lib/api'
import { formatINR } from '../../lib/format'
import type { DashboardStats, Transaction } from '../../types/api'

export default function ReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [summary, history] = await Promise.all([getDashboard(), getAllTransactions()]); setStats(summary); setTransactions(history) } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) } }, [])
  useEffect(() => { void load(); window.addEventListener('vyapaar:data-changed', load); return () => window.removeEventListener('vyapaar:data-changed', load) }, [load])

  const months = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const date = new Date(); date.setDate(1); date.setHours(0, 0, 0, 0); date.setMonth(date.getMonth() - (5 - index))
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const sales = transactions.filter(item => item.type === 'CASH_SALE' && new Date(item.created_at).getFullYear() === date.getFullYear() && new Date(item.created_at).getMonth() === date.getMonth()).reduce((sum, item) => sum + Number(item.amount), 0)
    return { month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date), key, sales }
  }), [transactions])

  return <>
    <PageHeading eyebrow="YOUR BUSINESS, OVER TIME" title="Reports & insights" description="A clear picture built from the activity you’ve recorded." />
    {error && <ErrorState message={error} onRetry={() => void load()} />}
    {loading && !stats ? <LoadingState label="Preparing your reports…" /> : stats && <>
      <section className="report-intro"><span className="report-graphic"><BarChart3 size={23} /></span><div><span className="eyebrow">LIFETIME SUMMARY</span><h2>Every number comes from your ledger.</h2><p>These totals update when you record a sale, credit, or repayment.</p></div><span className="report-entry-count">{stats.transaction_count} entries recorded</span></section>
      <div className="stat-grid report-stats">
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Cash sales</span><span className="stat-icon teal"><Banknote size={18} /></span></div><strong>{formatINR(stats.cash_sales_total)}</strong><span className="stat-foot">All recorded cash sales</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Credit given</span><span className="stat-icon saffron"><ArrowUpRight size={18} /></span></div><strong>{formatINR(stats.credit_total)}</strong><span className="stat-foot">Total credit transactions</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Repayments received</span><span className="stat-icon teal"><ArrowDownLeft size={18} /></span></div><strong>{formatINR(stats.repayments_total)}</strong><span className="stat-foot">Total repayments recorded</span></article>
        <article className="stat-card"><div className="stat-top"><span className="stat-label">Still outstanding</span><span className="stat-icon saffron"><HandCoins size={18} /></span></div><strong>{formatINR(stats.outstanding_total)}</strong><span className="stat-foot">Credit less repayments</span></article>
      </div>
      <section className="panel report-chart-panel"><div className="panel-heading"><div><span className="eyebrow">CASH SALES</span><h2>Six-month trend</h2><p>Recorded cash sales by calendar month</p></div></div>{transactions.some(item => item.type === 'CASH_SALE') ? <div className="report-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={months} margin={{ top: 16, right: 12, left: 0, bottom: 0 }}><defs><linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#315f4d" stopOpacity={0.18} /><stop offset="100%" stopColor="#315f4d" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#e9e8e1" strokeDasharray="3 5" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#858b83', fontSize: 12 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#858b83', fontSize: 11 }} tickFormatter={value => `₹${value}`} width={52} /><Tooltip formatter={value => [formatINR(Number(value)), 'Cash sales']} contentStyle={{ border: '1px solid #e8e7e0', borderRadius: 8, fontSize: 12 }} /><Area type="monotone" dataKey="sales" stroke="#2b6b52" strokeWidth={2.5} fill="url(#reportFill)" /></AreaChart></ResponsiveContainer></div> : <EmptyState title="No sales to chart yet" detail="Cash sales you record will appear in this six-month view." />}</section>
      <section className="report-note"><span><b>CSV</b></span><div><b>Need your records outside the app?</b><p>Export transaction history as a CSV from the Transactions page.</p></div><Link className="button secondary" to="/transactions">Go to transactions</Link></section>
    </>}
  </>
}
