import { AlertCircle, LoaderCircle, PackageOpen } from 'lucide-react'
import type { ReactNode } from 'react'

export function LoadingState({ label = 'Loading your data…' }: { label?: string }) {
  return <div className="feedback" role="status"><LoaderCircle className="spin" size={20} />{label}</div>
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <div className="error-state" role="alert"><AlertCircle size={20} /><div><strong>Couldn’t load this data</strong><p>{message}</p>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div></div>
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><PackageOpen size={22} /></span><strong>{title}</strong><p>{detail}</p>{action}</div>
}
