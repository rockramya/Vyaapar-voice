import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowUpRight, CirclePlus, Search, UserRound, UsersRound, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { EmptyState, ErrorState, LoadingState } from '../../components/Feedback'
import { PageHeading } from '../../components/PageHeading'
import { createCustomer, getCustomers, getErrorMessage, notifyDataChanged } from '../../lib/api'
import type { Customer } from '../../types/api'

function CustomerDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('')
    try { await createCustomer({ name: name.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}) }); notifyDataChanged(); onSaved(); onClose() }
    catch (err) { setError(getErrorMessage(err)) } finally { setSaving(false) }
  }
  return <div className="dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="customer-title">
    <div className="dialog-head"><div><span className="eyebrow">CUSTOMER BOOK</span><h2 id="customer-title">Add a customer</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19} /></button></div>
    <form className="dialog-form" onSubmit={submit}><label className="field-label">Customer name<input autoFocus value={name} maxLength={120} onChange={event => setName(event.target.value)} placeholder="e.g. Meera Sharma" required /></label><label className="field-label">Phone number <span className="optional-label">Optional</span><input type="tel" value={phone} maxLength={32} onChange={event => setPhone(event.target.value)} placeholder="e.g. 98765 43210" /></label>{error && <div className="form-error" role="alert">{error}</div>}<div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={saving}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Add customer'}</button></div></form>
  </section></div>
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const load = useCallback(async () => { setLoading(true); setError(''); try { setCustomers(await getCustomers()) } catch (err) { setError(getErrorMessage(err)) } finally { setLoading(false) } }, [])
  useEffect(() => { void load(); window.addEventListener('vyapaar:data-changed', load); return () => window.removeEventListener('vyapaar:data-changed', load) }, [load])
  useEffect(() => { if (location.state?.openCreate) { setDialogOpen(true); navigate(location.pathname, { replace: true, state: null }) } }, [location, navigate])
  const filtered = useMemo(() => customers.filter(customer => `${customer.name} ${customer.phone ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())), [customers, query])

  return <>
    <PageHeading eyebrow="YOUR CUSTOMER BOOK" title="Customers" description="A clear view of the people who keep your business moving." action={<button className="button primary" onClick={() => setDialogOpen(true)}><CirclePlus size={17} /> Add customer</button>} />
    <section className="panel customer-panel">
      <div className="list-toolbar"><div><h2>All customers <span className="count-badge">{customers.length}</span></h2><p>Customer details and outstanding ledgers</p></div><label className="search-box"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or phone" aria-label="Search customers" /></label></div>
      {loading && !customers.length ? <LoadingState label="Loading customers…" /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : filtered.length ? <div className="customer-list">{filtered.map(customer => <Link to={`/customers/${customer.id}/ledger`} className="customer-row" key={customer.id}><span className="customer-avatar">{customer.name.trim().slice(0, 1).toUpperCase() || <UserRound size={18} />}</span><span className="customer-main"><b>{customer.name}</b><small>{customer.phone || 'No phone number added'}</small></span><span className="customer-added">Added {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(customer.created_at))}</span><span className="row-link">View ledger <ArrowUpRight size={14} /></span></Link>)}</div> : customers.length ? <EmptyState title="No matching customers" detail="Try another name or phone number." /> : <EmptyState title="Your customer book is empty" detail="Add your first customer to start keeping track of credit and repayments." action={<button className="button primary" onClick={() => setDialogOpen(true)}><CirclePlus size={16} /> Add a customer</button>} />}
    </section>
    {customers.length > 0 && <div className="customer-list-note"><UsersRound size={16} /> Customer records come directly from your Vyapaar Voice database.</div>}
    {dialogOpen && <CustomerDialog onClose={() => setDialogOpen(false)} onSaved={() => void load()} />}
  </>
}
