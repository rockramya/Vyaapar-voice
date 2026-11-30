import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { createCashSale, createCredit, createRepayment, getCustomers, getErrorMessage, notifyDataChanged } from '../lib/api'
import type { Customer, TransactionType } from '../types/api'
import { formatINR } from '../lib/format'

const titles: Record<TransactionType, string> = { CASH_SALE: 'Record a cash sale', CREDIT: 'Record credit', REPAYMENT: 'Record repayment' }

export function TransactionDialog({ type, defaultCustomerId, initialAmount, onClose, onSaved }: {
  type: TransactionType
  defaultCustomerId?: number
  initialAmount?: number
  onClose: () => void
  onSaved?: () => void
}) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerId, setCustomerId] = useState(defaultCustomerId ? String(defaultCustomerId) : '')
  const [amount, setAmount] = useState(initialAmount ? String(initialAmount) : '')
  const [note, setNote] = useState('')
  const [loadingCustomers, setLoadingCustomers] = useState(type !== 'CASH_SALE' || Boolean(defaultCustomerId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (type === 'CASH_SALE' && !defaultCustomerId) return
    getCustomers().then(setCustomers).catch(err => setError(getErrorMessage(err))).finally(() => setLoadingCustomers(false))
  }, [type, defaultCustomerId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    const numericAmount = Number(amount)
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than ₹0.')
      return
    }
    if (type !== 'CASH_SALE' && !customerId) {
      setError('Choose a customer to continue.')
      return
    }
    setSaving(true)
    try {
      const input = { amount: numericAmount, ...(customerId ? { customer_id: Number(customerId) } : {}), ...(note.trim() ? { note: note.trim() } : {}) }
      if (type === 'CASH_SALE') await createCashSale(input)
      else if (type === 'CREDIT') await createCredit({ ...input, customer_id: Number(customerId) })
      else await createRepayment({ ...input, customer_id: Number(customerId) })
      notifyDataChanged()
      onSaved?.()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const requiresCustomer = type !== 'CASH_SALE'
  return <div className="dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
    <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="transaction-dialog-title">
      <div className="dialog-head"><div><span className="eyebrow">TRANSACTION</span><h2 id="transaction-dialog-title">{titles[type]}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div>
      <form onSubmit={submit} className="dialog-form">
        {(requiresCustomer || defaultCustomerId) && <label className="field-label">Customer<select value={customerId} onChange={event => setCustomerId(event.target.value)} required={requiresCustomer} disabled={loadingCustomers || Boolean(defaultCustomerId)}><option value="">{loadingCustomers ? 'Loading customers…' : 'Select a customer'}</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ''}</option>)}</select>{!loadingCustomers && customers.length === 0 && <span className="field-hint">No customers yet. Add a customer first.</span>}</label>}
        <label className="field-label">Amount<input autoFocus inputMode="decimal" type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={event => setAmount(event.target.value)} required /><span className="field-hint">Enter an amount in Indian rupees{amount && Number(amount) > 0 ? ` · ${formatINR(amount)}` : ''}</span></label>
        <label className="field-label">Note <span className="optional-label">Optional</span><input maxLength={500} placeholder={type === 'CASH_SALE' ? 'What was sold?' : 'Add a short note'} value={note} onChange={event => setNote(event.target.value)} /></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose} disabled={saving}>Cancel</button><button type="submit" className="button primary" disabled={saving || loadingCustomers || (requiresCustomer && customers.length === 0)}>{saving ? 'Saving…' : 'Save transaction'}</button></div>
      </form>
    </section>
  </div>
}
