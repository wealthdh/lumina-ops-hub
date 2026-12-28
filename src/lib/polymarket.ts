/**
 * Polymarket Data Bridge (read-only)
 * Uses Polymarket's public Gamma API (markets), CLOB API (order books) and Data API
 * (positions). Nothing here places orders.
 */

import type { PolymarketMarket, PolymarketOutcome, PolymarketPosition } from './types'

const CLOB_URL  = import.meta.env.VITE_POLYMARKET_API_URL  ?? 'https://clob.polymarket.com'
const GAMMA_URL = import.meta.env.VITE_POLYMARKET_GAMMA_URL ?? 'https://gamma-api.polymarket.com'
const DATA_URL  = 'https://data-api.polymarket.com'

// Gamma returns a plain array for /markets (older docs showed { markets: [...] }).
function asList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw
  const r = raw as { markets?: unknown; data?: unknown } | null
  if (r && Array.isArray(r.markets)) return r.markets
  if (r && Array.isArray(r.data)) return r.data
  return []
}

// Gamma encodes outcomes / outcomePrices / clobTokenIds as JSON strings.
function parseList(v: unknown): unknown[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try { const p = JSON.parse(v) as unknown; return Array.isArray(p) ? p : [] } catch { return [] }
  }
  return []
}

async function polyFetch<T>(base: string, path: string): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Polymarket ${res.status}: ${path}`)
  return res.json() as Promise<T>
}

// ─── Markets ─────────────────────────────────────────────────────────────────

export async function getTopMarkets(limit = 20): Promise<PolymarketMarket[]> {
  const raw = await polyFetch<unknown>(
    GAMMA_URL,
    `/markets?limit=${limit}&order=volumeNum&ascending=false&active=true&closed=false`,
  )
  return asList(raw).map(normalizeMarket)
}

export async function searchMarkets(query: string): Promise<PolymarketMarket[]> {
  // Gamma's /markets has no free-text search parameter; filter client-side.
  const q = query.trim().toLowerCase()
  const raw = await polyFetch<unknown>(
    GAMMA_URL,
    `/markets?limit=200&order=volumeNum&ascending=false&active=true&closed=false`,
  )
  return asList(raw).map(normalizeMarket).filter((m) => !q || m.question.toLowerCase().includes(q))
}

export async function getMarketById(id: string): Promise<PolymarketMarket> {
  const raw = await polyFetch<unknown>(GAMMA_URL, `/markets/${id}`)
  return normalizeMarket(raw)
}

// ─── Order book / price ──────────────────────────────────────────────────────

export interface OrderBook {
  bids: { price: number; size: number }[]
  asks: { price: number; size: number }[]
  spread: number
  midpoint: number
}

export async function getOrderBook(tokenId: string): Promise<OrderBook> {
  const raw = await polyFetch<{
    bids: { price: string; size: string }[]
    asks: { price: string; size: string }[]
  }>(CLOB_URL, `/book?token_id=${encodeURIComponent(tokenId)}`)

  // Sort so index 0 is the best price on each side, whatever order the API returns.
  const bids = (raw.bids ?? []).map((b) => ({ price: +b.price, size: +b.size })).sort((a, b) => b.price - a.price)
  const asks = (raw.asks ?? []).map((a) => ({ price: +a.price, size: +a.size })).sort((a, b) => a.price - b.price)
  const bestBid = bids[0]?.price ?? 0
  const bestAsk = asks[0]?.price ?? 0

  return {
    bids,
    asks,
    spread: bestAsk - bestBid,
    midpoint: (bestBid + bestAsk) / 2,
  }
}

// ─── Positions ───────────────────────────────────────────────────────────────

export async function getUserPositions(address: string): Promise<PolymarketPosition[]> {
  // Positions live on the Data API (the CLOB API has no /positions endpoint).
  const raw = await polyFetch<unknown>(
    DATA_URL,
    `/positions?user=${encodeURIComponent(address)}`,
  )
  return asList(raw).map(normalizePosition)
}

// ─── Arbitrage (legacy type only) ────────────────────────────────────────────
// The MT5-based detectArbitrage() was removed with the MT5 integration. The type is kept
// only because src/stores/signalStore.ts (unused, Edge Harmonizer leftover) imports it.

export interface ArbitrageOpportunity {
  marketId: string
  question: string
  polyPrice: number          // 0–1 probability
  mt5ImpliedProb: number     // legacy, unused
  edgePct: number
  direction: 'buy-poly' | 'sell-poly'
  confidence: number
  suggestedCapital: number
}

// ─── Normalizers ─────────────────────────────────────────────────────────────

function normalizeMarket(raw: unknown): PolymarketMarket {
  const r = raw as Record<string, unknown>
  let outcomes: PolymarketOutcome[]
  if (Array.isArray(r.tokens)) {
    // CLOB shape: tokens: [{ token_id, outcome, price }]
    outcomes = (r.tokens as Record<string, unknown>[]).map((t) => ({
      name:         String(t.outcome ?? t.name ?? ''),
      price:        Number(t.price ?? 0) || 0,
      clobTokenId:  String(t.token_id ?? t.clobTokenId ?? ''),
    }))
  } else {
    // Gamma shape: JSON-string arrays
    const names  = parseList(r.outcomes).map(String)
    const prices = parseList(r.outcomePrices).map((p) => Number(p) || 0)
    const ids    = parseList(r.clobTokenIds).map(String)
    outcomes = names.map((name, i) => ({ name, price: prices[i] ?? 0, clobTokenId: ids[i] ?? '' }))
  }

  return {
    id:        String(r.id ?? r.conditionId ?? r.condition_id ?? ''),
    question:  String(r.question ?? r.title ?? ''),
    slug:      String(r.slug ?? ''),
    endDate:   String(r.endDate ?? r.end_date ?? ''),
    volume:    Number(r.volumeNum ?? r.volume ?? 0) || 0,
    liquidity: Number(r.liquidityNum ?? r.liquidity ?? 0) || 0,
    outcomes,
    category:  String(r.category ?? ''),
    active:    Boolean(r.active ?? true),
  }
}

function normalizePosition(raw: unknown): PolymarketPosition {
  const r = raw as Record<string, unknown>
  return {
    // Data API fields: conditionId, title, outcome, size, avgPrice, curPrice, cashPnl
    marketId:      String(r.conditionId ?? r.market_id ?? r.marketId ?? ''),
    question:      String(r.title ?? r.question ?? ''),
    outcome:       String(r.outcome ?? ''),
    shares:        Number(r.size ?? r.shares ?? 0) || 0,
    avgPrice:      Number(r.avgPrice ?? r.avg_price ?? 0) || 0,
    currentPrice:  Number(r.curPrice ?? r.current_price ?? r.currentPrice ?? 0) || 0,
    unrealizedPnl: Number(r.cashPnl ?? r.unrealized_pnl ?? r.unrealizedPnl ?? 0) || 0,
  }
}

// Market data here is live from Polymarket's public APIs. Note: nothing in the app currently
// calls these helpers; the Polymarket Markets tab uses src/hooks/usePolymarket.ts.
