import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Activity, AlertTriangle, BookOpen, Bot, CalendarClock, CheckCircle2, DollarSign, Inbox, Lightbulb, Link2,
  ListChecks, RotateCcw, ShieldCheck, XCircle,
} from 'lucide-react'
import clsx from 'clsx'
import { supabase } from '../lib/supabase'
import {
  BLUEPRINT, CHAINS, MONEY_AGENT, OPS_DIRECTOR, RESEARCH_AGENT, SETUP_STEPS, TAB_AGENTS, type TabAgent,
} from '../lib/agentBlueprint'

// The board below is shared by every command center (Ops Hub, X Income Lab, ...).
// Each center passes its own workers, overseer, money and research agents.
export interface BoardMeta {
  name: string
  does: string
  schedule: string
  needs?: string
}

export interface BoardMethod {
  num: number
  title: string
  firstTarget: string
  retired?: boolean
}

export interface AgentBoardConfig {
  title: string
  intro: string
  agents: TabAgent[]
  director: BoardMeta
  money: BoardMeta
  research: BoardMeta
  setupSteps: string[]
  /** Support agents switched on in week 1, by name. */
  weekOneSupport: string[]
  chains: string[]
  methods: BoardMethod[]
  methodsHeading: string
  /** How a worker's methods are labelled on its card, e.g. "Methods" or "Idea". */
  methodWord: string
  /** Label before each method's target in the list, e.g. "first target". */
  targetLabel: string
  /** Only approvals whose action_type starts with this show in this board's inbox. */
  approvalPrefix?: string
  /** Extra setup line naming the tables this board needs. */
  tablesStep: string
}

export const OPS_BOARD: AgentBoardConfig = {
  title: 'Agents',
  intro: `One worker per tab (${TAB_AGENTS.length}), plus the Ops Director, the Money Agent and the Research + Skills agent, covering ${BLUEPRINT.filter((j) => j.state !== 'retired').length} money methods. Each worker reports its work, progress and confirmed earnings here, and this page refreshes itself every minute. None is switched on yet.`,
  agents: TAB_AGENTS,
  director: OPS_DIRECTOR,
  money: MONEY_AGENT,
  research: RESEARCH_AGENT,
  setupSteps: SETUP_STEPS,
  weekOneSupport: ['Ops Director', 'Money Agent', 'Research + Skills Agent'],
  chains: [...CHAINS, "The Research agent's adopted ideas go into the matching worker's plan the next day."],
  methods: BLUEPRINT.map((j) => ({ num: j.num, title: j.title, firstTarget: j.firstTarget, retired: j.state === 'retired' })),
  methodsHeading: 'Money methods and their workers',
  methodWord: 'Methods',
  targetLabel: 'first target',
  tablesStep: 'Say yes to creating the agent tables (runs, suggestions, skills)',
}

// How it works
// - One worker agent per Ops Hub tab. Each run (server side) writes a row to agent_runs.
// - The Ops Director view below reads those rows and flags workers that stalled,
//   failed, or (for money-making workers) brought in no confirmed revenue in 7 days.
// - The Research agent writes ideas per worker to agent_suggestions; adopting one
//   marks it for that worker's plan.
// - Nothing posts, spends, sends or pays out except through the Approval Inbox.
//   Bets, trades and crypto moves are never done by an agent.
// This page refreshes itself every minute, so it updates as runs come in.

interface AgentRun {
  id: string
  agent_id: string
  started_at: string
  status: 'ok' | 'failed' | 'skipped'
  summary: string | null
  items_done: number
  revenue_usd: number
  cost_usd: number
  waiting_on_owner: number
}

interface Suggestion {
  id: string
  created_at: string
  agent_id: string
  idea: string
  source: string | null
  status: 'new' | 'adopted' | 'dismissed'
}

interface PendingAction {
  id: string
  created_at: string
  action_type: string
  display_name: string | null
  reason: string | null
  status: string
}

const DAY = 24 * 3600 * 1000
const REFRESH = 60_000

export function useAgentRuns() {
  return useQuery<{ rows: AgentRun[]; error: string | null }>({
    queryKey: ['agent_runs'],
    queryFn: async () => {
      const since = new Date(Date.now() - 14 * DAY).toISOString()
      const { data, error } = await supabase
        .from('agent_runs')
        .select('id, agent_id, started_at, status, summary, items_done, revenue_usd, cost_usd, waiting_on_owner')
        .gte('started_at', since)
        .order('started_at', { ascending: false })
        .limit(1000)
      if (error) return { rows: [], error: error.message }
      return { rows: (data ?? []) as AgentRun[], error: null }
    },
    refetchInterval: REFRESH,
  })
}

export function useSuggestions() {
  return useQuery<{ rows: Suggestion[]; error: string | null }>({
    queryKey: ['agent_suggestions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_suggestions')
        .select('id, created_at, agent_id, idea, source, status')
        .order('created_at', { ascending: false })
        .limit(100)
      if (error) return { rows: [], error: error.message }
      return { rows: (data ?? []) as Suggestion[], error: null }
    },
    refetchInterval: REFRESH,
  })
}

interface Skill {
  id: string
  agent_id: string
  version: number
  content: string
  change_note: string | null
  evidence: string | null
  active: boolean
  created_at: string
}

export function useSkills() {
  return useQuery<{ rows: Skill[]; error: string | null }>({
    queryKey: ['agent_skills'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_skills')
        .select('id, agent_id, version, content, change_note, evidence, active, created_at')
        .order('version', { ascending: false })
        .limit(500)
      if (error) return { rows: [], error: error.message }
      return { rows: (data ?? []) as Skill[], error: null }
    },
    refetchInterval: REFRESH,
  })
}

function usePendingApprovals(prefix?: string) {
  return useQuery<{ rows: PendingAction[]; error: string | null }>({
    queryKey: ['agents_pending_actions', prefix ?? 'all'],
    queryFn: async () => {
      let q = supabase
        .from('pending_actions')
        .select('id, created_at, action_type, display_name, reason, status')
        .eq('status', 'pending')
      if (prefix) q = q.like('action_type', `${prefix}%`)
      const { data, error } = await q
        .order('created_at', { ascending: true })
        .limit(50)
      if (error) return { rows: [], error: error.message }
      return { rows: (data ?? []) as PendingAction[], error: null }
    },
    refetchInterval: REFRESH,
  })
}

export type Health = 'not-started' | 'ok' | 'stalled' | 'failed' | 'not-earning' | 'losing-money'

export const HEALTH_LABEL: Record<Health, { text: string; cls: string }> = {
  'not-started': { text: 'NOT STARTED', cls: 'badge-gold' },
  ok: { text: 'ON TRACK', cls: 'badge-success' },
  stalled: { text: 'STALLED', cls: 'badge-danger' },
  failed: { text: 'LAST RUN FAILED', cls: 'badge-danger' },
  'not-earning': { text: 'NOT EARNING', cls: 'badge-gold' },
  'losing-money': { text: 'COSTS MORE THAN IT EARNS', cls: 'badge-danger' },
}

export interface AgentStats {
  health: Health
  lastRun: AgentRun | null
  itemsToday: number
  revenue7d: number
  cost7d: number
  recent: AgentRun[]
}

export function statsFor(agentId: string, cadenceHours: number, earns: boolean, runs: AgentRun[]): AgentStats {
  const mine = runs.filter((r) => r.agent_id === agentId)
  const lastRun = mine[0] ?? null
  const now = Date.now()
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
  const itemsToday = mine.filter((r) => new Date(r.started_at) >= todayStart).reduce((n, r) => n + (r.items_done || 0), 0)
  const last7 = mine.filter((r) => now - new Date(r.started_at).getTime() <= 7 * DAY)
  const revenue7d = last7.reduce((n, r) => n + Number(r.revenue_usd || 0), 0)
  const cost7d = last7.reduce((n, r) => n + Number(r.cost_usd || 0), 0)
  let health: Health = 'ok'
  if (!lastRun) health = 'not-started'
  else if (lastRun.status === 'failed') health = 'failed'
  else if (now - new Date(lastRun.started_at).getTime() > cadenceHours * 3600 * 1000) health = 'stalled'
  else if (cost7d > 0 && cost7d > revenue7d) health = 'losing-money'
  else if (earns && last7.length >= 3 && revenue7d === 0) health = 'not-earning'
  return { health, lastRun, itemsToday, revenue7d, cost7d, recent: mine.slice(0, 3) }
}

const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const when = (iso: string) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// ─── Ops Director monitor ────────────────────────────────────────────────────

export function DirectorPanel({ stats, runsError, agents, director }: { stats: Map<string, AgentStats>; runsError: string | null; agents: TabAgent[]; director: BoardMeta }) {
  const counts = { ok: 0, problem: 0, notStarted: 0 }
  let revenue = 0
  for (const a of agents) {
    const s = stats.get(a.id)!
    revenue += s.revenue7d
    if (s.health === 'not-started') counts.notStarted++
    else if (s.health === 'ok') counts.ok++
    else counts.problem++
  }
  const flagged = agents.filter((a) => ['stalled', 'failed', 'not-earning', 'losing-money'].includes(stats.get(a.id)!.health))

  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <Activity className="w-5 h-5 text-lumina-pulse" /> {director.name}
        </h2>
        <span className="text-xs text-lumina-muted flex items-center gap-1">
          <CalendarClock className="w-3.5 h-3.5" /> {director.schedule}
        </span>
      </div>
      <p className="text-sm text-lumina-muted mb-4">{director.does}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'On track', value: counts.ok, cls: 'text-lumina-success' },
          { label: 'Need attention', value: counts.problem, cls: 'text-lumina-danger' },
          { label: 'Not started', value: counts.notStarted, cls: 'text-lumina-gold' },
          { label: 'Confirmed revenue, 7 days', value: money(revenue), cls: 'text-lumina-pulse' },
        ].map((c) => (
          <div key={c.label} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border">
            <div className={clsx('text-2xl font-bold', c.cls)}>{c.value}</div>
            <div className="text-xs text-lumina-muted mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      {runsError ? (
        <p className="text-xs text-lumina-muted">
          The agent log isn't set up yet, so every worker shows as not started. It needs the agent_runs table
          (migration in this update, not applied).
        </p>
      ) : flagged.length === 0 ? (
        <p className="text-xs text-lumina-muted">No worker is flagged right now.</p>
      ) : (
        <ul className="space-y-1">
          {flagged.map((a) => (
            <li key={a.id} className="text-sm text-lumina-text flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-lumina-danger" />
              {a.name} ({a.tab}): {HEALTH_LABEL[stats.get(a.id)!.health].text.toLowerCase()}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ─── Approval Inbox ──────────────────────────────────────────────────────────

export function ApprovalInbox({ prefix }: { prefix?: string } = {}) {
  const { data, isLoading, refetch } = usePendingApprovals(prefix)
  const [busy, setBusy] = useState<string | null>(null)
  const rows = data?.rows ?? []

  async function review(row: PendingAction, approve: boolean) {
    const what = row.display_name || row.action_type
    const ok = window.confirm(
      approve
        ? `Approve "${what}"?\n\nThis records your yes for exactly this item. The agent acts on it only once it is switched on.`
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
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5 h-full">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <Inbox className="w-5 h-5 text-lumina-pulse" /> Approval Inbox
        </h2>
        <span className="badge-pulse">{rows.length} waiting</span>
      </div>
      <p className="text-xs text-lumina-muted mb-3">
        The only way anything posts, spends, sends or pays out. Bets, trades and crypto moves never come here:
        you make those yourself.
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
            <li key={row.id} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm text-lumina-text font-medium truncate">{row.display_name || row.action_type}</p>
                {row.reason && <p className="text-xs text-lumina-muted mt-1">{row.reason}</p>}
                <p className="text-[11px] text-lumina-dim mt-1">{row.action_type} · {when(row.created_at)}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button className="btn-pulse text-xs px-3 py-1 flex items-center gap-1" disabled={busy === row.id} onClick={() => void review(row, true)}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button className="btn-ghost text-xs px-3 py-1 flex items-center gap-1" disabled={busy === row.id} onClick={() => void review(row, false)}>
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ─── Research agent ──────────────────────────────────────────────────────────

function ResearchPanel({ suggestions, error, onChanged, agents, research }: { suggestions: Suggestion[]; error: string | null; onChanged: () => void; agents: TabAgent[]; research: BoardMeta }) {
  const fresh = suggestions.filter((s) => s.status === 'new' && agents.some((a) => a.id === s.agent_id))
  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id

  async function mark(s: Suggestion, status: 'adopted' | 'dismissed') {
    const { error: e } = await supabase
      .from('agent_suggestions')
      .update({ status, reviewed_at: new Date().toISOString() })
      .eq('id', s.id)
    if (e) window.alert(`Not saved: ${e.message}`)
    onChanged()
  }

  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5 h-full">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-lumina-gold" /> {research.name}
        </h2>
        <span className="text-xs text-lumina-muted flex items-center gap-1">
          <CalendarClock className="w-3.5 h-3.5" /> {research.schedule}
        </span>
      </div>
      <p className="text-sm text-lumina-muted">{research.does}</p>
      {research.needs ? <p className="text-[11px] text-lumina-dim mt-1 mb-3">Needs: {research.needs}</p> : <div className="mb-3" />}
      {error ? (
        <p className="text-xs text-lumina-muted">No suggestions yet: needs the agent_suggestions table (migration in this update, not applied).</p>
      ) : fresh.length === 0 ? (
        <p className="text-xs text-lumina-muted">No new suggestions.</p>
      ) : (
        <ul className="space-y-2">
          {fresh.slice(0, 8).map((s) => (
            <li key={s.id} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border">
              <p className="text-xs text-lumina-pulse">For {name(s.agent_id)}</p>
              <p className="text-sm text-lumina-text mt-0.5">{s.idea}</p>
              {s.source && <p className="text-[11px] text-lumina-dim mt-1">Source: {s.source}</p>}
              <div className="flex gap-2 mt-2">
                <button className="btn-pulse text-xs px-2 py-0.5" onClick={() => void mark(s, 'adopted')}>Add to plan</button>
                <button className="btn-ghost text-xs px-2 py-0.5" onClick={() => void mark(s, 'dismissed')}>Dismiss</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ─── Money Agent (bookkeeper) ────────────────────────────────────────────────

function MoneyPanel({ stats, agents, money: meta }: { stats: Map<string, AgentStats>; agents: TabAgent[]; money: BoardMeta }) {
  const rows = agents.map((a) => ({ a, s: stats.get(a.id)! }))
  const anyData = rows.some((r) => r.s.lastRun)
  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5 h-full">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-lumina-success" /> {meta.name}
        </h2>
        <span className="text-xs text-lumina-muted flex items-center gap-1">
          <CalendarClock className="w-3.5 h-3.5" /> {meta.schedule}
        </span>
      </div>
      <p className="text-sm text-lumina-muted mb-3">{meta.does}</p>
      {!anyData ? (
        <p className="text-xs text-lumina-muted">No numbers yet: no worker has run.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-lumina-dim text-left">
              <th className="py-1 font-medium">Worker</th>
              <th className="py-1 font-medium text-right">Earned 7d</th>
              <th className="py-1 font-medium text-right">Cost 7d</th>
              <th className="py-1 font-medium text-right">Net</th>
            </tr>
          </thead>
          <tbody>
            {rows.filter((r) => r.s.lastRun).map(({ a, s }) => {
              const net = s.revenue7d - s.cost7d
              return (
                <tr key={a.id} className="border-t border-lumina-border">
                  <td className="py-1 text-lumina-text">{a.name}</td>
                  <td className="py-1 text-right text-lumina-muted">{money(s.revenue7d)}</td>
                  <td className="py-1 text-right text-lumina-muted">{money(s.cost7d)}</td>
                  <td className={clsx('py-1 text-right font-medium', net < 0 ? 'text-lumina-danger' : 'text-lumina-success')}>{money(net)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}

// ─── Skills (weekly, by the Research + Skills agent) ─────────────────────────

function SkillsPanel({ skills, error, onChanged, agents, researchName }: { skills: Skill[]; error: string | null; onChanged: () => void; agents: TabAgent[]; researchName: string }) {
  const name = (id: string) => agents.find((a) => a.id === id)?.name ?? id
  const changes = skills.filter((k) => k.version > 1 && agents.some((a) => a.id === k.agent_id)).slice(0, 6)

  async function rollback(k: Skill) {
    const prev = skills.find((x) => x.agent_id === k.agent_id && x.version === k.version - 1)
    if (!prev) return
    if (!window.confirm(`Roll ${name(k.agent_id)} back to skill v${prev.version}? The worker uses the older playbook from its next run.`)) return
    const off = await supabase.from('agent_skills').update({ active: false }).eq('agent_id', k.agent_id).eq('active', true)
    if (off.error) { window.alert(`Not saved: ${off.error.message}`); return }
    const on = await supabase.from('agent_skills').update({ active: true }).eq('id', prev.id)
    if (on.error) window.alert(`Not saved: ${on.error.message}`)
    onChanged()
  }

  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5 h-full">
      <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-1">
        <BookOpen className="w-5 h-5 text-lumina-gold" /> Skill updates
      </h2>
      <p className="text-xs text-lumina-muted mb-3">
        Each worker follows its own skill file. Once a week the {researchName} updates one only where a
        tested change did better on real numbers. Old versions stay, so you can roll back.
      </p>
      {error ? (
        <p className="text-xs text-lumina-muted">Every worker is on skill v1. Updates show here once the agent_skills table exists (migration in this update, not applied).</p>
      ) : changes.length === 0 ? (
        <p className="text-xs text-lumina-muted">No skill updates yet. Every worker is on v1.</p>
      ) : (
        <ul className="space-y-2">
          {changes.map((k) => {
            const before = skills.find((x) => x.agent_id === k.agent_id && x.version === k.version - 1)
            return (
              <li key={k.id} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-lumina-text font-medium">
                    {name(k.agent_id)}: v{k.version - 1} → v{k.version}
                    {k.active && <span className="badge-success ml-2">IN USE</span>}
                  </p>
                  {k.active && before && (
                    <button className="btn-ghost text-xs px-2 py-0.5 flex items-center gap-1" onClick={() => void rollback(k)}>
                      <RotateCcw className="w-3 h-3" /> Roll back
                    </button>
                  )}
                </div>
                {k.change_note && <p className="text-xs text-lumina-muted mt-1">{k.change_note}</p>}
                {k.evidence && <p className="text-xs text-lumina-success mt-1">Evidence: {k.evidence}</p>}
                <details className="mt-1">
                  <summary className="text-[11px] text-lumina-dim cursor-pointer">Before and after</summary>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-1">
                    <pre className="text-[11px] whitespace-pre-wrap text-lumina-muted bg-lumina-card p-2 rounded">{before?.content ?? '—'}</pre>
                    <pre className="text-[11px] whitespace-pre-wrap text-lumina-text bg-lumina-card p-2 rounded">{k.content}</pre>
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ─── Worker card (one per tab) ───────────────────────────────────────────────

export function WorkerCard({ agent, s, ideas, skillVersion, methodWord = 'Methods' }: { agent: TabAgent; s: AgentStats; ideas: number; skillVersion: number; methodWord?: string }) {
  const h = HEALTH_LABEL[s.health]
  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-4 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-lumina-text flex items-center gap-2">
            <Bot className="w-4 h-4 text-lumina-pulse" /> {agent.name}
          </h3>
          <p className="text-xs text-lumina-muted">Tab: {agent.tab}</p>
        </div>
        <span className={h.cls}>{h.text}</span>
      </div>

      <p className="text-sm text-lumina-muted">{agent.daily}</p>

      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-lumina-bg rounded p-2 border border-lumina-border">
          <div className="text-sm font-bold text-lumina-text">{s.itemsToday}</div>
          <div className="text-[10px] text-lumina-muted">done today</div>
        </div>
        <div className="bg-lumina-bg rounded p-2 border border-lumina-border">
          <div className="text-sm font-bold text-lumina-pulse">{agent.earns ? money(s.revenue7d) : '—'}</div>
          <div className="text-[10px] text-lumina-muted">{agent.earns ? 'earned 7d' : 'support role'}</div>
        </div>
        <div className="bg-lumina-bg rounded p-2 border border-lumina-border">
          <div className="text-sm font-bold text-lumina-text">{money(s.cost7d)}</div>
          <div className="text-[10px] text-lumina-muted">cost 7d</div>
        </div>
        <div className="bg-lumina-bg rounded p-2 border border-lumina-border">
          <div className="text-sm font-bold text-lumina-gold">{ideas}</div>
          <div className="text-[10px] text-lumina-muted">new ideas</div>
        </div>
      </div>

      <div>
        <p className="text-[11px] uppercase tracking-wide text-lumina-dim mb-1">Work log</p>
        {s.recent.length === 0 ? (
          <p className="text-xs text-lumina-muted">No runs yet.</p>
        ) : (
          <ul className="space-y-0.5">
            {s.recent.map((r) => (
              <li key={r.id} className={clsx('text-xs', r.status === 'failed' ? 'text-lumina-danger' : 'text-lumina-muted')}>
                {when(r.started_at)} · {r.summary || r.status}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-lumina-muted">
        <span className="flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" /> {agent.schedule}</span>
        <span>Skill v{skillVersion} · {agent.methods.length ? `${methodWord} ${agent.methods.map((m) => `#${m}`).join(' ')}` : `All ${methodWord.toLowerCase()}`}</span>
      </div>

      <div className="text-xs rounded-md px-3 py-2 border border-lumina-pulse/30 bg-lumina-pulse/10 text-lumina-pulse flex items-start gap-2">
        <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span><span className="font-semibold">Needs your yes: </span>{agent.needsYes}</span>
      </div>
    </div>
  )
}

// ─── Tab ─────────────────────────────────────────────────────────────────────

export function AgentBoard({ config }: { config: AgentBoardConfig }) {
  const { agents } = config
  const runsQ = useAgentRuns()
  const sugQ = useSuggestions()
  const skillsQ = useSkills()
  const skills = skillsQ.data?.rows ?? []
  const runs = runsQ.data?.rows ?? []
  const suggestions = sugQ.data?.rows ?? []

  const stats = useMemo(() => {
    const m = new Map<string, AgentStats>()
    for (const a of agents) m.set(a.id, statsFor(a.id, a.cadenceHours, a.earns, runs))
    return m
  }, [runs, agents])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
          <Bot className="w-6 h-6 text-lumina-pulse" /> {config.title}
        </h1>
        <p className="text-sm text-lumina-muted mt-1">{config.intro}</p>
      </div>

      <DirectorPanel stats={stats} runsError={runsQ.data?.error ?? null} agents={agents} director={config.director} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ApprovalInbox prefix={config.approvalPrefix} />
        <MoneyPanel stats={stats} agents={agents} money={config.money} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ResearchPanel suggestions={suggestions} error={sugQ.data?.error ?? null} onChanged={() => void sugQ.refetch()} agents={agents} research={config.research} />
        <SkillsPanel skills={skills} error={skillsQ.data?.error ?? null} onChanged={() => void skillsQ.refetch()} agents={agents} researchName={config.research.name} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map((a) => (
          <WorkerCard
            key={a.id}
            agent={a}
            s={stats.get(a.id)!}
            ideas={suggestions.filter((x) => x.agent_id === a.id && x.status === 'new').length}
            skillVersion={skills.find((k) => k.agent_id === a.id && k.active)?.version ?? 1}
            methodWord={config.methodWord}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-3">
            <ListChecks className="w-5 h-5 text-lumina-pulse" /> Set up first (yours)
          </h2>
          <ol className="list-decimal list-inside space-y-1.5 text-sm text-lumina-muted">
            {config.setupSteps.map((s) => <li key={s}>{s}</li>)}
            <li>{config.tablesStep}</li>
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
                {[...(w === 1 ? config.weekOneSupport : []), ...agents.filter((a) => a.week === w).map((a) => a.name)].join(', ') || '—'}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2 mb-3">
            <Link2 className="w-5 h-5 text-lumina-pulse" /> How they work together
          </h2>
          <ul className="space-y-1.5 text-sm text-lumina-muted">
            {config.chains.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      </div>

      <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
        <h2 className="text-lg font-bold text-lumina-text mb-3">{config.methodsHeading}</h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
          {config.methods.map((j) => (
            <li key={j.num} className={clsx('text-lumina-muted', j.retired && 'opacity-60')}>
              <span className="text-lumina-text font-medium">#{j.num} {j.title}: </span>
              {j.retired
                ? 'retired'
                : agents.filter((a) => a.methods.includes(j.num)).map((a) => a.name).join(', ') || '—'}
              {!j.retired && <span className="text-lumina-dim"> · {config.targetLabel} {j.firstTarget}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function AgentsTab() {
  return <AgentBoard config={OPS_BOARD} />
}
