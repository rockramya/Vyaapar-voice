import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowDownToLine, CreditCard, IndianRupee, RefreshCw, WalletCards } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ErrorState, EmptyState, LoadingState } from '../../components/Feedback'
import { PageHeading } from '../../components/PageHeading'
import { TransactionDialog } from '../../components/TransactionDialog'
import { TransactionTable } from '../../components/TransactionTable'
import { getCustomerLedger, getErrorMessage } from '../../lib/api'
import { formatINR } from '../../lib/format'
import type { CustomerLedger } from '../../types/api'

export default function CustomerLedgerPage() {
  const { customerId } = useParams()
  const id = Number(customerId)
  const [ledger, setLedger] = useState<CustomerLedger | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [dialogType, setDialogType] = useState<'CREDIT' | 'REPAYMENT' | null>(null)
  const load = useCallback(async () => { setLoading(true); setError(''); try { setLedger(await getCustomerLedger(id)) } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) } }, [id])
  useEffect(() => { void load(); window.addEventListener('vyapaar:data-changed', load); return () => window.removeEventListener('vyapaar:data-changed', load) }, [load])

  if (loading && !ledger) return <LoadingState label="Opening customer ledger…" />
  if (error && !ledger) return <><Link to="/customers" className="back-link"><ArrowLeft size={15} /> All customers</Link><ErrorState message={error} onRetry={() => void load()} /></>
  if (!ledger) return null

  const credits = ledger.transactions.filter(item => item.type === 'CREDIT').reduce((sum, item) => sum + Number(item.amount), 0)
  const repayments = ledger.transactions.filter(item => item.type === 'REPAYMENT').reduce((sum, item) => sum + Number(item.amount), 0)
  return <>
    <Link to="/customers" className="back-link"><ArrowLeft size={15} /> All customers</Link>
    {error && <ErrorState message={error} onRetry={() => void load()} />}
    <PageHeading eyebrow="CUSTOMER LEDGER" title={ledger.name} description={ledger.phone ? `Phone · ${ledger.phone}` : 'Customer account activity'} action={<button className="button secondary refresh-button" disabled={loading} onClick={() => void load()}><RefreshCw size={15} className={loading ? 'spin' : ''} /> Refresh</button>} />
    <div className="ledger-balance"><div><span className="eyebrow">CURRENT OUTSTANDING</span><strong>{formatINR(ledger.outstanding_balance)}</strong><p>Calculated from this customer’s credit and repayment history.</p></div><div className="ledger-actions"><button className="button secondary" onClick={() => setDialogType('CREDIT')}><CreditCard size={16} /> Give credit</button><button className="button primary" onClick={() => setDialogType('REPAYMENT')}><ArrowDownToLine size={16} /> Record repayment</button></div></div>
    <div className="stat-grid ledger-stats"><article className="stat-card"><div className="stat-top"><span className="stat-label">Credit given</span><span className="stat-icon saffron"><WalletCards size={18} /></span></div><strong>{formatINR(credits)}</strong><span className="stat-foot">Across recorded transactions</span></article><article className="stat-card"><div className="stat-top"><span className="stat-label">Repaid</span><span className="stat-icon teal"><IndianRupee size={18} /></span></div><strong>{formatINR(repayments)}</strong><span className="stat-foot">Payments received</span></article></div>
    <section className="panel recent-panel"><div className="panel-heading recent-heading"><div><span className="eyebrow">ACCOUNT HISTORY</span><h2>Ledger entries</h2><p>Credit and repayment activity for {ledger.name}</p></div></div>{ledger.transactions.length ? <TransactionTable transactions={ledger.transactions} /> : <EmptyState title="No ledger entries yet" detail="Credit and repayment activity for this customer will appear here." action={<button className="button primary" onClick={() => setDialogType('CREDIT')}>Give first credit</button>} />}</section>
    {dialogType && <TransactionDialog type={dialogType} defaultCustomerId={ledger.id} onClose={() => setDialogType(null)} onSaved={() => void load()} />}
  </>
}
