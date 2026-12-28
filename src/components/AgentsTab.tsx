import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bot, CalendarClock, CheckCircle2, Inbox, ListChecks, Link2, ShieldCheck, XCircle } from 'lucide-react'
import clsx from 'clsx'
import { supabase } from '../lib/supabase'
import { BLUEPRINT, CHAINS, OPS_DIRECTOR, SETUP_STEPS, type BlueprintJob } from '../lib/agentBlueprint'

// ─── Approval Inbox ──────────────────────────────────────────────────────────
// Agents never post, spend, send or pay out on their own. They add a row to
// pending_actions; the owner's Approve here is the only yes. Approving records the
// decision; an agent acts on it only once that agent is built and switched on.
// Bets, trades and crypto moves are never queued here: the owner makes them himself.

interface PendingAction {
  id: string
  created_at: string
  action_type: string
  display_name: string | null
  reason: string | null
  status: string
  payload: Record<string, unknown> | null
}

function usePendingApprovals() {
  return useQuery<{ rows: PendingAction[]; error: string | null }>({
    queryKey: ['agents_pending_actions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pending_actions')
        .select('id, created_at, action_type, display_name, reason, status, payload')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(50)
      if (error) return { rows: [], error: error.message }
      return { rows: (data ?? []) as PendingAction[], error: null }
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  })
}

function ApprovalInbox() {
  const { data, isLoading, refetch } = usePendingApprovals()
  const [busy, setBusy] = useState<string | null>(null)
  const rows = data?.rows ?? []

  async function review(row: PendingAction, approve: boolean) {
    const what = row.display_name || row.action_type
    const ok = window.confirm(
      approve
        ? `Approve "${what}"?\n\nThis records your yes. The agent acts on it only once it is switched on, and only for exactly this item.`
        : `Reject "${what}"? Nothing will be done for it.`,
    )
    if (!ok) return
    setBusy(row.id)
    try {
      const { error } = await supabase
        .from('pending_actions')
        .update({ status: approve ? 'approved' : 'rejected', reviewed_at: new Date().toISOString() })
        .eq('id', row.id)
        .eq('status', 'pending')
      if (error) window.alert(`Not saved: ${error.message}`)
      await refetch()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <Inbox className="w-5 h-5 text-lumina-pulse" /> Approval Inbox
        </h2>
        <span className="badge-pulse">{rows.length} waiting</span>
      </div>
      <p className="text-xs text-lumina-muted mb-4">
        The only way anything posts, spends, sends or pays out. Bets, trades and crypto moves are never queued
        here: you make those yourself.
      </p>
      {isLoading ? (
        <p className="text-sm text-lumina-muted">Loading…</p>
      ) : data?.error ? (
        <p className="text-sm text-lumina-danger">Couldn't load the inbox: {data.error}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-lumina-muted">Nothing is waiting for your yes.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-lumina-text font-medium truncate">{row.display_name || row.action_type}</p>
                  {row.reason && <p className="text-xs text-lumina-muted mt-1">{row.reason}</p>}
                  <p className="text-[11px] text-lumina-dim mt-1">
                    {row.action_type} · {new Date(row.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    className="btn-pulse text-xs px-3 py-1 flex items-center gap-1"
                    disabled={busy === row.id}
                    onClick={() => void review(row, true)}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    className="btn-ghost text-xs px-3 py-1 flex items-center gap-1"
                    disabled={busy === row.id}
                    onClick={() => void review(row, false)}
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ─── Job cards ───────────────────────────────────────────────────────────────

function JobAgentsCard({ job }: { job: BlueprintJob }) {
  const retired = job.state === 'retired'
  return (
    <div
      className={clsx(
        'bg-lumina-card border border-lumina-border rounded-lg p-5 flex flex-col gap-3',
        retired && 'opacity-60',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-bold text-lumina-text">
          <span className="text-lumina-dim font-mono mr-2">#{job.num}</span>
          {job.title}
        </h3>
        {retired ? (
          <span className="badge-danger">RETIRED</span>
        ) : (
          <span className="badge-gold" title="No agent for this job is running yet">
            NOT RUNNING · WEEK {job.week}
          </span>
        )}
      </div>

      <p className="text-sm text-lumina-muted">{job.goal}</p>

      {!retired && (
        <>
          <div className="text-xs text-lumina-text">
            <span className="text-lumina-muted">First target: </span>
            {job.firstTarget}
          </div>

          <div className="space-y-1.5">
            {job.agents.map((a) => (
              <div key={a.name} className="flex items-start gap-2 text-sm">
                <Bot className="w-4 h-4 text-lumina-pulse mt-0.5 shrink-0" />
                <div>
                  <span className="text-lumina-text font-medium">{a.name}</span>
                  <span className="text-lumina-muted"> — {a.does}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-lumina-muted">
            <CalendarClock className="w-3.5 h-3.5" /> {job.schedule}
          </div>

          <div className="flex flex-wrap gap-1">
            {job.freeTools.map((t) => (
              <span key={t} className="badge-success">{t}</span>
            ))}
          </div>

          <div className="text-xs text-lumina-muted">
            <span className="text-lumina-text">Shows on dashboard: </span>
            {job.dashboard}
          </div>

          <div
            className={clsx(
              'text-xs rounded-md px-3 py-2 border flex items-start gap-2',
              job.ownerTradesOnly
                ? 'border-lumina-gold/30 bg-lumina-gold/10 text-lumina-gold'
                : 'border-lumina-pulse/30 bg-lumina-pulse/10 text-lumina-pulse',
            )}
          >
            <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>
              <span className="font-semibold">Needs your yes: </span>
              {job.needsYes}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Tab ─────────────────────────────────────────────────────────────────────

export default function AgentsTab() {
  const live = BLUEPRINT.filter((j) => j.state !== 'retired')
  const agentCount = live.reduce((n, j) => n + j.agents.length, 0) + 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
          <Bot className="w-6 h-6 text-lumina-pulse" /> Agents
        </h1>
        <p className="text-sm text-lumina-muted mt-1">
          {agentCount} planned agents across {live.length} money methods. None is running yet: each one switches on
          in the order below, after the setup steps are done.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ApprovalInbox />
        </div>
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-2">
            <Bot className="w-5 h-5 text-lumina-pulse" /> {OPS_DIRECTOR.name}
          </h2>
          <p className="text-sm text-lumina-muted">{OPS_DIRECTOR.does}</p>
          <p className="text-xs text-lumina-muted mt-2 flex items-center gap-2">
            <CalendarClock className="w-3.5 h-3.5" /> {OPS_DIRECTOR.schedule}
          </p>
          <span className="badge-gold mt-3 inline-block">NOT RUNNING · WEEK 1</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {BLUEPRINT.map((job) => (
          <JobAgentsCard key={job.num} job={job} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-3">
            <ListChecks className="w-5 h-5 text-lumina-pulse" /> Set up first (yours)
          </h2>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-lumina-muted">
            {SETUP_STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-3">
            <CalendarClock className="w-5 h-5 text-lumina-pulse" /> Switch-on order
          </h2>
          <ul className="space-y-1.5 text-sm text-lumina-muted">
            {[1, 2, 3, 4].map((w) => (
              <li key={w}>
                <span className="text-lumina-text font-medium">Week {w}: </span>
                {[
                  ...(w === 1 ? ['Ops Director'] : []),
                  ...BLUEPRINT.filter((j) => j.week === w).map((j) => `#${j.num} ${j.title}`),
                ].join(', ')}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-3">
            <Link2 className="w-5 h-5 text-lumina-pulse" /> How they work together
          </h2>
          <ul className="space-y-1.5 text-sm text-lumina-muted">
            {CHAINS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
