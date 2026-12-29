/**
 * Tax Shield Vault — tax set-aside estimates from logged income.
 *
 * Data:
 *  - income_entries (income you logged, plus Stripe sales the webhook records)
 *  - tax_pot / tax_entries tables, shown as recorded (nothing in the app writes them)
 *
 * This page only estimates. It does not move money into a "vault", does not
 * pay taxes and does not file anything. Not tax advice.
 */
import { Shield, Download, Loader, Info } from 'lucide-react'
import { useTaxPot, useTaxEntries } from '../hooks/useSupabaseData'
import { useIncomeByQuarter } from '../hooks/useIncomeEntries'
import type { TaxPot } from '../lib/types'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts'

const CATEGORY_COLORS: Record<string, string> = {
  income:      '#00f5d4',
  software:    '#7c3aed',
  marketing:   '#f5c400',
  contractor:  '#00e676',
  travel:      '#ff9800',
  equipment:   '#4a5568',
  fees:        '#ff3b6b',
  other:       '#8892a4',
}

// Rough self-employment set-aside rate used for the estimate only
const SE_TAX_RATE = 0.32

function csvCell(v: unknown): string {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Build a CSV in the browser and download it. No network call. */
function downloadCsv(filename: string, rows: unknown[][]) {
  const csv  = rows.map(r => r.map(csvCell).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function RecordedPot({ pot }: { pot: TaxPot }) {
  return (
    <div className="card-glow">
      <div className="section-header">Tax Pot (as recorded)</div>
      <div className="text-[10px] text-lumina-muted mb-3">
        Values typed into the <code className="font-mono">tax_pot</code> table. The app does not move money into it.
      </div>
      <div className="space-y-1 text-xs">
        {[
          ['Balance',          `$${Number(pot.balance).toLocaleString()}`],
          ['Target rate',      `${pot.targetRate}%`],
          ['Quarterly estimate', `$${Number(pot.quarterlyEstimate).toLocaleString()}`],
          ['Next due date',    pot.nextDueDate],
          ['YTD income',       `$${Number(pot.ytdIncome).toLocaleString()}`],
          ['YTD set aside',    `$${Number(pot.ytdSetAside).toLocaleString()}`],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between text-lumina-dim">
            <span>{k}</span>
            <span className="text-lumina-text font-mono">{v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TaxOptimizer() {
  const year = new Date().getFullYear()
  const { data: pot, isLoading: potLoading } = useTaxPot()
  const { data: entries = [], isLoading: entriesLoading } = useTaxEntries(50)
  const { data: byQuarter, isLoading: incomeLoading, error: incomeError } = useIncomeByQuarter(year)

  const quarters = (byQuarter?.quarters ?? []).map(q => ({
    ...q,
    set_aside: Math.round(q.income * SE_TAX_RATE),
  }))
  const ytdIncome   = byQuarter?.ytd ?? 0
  const ytdSetAside = Math.round(ytdIncome * SE_TAX_RATE)

  // Category totals from the tax_entries table
  const categoryTotals: Record<string, number> = {}
  for (const e of entries) {
    const cat = String((e as Record<string, unknown>).category ?? 'other')
    const amt = Math.abs(Number((e as Record<string, unknown>).amount) || 0)
    categoryTotals[cat] = (categoryTotals[cat] ?? 0) + amt
  }
  const pieData = Object.entries(categoryTotals).map(([cat, value]) => ({
    name:  cat,
    value,
    color: CATEGORY_COLORS[cat] ?? '#8892a4',
  }))
  const recentEntries = entries.slice(0, 5) as Record<string, unknown>[]

  function exportCsv() {
    const rows: unknown[][] = [
      [`Logged income by quarter, ${year} (estimate of set-aside at ${(SE_TAX_RATE * 100).toFixed(0)}%, not tax advice)`],
      ['Quarter', 'Logged income (USD)', 'Estimated set-aside (USD)'],
      ...quarters.map(q => [q.q, q.income.toFixed(2), q.set_aside.toFixed(2)]),
      ['Total', ytdIncome.toFixed(2), ytdSetAside.toFixed(2)],
      [],
      ['Tax entries (last 50 rows of tax_entries)'],
      ['Date', 'Description', 'Category', 'Amount (USD)', 'Deductible'],
      ...(entries as Record<string, unknown>[]).map(e => [
        e.date, e.description, e.category, Number(e.amount).toFixed(2), e.deductible ? 'yes' : 'no',
      ]),
    ]
    downloadCsv(`tax-summary-${year}.csv`, rows)
  }

  if (potLoading || incomeLoading) {
    return (
      <div className="flex items-center gap-2 text-lumina-dim py-10">
        <Loader size={16} className="animate-spin" />
        <span className="text-sm">Loading tax data…</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lumina-text font-bold text-xl">Tax Shield Vault</h1>
          <p className="text-lumina-dim text-sm">
            Set-aside estimates from logged income. Nothing is set aside, paid or filed automatically. Not tax advice.
          </p>
        </div>
        <button className="btn-ghost flex items-center gap-2 text-sm" onClick={exportCsv}>
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {incomeError && (
        <div className="card text-xs text-lumina-danger">
          Could not read logged income: {incomeError instanceof Error ? incomeError.message : 'unknown error'}
        </div>
      )}

      {/* Estimate banner */}
      <div className="bg-lumina-bg/60 border border-lumina-border rounded-xl px-4 py-3 flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <Info size={12} className="text-lumina-dim" />
          <span className="text-lumina-dim">{year}, from income you logged</span>
        </div>
        <div className="flex gap-4 ml-auto">
          <div>
            <span className="text-lumina-muted">Logged income </span>
            <span className="text-lumina-text font-mono font-semibold">${ytdIncome.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
          </div>
          <div>
            <span className="text-lumina-muted">Suggested set-aside ({(SE_TAX_RATE * 100).toFixed(0)}%) </span>
            <span className="text-lumina-warning font-mono font-semibold">${ytdSetAside.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {pot ? (
          <RecordedPot pot={pot} />
        ) : (
          <div className="card-glow">
            <div className="section-header">Tax Pot</div>
            <div className="text-xs text-lumina-dim">
              No data yet. There is no row in <code className="font-mono text-lumina-pulse">tax_pot</code>.
              The estimate above is calculated from your logged income.
            </div>
          </div>
        )}

        {/* Category breakdown from tax_entries */}
        <div className="card-glow">
          <div className="section-header">By Category (tax_entries)</div>
          {pieData.length > 0 ? (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2} dataKey="value">
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#141927', border: '1px solid #1e2640', borderRadius: 8, fontSize: 11 }}
                      formatter={(v: number) => [`$${v.toLocaleString()}`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1">
                {pieData.map((e) => (
                  <div key={e.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: e.color }} />
                      <span className="text-lumina-dim capitalize">{e.name}</span>
                    </div>
                    <span className="font-mono text-lumina-dim">${e.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center text-lumina-dim py-8 text-xs">
              No tax entries yet in <code className="font-mono text-lumina-pulse">tax_entries</code>.
            </div>
          )}
        </div>

        {/* Quarterly logged income + estimated set-aside */}
        <div className="card-glow">
          <div className="section-header">{year} by Quarter</div>
          <div className="h-44 mb-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quarters} barSize={16}>
                <XAxis dataKey="q" tick={{ fill: '#4a5568', fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#4a5568', fontSize: 9 }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v >= 1000 ? `${v / 1000}k` : v}`} />
                <Tooltip contentStyle={{ background: '#141927', border: '1px solid #1e2640', borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="income"    name="Logged income"         fill="#00f5d430" radius={[3,3,0,0]} />
                <Bar dataKey="set_aside" name="Estimated set-aside"   fill="#f5c400"   radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1">
            {quarters.map((q) => (
              <div key={q.q} className="flex justify-between text-xs">
                <span className="text-lumina-dim">{q.q}</span>
                <span className="text-lumina-dim font-mono">
                  ${q.income.toLocaleString()} logged, set aside ~${q.set_aside.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tax entries */}
      <div className="card-glow">
        <div className="section-header">
          <Shield size={14} />
          Recent Tax Entries
        </div>
        {entriesLoading ? (
          <div className="flex items-center gap-2 text-lumina-dim text-xs py-3">
            <Loader size={12} className="animate-spin" /> Loading entries…
          </div>
        ) : recentEntries.length === 0 ? (
          <div className="text-lumina-dim text-xs py-3">No entries yet in <code className="font-mono text-lumina-pulse">tax_entries</code>.</div>
        ) : (
          <div className="space-y-2 text-xs font-mono">
            {recentEntries.map((e, i) => {
              const cat = String(e.category ?? 'other')
              return (
                <div key={i} className="flex items-center gap-3 p-2 bg-lumina-bg/60 rounded-lg">
                  <span className="text-lumina-muted">{String(e.date).slice(5)}</span>
                  <span className="text-lumina-text flex-1 truncate">{String(e.description)}</span>
                  <div className="w-2 h-2 rounded-full" style={{ background: CATEGORY_COLORS[cat] ?? '#8892a4' }} />
                  <span style={{ color: CATEGORY_COLORS[cat] ?? '#8892a4' }}>{cat}</span>
                  <span className={Number(e.amount) > 0 ? 'text-lumina-success' : 'text-lumina-dim'}>
                    {Number(e.amount) > 0 ? '+' : ''}${Math.abs(Number(e.amount)).toLocaleString()}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
