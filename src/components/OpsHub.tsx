import { useState, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Zap, DollarSign } from 'lucide-react'
import DailyBriefing from './DailyBriefing'
import JobCard from './JobCard'
import TwinEngine from './TwinEngine'
import FunnelAgent from './FunnelAgent'
import TaxOptimizer from './TaxOptimizer'
import SynergyBrain from './SynergyBrain'
import ContentSwarm from './ContentSwarm'
import GrowthDashboard from './GrowthDashboard'
import MonteCarloSimulator from './MonteCarloSimulator'
import TaskPrioritizer from './TaskPrioritizer'
import CashOutModal from './CashOutModal'
import TransactionHistory from './TransactionHistory'
import DigitalAssetStore from './DigitalAssetStore'
import PolymarketScriptTrader from './PolymarketScriptTrader'
import AgentOrchestrator from './AgentOrchestrator'
import AIEducationHub from './AIEducationHub'
import Settings from './Settings'
import WalletPanel from './WalletPanel'
import EarningsTicker from './EarningsTicker'
import GoalTracker from './GoalTracker'
import WithdrawalHistory from './WithdrawalHistory'
// ââ Real data hooks âââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
import { useJobs, useJobStats } from '../hooks/useJobs'
import { useTodayBriefing, usePolyMarkets } from '../hooks/useSupabaseData'
import { useCryptoPrices, formatCryptoPrice } from '../hooks/useCryptoPrices'
import type { Job } from '../lib/types'
import clsx from 'clsx'

interface OpsHubProps {
  activeTab: string
}

// ââ Ticker bar â live CoinGecko prices + live Polymarket âââ
function TickerBar() {
  const { data: prices }  = useCryptoPrices()
  const { data: polyMarkets = [] } = usePolyMarkets()

  const cryptoTicks = prices ? [
    { s: 'BNB',  p: formatCryptoPrice(prices.BNB.usd),  c: `${prices.BNB.usd_24h_change >= 0 ? '+' : ''}${prices.BNB.usd_24h_change.toFixed(1)}%`,  pos: prices.BNB.usd_24h_change >= 0 },
    { s: 'BTC',  p: formatCryptoPrice(prices.BTC.usd),  c: `${prices.BTC.usd_24h_change >= 0 ? '+' : ''}${prices.BTC.usd_24h_change.toFixed(1)}%`,  pos: prices.BTC.usd_24h_change >= 0 },
    { s: 'ETH',  p: formatCryptoPrice(prices.ETH.usd),  c: `${prices.ETH.usd_24h_change >= 0 ? '+' : ''}${prices.ETH.usd_24h_change.toFixed(1)}%`,  pos: prices.ETH.usd_24h_change >= 0 },
    { s: 'SOL',  p: formatCryptoPrice(prices.SOL.usd),  c: `${prices.SOL.usd_24h_change >= 0 ? '+' : ''}${prices.SOL.usd_24h_change.toFixed(1)}%`,  pos: prices.SOL.usd_24h_change >= 0 },
  ] : []

  // Live Polymarket tickers from Supabase poly_markets table
  const polyTicks = polyMarkets.slice(0, 4).map((m) => {
    const yesPrice = m.outcomes?.[0]?.price ?? 0
    const tag = m.question.length > 18 ? m.question.slice(0, 16) + 'â¦' : m.question
    return {
      s: `POLY:${tag}`,
      p: `${Math.round(yesPrice * 100)}Â¢`,
      c: yesPrice >= 0.5 ? 'YES' : 'NO',
      pos: yesPrice >= 0.5,
    }
  })

  const ticks = [...cryptoTicks, ...polyTicks]

  return (
    <div className="overflow-hidden border-b border-lumina-border bg-lumina-surface py-1.5 px-4">
      <div className="flex gap-6 animate-ticker text-xs font-mono text-lumina-dim">
        {[...ticks, ...ticks, ...ticks].map((t, i) => (
          <span key={i} className="flex gap-2 whitespace-nowrap">
            <span className="text-lumina-dim">{t.s}</span>
            <span className="text-lumina-text">{t.p}</span>
            <span className={t.pos ? 'text-lumina-success' : 'text-lumina-danger'}>{t.c}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

// ââ Stat card ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
function StatCard({ label, value, sub, color = 'text-lumina-pulse', pulse = false }: {
  label: string; value: string; sub?: string; color?: string; pulse?: boolean
}) {
  return (
    <div className="card-glow flex flex-col gap-1">
      <div className="stat-label">{label}</div>
      <div className={clsx('stat-value', color, pulse && 'animate-pulse-slow')}>{value}</div>
      {sub && <div className="text-xs text-lumina-dim font-mono">{sub}</div>}
    </div>
  )
}

// ââ Main dashboard ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
function Dashboard() {
  const { data: jobs = [],   isLoading: jobsLoading } = useJobs()
  const { data: briefing,    isLoading: briefLoading } = useTodayBriefing()

  const pnl   = briefing?.pnlSummary ?? { mt5: 0, polymarket: 0, total: 0 }
  const stats = useJobStats(jobs)

  const [lastRefresh, setLastRefresh] = useState(new Date())

  // ââ Cash Out modal state ââââââââââââââââââââââââââââââââââââââââââââââââââ
  // null = closed, Job = single-job modal, 'all' = global cash-out
  const [cashOutTarget, setCashOutTarget] = useState<Job | 'all' | null>(null)

  const qc = useQueryClient()

  const refresh = useCallback(() => {
    setLastRefresh(new Date())
    void qc.invalidateQueries()
  }, [qc])

  useEffect(() => {
    const id = setInterval(refresh, 30_000)
    return () => clearInterval(id)
  }, [refresh])

  const loading = jobsLoading || briefLoading
  // Daily earnings from active jobs â this is what's actually available to cash out today
  const totalAvailable = stats.activeDailyTotal

  return (
    <div className="space-y-6">
      {/* Loading bar */}
      {loading && (
        <div className="w-full h-0.5 bg-lumina-border rounded overflow-hidden">
          <div className="h-full bg-lumina-pulse animate-pulse-slow w-1/2 rounded" />
        </div>
      )}

      {/* Daily Briefing */}
      <DailyBriefing />

      {/* Task Prioritizer */}
      <TaskPrioritizer />

      {/* Live earnings ticker + wallet panel â side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <EarningsTicker />
        <WalletPanel />
      </div>

      {/* Top stats + global Cash Out button */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard
          label="Today's PnL"
          value={pnl.total !== 0 ? `${pnl.total >= 0 ? '+' : ''}$${pnl.total.toLocaleString()}` : 'â'}
          sub="From daily briefing"
          color="text-lumina-success"
          pulse
        />
        <StatCard
          label="Monthly Revenue"
          value={stats.totalMonthly > 0 ? `$${(stats.totalMonthly / 1000).toFixed(1)}k` : 'â'}
          sub={stats.totalProjected > 0 ? `Proj: $${(stats.totalProjected / 1000).toFixed(1)}k` : undefined}
          color="text-lumina-pulse"
        />
        {/* Global Cash Out card */}
        <div className="card-glow flex flex-col gap-2">
          <div className="stat-label">Today's Earnings</div>
          <div className="stat-value text-lumina-success">
            {totalAvailable > 0 ? `$${totalAvailable.toLocaleString()}` : 'â'}
          </div>
          <div className="text-[10px] text-lumina-dim">
            {stats.activeCount > 0 ? `${stats.activeCount} active jobs` : 'No active jobs'}
          </div>
          {totalAvailable > 0 && (
            <button
              onClick={() => setCashOutTarget('all')}
              className="btn-pulse text-xs py-1.5 flex items-center justify-center gap-1.5 mt-auto"
            >
              <DollarSign size={12} />
              Cash Out Today
            </button>
          )}
        </div>
      </div>

      {/* Job Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="section-header mb-0">
            <Zap size={14} />
            Top {jobs.length} Revenue Jobs
          </div>
          <div className="flex items-center gap-3">
            {jobs.length > 0 && totalAvailable > 0 && (
              <button
                onClick={() => setCashOutTarget('all')}
                className="btn-ghost text-xs py-1.5 px-3 flex items-center gap-1.5 border-lumina-success/40 text-lumina-success hover:border-lumina-success"
              >
                <DollarSign size={11} />
                Cash Out Today ${totalAvailable.toLocaleString()}
              </button>
            )}
            <div className="flex items-center gap-2 text-xs text-lumina-dim">
              <div className="pulse-dot" />
              Live - {lastRefresh.toLocaleTimeString()}
            </div>
          </div>
        </div>

        {jobs.length === 0 && !jobsLoading ? (
          <div className="card text-center text-lumina-dim py-10 text-sm">
            No jobs found in <code className="font-mono text-lumina-pulse">ops_jobs</code> table.
            <br />
            <span className="text-xs mt-1 block">Run <code>supabase/seed_demo.sql</code> to populate.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {jobs.map((job, i) => (
              <JobCard
                key={job.id}
                job={job}
                rank={i + 1}
                onCashOut={(j) => setCashOutTarget(j)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Goal Tracker + Withdrawal History â side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GoalTracker />
        <WithdrawalHistory />
      </div>

      {/* ââ Cash Out Modal (portal) ââ */}
      {cashOutTarget !== null && (
        <CashOutModal
          job={cashOutTarget !== 'all' ? cashOutTarget : undefined}
          jobs={cashOutTarget === 'all' ? jobs : undefined}
          onClose={() => setCashOutTarget(null)}
        />
      )}
    </div>
  )
}

// ââ Tab router ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
export default function OpsHub({ activeTab }: OpsHubProps) {
  return (
    <div className="min-h-screen">
      <TickerBar />
      <div className="p-6">
        {activeTab === 'dashboard'        && <Dashboard />}
        {activeTab === 'content'          && <ContentSwarm />}
        {activeTab === 'funnel'           && <FunnelAgent />}
        {activeTab === 'digital-assets'   && <DigitalAssetStore />}
        {activeTab === 'twin-engine'      && <TwinEngine />}
        {activeTab === 'poly-script'      && <PolymarketScriptTrader />}
        {activeTab === 'synergy'          && <SynergyBrain />}
        {activeTab === 'montecarlo'       && <MonteCarloSimulator />}
        {activeTab === 'tax-optimizer'    && <TaxOptimizer />}
        {activeTab === 'transactions'     && <TransactionHistory />}
        {activeTab === 'growth'           && <GrowthDashboard />}
        {activeTab === 'agent-orchestrator' && <AgentOrchestrator />}
        {activeTab === 'education'        && <AIEducationHub />}
        {activeTab === 'settings'         && <Settings />}
      </div>
    </div>
  )
}
