/**
 * EarningsTicker — today's / week / month / all-time logged income.
 * Pulls from real income_entries via usePortfolioEarnings. No projections.
 */
import { useState, useEffect, useRef } from 'react'
import { TrendingUp } from 'lucide-react'
import { usePortfolioEarnings } from '../hooks/useIncomeEntries'

function AnimatedNumber({ value, decimals = 2 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(value)
  const prevRef = useRef(value)

  useEffect(() => {
    const start = prevRef.current
    const end   = value
    const diff  = end - start
    if (Math.abs(diff) < 0.001) { setDisplay(value); return }

    const duration = 800
    const startTime = Date.now()
    const animate   = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(1, elapsed / duration)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(start + diff * eased)
      if (progress < 1) requestAnimationFrame(animate)
      else { setDisplay(end); prevRef.current = end }
    }
    requestAnimationFrame(animate)
  }, [value])

  return (
    <span className="font-mono tabular-nums">
      {display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
    </span>
  )
}

export default function EarningsTicker() {
  // Only real, logged income (income_entries, including Stripe sales the
  // webhook records). The old version ticked up a "projected" number every
  // second from seeded job rates, which looked like money arriving when none was.
  const earnings = usePortfolioEarnings()
  const todayReal = earnings.todayTotal

  return (
    <div className="card-glow border-lumina-success/20 bg-gradient-to-br from-lumina-card to-lumina-success/5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-lumina-success/10 border border-lumina-success/30 flex items-center justify-center">
            <TrendingUp size={14} className="text-lumina-success" />
          </div>
          <div>
            <div className="text-lumina-text font-semibold text-sm">Today's Earnings</div>
            <div className="text-[10px] text-lumina-dim">Logged income only</div>
          </div>
        </div>
      </div>

      {/* Main figure */}
      <div className="text-center py-4">
        <div className={todayReal > 0 ? 'text-4xl font-bold text-lumina-success' : 'text-4xl font-bold text-lumina-dim'}>
          $<AnimatedNumber value={todayReal} />
        </div>
        <div className="text-xs text-lumina-dim mt-1">
          {todayReal > 0 ? 'Logged today' : 'No income logged today'}
        </div>
      </div>

      {/* Week, month, all time */}
      <div className="mt-3 pt-3 border-t border-lumina-border grid grid-cols-3 gap-2">
        <div>
          <div className="text-[9px] text-lumina-muted">Last 7 Days</div>
          <div className="text-sm font-mono font-bold text-lumina-pulse">
            ${earnings.weekTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div>
          <div className="text-[9px] text-lumina-muted">This Month</div>
          <div className="text-sm font-mono font-bold text-lumina-text">
            ${earnings.monthTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div>
          <div className="text-[9px] text-lumina-muted">All Time</div>
          <div className="text-sm font-mono font-bold text-lumina-text">
            ${earnings.allTimeTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>
    </div>
  )
}
