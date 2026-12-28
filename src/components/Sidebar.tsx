import {
  LayoutDashboard, Users, Shield, GitBranch,
  Video, TrendingUp, DollarSign, ChevronLeft, ChevronRight,
  Activity, Cpu, History, Sun, Moon, Bell,
  Megaphone, Bot, BrainCircuit, GraduationCap, Landmark, BarChart2, Settings as SettingsIcon, ArrowLeftRight,
} from 'lucide-react'
import clsx from 'clsx'
import { useNotificationPermission } from '../hooks/useNotifications'
import { useJobs } from '../hooks/useJobs'

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
  collapsed: boolean
  onToggle: () => void
  isDark?: boolean
  onThemeToggle?: () => void
  /** Opens the X Income command center. */
  onSwitchCenter?: () => void
}

function LuminaAlphaPanel({ collapsed }: { collapsed: boolean }) {
  const { data: jobs = [] } = useJobs()
  // "active"/"scaling" is only a label stored in ops_jobs — it does not start
  // or run anything, so this panel reports the label and nothing more.
  const markedActive = jobs.filter(j => j.status === 'active' || j.status === 'scaling').length

  return (
    <div className="border-t border-lumina-border px-2 py-3">
      {collapsed ? (
        <div className="flex justify-center" title={`${markedActive} of ${jobs.length} jobs marked active (label only)`}>
          <div className="w-2.5 h-2.5 rounded-full bg-lumina-dim" />
        </div>
      ) : (
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full flex-shrink-0 bg-lumina-dim" />
            <span className="text-lumina-text font-semibold">Jobs</span>
          </div>
          <div className="text-lumina-dim">{markedActive} of {jobs.length} marked active</div>
          <div className="text-[10px] text-lumina-muted leading-snug">
            Status is a label only. Nothing runs automatically because of it.
          </div>
        </div>
      )}
    </div>
  )
}

const NAV_ITEMS = [
  { id: 'dashboard',      label: 'Ops Hub',            icon: LayoutDashboard },
  { id: 'agents',         label: 'Agents',              icon: Cpu },
  { id: 'twin-engine',    label: 'Polymarket Markets',  icon: Activity },
  { id: 'funnel',         label: 'Lead-to-Cash Funnel', icon: Users },
  { id: 'digital-assets',  label: 'Digital Asset Store', icon: Shield },
  { id: 'synergy',        label: 'Synergy Brain',       icon: GitBranch },
  { id: 'content',        label: 'UGC Swarm',           icon: Video },
  { id: 'growth',         label: 'Growth Dashboard',    icon: BarChart2 },
  { id: 'montecarlo',     label: 'Scenario Runner',     icon: TrendingUp },
  { id: 'money-flow',     label: 'Money Flow',          icon: DollarSign },
  { id: 'transactions',   label: 'Cash Out History',    icon: History },
  { id: 'customer-acquisition', label: 'Client Acquisition', icon: Megaphone },
  { id: 'poly-script',    label: 'Poly Script Trader',  icon: Bot },
  { id: 'agent-orchestrator', label: 'Agent Fleet',      icon: BrainCircuit },
  { id: 'education',      label: 'AI Education Hub',    icon: GraduationCap },
  { id: 'tax-optimizer',  label: 'Tax Shield Vault',    icon: Landmark },
  { id: 'settings',       label: 'Settings',            icon: SettingsIcon },
]

export default function Sidebar({ activeTab, onTabChange, collapsed, onToggle, isDark = true, onThemeToggle, onSwitchCenter }: SidebarProps) {
  const { permission, request } = useNotificationPermission()

  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 h-full z-40 flex flex-col',
        'bg-lumina-surface border-r border-lumina-border',
        'transition-all duration-300',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-lumina-border min-h-[72px]">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-lumina-pulse/20 flex items-center justify-center animate-pulse-slow">
          <Cpu size={18} className="text-lumina-pulse" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-lumina-text font-bold text-sm leading-tight">Lumina</div>
            <div className="text-lumina-pulse font-mono text-xs">OPS HUB</div>
          </div>
        )}
      </div>

      {onSwitchCenter && (
        <div className="px-2 pt-3">
          <button
            onClick={onSwitchCenter}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-xs text-lumina-dim hover:text-lumina-gold hover:bg-lumina-card border border-lumina-border"
            title="Switch to the X Income command center"
          >
            <ArrowLeftRight size={16} className="flex-shrink-0" />
            {!collapsed && <span>Switch to X Income</span>}
          </button>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={clsx(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg',
              'transition-all duration-150 text-left group',
              activeTab === id
                ? 'bg-lumina-pulse/15 text-lumina-pulse border border-lumina-pulse/30'
                : 'text-lumina-dim hover:text-lumina-text hover:bg-lumina-card',
            )}
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && (
              <span className="text-sm font-medium truncate">{label}</span>
            )}
            {!collapsed && activeTab === id && (
              <div className="ml-auto w-1.5 h-1.5 rounded-full bg-lumina-pulse animate-pulse-fast" />
            )}
          </button>
        ))}
      </nav>

      {/* Lumina Alpha Status Panel */}
      <LuminaAlphaPanel collapsed={collapsed} />

      {/* Bottom controls */}
      <div className="px-2 py-3 border-t border-lumina-border space-y-1">
        {/* Notification enable button */}
        {permission !== 'granted' && (
          <button
            onClick={() => void request()}
            className={clsx(
              'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left',
              'text-lumina-gold hover:bg-lumina-card text-xs',
            )}
            title="Enable push notifications"
          >
            <Bell size={16} className="flex-shrink-0" />
            {!collapsed && <span>Enable Alerts</span>}
          </button>
        )}

        {/* Theme toggle */}
        <button
          onClick={onThemeToggle}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left text-lumina-dim hover:text-lumina-text hover:bg-lumina-card"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark
            ? <Sun  size={16} className="flex-shrink-0 text-lumina-gold" />
            : <Moon size={16} className="flex-shrink-0 text-lumina-pulse" />
          }
          {!collapsed && <span className="text-xs">{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>
      </div>

      {/* Version tag */}
      {!collapsed && (
        <div className="px-4 py-3 border-t border-lumina-border">
          <div className="text-lumina-dim text-xs font-mono">v2.1</div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-lumina-border border border-lumina-border
                   flex items-center justify-center text-lumina-dim hover:text-lumina-pulse
                   hover:border-lumina-pulse transition-colors z-50"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}
