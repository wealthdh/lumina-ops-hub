import React, { useMemo, useState } from 'react';
import { TrendingUp, Zap, Activity, AlertCircle, Target, Loader } from 'lucide-react';
import clsx from 'clsx';
import { useArbitrageSignals, usePolyPositions } from '../hooks/useSupabaseData';

/**
 * Poly Script Trader — read-only view of the `arbitrage_signals` and `poly_positions` tables.
 *
 * Nothing on this page places a bet or runs a trading script. Automated trading is OFF and there
 * is no switch for it here. Rows whose market id looks like a seed id (e.g. "pm001") come from the
 * repo's seed scripts, not Polymarket, and are marked "Sample" and left out of totals.
 */

const isSampleId = (id: unknown) => /^pm\d+$/i.test(String(id ?? ''));

const usd = (n: number) =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const cents = (p: number) => `${Math.round(p * 100)}¢`;

function SampleBadge() {
  return (
    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded bg-lumina-gold/10 text-lumina-gold text-[10px] font-semibold uppercase">
      Sample
    </span>
  );
}

const PolymarketScriptTrader: React.FC = () => {
  const { data: arbitrageSignals = [], isLoading: signalsLoading, isError: signalsError } = useArbitrageSignals();
  const { data: polyPositions = [], isLoading: positionsLoading, isError: positionsError } = usePolyPositions();
  const [minEdgePct, setMinEdgePct] = useState(0);

  // arbitrage_signals: expected_edge and confidence are stored as percentages (e.g. 4.1, 87).
  const signals = useMemo(
    () =>
      (arbitrageSignals as Record<string, unknown>[]).map((sig) => ({
        id: String(sig.id ?? ''),
        description: String(sig.description ?? ''),
        type: String(sig.type ?? ''),
        edgePct: Number(sig.expected_edge ?? 0) || 0,
        confidencePct: Number(sig.confidence ?? 0) || 0,
        requiredCapital: Number(sig.required_capital ?? 0) || 0,
        sample: isSampleId(sig.polymarket_id) || sig.type === 'polymarket-mt5',
      })),
    [arbitrageSignals]
  );
  const filteredSignals = signals.filter((s) => s.edgePct >= minEdgePct);

  const positions = useMemo(
    () =>
      (polyPositions as Record<string, unknown>[]).map((pos) => ({
        id: String(pos.id ?? pos.market_id ?? ''),
        question: String(pos.question ?? pos.market_id ?? ''),
        outcome: String(pos.outcome ?? ''),
        shares: Number(pos.shares ?? 0) || 0,
        avgPrice: Number(pos.avg_price ?? 0) || 0,
        currentPrice: Number(pos.current_price ?? 0) || 0,
        pnl: Number(pos.unrealized_pnl ?? 0) || 0,
        sample: isSampleId(pos.market_id),
      })),
    [polyPositions]
  );
  const realPositions = positions.filter((p) => !p.sample);
  const sampleCount = positions.length - realPositions.length;
  const totalPnL = realPositions.reduce((s, p) => s + p.pnl, 0);
  const winCount = realPositions.filter((p) => p.pnl > 0).length;

  return (
    <div className="w-full space-y-6 p-6 bg-lumina-bg">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-lumina-text flex items-center gap-3">
          <Zap className="w-8 h-8 text-lumina-pulse" />
          Polymarket Script Trader
        </h1>
        <p className="text-lumina-dim text-sm mt-1">
          Read-only view of signals and positions stored in your database. No bets are placed from this page.
        </p>
      </div>

      {/* Status */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="bg-lumina-surface border border-lumina-border rounded-lg p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lumina-dim text-xs uppercase tracking-wider mb-2">Automated Trading</p>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-lumina-muted" />
                <p className="text-sm font-semibold text-lumina-dim">Off</p>
              </div>
            </div>
            <Activity className="w-5 h-5 text-lumina-muted" />
          </div>
          <p className="text-lumina-dim text-xs mt-3">
            No trading script runs from this dashboard. Bets are never placed automatically.
          </p>
        </div>

        <div className="bg-lumina-surface border border-lumina-border rounded-lg p-4">
          <p className="text-lumina-dim text-xs uppercase tracking-wider mb-3">Open Positions</p>
          <p className="text-2xl font-bold text-lumina-text">{realPositions.length}</p>
          <p className="text-lumina-dim text-xs mt-2">
            {sampleCount > 0 ? `${sampleCount} sample row${sampleCount === 1 ? '' : 's'} not counted` : 'From poly_positions'}
          </p>
        </div>

        <div className="bg-lumina-surface border border-lumina-border rounded-lg p-4">
          <p className="text-lumina-dim text-xs uppercase tracking-wider mb-3">Unrealized P&amp;L</p>
          <p className={clsx('text-2xl font-bold', totalPnL >= 0 ? 'text-lumina-success' : 'text-lumina-danger')}>
            {usd(totalPnL)}
          </p>
          <p className="text-lumina-dim text-xs mt-2">
            {realPositions.length > 0 ? `${winCount}/${realPositions.length} positions up` : 'No real positions recorded'}
          </p>
        </div>

        <div className="bg-lumina-surface border border-lumina-border rounded-lg p-4">
          <p className="text-lumina-dim text-xs uppercase tracking-wider mb-3">Live Signals</p>
          <p className="text-2xl font-bold text-lumina-text">{signals.filter((s) => !s.sample).length}</p>
          <p className="text-lumina-dim text-xs mt-2">Nothing in the app currently generates signals</p>
        </div>
      </div>

      {/* Signals */}
      <div className="bg-lumina-surface border border-lumina-border rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
            <Target className="w-5 h-5 text-lumina-pulse" />
            Signals (arbitrage_signals)
          </h2>
          <label className="flex items-center gap-2 text-xs text-lumina-dim">
            Min edge
            <input
              type="range"
              min="0"
              max="80"
              step="1"
              value={minEdgePct}
              onChange={(e) => setMinEdgePct(parseInt(e.target.value, 10))}
              className="accent-lumina-pulse"
            />
            <span className="text-lumina-pulse font-semibold w-8">{minEdgePct}%</span>
          </label>
        </div>

        {signalsLoading ? (
          <div className="text-center py-8">
            <Loader className="w-6 h-6 text-lumina-pulse animate-spin mx-auto mb-2" />
            <p className="text-lumina-muted text-sm">Loading signals...</p>
          </div>
        ) : signalsError ? (
          <p className="text-center py-8 text-lumina-danger text-sm">Could not load signals.</p>
        ) : filteredSignals.length === 0 ? (
          <div className="text-center py-8 text-lumina-muted">
            <Target className="w-8 h-8 mx-auto mb-2 text-lumina-muted/50" />
            <p className="text-sm">No live signals{signals.length > 0 ? ' at this edge filter' : ''}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lumina-border">
                  <th className="text-left py-3 px-3 text-lumina-dim font-semibold">Signal</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Confidence</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Expected Edge</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Capital</th>
                </tr>
              </thead>
              <tbody>
                {filteredSignals.map((s) => (
                  <tr key={s.id} className="border-b border-lumina-border hover:bg-lumina-card/50 transition-colors">
                    <td className="py-3 px-3 text-lumina-text">
                      {s.description}
                      {s.sample && <SampleBadge />}
                    </td>
                    <td className="py-3 px-3 text-center text-lumina-pulse font-semibold">{Math.round(s.confidencePct)}%</td>
                    <td className="py-3 px-3 text-center text-lumina-gold font-semibold">{s.edgePct.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-center text-lumina-dim">{usd(s.requiredCapital)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-lumina-dim text-xs mt-3">
              Signals are information only. To bet, open the market on polymarket.com and place it yourself.
            </p>
          </div>
        )}
      </div>

      {/* Positions */}
      <div className="bg-lumina-surface border border-lumina-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-lumina-text flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lumina-pulse" />
            Positions (poly_positions)
          </h2>
          <p className="text-lumina-dim text-xs">
            Unrealized P&amp;L (real rows):{' '}
            <span className={clsx('font-bold ml-1', totalPnL >= 0 ? 'text-lumina-success' : 'text-lumina-danger')}>
              {usd(totalPnL)}
            </span>
          </p>
        </div>

        {positionsLoading ? (
          <div className="text-center py-8">
            <Loader className="w-6 h-6 text-lumina-pulse animate-spin mx-auto mb-2" />
            <p className="text-lumina-muted text-sm">Loading positions...</p>
          </div>
        ) : positionsError ? (
          <p className="text-center py-8 text-lumina-danger text-sm">Could not load positions.</p>
        ) : positions.length === 0 ? (
          <div className="text-center py-8 text-lumina-muted">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-lumina-muted/50" />
            <p className="text-sm">No positions recorded. Nothing in the app syncs your Polymarket positions yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lumina-border">
                  <th className="text-left py-3 px-3 text-lumina-dim font-semibold">Market</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Outcome</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Avg Price</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Current</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">Shares</th>
                  <th className="text-center py-3 px-3 text-lumina-dim font-semibold">P&amp;L</th>
                </tr>
              </thead>
              <tbody>
                {positions.slice(0, 20).map((p) => (
                  <tr key={p.id} className="border-b border-lumina-border hover:bg-lumina-card/50 transition-colors">
                    <td className="py-3 px-3 text-lumina-text font-medium">
                      {p.question}
                      {p.sample && <SampleBadge />}
                    </td>
                    <td className="py-3 px-3 text-center text-lumina-text">{p.outcome || '—'}</td>
                    <td className="py-3 px-3 text-center text-lumina-text">{cents(p.avgPrice)}</td>
                    <td className="py-3 px-3 text-center text-lumina-text">{cents(p.currentPrice)}</td>
                    <td className="py-3 px-3 text-center text-lumina-dim">{p.shares.toLocaleString('en-US')}</td>
                    <td className={clsx('py-3 px-3 text-center font-bold', p.pnl >= 0 ? 'text-lumina-success' : 'text-lumina-danger')}>
                      {p.pnl >= 0 ? '+' : ''}{usd(p.pnl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="bg-lumina-card border border-lumina-border rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-lumina-gold flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-lumina-text text-sm font-semibold">Read-only</p>
          <p className="text-lumina-dim text-xs mt-1">
            This page shows rows from your database. Rows marked Sample came from the setup seed scripts and are not
            real Polymarket trades. Prediction markets can lose money; never stake more than you can afford to lose.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PolymarketScriptTrader;
