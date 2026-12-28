import { useEffect, useState } from 'react'
import {
  Settings as SettingsIcon,
  User,
  Wallet,
  CreditCard,
  Bell,
  Palette,
  Key,
  Download,
  Trash2,
  Github,
  Copy,
  Check,
} from 'lucide-react'
import clsx from 'clsx'
import { supabase } from '../lib/supabase'
import { useNotificationPermission } from '../hooks/useNotifications'

/**
 * Settings — only shows what the browser can actually know. Integration keys (Stripe, Plaid,
 * Gumroad, Polymarket wallet) are server-side secrets and cannot be checked from here, so this
 * page no longer claims they are "Connected".
 */

type Section = 'profile' | 'wallet' | 'stripe' | 'notifications' | 'appearance' | 'api-keys' | 'data' | 'about'

const SERVER_SECRETS: { name: string; where: string }[] = [
  { name: 'Stripe', where: 'Vercel env (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)' },
  { name: 'Plaid', where: 'Supabase function secrets' },
  { name: 'Gumroad', where: 'Vercel env' },
  { name: 'Polymarket hot wallet', where: 'Supabase function secret HOT_WALLET_PRIVATE_KEY' },
]

export default function Settings() {
  const [activeSection, setActiveSection] = useState<Section>('profile')
  const [copied, setCopied] = useState(false)
  const [email, setEmail] = useState<string>('')
  const [displayName, setDisplayName] = useState<string>('')
  const { permission, request } = useNotificationPermission()
  const [pushState, setPushState] = useState<string>(permission)

  useEffect(() => {
    let alive = true
    void supabase.auth.getUser().then(({ data }) => {
      if (!alive || !data.user) return
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>
      setEmail(data.user.email ?? '')
      setDisplayName(String(meta.full_name ?? meta.name ?? ''))
    })
    return () => { alive = false }
  }, [])

  const webhookUrl = `${window.location.origin}/api/stripe-webhook`

  const copyWebhook = () => {
    void navigator.clipboard?.writeText(webhookUrl).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleExportSettings = () => {
    const data = {
      exported: new Date().toISOString(),
      account: { email },
      theme: localStorage.getItem('lumina-theme') ?? 'dark',
      notificationPermission: pushState,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lumina-settings-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClearCache = () => {
    if (!confirm('Clear this browser\'s saved data for Lumina? This also signs you out.')) return
    localStorage.clear()
    sessionStorage.clear()
    window.location.reload()
  }

  const initial = (displayName || email || '?').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-lumina-bg p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-lumina-text mb-2 flex items-center gap-3">
            <SettingsIcon className="w-8 h-8 text-lumina-pulse" />
            Settings
          </h1>
          <p className="text-lumina-muted">Your account and what this dashboard can see</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="bg-lumina-card border border-lumina-border rounded-lg overflow-hidden sticky top-6">
              <nav className="space-y-1 p-2">
                {([
                  { id: 'profile', label: 'Profile', icon: User },
                  { id: 'wallet', label: 'Wallet', icon: Wallet },
                  { id: 'stripe', label: 'Stripe', icon: CreditCard },
                  { id: 'notifications', label: 'Notifications', icon: Bell },
                  { id: 'appearance', label: 'Appearance', icon: Palette },
                  { id: 'api-keys', label: 'API Keys', icon: Key },
                  { id: 'data', label: 'Data Management', icon: Download },
                  { id: 'about', label: 'About', icon: SettingsIcon },
                ] as { id: Section; label: string; icon: typeof User }[]).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveSection(id)}
                    className={clsx(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all text-left',
                      activeSection === id
                        ? 'bg-lumina-pulse/15 text-lumina-pulse border border-lumina-pulse/30'
                        : 'text-lumina-dim hover:text-lumina-text hover:bg-lumina-surface'
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {activeSection === 'profile' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-6">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <User className="w-5 h-5 text-lumina-pulse" />
                  Profile
                </h2>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-lumina-pulse to-lumina-gold flex items-center justify-center text-2xl font-bold text-lumina-text">
                    {initial}
                  </div>
                  <div>
                    {displayName && <p className="text-lumina-text font-semibold">{displayName}</p>}
                    <p className="text-lumina-dim text-sm font-mono">{email || 'Loading…'}</p>
                  </div>
                </div>
                <p className="text-xs text-lumina-muted">Signed-in Supabase account. Change it in Supabase Auth.</p>
              </div>
            )}

            {activeSection === 'wallet' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-lumina-gold" />
                  Wallet
                </h2>
                <p className="text-sm text-lumina-dim">
                  The receiving wallet address is set in the Cash Out window (it is prefilled there and can be edited
                  for each payout). The hot wallet key is a server-side secret. No crypto moves from this page.
                </p>
              </div>
            )}

            {activeSection === 'stripe' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-lumina-pulse" />
                  Stripe
                </h2>
                <p className="text-sm text-lumina-dim">
                  Stripe keys are server-side and are not checked from this page. Add this URL as a webhook endpoint
                  in the Stripe dashboard and set STRIPE_WEBHOOK_SECRET in Vercel.
                </p>
                <div>
                  <label className="block text-sm font-medium text-lumina-text mb-2">Webhook URL for this deployment</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={webhookUrl}
                      readOnly
                      className="flex-1 px-4 py-2 bg-lumina-bg border border-lumina-border rounded-lg text-lumina-text font-mono text-xs focus:outline-none"
                    />
                    <button
                      onClick={copyWebhook}
                      title="Copy"
                      className="p-2 text-lumina-dim hover:text-lumina-text rounded-lg border border-lumina-border hover:bg-lumina-surface"
                    >
                      {copied ? <Check className="w-4 h-4 text-lumina-success" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <Bell className="w-5 h-5 text-lumina-gold" />
                  Notifications
                </h2>
                <div className="flex items-center justify-between p-4 bg-lumina-bg border border-lumina-border rounded-lg">
                  <div>
                    <h3 className="text-sm font-medium text-lumina-text">Browser notifications</h3>
                    <p className="text-xs text-lumina-muted mt-1">
                      {pushState === 'granted'
                        ? 'Allowed in this browser.'
                        : pushState === 'denied'
                          ? 'Blocked. Allow them in your browser\'s site settings.'
                          : 'Not enabled yet.'}
                    </p>
                  </div>
                  {pushState === 'default' && (
                    <button
                      onClick={() => void request().then(() => setPushState('Notification' in window ? Notification.permission : 'denied'))}
                      className="ml-4 px-3 py-1.5 rounded-lg text-xs font-medium bg-lumina-pulse/15 text-lumina-pulse"
                    >
                      Enable
                    </button>
                  )}
                </div>
                <p className="text-xs text-lumina-muted">Email alerts and scheduled reports are not configurable here yet.</p>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <Palette className="w-5 h-5 text-lumina-pulse" />
                  Appearance
                </h2>
                <p className="text-sm text-lumina-dim">
                  Use the Light Mode / Dark Mode switch at the bottom of the sidebar. Your choice is saved in this browser.
                </p>
              </div>
            )}

            {activeSection === 'api-keys' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <Key className="w-5 h-5 text-lumina-pulse" />
                  API Keys
                </h2>
                <div className="flex items-center justify-between p-4 bg-lumina-bg border border-lumina-border rounded-lg">
                  <div>
                    <h3 className="text-sm font-medium text-lumina-text">Supabase</h3>
                    <p className="text-xs text-lumina-muted mt-1">Public project URL and anon key (browser)</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-lumina-success/10 text-lumina-success">
                    {email ? 'Signed in' : 'Configured'}
                  </span>
                </div>
                {SERVER_SECRETS.map((k) => (
                  <div key={k.name} className="flex items-center justify-between p-4 bg-lumina-bg border border-lumina-border rounded-lg">
                    <div>
                      <h3 className="text-sm font-medium text-lumina-text">{k.name}</h3>
                      <p className="text-xs text-lumina-muted mt-1">{k.where}</p>
                    </div>
                    <span className="px-3 py-1.5 rounded-full text-xs font-medium bg-lumina-surface text-lumina-muted">
                      Server-side, not checked here
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeSection === 'data' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-6">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <Download className="w-5 h-5 text-lumina-gold" />
                  Data Management
                </h2>
                <div className="space-y-3">
                  <button
                    onClick={handleExportSettings}
                    className="w-full flex items-center justify-between p-4 bg-lumina-bg border border-lumina-border rounded-lg hover:border-lumina-pulse transition-colors group"
                  >
                    <div className="text-left">
                      <h3 className="text-sm font-medium text-lumina-text">Export Settings</h3>
                      <p className="text-xs text-lumina-muted mt-1">Download this browser's dashboard settings as JSON (not your database data)</p>
                    </div>
                    <Download className="w-5 h-5 text-lumina-dim group-hover:text-lumina-pulse" />
                  </button>
                  <button
                    onClick={handleClearCache}
                    className="w-full flex items-center justify-between p-4 bg-lumina-bg border border-lumina-border rounded-lg hover:border-lumina-pulse transition-colors group"
                  >
                    <div className="text-left">
                      <h3 className="text-sm font-medium text-lumina-text">Clear Browser Data</h3>
                      <p className="text-xs text-lumina-muted mt-1">Clears saved settings in this browser and signs you out</p>
                    </div>
                    <Trash2 className="w-5 h-5 text-lumina-dim group-hover:text-lumina-pulse" />
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'about' && (
              <div className="bg-lumina-card border border-lumina-border rounded-lg p-6 space-y-4">
                <h2 className="text-lg font-semibold text-lumina-text flex items-center gap-2">
                  <SettingsIcon className="w-5 h-5 text-lumina-pulse" />
                  About
                </h2>
                <div className="p-4 bg-lumina-bg border border-lumina-border rounded-lg flex justify-between items-center">
                  <span className="text-sm text-lumina-muted">Version</span>
                  <span className="text-sm font-semibold text-lumina-text font-mono">v2.1</span>
                </div>
                <a
                  href="https://github.com/wealthdh/lumina-ops-hub"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs text-lumina-pulse hover:text-lumina-gold transition-colors"
                >
                  <Github className="w-4 h-4" />
                  GitHub Repository
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
