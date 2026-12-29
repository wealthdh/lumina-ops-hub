/**
 * Money Flow — shows rows from the allocation_rules table.
 * No optimizer runs in this app; rows are whatever was saved in the table.
 * Nothing here moves money.
 */
import { DollarSign, RefreshCw, ArrowRight, TrendingUp } from 'lucide-react'
import { useAllocations } from '../hooks/useSupabaseData'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import clsx from 'clsx'

const COLORS = ['#00f5d4', '#7c3aed', '#f5c400', '#00e676', '#ff9800', '#4a5568']

export default function MoneyFlowOptimizer() {
  // ── Rows saved in the allocation_rules table ─────────────────────────────
  const { data: allocations = [], isLoading, refetch, isFetching } = useAllocations()

  const currentPie    = allocations.map((a, i) => ({ name: a.jobName, value: a.currentAllocation,     color: COLORS[i % COLORS.length] }))
  const recommendedPie= allocations.map((a, i) => ({ name: a.jobName, value: a.recommendedAllocation, color: COLORS[i % COLORS.length] }))

  const movesNeeded = allocations.filter((a) => a.currentAllocation !== a.recommendedAllocation)

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-lumina-dim py-10">
        <RefreshCw size={14} className="animate-spin" />
        <span className="text-sm">Loading allocation data…</span>
      </div>
    )
  }

  const header = (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-lumina-text font-bold text-xl">Money Flow</h1>
        <p className="text-lumina-dim text-sm">
          Allocation plan saved in the <code className="font-mono">allocation_rules</code> table. No optimizer runs here and nothing moves money.
        </p>
      </div>
      <button
        className="btn-ghost flex items-center gap-2 text-sm"
        onClick={() => void refetch()}
        disabled={isFetching}
      >
        <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
        Reload
      </button>
    </div>
  )

  if (allocations.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <div className="card text-center text-lumina-dim py-8 text-sm">
          No data yet. There are no rows in <code className="font-mono text-lumina-pulse">allocation_rules</code>,
          and nothing in this app creates them.
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {header}

      {/* Split pie charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { title: 'Current Allocation', data: currentPie, label: 'Current' },
          { title: 'Recommended (saved)', data: recommendedPie, label: 'Recommended' },
        ].map(({ title, data }) => (
          <div key={title} className="card-glow">
            <div className="section-header">{title}</div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} cx="50%" cy="50%" outerRadius={80} paddingAngle={2} dataKey="value">
                    {data.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#141927', border: '1px solid #1e2640', borderRadius: 8, fontSize: 11 }}
                    formatter={(v: number) => [`${v}%`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1">
              {data.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                    <span className="text-lumina-dim truncate max-w-[120px]">{d.name}</span>
                  </div>
                  <span className="font-mono text-lumina-text">{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Reallocation moves */}
      <div className="card-glow">
        <div className="flex items-center justify-between mb-4">
          <div className="section-header mb-0">
            <TrendingUp size={14} />
            Suggested Changes (saved)
          </div>
          {/* "Apply All" used to flip to "✓ Applied" without doing anything. Removed. */}
        </div>

        {/* Bar chart comparison */}
        <div className="h-48 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={allocations.slice(0, 5)} barGap={2} barCategoryGap="30%">
              <CartesianGrid stroke="#1e2640" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="jobName" tick={{ fill: '#4a5568', fontSize: 9 }} tickLine={false} axisLine={false}
                tickFormatter={(v) => v.split(' ')[0]} />
              <YAxis tick={{ fill: '#4a5568', fontSize: 9 }} tickLine={false} axisLine={false} unit="%" />
              <Tooltip
                contentStyle={{ background: '#141927', border: '1px solid #1e2640', borderRadius: 8, fontSize: 11 }}
                formatter={(v: number) => [`${v}%`, '']}
              />
              <Bar dataKey="currentAllocation"    name="Current"     fill="#1e2640" radius={[3,3,0,0]} />
              <Bar dataKey="recommendedAllocation" name="Recommended" fill="#00f5d4" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-3">
          {movesNeeded.map((a) => {
            const delta = a.recommendedAllocation - a.currentAllocation
            return (
              <div key={a.jobId} className={clsx(
                'flex items-center gap-3 p-3 rounded-lg border',
                delta > 0 ? 'bg-lumina-success/5 border-lumina-success/20' : 'bg-lumina-danger/5 border-lumina-danger/20',
              )}>
                <DollarSign size={14} className={delta > 0 ? 'text-lumina-success' : 'text-lumina-danger'} />
                <div className="flex-1">
                  <div className="text-sm text-lumina-text font-medium">{a.jobName}</div>
                  <div className="text-xs text-lumina-dim">{a.constraint}</div>
                </div>
                <div className="flex items-center gap-2 font-mono text-sm">
                  <span className="text-lumina-dim">{a.currentAllocation}%</span>
                  <ArrowRight size={12} className={delta > 0 ? 'text-lumina-success' : 'text-lumina-danger'} />
                  <span className={delta > 0 ? 'text-lumina-success' : 'text-lumina-danger'}>
                    {a.recommendedAllocation}%
                  </span>
                  <span className={clsx('badge text-[10px]', delta > 0 ? 'badge-success' : 'badge-danger')}>
                    {delta > 0 ? '+' : ''}{delta}%
                  </span>
                </div>
                <div className="text-xs text-lumina-dim font-mono">
                  {a.expectedReturn}% ROI
                </div>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
