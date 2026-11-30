import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AudioLines, Check, CircleAlert, CircleCheck, LoaderCircle, Mic, MicOff, RotateCcw, Sparkles, StopCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { createCashSale, createCredit, createCustomer, createRepayment, extractTransaction, getCustomers, getErrorMessage, notifyDataChanged } from '../../lib/api'
import type { Customer, SpeechLanguage, TransactionExtraction, TransactionType } from '../../types/api'

type RecognitionResult = ArrayLike<{ transcript: string }>
type SpeechRecognitionEventLike = { resultIndex: number; results: ArrayLike<RecognitionResult> }
type SpeechRecognitionErrorLike = { error?: string }
type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

type ReviewDraft = {
  customerName: string
  customerId: string
  amount: string
  transactionType: TransactionType | ''
  description: string
  source: TransactionExtraction['source']
  notice: string | null
}

const languages: { value: SpeechLanguage; label: string; short: string }[] = [
  { value: 'en-IN', label: 'English', short: 'EN' },
  { value: 'hi-IN', label: 'Hindi', short: 'HI' },
  { value: 'kn-IN', label: 'Kannada', short: 'ಕ' },
]

function normalizedName(value: string) {
  return value.trim().toLocaleLowerCase().replace(/\s+/g, ' ')
}

function speechErrorMessage(code?: string) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was blocked. Allow microphone access in your browser settings, or type your transaction below.'
    case 'audio-capture':
      return 'No microphone was found. Connect a microphone or type your transaction below.'
    case 'no-speech':
      return 'We did not hear speech. Try again, or type your transaction below.'
    case 'language-not-supported':
      return 'This browser does not support speech recognition for that language. You can still type your transaction.'
    case 'network':
      return 'Speech recognition could not reach the browser speech service. Check your connection or type your transaction.'
    default:
      return 'Speech recognition stopped unexpectedly. Try again or type your transaction.'
  }
}

export default function VoicePage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [transcript, setTranscript] = useState('')
  const [language, setLanguage] = useState<SpeechLanguage>('en-IN')
  const [supported, setSupported] = useState(false)
  const [recording, setRecording] = useState(false)
  const [extracting, setExtracting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<ReviewDraft | null>(null)
  const [success, setSuccess] = useState('')
  const [successCustomerId, setSuccessCustomerId] = useState<number | undefined>()
  const [newCustomerName, setNewCustomerName] = useState('')
  const [newCustomerPhone, setNewCustomerPhone] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const browser = window as SpeechWindow
    setSupported(Boolean(browser.SpeechRecognition || browser.webkitSpeechRecognition))
    void getCustomers().then(setCustomers).catch((err) => setError(getErrorMessage(err)))
    return () => recognitionRef.current?.abort()
  }, [])

  function startListening() {
    const browser = window as SpeechWindow
    const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition
    if (!Recognition) {
      setError('Speech recognition is not supported in this browser. Type your transaction below instead.')
      return
    }
    setError('')
    setSuccess('')
      setSuccessCustomerId(undefined)
    setDraft(null)
    const recognition = new Recognition()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1
    recognition.onstart = () => setRecording(true)
    recognition.onresult = (event) => {
      const liveText = Array.from(event.results).map((result) => result[0]?.transcript ?? '').join('')
      setTranscript(liveText)
    }
    recognition.onerror = (event) => {
      setError(speechErrorMessage(event.error))
      setRecording(false)
    }
    recognition.onend = () => {
      setRecording(false)
      recognitionRef.current = null
    }
    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setRecording(false)
      setError('The microphone could not start. Check browser permissions, or type your transaction below.')
    }
  }

  function stopListening() {
    recognitionRef.current?.stop()
    setRecording(false)
  }

  async function extract(event: FormEvent) {
    event.preventDefault()
    if (recording) stopListening()
    setError('')
    setSuccess('')
      setSuccessCustomerId(undefined)
    setDraft(null)
    setExtracting(true)
    try {
      const result = await extractTransaction(transcript.trim(), language)
      const matched = result.customer_name
        ? customers.find((customer) => normalizedName(customer.name) === normalizedName(result.customer_name ?? ''))
        : undefined
      const customerId = matched?.id.toString() ?? (result.customer_name ? 'new' : '')
      setNewCustomerName(result.customer_name ?? '')
      setNewCustomerPhone('')
      setDraft({
        customerName: matched?.name ?? result.customer_name ?? '',
        customerId,
        amount: result.amount === null ? '' : String(result.amount),
        transactionType: result.transaction_type ?? '',
        description: result.description,
        source: result.source,
        notice: result.notice,
      })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setExtracting(false)
    }
  }

  function patchDraft(values: Partial<ReviewDraft>) {
    setDraft((current) => current ? { ...current, ...values } : current)
  }

  async function confirmAndSave() {
    if (!draft) return
    const amount = Number(draft.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an amount greater than zero.')
      return
    }
    if (!draft.transactionType) {
      setError('Choose whether this was a cash sale, credit purchase, or repayment.')
      return
    }
    if (draft.transactionType !== 'CASH_SALE' && !draft.customerId) {
      setError('Select an existing customer or choose to add a new customer.')
      return
    }
    if (draft.customerId === 'new' && !newCustomerName.trim()) {
      setError('Enter the new customer’s name.')
      return
    }

    setError('')
    setSaving(true)
    try {
      let customerId: number | undefined = draft.customerId && draft.customerId !== 'new'
        ? Number(draft.customerId)
        : undefined
      if (draft.customerId === 'new') {
        const created = await createCustomer({
          name: newCustomerName.trim(),
          ...(newCustomerPhone.trim() ? { phone: newCustomerPhone.trim() } : {}),
        })
        customerId = created.id
        setCustomers((current) => [...current, created])
        patchDraft({ customerId: String(created.id), customerName: created.name })
      }

      const input = {
        amount,
        ...(customerId ? { customer_id: customerId } : {}),
        ...(draft.description.trim() ? { note: draft.description.trim() } : {}),
      }
      if (draft.transactionType === 'CASH_SALE') await createCashSale(input)
      else if (draft.transactionType === 'CREDIT') await createCredit({ ...input, customer_id: customerId! })
      else await createRepayment({ ...input, customer_id: customerId! })

      notifyDataChanged()
      const typeLabel = draft.transactionType === 'CASH_SALE' ? 'Cash sale' : draft.transactionType === 'CREDIT' ? 'Credit purchase' : 'Repayment'
      setSuccess(`${typeLabel} of ₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} saved successfully.`)
      setSuccessCustomerId(customerId)
      setDraft(null)
      setTranscript('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const matchedCustomerId = draft?.customerId && draft.customerId !== 'new'
    ? Number(draft.customerId)
    : undefined

  return <>
    <div className="voice-welcome">
      <span className="eyebrow">VOICE ASSISTANT</span>
      <h1>Say it. Review it. Save it.</h1>
      <p>Speak naturally in English, Hindi, or Kannada. Vyapaar Voice prepares a transaction for your review and only saves after you confirm.</p>
    </div>

    {success && <div className="voice-success" role="status"><CircleCheck size={19} /><div><b>Saved to your books</b><span>{success}</span><span className="voice-success-links">{successCustomerId && <Link to={`/customers/${successCustomerId}/ledger`}>View customer ledger</Link>}<Link to="/">Open dashboard</Link></span></div><button type="button" className="voice-dismiss" onClick={() => setSuccess('')} aria-label="Dismiss success message">×</button></div>}

    <section className="voice-card">
      <div className="voice-topline">
        <span className="voice-orb"><AudioLines size={23} /></span>
        <div><b>New transaction</b><small>Speech recognition runs in your browser</small></div>
        <label className="voice-language">Language
          <select value={language} onChange={(event) => { setLanguage(event.target.value as SpeechLanguage); setDraft(null) }} disabled={recording} aria-label="Speech recognition language">
            {languages.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
          </select>
        </label>
      </div>

      <button type="button" className={`mic-button ${recording ? 'recording' : ''}`} onClick={recording ? stopListening : startListening} aria-label={recording ? 'Stop recording' : 'Start voice recording'}>
        <span className="mic-ring">{recording ? <StopCircle size={25} /> : <Mic size={25} />}</span>
        <b>{recording ? 'Listening… tap to stop' : 'Tap to speak'}</b>
        <small>{supported ? 'English · हिन्दी · ಕನ್ನಡ' : 'Microphone speech is not available here; use the text box below.'}</small>
      </button>

      <form onSubmit={extract}>
        <div className="transcript-label"><span>TRANSCRIPTION</span><span>Edit the words before extraction</span></div>
        <textarea
          className="voice-transcript"
          value={transcript}
          onChange={(event) => { setTranscript(event.target.value); setDraft(null); setSuccess('') }}
          maxLength={2000}
          rows={4}
          placeholder="Try: Ramesh bought groceries worth 500 rupees on credit."
          aria-label="Transcribed or manually entered transaction"
        />
        <div className="voice-form-actions">
          <span>{transcript.length}/2000 characters</span>
          <button type="submit" className="button primary" disabled={transcript.trim().length < 2 || extracting || saving}>
            {extracting ? <><LoaderCircle size={16} className="spin" /> Extracting…</> : <><Sparkles size={16} /> Extract transaction</>}
          </button>
        </div>
      </form>

      {error && <div className="form-error voice-error" role="alert"><CircleAlert size={16} />{error}</div>}
    </section>

    {draft && <section className="voice-review">
      <div className="voice-review-heading"><span className="intent-check"><Check size={18} /></span><div><span className="eyebrow">CONFIRM BEFORE SAVING</span><h2>Check the transaction details</h2><p>Correct anything that was heard or extracted incorrectly.</p></div></div>
      <div className={`extraction-source ${draft.source}`}><span />{draft.source === 'gemini' ? 'Extracted with Gemini' : 'Rule-based fallback'}{draft.notice && <span className="source-notice">{draft.notice}</span>}</div>
      <div className="review-fields">
        <label className="field-label">Transaction type
          <select value={draft.transactionType} onChange={(event) => patchDraft({ transactionType: event.target.value as TransactionType | '' })}>
            <option value="">Choose transaction type</option>
            <option value="CASH_SALE">Cash sale</option>
            <option value="CREDIT">Credit purchase</option>
            <option value="REPAYMENT">Customer repayment</option>
          </select>
        </label>
        <label className="field-label">Amount (INR)
          <input type="number" min="0.01" step="0.01" inputMode="decimal" value={draft.amount} onChange={(event) => patchDraft({ amount: event.target.value })} placeholder="Enter amount" />
        </label>
        <label className="field-label review-wide">Customer
          <select value={draft.customerId} onChange={(event) => {
            const selected = event.target.value
            if (selected === 'new') patchDraft({ customerId: selected, customerName: newCustomerName })
            else {
              const selectedCustomer = customers.find((customer) => String(customer.id) === selected)
              patchDraft({ customerId: selected, customerName: selectedCustomer?.name ?? '' })
              setNewCustomerName(selectedCustomer?.name ?? '')
            }
          }}>
            <option value="">{draft.transactionType === 'CASH_SALE' ? 'Walk-in sale (no customer)' : 'Select a customer'}</option>
            {customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.name}{customer.phone ? ` · ${customer.phone}` : ''}</option>)}
            {(newCustomerName.trim() || draft.customerId === 'new') && <option value="new">Add “{newCustomerName.trim() || draft.customerName || 'new customer'}” as a new customer</option>}
          </select>
        </label>
        {draft.customerId === 'new' && <>
          <label className="field-label">New customer name
            <input value={newCustomerName} onChange={(event) => { setNewCustomerName(event.target.value); patchDraft({ customerName: event.target.value }) }} maxLength={120} required />
          </label>
          <label className="field-label">Phone number <span className="optional-label">Optional</span>
            <input type="tel" value={newCustomerPhone} onChange={(event) => setNewCustomerPhone(event.target.value)} maxLength={32} placeholder="Customer phone" />
          </label>
        </>}
        <label className="field-label review-wide">Description
          <textarea value={draft.description} onChange={(event) => patchDraft({ description: event.target.value })} maxLength={500} rows={2} placeholder="What was this transaction for?" />
        </label>
      </div>
      <div className="voice-review-footer">
        <p><MicOff size={15} /> Nothing is saved until you confirm.</p>
        <div><button type="button" className="button secondary" onClick={() => { setDraft(null); setError('') }} disabled={saving}><RotateCcw size={15} /> Edit transcription</button><button type="button" className="button primary" onClick={() => void confirmAndSave()} disabled={saving || extracting}>{saving ? <><LoaderCircle size={16} className="spin" /> Saving…</> : <><Check size={16} /> Confirm & save</>}</button></div>
      </div>
    </section>}

    {!customers.length && <p className="voice-customer-hint"><MicOff size={15} /> Credit and repayment entries need a customer. <Link to="/customers">Add a customer first</Link></p>}
    {matchedCustomerId && <p className="voice-customer-hint">Matched existing customer: {customers.find((customer) => customer.id === matchedCustomerId)?.name}</p>}
  </>
}
