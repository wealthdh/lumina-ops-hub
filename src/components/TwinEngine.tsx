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
        <p className="text-lumina-dim text-sm">Live top markets from Polymarket</p>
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
              const yes = m.outcomes.find((o) => o.name === 'Yes' || o.name === 'YES')
              const no  = m.outcomes.find((o) => o.name === 'No'  || o.name === 'NO')
              const volM = m.volume >= 1_000_000
                ? `$${(m.volume / 1_000_000).toFixed(1)}M`
                : m.volume >= 1_000
                  ? `$${(m.volume / 1_000).toFixed(0)}K`
                  : `$${m.volume.toFixed(0)}`
              const liqM = m.liquidity >= 1_000_000
                ? `$${(m.liquidity / 1_000_000).toFixed(1)}M`
                : m.liquidity >= 1_000
                  ? `$${(m.liquidity / 1_000).toFixed(0)}K`
                  : `$${m.liquidity.toFixed(0)}`
              return (
                <a key={m.id}
                  href={`https://polymarket.com/event/${m.conditionId}`}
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
                        style={{ width: `${(yes?.price ?? 0) * 100}%` }}
                      />
                    </div>
                    <div className="flex gap-3 text-xs font-mono">
                      <span className="text-lumina-success">YES {((yes?.price ?? 0) * 100).toFixed(0)}¢</span>
                      <span className="text-lumina-danger">NO {((no?.price ?? 0) * 100).toFixed(0)}¢</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-lumina-dim">
                    <span>Vol: {volM}</span>
                    <span>Liq: {liqM}</span>
                    {(yes?.priceChange24h !== 0 || no?.priceChange24h !== 0) && (
                      <span className={yes?.priceChange24h && yes.priceChange24h > 0 ? 'text-lumina-success' : 'text-lumina-danger'}>
                        {yes?.priceChange24h && yes.priceChange24h > 0 ? '+' : ''}{((yes?.priceChange24h ?? 0) * 100).toFixed(1)}%
                      </span>
                    )}
                    <span className="badge-violet badge ml-auto">{m.category}</span>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
    </div>
  )
}
