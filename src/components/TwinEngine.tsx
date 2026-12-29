/**
 * Polymarket Markets — live top markets from Polymarket (formerly the Polymarket half of the
 * Twin-Engine view; the MT5 half and Mirror Edge were removed with the MT5 integration).
 */
import { ExternalLink } from 'lucide-react'
import { usePolyMarkets } from '../hooks/usePolymarket'

export default function TwinEngine() {
  const { data: markets = [], isLoading: marketsLoading, isError: marketsError } = usePolyMarkets()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lumina-text font-bold text-xl">Polymarket Markets</h1>
        <p className="text-lumina-dim text-sm">Live top markets from Polymarket (read-only; prices are implied probabilities, no bets are placed here)</p>
      </div>

        {/* Polymarket panel */}
        <div className="card-glow border-lumina-violet/30">
          <div className="section-header text-purple-400">
            Polymarket - Top Markets
          </div>
          <div className="space-y-3">
            {marketsLoading && markets.length === 0 ? (
              <div className="text-center py-8 text-lumina-dim text-xs animate-pulse">Loading live markets…</div>
            ) : marketsError || markets.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <div className="text-lumina-warning text-xs">Polymarket API unavailable</div>
                <a href="https://polymarket.com" target="_blank" rel="noreferrer"
                  className="text-[10px] text-lumina-pulse hover:underline flex items-center justify-center gap-1">
                  <ExternalLink size={10} /> View on Polymarket.com
                </a>
              </div>
            ) : markets.map((m) => {
              // Binary markets are usually Yes/No; others (e.g. team names) use the first two outcomes.
              const first  = m.outcomes.find((o) => o.name.toLowerCase() === 'yes') ?? m.outcomes[0]
              const second = m.outcomes.find((o) => o.name.toLowerCase() === 'no')  ?? m.outcomes.find((o) => o !== first)
              const fmtUsd = (n: number) => n >= 1_000_000
                ? `$${(n / 1_000_000).toFixed(1)}M`
                : n >= 1_000
                  ? `$${(n / 1_000).toFixed(0)}K`
                  : `$${n.toFixed(0)}`
              const cents = (p?: number) => `${Math.round((p ?? 0) * 100)}¢`
              const chg = first?.priceChange24h ?? 0
              return (
                <a key={m.id || m.question}
                  href={m.url}
                  target="_blank" rel="noreferrer"
                  className="block p-3 bg-lumina-bg/60 rounded-lg hover:bg-lumina-bg transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="text-sm text-lumina-text leading-tight">{m.question}</p>
                    <ExternalLink size={12} className="text-lumina-dim flex-shrink-0 mt-0.5" />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-lumina-border rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-lumina-success rounded-full transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, (first?.price ?? 0) * 100))}%` }}
                      />
                    </div>
                    <div className="flex gap-3 text-xs font-mono">
                      {first  && <span className="text-lumina-success">{first.name.toUpperCase()} {cents(first.price)}</span>}
                      {second && <span className="text-lumina-danger">{second.name.toUpperCase()} {cents(second.price)}</span>}
                      {!first && <span className="text-lumina-dim">No prices</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-lumina-dim">
                    <span>Vol: {fmtUsd(m.volume)}</span>
                    <span>Liq: {fmtUsd(m.liquidity)}</span>
                    {chg !== 0 && (
                      <span className={chg > 0 ? 'text-lumina-success' : 'text-lumina-danger'}>
                        {chg > 0 ? '+' : ''}{(chg * 100).toFixed(1)}¢ 24h
                      </span>
                    )}
                    {m.category && <span className="badge-violet badge ml-auto">{m.category}</span>}
                  </div>
                </a>
              )
            })}
          </div>
        </div>
    </div>
  )
}
