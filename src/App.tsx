import { useState } from 'react'
import AuthGate from './components/AuthGate'
import OpsHub from './components/OpsHub'
import Sidebar from './components/Sidebar'
import IncomeCenter from './components/income/IncomeCenter'
import { useNotificationsSetup } from './hooks/useNotifications'
import { useTheme } from './hooks/useTheme'

type Tab =
  | 'dashboard'
  | 'twin-engine'
  | 'funnel'
  | 'digital-assets'
  | 'synergy'
  | 'content'
  | 'montecarlo'
  | 'transactions'
  | 'poly-script'
  | 'tax-optimizer'
  | 'growth'
  | 'money-flow'
  | 'customer-acquisition'
  | 'agent-orchestrator'
  | 'education'
  | 'settings'
  | 'agents'

type Center = 'ops' | 'x-income'

// Which command center is open. The address #x-income opens the X Income center directly.
function initialCenter(): Center {
  return window.location.hash === '#x-income' ? 'x-income' : 'ops'
}

function AppInner() {
  const [center, setCenter] = useState<Center>(initialCenter)
  const [activeTab, setActiveTab] = useState<Tab>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { isDark, toggle } = useTheme()

  // Wire up push notifications (fires on Supabase realtime events)
  useNotificationsSetup()

  function switchCenter(next: Center) {
    setCenter(next)
    const url = window.location.pathname + window.location.search + (next === 'x-income' ? '#x-income' : '')
    window.history.replaceState(null, '', url)
  }

  if (center === 'x-income') {
    return <IncomeCenter isDark={isDark} onThemeToggle={toggle} onSwitchCenter={() => switchCenter('ops')} />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-lumina-bg">
      <Sidebar
        activeTab={activeTab}
        onTabChange={(t) => setActiveTab(t as Tab)}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((c) => !c)}
        isDark={isDark}
        onThemeToggle={toggle}
        onSwitchCenter={() => switchCenter('x-income')}
      />
      <main className={`flex-1 overflow-y-auto transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-64'}`}>
        <OpsHub activeTab={activeTab} />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthGate>
      <AppInner />
    </AuthGate>
  )
}
