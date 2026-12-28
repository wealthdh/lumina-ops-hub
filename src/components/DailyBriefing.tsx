import { useState, useMemo, useRef, useEffect } from 'react'
import { Volume2, VolumeX, Mic, AlertTriangle, TrendingUp, CheckCircle, Info, Loader } from 'lucide-react'
import { useTodayBriefing } from '../hooks/useSupabaseData'
import { useJobs } from '../hooks/useJobs'
import type { BriefingAlert, DailyBriefing } from '../lib/types'
import clsx from 'clsx'

const ALERT_CONFIG = {
  risk:        { icon: AlertTriangle, color: 'text-lumina-warning',  bg: 'bg-lumina-warning/10', border: 'border-lumina-warning/30' },
  opportunity: { icon: TrendingUp,   color: 'text-lumina-pulse',    bg: 'bg-lumina-pulse/10',   border: 'border-lumina-pulse/30' },
  action:      { icon: CheckCircle,  color: 'text-lumina-gold',     bg: 'bg-lumina-gold/10',    border: 'border-lumina-gold/30' },
  info:        { icon: Info,         color: 'text-lumina-dim',       bg: 'bg-lumina-card',       border: 'border-lumina-border' },
}

function AlertPill({ alert }: { alert: BriefingAlert }) {
  const cfg = ALERT_CONFIG[alert.type] ?? ALERT_CONFIG.info
  const Icon = cfg.icon
  return (
    <div className={clsx('flex items-start gap-2 p-3 rounded-lg border', cfg.bg, cfg.border)}>
      <Icon size={14} className={clsx(cfg.color, 'mt-0.5 flex-shrink-0')} />
      <span className="text-xs text-lumina-text leading-relaxed">{alert.message}</span>
      {alert.urgency === 'critical' && (
        <span className="ml-auto flex-shrink-0 badge-danger badge">URGENT</span>
      )}
    </div>
  )
}

export default function DailyBriefing() {
  // ── From the daily_briefings table (today's row, if any) ─────────────────
  const { data: briefingRow, isLoading: briefingLoading } = useTodayBriefing()
  const { data: jobs = [] }    = useJobs()
  const [playing,   setPlaying]   = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Stop audio when the briefing unmounts
  useEffect(() => () => { audioRef.current?.pause() }, [])

  // ── Plain summary built from the database when no briefing row exists ──
  // It only reports what is recorded: job status labels and logged income.
  const autoBriefing = useMemo<DailyBriefing | undefined>(() => {
    if (jobs.length === 0) return undefined

    const markedActive = jobs.filter(j => j.status === 'active' || j.status === 'scaling')
    const totalDaily   = jobs.reduce((s, j) => s + j.dailyProfit, 0)
    const totalMonthly = jobs.reduce((s, j) => s + j.monthlyProfit, 0)
    const topJob       = [...jobs].sort((a, b) => b.monthlyProfit - a.monthlyProfit)[0]
    const earningJobs  = jobs.filter(j => j.monthlyProfit > 0).length

    const alerts: BriefingAlert[] = []
    if (totalMonthly === 0) {
      alerts.push({
        type: 'info',
        message: 'No income has been logged this month. Use "Log $" on a job card when money actually comes in.',
        urgency: 'low',
      })
    }
    if (markedActive.length > 0) {
      alerts.push({
        type: 'info',
        message: `${markedActive.length} job${markedActive.length === 1 ? ' is' : 's are'} marked active. That is a label only: nothing runs automatically because of it.`,
        urgency: 'low',
      })
    }

    const topPriorities = [
      totalMonthly > 0 && topJob
        ? `${topJob.name} has the most logged income this month ($${topJob.monthlyProfit.toLocaleString()})`
        : 'Pick one job and get its first real sale',
      'Log every payment you receive so these numbers stay true',
    ]

    const summary = `${markedActive.length} of ${jobs.length} jobs are marked active. Logged income: $${totalDaily.toLocaleString()} today and $${totalMonthly.toLocaleString()} this month, across ${earningJobs} job${earningJobs === 1 ? '' : 's'} with income.`

    return {
      id:            'auto-generated',
      date:          new Date().toISOString().slice(0, 10),
      summary,
      topPriorities,
      alerts,
      pnlSummary: {
        mt5:        0,
        polymarket: 0,
        total:      totalDaily,
      },
    }
  }, [jobs])

  const briefing = briefingRow ?? autoBriefing

  if (dismissed) return null

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  if (briefingLoading) {
    return (
      <div className="card-glow border-l-2 border-l-lumina-pulse flex items-center gap-3 py-6">
        <Loader size={16} className="text-lumina-pulse animate-spin" />
        <span className="text-lumina-dim text-sm">Loading today's briefing…</span>
      </div>
    )
  }

  if (!briefing) {
    return (
      <div className="card-glow border-l-2 border-l-lumina-border">
        <div className="flex items-center gap-2 mb-2">
          <Mic size={16} className="text-lumina-muted" />
          <span className="section-header mb-0">Daily Briefing</span>
          <span className="text-lumina-dim text-xs">{today}</span>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-lumina-dim text-sm">No briefing for today and no jobs to summarize yet.</p>
        </div>
      </div>
    )
  }

  const isAutoGenerated = briefing.id === 'auto-generated'
  const polyPnl  = Number(briefing.pnlSummary?.polymarket ?? 0) || 0
  const totalPnl = Number(briefing.pnlSummary?.total ?? 0) || 0

  function toggleAudio() {
    if (!briefing?.audioUrl) return
    if (!audioRef.current) {
      audioRef.current = new Audio(briefing.audioUrl)
      audioRef.current.onended = () => setPlaying(false)
    }
    if (playing) {
      audioRef.current.pause()
      setPlaying(false)
    } else {
      void audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }

  return (
    <div className="card-glow border-l-2 border-l-lumina-pulse relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-lumina-pulse/5 to-transparent" />
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Mic size={16} className="text-lumina-pulse" />
            <span className="section-header mb-0">Daily Briefing</span>
            {isAutoGenerated && (
              <span className="text-xs bg-lumina-bg text-lumina-dim border border-lumina-border px-1.5 py-0.5 rounded font-mono">
                SUMMARY FROM YOUR DATA
              </span>
            )}
          </div>
          <span className="text-lumina-dim text-xs">{today}</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Audio only when the briefing row has a recording; the old button toggled nothing */}
          {briefing.audioUrl && (
            <button
              onClick={toggleAudio}
              className="flex items-center gap-1.5 text-xs text-lumina-dim hover:text-lumina-pulse transition-colors"
            >
              {playing ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {playing ? 'Pause' : 'Play Audio'}
            </button>
          )}
          <button onClick={() => setDismissed(true)} className="text-lumina-muted hover:text-lumina-dim text-xs px-2">✕</button>
        </div>
      </div>

      {/* PnL bar: briefing row numbers, or logged income today for the summary */}
      <div className="flex gap-4 mb-4 p-3 bg-lumina-bg/60 rounded-lg">
        {!isAutoGenerated && (
          <>
            <div className="text-center">
              <div className="text-lumina-dim text-xs mb-0.5">Polymarket</div>
              <div className={clsx('font-mono font-bold text-sm', polyPnl >= 0 ? 'text-lumina-success' : 'text-lumina-danger')}>
                {polyPnl >= 0 ? '+' : ''}${polyPnl.toLocaleString()}
              </div>
            </div>
            <div className="w-px bg-lumina-border" />
          </>
        )}
        <div className="text-center">
          <div className="text-lumina-dim text-xs mb-0.5">{isAutoGenerated ? 'Logged today' : 'Total PnL'}</div>
          <div className={clsx('font-mono font-bold text-sm', totalPnl >= 0 ? 'text-lumina-pulse' : 'text-lumina-danger')}>
            {!isAutoGenerated && totalPnl >= 0 ? '+' : ''}${totalPnl.toLocaleString()}
          </div>
        </div>
      </div>

      <p className="text-lumina-text text-sm leading-relaxed mb-4 border-l-2 border-lumina-border pl-3">
        {briefing.summary}
      </p>

      {briefing.topPriorities.length > 0 && (
        <div className="mb-4">
          <div className="section-header">Top Priorities</div>
          <ol className="space-y-1">
            {briefing.topPriorities.map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-lumina-text">
                <span className="font-mono text-lumina-pulse flex-shrink-0">{i + 1}.</span>
                {p}
              </li>
            ))}
          </ol>
        </div>
      )}

      {briefing.alerts.length > 0 && (
        <div className="space-y-2">
          {briefing.alerts.map((alert, i) => (
            <AlertPill key={i} alert={alert} />
          ))}
        </div>
      )}
    </div>
  )
}
