import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, ChevronRight, CircleHelp, Command, CreditCard, Headphones, LayoutDashboard, Menu, Mic2, Settings, Users, X } from 'lucide-react'

const navigation = [
  { label: 'Overview', to: '/', icon: LayoutDashboard },
  { label: 'Voice assistant', to: '/voice', icon: Mic2 },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Transactions', to: '/transactions', icon: CreditCard },
  { label: 'Reports & insights', to: '/reports', icon: BarChart3 },
]

const titles: Record<string, string> = {
  '/': 'Overview', '/voice': 'Voice assistant', '/customers': 'Customers',
  '/transactions': 'Transactions', '/reports': 'Reports & insights', '/settings': 'Settings',
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return <aside className="sidebar">
    <NavLink to="/" className="brand" onClick={onNavigate}>
      <span className="brand-mark"><Activity size={19} strokeWidth={2.7} /></span>
      <span><b>vyapaar</b><small>VOICE</small></span>
    </NavLink>
    <div className="workspace-label">WORKSPACE</div>
    <nav className="side-nav" aria-label="Main navigation">
      {navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'} onClick={onNavigate} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
      </NavLink>)}
    </nav>
    <div className="sidebar-bottom">
      <NavLink to="/voice" className="help-card" onClick={onNavigate}><span className="help-icon"><CircleHelp size={16} /></span><div><strong>Need a hand?</strong><p>Open the voice assistant.</p></div><ChevronRight size={15} /></NavLink>
      <NavLink to="/settings" onClick={onNavigate} className={({ isActive }) => `nav-item settings-link ${isActive ? 'active' : ''}`}><Settings size={18} /><span>Settings</span></NavLink>
      <div className="profile-chip"><span className="profile-avatar">VV</span><span className="profile-text"><b>Shop workspace</b><small>Local business</small></span><span className="profile-dot" /></div>
    </div>
  </aside>
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const title = location.pathname.startsWith('/customers/') ? 'Customer ledger' : titles[location.pathname] ?? 'Vyapaar Voice'
  return <div className="app-shell">
    <Sidebar />
    {menuOpen && <div className="mobile-menu-overlay" onClick={() => setMenuOpen(false)}><div className="mobile-menu" onClick={event => event.stopPropagation()}><button className="icon-button close-menu" aria-label="Close menu" onClick={() => setMenuOpen(false)}><X size={20} /></button><Sidebar onNavigate={() => setMenuOpen(false)} /></div></div>}
    <div className="main-column">
      <header className="topbar">
        <button className="icon-button mobile-menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
        <div className="crumb"><span>Workspace</span><ChevronRight size={14} /><b>{title}</b></div>
        <div className="topbar-right"><span className="connection"><span className="connection-dot" /> Your shop workspace</span><span className="topbar-divider" /><button className="icon-button support-button" aria-label="Go to voice assistant" onClick={() => navigate('/voice')}><Headphones size={18} /></button><span className="top-avatar">VV</span></div>
      </header>
      <main className="page-content"><Suspense fallback={<div className="loading-state">Opening your workspace…</div>}><Outlet /></Suspense></main>
      <footer className="app-footer"><span><Command size={13} /> Vyapaar Voice</span><span>Built for the everyday hustle.</span></footer>
    </div>
  </div>
}
