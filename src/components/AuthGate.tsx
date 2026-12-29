/**
 * AuthGate — Supabase email/password login screen.
 * NOTHING in the app renders (and NO Supabase queries fire) until this gate
 * passes and auth.uid() is populated.  That is what makes RLS work.
 */
import { useState, useEffect, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Session } from '@supabase/supabase-js'
import { Zap, Lock, Mail, Eye, EyeOff, Loader } from 'lucide-react'

interface AuthGateProps {
  children: ReactNode
}

// ── Fast localStorage session reader (avoids Web Locks on double-mount) ──────
function readStoredSession(): Session | null {
  try {
    const projectRef = import.meta.env.VITE_SUPABASE_URL
      .split('//')[1].split('.')[0]
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session & { expires_at?: number }
    // Accept if token is still valid or within 30s of expiry (will be refreshed)
    if (parsed?.access_token) return parsed
  } catch { /* ignore */ }
  return null
}

export default function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(() => readStoredSession())
  const [checking, setChecking] = useState(true)
  // A password-reset email link lands here with type=recovery in the URL hash.
  const [recovering, setRecovering] = useState(() => window.location.hash.includes('type=recovery'))

  // ── Restore / refresh session on mount ───────────────────────────────────
  useEffect(() => {
    // 1. Fast-path: session already loaded from localStorage above
    const stored = readStoredSession()
    if (stored) {
      const expiresAt = (stored as Session & { expires_at?: number }).expires_at ?? 0
      const nowSec = Math.floor(Date.now() / 1000)

      if (expiresAt > nowSec + 30) {
        // Token still valid — no need for async getSession()
        setSession(stored)
        setChecking(false)
      } else {
        // Token expired — silently refresh
        supabase.auth.refreshSession().then(({ data }) => {
          setSession(data.session)
          setChecking(false)
        })
      }
    } else {
      // No stored session — check with Supabase (shows login if truly none)
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session)
        setChecking(false)
      })
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (checking) {
    return (
      <div className="flex h-screen items-center justify-center bg-lumina-bg">
        <Loader size={24} className="animate-spin text-lumina-pulse" />
      </div>
    )
  }

  if (!session) {
    return <LoginScreen />
  }

  if (recovering) {
    return <SetPasswordScreen onDone={() => { setRecovering(false); window.history.replaceState(null, '', window.location.pathname) }} />
  }

  return <>{children}</>
}

// ── Login form ────────────────────────────────────────────────────────────────

function LoginScreen() {
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [showPw, setShowPw]       = useState(false)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [mode, setMode]           = useState<'login' | 'signup' | 'reset' | 'link'>('login')
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setLoading(true)

    try {
      if (mode === 'link') {
        // Password-free sign-in: emails a one-time sign-in link to an existing account only.
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
        })
        if (error) throw error
        setSuccessMsg('Check your email for a sign-in link. Open it in this same browser (in Gmail, tap the three dots and choose Open in Safari or Chrome).')
        setMode('login')
      } else if (mode === 'reset') {
        // Sends a reset link to this address if it has an account. The link returns to this site
        // only if this address is in Supabase Auth's allowed redirect URLs (else the Site URL).
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        if (error) throw error
        setSuccessMsg('If that email has an account, a reset link is on its way. Open it on this device.')
        setMode('login')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        // onAuthStateChange in AuthGate will update session → re-render children
      } else {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        setSuccessMsg('Account created! Check your email to confirm, then log in.')
        setMode('login')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed'
      setError(/invalid login credentials/i.test(msg)
        ? "That email and password don't match. Tap \"Sign in without a password\" below to get a sign-in link by email instead."
        : msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen items-center justify-center bg-lumina-bg px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-lumina-pulse/20 border border-lumina-pulse/30 flex items-center justify-center">
            <Zap size={20} className="text-lumina-pulse" />
          </div>
          <div>
            <div className="text-lumina-text font-bold text-lg leading-tight">Lumina Ops Hub</div>
            <div className="text-lumina-dim text-xs">LuminaPulse Extension</div>
          </div>
        </div>

        {/* Card */}
        <div className="card-glow border-lumina-pulse/20 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Lock size={14} className="text-lumina-pulse" />
            <h2 className="text-lumina-text font-semibold text-sm">
              {mode === 'login' ? 'Sign in to your account' : mode === 'reset' ? 'Reset your password' : mode === 'link' ? 'Sign in with an email link' : 'Create account'}
            </h2>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-lumina-danger/10 border border-lumina-danger/30 text-lumina-danger text-xs">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="mb-4 p-3 rounded-lg bg-lumina-success/10 border border-lumina-success/30 text-lumina-success text-xs">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="text-xs text-lumina-dim block mb-1">Email</label>
              <div className="relative">
                <Mail size={13} className="absolute left-3 top-2.5 text-lumina-dim pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-lumina-bg border border-lumina-border rounded-lg pl-8 pr-3 py-2 text-sm text-lumina-text placeholder-lumina-muted focus:border-lumina-pulse outline-none"
                />
              </div>
            </div>

            {/* Password */}
            {mode !== 'reset' && mode !== 'link' && <div>
              <label className="text-xs text-lumina-dim block mb-1">Password</label>
              <div className="relative">
                <Lock size={13} className="absolute left-3 top-2.5 text-lumina-dim pointer-events-none" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-lumina-bg border border-lumina-border rounded-lg pl-8 pr-9 py-2 text-sm text-lumina-text placeholder-lumina-muted focus:border-lumina-pulse outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-2.5 text-lumina-dim hover:text-lumina-text"
                >
                  {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>}

            <button
              type="submit"
              disabled={loading}
              className="btn-pulse w-full flex items-center justify-center gap-2"
            >
              {loading && <Loader size={13} className="animate-spin" />}
              {mode === 'login' ? 'Sign In' : mode === 'reset' ? 'Email me a reset link' : mode === 'link' ? 'Email me a sign-in link' : 'Create Account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => { setError(null); setSuccessMsg(null); setMode(mode === 'reset' ? 'login' : 'reset') }}
            className="mt-3 w-full text-center text-xs text-lumina-pulse hover:underline"
          >
            {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              onClick={() => { setError(null); setSuccessMsg(null); setMode('link') }}
              className="mt-2 w-full text-center text-xs text-lumina-pulse hover:underline"
            >
              Sign in without a password (email me a link)
            </button>
          )}
          {mode === 'link' && (
            <button
              type="button"
              onClick={() => { setError(null); setSuccessMsg(null); setMode('login') }}
              className="mt-2 w-full text-center text-xs text-lumina-pulse hover:underline"
            >
              Back to password sign in
            </button>
          )}

          {/* Public sign-up is disabled (Supabase Auth setting + admin allowlist). */}
          <p className="mt-4 text-center text-xs text-lumina-dim">Access is limited to authorized accounts.</p>
        </div>

        {/* Footer hint */}
        <p className="text-center text-lumina-muted text-xs mt-4">
          Connects to your Supabase project - RLS-protected
        </p>
      </div>
    </div>
  )
}

// ── Set a new password (after opening a reset link) ───────────────────────────

function SetPasswordScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) { setError('Use at least 8 characters.'); return }
    if (password !== confirm) { setError("The two passwords don't match."); return }
    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        // Supabase refuses a "new" password that matches the current one. That means the
        // password typed here already works, so keep the person signed in instead of
        // leaving them on this screen with an error they may not notice.
        if ((error as { code?: string }).code === 'same_password' || /different from the old password/i.test(error.message)) {
          window.alert('That is already your password, so nothing changed. Use it to sign in. You are signed in now.')
          onDone()
          return
        }
        throw error
      }
      window.alert('Password saved. Use it next time you sign in.')
      onDone()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not set the password')
    } finally {
      setLoading(false)
    }
  }

  const input = 'w-full bg-lumina-bg border border-lumina-border rounded-lg px-3 py-2 text-sm text-lumina-text placeholder-lumina-muted focus:border-lumina-pulse outline-none'
  return (
    <div className="flex h-screen items-center justify-center bg-lumina-bg px-4">
      <div className="w-full max-w-sm card-glow border-lumina-pulse/20 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Lock size={14} className="text-lumina-pulse" />
          <h2 className="text-lumina-text font-semibold text-sm">Choose a new password</h2>
        </div>
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-lumina-danger/10 border border-lumina-danger/30 text-lumina-danger text-xs">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className={input} />
          <input type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type it again" className={input} />
          <button type="submit" disabled={loading} className="btn-pulse w-full flex items-center justify-center gap-2">
            {loading && <Loader size={13} className="animate-spin" />}
            Save new password
          </button>
        </form>
      </div>
    </div>
  )
}
