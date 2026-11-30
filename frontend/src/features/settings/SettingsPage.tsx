import { useEffect, useState, type FormEvent } from 'react'
import { Check, CircleAlert, Globe2, Save, Settings2 } from 'lucide-react'
import { PageHeading } from '../../components/PageHeading'
import { api, getApiBaseUrl, getErrorMessage, updateApiBaseUrl } from '../../lib/api'

export default function SettingsPage() {
  const [url, setUrl] = useState(getApiBaseUrl())
  const [status, setStatus] = useState<'idle' | 'checking' | 'connected' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => { let active = true; api.get('/dashboard/stats').then(() => { if (active) setStatus('connected') }).catch(() => { if (active) setStatus('error') }); return () => { active = false } }, [])

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaved(false); setStatus('checking'); setMessage('')
    try { updateApiBaseUrl(url); await api.get('/dashboard/stats'); setStatus('connected'); setMessage('The API responded successfully.'); setSaved(true); setUrl(getApiBaseUrl()) }
    catch (err) { setStatus('error'); setMessage(getErrorMessage(err)) }
  }
  function restoreDefault() {
    const defaultUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000/api'
    setUrl(defaultUrl); updateApiBaseUrl(defaultUrl); setSaved(false); setStatus('idle'); setMessage('Default API URL restored. Save to check the connection.')
  }
  return <>
    <PageHeading eyebrow="MAKE IT YOURS" title="Settings" description="Keep your workspace connected and ready for the day." />
    <section className="settings-section"><div className="settings-section-title"><span className="settings-icon"><Globe2 size={18} /></span><div><h2>Backend connection</h2><p>Set the FastAPI address used by this browser.</p></div></div>
      <form className="settings-card" onSubmit={submit}><label className="field-label">API base URL<input type="url" value={url} onChange={event => { setUrl(event.target.value); setSaved(false) }} required placeholder="http://localhost:8000/api" /><span className="field-hint">Usually ends with <code>/api</code>. This setting is saved in this browser.</span></label>
        {message && <div className={`settings-message ${status === 'error' ? 'error' : 'success'}`}>{status === 'error' ? <CircleAlert size={16} /> : <Check size={16} />}{message}</div>}
        <div className="settings-actions"><button type="button" className="text-button" onClick={restoreDefault}>Restore default</button><button className="button primary" disabled={status === 'checking'}><Save size={16} />{status === 'checking' ? 'Checking…' : saved ? 'Saved & connected' : 'Save and check'}</button></div>
      </form>
    </section>
    <section className="settings-section"><div className="settings-section-title"><span className="settings-icon"><Settings2 size={18} /></span><div><h2>Connection status</h2><p>Live check against the configured backend.</p></div></div><div className="connection-card"><span className={`connection-state ${status}`}><i />{status === 'checking' ? 'Checking' : status === 'connected' ? 'Connected' : status === 'error' ? 'Unavailable' : 'Not checked'}</span><span className="connection-url">{url || 'No API URL configured'}</span>{status === 'error' && <span className="connection-error">{message || 'Could not reach the API. Verify the URL and make sure the backend is running.'}</span>}</div></section>
    <section className="settings-tip"><b>About your data</b><p>Your customer and transaction records are stored by the connected Vyapaar Voice backend. Changing this URL connects the app to a different backend.</p></section>
  </>
}
