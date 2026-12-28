import { useMemo, useState, type ReactNode } from 'react'
import {
  ArrowLeftRight, Bot, CheckCircle2, ChevronLeft, ChevronRight, Circle, ClipboardCheck, Cpu, DollarSign, FileText,
  Inbox, LayoutDashboard, Lightbulb, ListChecks, Moon, ShieldCheck, Sun, AlertTriangle, UserPlus,
  Video, Megaphone, Briefcase, Package, Youtube, Clapperboard, User, ShoppingBag, Smartphone, Bug,
  type LucideIcon,
} from 'lucide-react'
import clsx from 'clsx'
import {
  AgentBoard, ApprovalInbox, WorkerCard, statsFor, useAgentRuns, useSkills, useSuggestions, type AgentStats,
} from '../AgentsTab'
import { INCOME_IDEAS, ideaById, type IncomeIdea } from '../../income/ideas'
import { X_BOARD, X_WORKERS, workerForIdea } from '../../income/agents'
import {
  STATUS_LABEL, allSignUps, nextStep, statusOf, stepsDone, useIncomeProgress, type IdeaStatus,
} from '../../income/progress'

const ICONS: Record<string, LucideIcon> = {
  ugc: Video,
  'local-ads': Megaphone,
  upwork: Briefcase,
  product: Package,
  channel: Youtube,
  microdramas: Clapperboard,
  avatars: User,
  'tiktok-shop': ShoppingBag,
  'small-app': Smartphone,
  'bug-bounty': Bug,
}

const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

function useWorkerStats() {
  const runsQ = useAgentRuns()
  const runs = runsQ.data?.rows ?? []
  const stats = useMemo(() => {
    const m = new Map<string, AgentStats>()
    for (const a of X_WORKERS) m.set(a.id, statsFor(a.id, a.cadenceHours, a.earns, runs))
    return m
  }, [runs])
  return { stats, runsError: runsQ.data?.error ?? null }
}

// ─── Sidebar (same look as the Ops Hub sidebar) ──────────────────────────────

function IncomeSidebar({
  tab, onTab, collapsed, onToggle, isDark, onThemeToggle, onSwitchCenter,
}: {
  tab: string; onTab: (t: string) => void; collapsed: boolean; onToggle: () => void
  isDark: boolean; onThemeToggle: () => void; onSwitchCenter: () => void
}) {
  const progress = useIncomeProgress()
  const items: { id: string; label: string; icon: LucideIcon; idea?: IncomeIdea }[] = [
    { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
    { id: 'agents', label: 'Agents', icon: Cpu },
    ...INCOME_IDEAS.map((i) => ({ id: i.id, label: `${i.rank}. ${i.short}`, icon: ICONS[i.id] ?? Lightbulb, idea: i })),
    { id: 'signups', label: 'Sign-ups & Yeses', icon: ClipboardCheck },
  ]
  return (
    <aside className={clsx('fixed left-0 top-0 h-full z-40 flex flex-col bg-lumina-surface border-r border-lumina-border transition-all duration-300', collapsed ? 'w-16' : 'w-64')}>
      <div className="flex items-center gap-3 px-4 py-5 border-b border-lumina-border min-h-[72px]">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-lumina-gold/20 flex items-center justify-center animate-pulse-slow">
          <Lightbulb size={18} className="text-lumina-gold" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-lumina-text font-bold text-sm leading-tight">X Income</div>
            <div className="text-lumina-gold font-mono text-xs">COMMAND CENTER</div>
          </div>
        )}
      </div>

      <div className="px-2 pt-3">
        <button
          onClick={onSwitchCenter}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-xs text-lumina-dim hover:text-lumina-pulse hover:bg-lumina-card border border-lumina-border"
          title="Switch to the Ops Hub"
        >
          <ArrowLeftRight size={16} className="flex-shrink-0" />
          {!collapsed && <span>Switch to Ops Hub</span>}
        </button>
      </div>

      <nav className="flex-1 py-3 space-y-1 px-2 overflow-y-auto">
        {items.map(({ id, label, icon: Icon, idea }) => {
          const st = idea ? statusOf(idea, progress) : null
          return (
            <button
              key={id}
              onClick={() => onTab(id)}
              className={clsx(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 text-left group',
                tab === id
                  ? 'bg-lumina-gold/15 text-lumina-gold border border-lumina-gold/30'
                  : 'text-lumina-dim hover:text-lumina-text hover:bg-lumina-card',
              )}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium truncate">{label}</span>}
              {!collapsed && st && (
                <span
                  className={clsx('ml-auto w-1.5 h-1.5 rounded-full flex-shrink-0', {
                    'bg-lumina-dim': st === 'not-started',
                    'bg-lumina-pulse': st === 'in-progress',
                    'bg-lumina-success': st === 'live',
                    'bg-lumina-danger': st === 'paused',
                  })}
                  title={STATUS_LABEL[st].text}
                />
              )}
            </button>
          )
        })}
      </nav>

      <div className="px-2 py-3 border-t border-lumina-border space-y-1">
        <button
          onClick={onThemeToggle}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left text-lumina-dim hover:text-lumina-text hover:bg-lumina-card"
        >
          {isDark ? <Sun size={16} className="flex-shrink-0 text-lumina-gold" /> : <Moon size={16} className="flex-shrink-0 text-lumina-pulse" />}
          {!collapsed && <span className="text-xs">{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>
        <button
          onClick={onToggle}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left text-lumina-dim hover:text-lumina-text hover:bg-lumina-card"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span className="text-xs">Collapse</span>}
        </button>
      </div>
    </aside>
  )
}

// ─── Small parts ─────────────────────────────────────────────────────────────

function Card({ title, icon: Icon, children, right }: { title: string; icon: LucideIcon; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="bg-lumina-card border border-lumina-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
          <Icon className="w-5 h-5 text-lumina-pulse" /> {title}
        </h2>
        {right}
      </div>
      {children}
    </div>
  )
}

function Bar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="w-full h-1.5 rounded-full bg-lumina-bg border border-lumina-border overflow-hidden">
      <div className="h-full bg-lumina-pulse transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

const LOCAL_NOTE = 'Your ticks are saved in this browser until the progress table is added.'

// ─── Command Center (overview) ───────────────────────────────────────────────

function Overview({ onOpen }: { onOpen: (id: string) => void }) {
  const progress = useIncomeProgress()
  const { stats, runsError } = useWorkerStats()
  const signUps = allSignUps()

  const totalSteps = INCOME_IDEAS.reduce((n, i) => n + i.steps.length, 0)
  const doneSteps = INCOME_IDEAS.reduce((n, i) => n + stepsDone(i, progress.steps), 0)
  const started = INCOME_IDEAS.filter((i) => statusOf(i, progress) !== 'not-started').length
  const live = INCOME_IDEAS.filter((i) => statusOf(i, progress) === 'live').length
  const opened = signUps.filter((s) => progress.signUps[s.site]).length
  const earned7d = X_WORKERS.reduce((n, w) => n + (stats.get(w.id)?.revenue7d ?? 0), 0)

  // Next moves: the next unticked step of the first 3 ideas that aren't paused or finished.
  const nextMoves = INCOME_IDEAS
    .filter((i) => statusOf(i, progress) !== 'paused')
    .map((i) => ({ idea: i, step: nextStep(i, progress.steps) }))
    .filter((x) => x.step)
    .slice(0, 3)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
          <LayoutDashboard className="w-6 h-6 text-lumina-gold" /> X Income Command Center
        </h1>
        <p className="text-sm text-lumina-muted mt-1">
          The 10 income ideas from your X bookmarks and likes, one tab each, in the order to start them. Each tab has
          its first steps, the sign-ups that are yours to open, what needs your yes, and its agent. Numbers here are
          only what you ticked or what agents confirmed; nothing is estimated.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Ideas started', value: `${started} of ${INCOME_IDEAS.length}`, cls: 'text-lumina-pulse' },
          { label: 'Ideas live', value: live, cls: 'text-lumina-success' },
          { label: 'Steps done', value: `${doneSteps} of ${totalSteps}`, cls: 'text-lumina-text' },
          { label: 'Sign-ups opened', value: `${opened} of ${signUps.length}`, cls: 'text-lumina-gold' },
          { label: 'Confirmed earnings, 7 days', value: runsError ? '—' : money(earned7d), cls: 'text-lumina-success' },
        ].map((c) => (
          <div key={c.label} className="bg-lumina-card rounded-lg p-4 border border-lumina-border">
            <div className={clsx('text-2xl font-bold font-mono', c.cls)}>{c.value}</div>
            <div className="text-xs text-lumina-muted mt-1">{c.label}</div>
          </div>
        ))}
      </div>
      {runsError && (
        <p className="text-xs text-lumina-muted -mt-3">
          Earnings show once the agent log exists (agent tables, not created yet). Until then nothing is counted.
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Next 3 moves" icon={ListChecks}>
          {nextMoves.length === 0 ? (
            <p className="text-sm text-lumina-muted">Every first step is ticked.</p>
          ) : (
            <ol className="space-y-2">
              {nextMoves.map(({ idea, step }) => (
                <li key={idea.id}>
                  <button className="w-full text-left bg-lumina-bg rounded-lg p-3 border border-lumina-border hover:border-lumina-pulse" onClick={() => onOpen(idea.id)}>
                    <p className="text-xs text-lumina-pulse">#{idea.rank} {idea.title}</p>
                    <p className="text-sm text-lumina-text mt-0.5">{step}</p>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <p className="text-[11px] text-lumina-dim mt-3">The Chief of Staff agent will pick these each morning once it's switched on.</p>
        </Card>
        <ApprovalInbox prefix={X_BOARD.approvalPrefix} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {INCOME_IDEAS.map((idea) => {
          const Icon = ICONS[idea.id] ?? Lightbulb
          const st = statusOf(idea, progress)
          const done = stepsDone(idea, progress.steps)
          const w = workerForIdea(idea.rank)
          const s = w ? stats.get(w.id) : undefined
          return (
            <button
              key={idea.id}
              onClick={() => onOpen(idea.id)}
              className="text-left bg-lumina-card border border-lumina-border rounded-lg p-4 hover:border-lumina-gold/60 transition-all flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-lumina-text flex items-center gap-2">
                  <Icon className="w-4 h-4 text-lumina-gold" /> {idea.rank}. {idea.title}
                </h3>
                <span className={STATUS_LABEL[st].cls}>{STATUS_LABEL[st].text}</span>
              </div>
              <p className="text-xs text-lumina-muted">{idea.pitch}</p>
              <Bar done={done} total={idea.steps.length} />
              <div className="flex justify-between text-[11px] text-lumina-dim">
                <span>{done} of {idea.steps.length} steps</span>
                <span>Start: {idea.startCost}</span>
              </div>
              <div className="flex justify-between text-[11px] text-lumina-dim">
                <span className="flex items-center gap-1"><Bot className="w-3 h-3" /> {w?.name}: {s?.lastRun ? 'reporting' : 'not switched on'}</span>
                <span>Earned 7d: {s?.lastRun ? money(s.revenue7d) : '—'}</span>
              </div>
            </button>
          )
        })}
      </div>
      <p className="text-[11px] text-lumina-dim">{LOCAL_NOTE}</p>
    </div>
  )
}

// ─── One idea tab ────────────────────────────────────────────────────────────

const STATUS_CHOICES: IdeaStatus[] = ['not-started', 'in-progress', 'live', 'paused']

function IdeaTab({ idea }: { idea: IncomeIdea }) {
  const progress = useIncomeProgress()
  const { stats } = useWorkerStats()
  const sugQ = useSuggestions()
  const skillsQ = useSkills()
  const Icon = ICONS[idea.id] ?? Lightbulb
  const st = statusOf(idea, progress)
  const done = stepsDone(idea, progress.steps)
  const worker = workerForIdea(idea.rank)
  const ideas = (sugQ.data?.rows ?? []).filter((s) => worker && s.agent_id === worker.id && s.status === 'new')
  const skillVersion = (skillsQ.data?.rows ?? []).find((k) => worker && k.agent_id === worker.id && k.active)?.version ?? 1
  const updated = progress.updated[idea.id]

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-lumina-gold">IDEA #{idea.rank} OF {INCOME_IDEAS.length}</p>
          <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
            <Icon className="w-6 h-6 text-lumina-gold" /> {idea.title}
          </h1>
          <p className="text-sm text-lumina-muted mt-1 max-w-3xl">{idea.pitch}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_CHOICES.map((c) => (
            <button
              key={c}
              onClick={() => progress.setStatus(idea.id, c === st && progress.status[idea.id] ? null : c)}
              className={clsx('text-xs px-2.5 py-1 rounded-full border transition-all',
                c === st ? 'border-lumina-gold text-lumina-gold bg-lumina-gold/10' : 'border-lumina-border text-lumina-dim hover:text-lumina-text')}
            >
              {STATUS_LABEL[c].text}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Money to start', value: idea.startCost },
          { label: 'First dollar (realistic)', value: idea.firstDollar },
          { label: 'Steps done', value: `${done} of ${idea.steps.length}` },
          { label: 'Your last change', value: updated ? new Date(updated).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '—' },
        ].map((c) => (
          <div key={c.label} className="bg-lumina-card rounded-lg p-3 border border-lumina-border">
            <div className="text-sm font-bold text-lumina-text">{c.value}</div>
            <div className="text-[11px] text-lumina-muted mt-1">{c.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="First steps" icon={ListChecks} right={<span className="text-xs text-lumina-dim">{done}/{idea.steps.length}</span>}>
          <Bar done={done} total={idea.steps.length} />
          <ul className="space-y-1.5 mt-3">
            {idea.steps.map((s, i) => {
              const on = !!progress.steps[`${idea.id}:${i}`]
              return (
                <li key={s}>
                  <button className="w-full flex items-start gap-2 text-left text-sm" onClick={() => progress.toggleStep(idea.id, i)}>
                    {on ? <CheckCircle2 className="w-4 h-4 mt-0.5 text-lumina-success shrink-0" /> : <Circle className="w-4 h-4 mt-0.5 text-lumina-dim shrink-0" />}
                    <span className={on ? 'text-lumina-dim line-through' : 'text-lumina-text'}>{s}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="text-[11px] text-lumina-dim mt-3 flex items-center gap-1">
            <FileText className="w-3 h-3" /> Scripts, drafts and details: launch kit {idea.kit} in your private files.
          </p>
        </Card>

        <div className="space-y-4">
          <Card title="Sign-ups (yours to open)" icon={UserPlus}>
            <ul className="space-y-1.5">
              {idea.signUps.map((s) => {
                const on = !!progress.signUps[s.site]
                return (
                  <li key={s.site}>
                    <button className="w-full flex items-start justify-between gap-2 text-left text-sm" onClick={() => progress.toggleSignUp(idea.id, s.site)}>
                      <span className="flex items-start gap-2">
                        {on ? <CheckCircle2 className="w-4 h-4 mt-0.5 text-lumina-success shrink-0" /> : <Circle className="w-4 h-4 mt-0.5 text-lumina-dim shrink-0" />}
                        <span className={on ? 'text-lumina-dim' : 'text-lumina-text'}>{s.site}</span>
                      </span>
                      <span className="text-xs text-lumina-muted text-right">{s.cost}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="text-[11px] text-lumina-dim mt-2">Tick one once you've opened it. Nothing here opens an account.</p>
          </Card>
          <Card title="Needs your yes" icon={ShieldCheck}>
            <ul className="space-y-1 text-sm text-lumina-muted list-disc list-inside">
              {idea.needsYes.map((n) => <li key={n}>{n}</li>)}
            </ul>
            <p className="text-xs text-lumina-muted mt-3 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 text-lumina-gold shrink-0" /> {idea.risk}
            </p>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {worker && (
          <WorkerCard agent={worker} s={stats.get(worker.id)!} ideas={ideas.length} skillVersion={skillVersion} methodWord="Idea" />
        )}
        <Card title="R&D ideas for this tab" icon={Lightbulb}>
          {sugQ.data?.error ? (
            <p className="text-xs text-lumina-muted">The R&D Department writes ideas here once the agent tables exist (not created yet).</p>
          ) : ideas.length === 0 ? (
            <p className="text-xs text-lumina-muted">No new ideas for this tab yet.</p>
          ) : (
            <ul className="space-y-2">
              {ideas.slice(0, 5).map((s) => (
                <li key={s.id} className="bg-lumina-bg rounded-lg p-3 border border-lumina-border">
                  <p className="text-sm text-lumina-text">{s.idea}</p>
                  {s.source && <p className="text-[11px] text-lumina-dim mt-1">Source: {s.source}</p>}
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-lumina-dim mt-3">Review and adopt ideas on the Agents tab.</p>
        </Card>
      </div>
      <p className="text-[11px] text-lumina-dim">{LOCAL_NOTE}</p>
    </div>
  )
}

// ─── Sign-ups & yeses ────────────────────────────────────────────────────────

function SignUpsTab({ onOpen }: { onOpen: (id: string) => void }) {
  const progress = useIncomeProgress()
  const rows = allSignUps()
  const open = rows.filter((r) => !progress.signUps[r.site])
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-lumina-gold" /> Sign-ups & Yeses
        </h1>
        <p className="text-sm text-lumina-muted mt-1">
          Every account the 10 ideas need, in one place. They're all yours to open; agents never sign up for anything.
          {` ${open.length} of ${rows.length} not opened yet.`}
        </p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title="Accounts to open" icon={UserPlus}>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-lumina-dim text-left text-xs">
                <th className="py-1 font-medium">Site</th>
                <th className="py-1 font-medium">Cost</th>
                <th className="py-1 font-medium">For</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const on = !!progress.signUps[r.site]
                return (
                  <tr key={r.site} className="border-t border-lumina-border align-top">
                    <td className="py-1.5">
                      <button className="flex items-start gap-2 text-left" onClick={() => progress.toggleSignUp(r.ideas[0].id, r.site)}>
                        {on ? <CheckCircle2 className="w-4 h-4 mt-0.5 text-lumina-success shrink-0" /> : <Circle className="w-4 h-4 mt-0.5 text-lumina-dim shrink-0" />}
                        <span className={on ? 'text-lumina-dim' : 'text-lumina-text'}>{r.site}</span>
                      </button>
                    </td>
                    <td className="py-1.5 text-xs text-lumina-muted">{r.cost}</td>
                    <td className="py-1.5 text-xs">
                      {r.ideas.map((i) => (
                        <button key={i.id} className="text-lumina-pulse hover:underline mr-2" onClick={() => onOpen(i.id)}>#{i.rank}</button>
                      ))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
        <div className="space-y-4">
          <ApprovalInbox prefix={X_BOARD.approvalPrefix} />
          <Card title="Waiting on your yes, by idea" icon={Inbox}>
            <ul className="space-y-2">
              {INCOME_IDEAS.map((i) => (
                <li key={i.id} className="text-sm">
                  <button className="text-lumina-text font-medium hover:text-lumina-pulse" onClick={() => onOpen(i.id)}>#{i.rank} {i.title}</button>
                  <span className="text-lumina-muted">: {i.needsYes.slice(0, 3).join('; ')}{i.needsYes.length > 3 ? '; and more' : ''}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <p className="text-[11px] text-lumina-dim">{LOCAL_NOTE}</p>
    </div>
  )
}

// ─── The whole command center ────────────────────────────────────────────────

export default function IncomeCenter({ isDark, onThemeToggle, onSwitchCenter }: { isDark: boolean; onThemeToggle: () => void; onSwitchCenter: () => void }) {
  const [tab, setTab] = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const idea = ideaById(tab)

  return (
    <div className="flex h-screen overflow-hidden bg-lumina-bg">
      <IncomeSidebar
        tab={tab}
        onTab={setTab}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        isDark={isDark}
        onThemeToggle={onThemeToggle}
        onSwitchCenter={onSwitchCenter}
      />
      <main className={clsx('flex-1 overflow-y-auto transition-all duration-300', collapsed ? 'ml-16' : 'ml-64')}>
        <div className="p-6">
          {tab === 'overview' && <Overview onOpen={setTab} />}
          {tab === 'agents' && <AgentBoard config={X_BOARD} />}
          {tab === 'signups' && <SignUpsTab onOpen={setTab} />}
          {idea && <IdeaTab key={idea.id} idea={idea} />}
          <p className="text-[11px] text-lumina-dim mt-8 flex items-center gap-1">
            <DollarSign className="w-3 h-3" /> Real numbers only. Nothing here posts, spends, sends or signs up; those wait for your yes in the Approval Inbox.
          </p>
        </div>
      </main>
    </div>
  )
}
