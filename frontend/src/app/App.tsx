import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/AppShell'

const CustomersPage = lazy(() => import('../features/customers/CustomersPage'))
const CustomerLedgerPage = lazy(() => import('../features/ledger/CustomerLedgerPage'))
const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage'))
const ReportsPage = lazy(() => import('../features/reports/ReportsPage'))
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'))
const TransactionsPage = lazy(() => import('../features/transactions/TransactionsPage'))
const VoicePage = lazy(() => import('../features/voice/VoicePage'))

function NotFound() {
  return <section className="not-found"><span className="eyebrow">PAGE NOT FOUND</span><h1>That page went for a walk.</h1><p>Let’s get you back to your business overview.</p><a href="/" className="button primary">Back to overview</a></section>
}

export default function App() {
  return <BrowserRouter><Routes><Route element={<AppShell />}>
    <Route index element={<DashboardPage />} />
    <Route path="voice" element={<VoicePage />} />
    <Route path="customers" element={<CustomersPage />} />
    <Route path="customers/:customerId/ledger" element={<CustomerLedgerPage />} />
    <Route path="transactions" element={<TransactionsPage />} />
    <Route path="reports" element={<ReportsPage />} />
    <Route path="settings" element={<SettingsPage />} />
    <Route path="*" element={<NotFound />} />
  </Route></Routes></BrowserRouter>
}
