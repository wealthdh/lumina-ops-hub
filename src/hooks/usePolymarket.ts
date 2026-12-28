/**
 * usePolymarket — Live Polymarket data via public CLOB API
 *
 * Polymarket's CLOB API is public — no API key needed for reads.
 * Docs: https://docs.polymarket.com
 */
import { useQuery } from '@tanstack/react-query'

const POLY_API   = 'https://clob.polymarket.com'
const GAMMA_API  = 'https://gamma-api.polymarket.com'

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface PolyMarket {
  id:            string      // alias for conditionId — used as React key
  conditionId:   string
  question:      string
  endDateIso:    string
  active:        boolean
  closed:        boolean
  liquidity:     number      // USD
  volume:        number      // USD total traded
  category:      string      // e.g. 'Politics', 'Sports', 'Crypto' (may be empty)
  url:           string      // polymarket.com page for this market
  outcomes:      PolyOutcome[]
}

export interface PolyOutcome {
  name:          string
  tokenId:       string
  price:         number      // 0–1 implied probability
  priceChange24h: number     // delta in 24h
}

export interface PolyPosition {
  conditionId:   string
  question:      string
  outcome:       string
  size:          number     // USD
  avgPrice:      number
  currentPrice:  number
  pnl:           number
  status:        'open' | 'won' | 'lost'
}

// ─── Gamma helpers ─────────────────────────────────────────────────────────────
// Gamma returns camelCase fields, and `outcomes`, `outcomePrices` and `clobTokenIds`
// as JSON-encoded strings (e.g. '["Yes","No"]'), not a `tokens` array.

function parseList(v: unknown): unknown[] {
  if (Array.isArray(v)) return v
  if (typeof v === 'string' && v.trim().startsWith('[')) {
    try { const p = JSON.parse(v) as unknown; return Array.isArray(p) ? p : [] } catch { return [] }
  }
  return []
}

function marketUrl(m: Record<string, unknown>): string {
  const events = Array.isArray(m.events) ? (m.events as Array<Record<string, unknown>>) : []
  const eventSlug = events[0]?.slug ? String(events[0].slug) : ''
  if (eventSlug) return `https://polymarket.com/event/${encodeURIComponent(eventSlug)}`
  const slug = String(m.slug ?? m.market_slug ?? '')
  return slug ? `https://polymarket.com/market/${encodeURIComponent(slug)}` : 'https://polymarket.com'
}

function normalizeRow(m: Record<string, unknown>): PolyMarket {
  const cid = String(m.conditionId ?? m.condition_id ?? m.id ?? '')
  const vol = Number(m.volumeNum ?? m.volume_num ?? m.volume ?? 0) || 0
  const liq = Number(m.liquidityNum ?? m.liquidity_num ?? m.liquidity ?? 0) || 0

  let outcomes: PolyOutcome[]
  if (Array.isArray(m.tokens)) {
    // CLOB shape
    outcomes = (m.tokens as Array<Record<string, unknown>>).map(t => ({
      name:           String(t.outcome ?? t.name ?? ''),
      tokenId:        String(t.token_id ?? t.tokenId ?? ''),
      price:          Number(t.price ?? 0) || 0,
      priceChange24h: 0,
    }))
  } else {
    // Gamma shape
    const names  = parseList(m.outcomes).map(String)
    const prices = parseList(m.outcomePrices).map(p => Number(p) || 0)
    const ids    = parseList(m.clobTokenIds).map(String)
    const dayChg = Number(m.oneDayPriceChange ?? 0) || 0   // change of the first outcome's price
    outcomes = names.map((name, i) => ({
      name,
      tokenId:        ids[i] ?? '',
      price:          prices[i] ?? 0,
      priceChange24h: names.length === 2 ? (i === 0 ? dayChg : -dayChg) : 0,
    }))
  }

  const events = Array.isArray(m.events) ? (m.events as Array<Record<string, unknown>>) : []
  const category = String(m.category ?? events[0]?.category ?? '')

  return {
    id:          cid || String(m.id ?? ''),
    conditionId: cid,
    question:    String(m.question ?? ''),
    endDateIso:  String(m.endDate ?? m.end_date_iso ?? m.endDateIso ?? ''),
    active:      Boolean(m.active),
    closed:      Boolean(m.closed),
    liquidity:   liq,
    volume:      vol,
    category,
    url:         marketUrl(m),
    outcomes,
  }
}

// ─── Fetch active markets ──────────────────────────────────────────────────────

export function usePolyMarkets(limit = 10) {
  return useQuery<PolyMarket[]>({
    queryKey: ['poly_markets', limit],
    queryFn: async () => {
      // Gamma API: returns a plain array; sort with order=<field>&ascending=false
      const gammaRes = await fetch(
        `${GAMMA_API}/markets?active=true&closed=false&limit=${limit}&order=volumeNum&ascending=false`,
        { headers: { 'Accept': 'application/json' } }
      ).catch(() => null)

      let rows: Array<Record<string, unknown>> = []

      if (gammaRes?.ok) {
        const json = await gammaRes.json() as unknown
        const raw = Array.isArray(json) ? json : ((json as { data?: unknown }).data ?? [])
        rows = (raw as Array<Record<string, unknown>>).slice(0, limit)
      } else {
        // Fallback: CLOB API ({ data, next_cursor }; no volume, no server-side filter)
        const clobRes = await fetch(`${POLY_API}/markets`, { headers: { 'Accept': 'application/json' } })
        if (!clobRes.ok) throw new Error(`Polymarket API error: ${clobRes.status}`)
        const json = await clobRes.json() as { data?: unknown[] }
        rows = ((json.data ?? []) as Array<Record<string, unknown>>)
          .filter(m => m.active && !m.closed)
          .slice(0, limit)
      }

      return rows.map(normalizeRow)
    },
    staleTime:    60_000,    // refresh every 60s
    retry:        2,
    // Don't crash the whole dashboard if Polymarket is down
    throwOnError: false,
  })
}

// ─── Fetch a single market by conditionId ─────────────────────────────────────

export function usePolyMarket(conditionId: string) {
  return useQuery<PolyMarket | null>({
    queryKey: ['poly_market', conditionId],
    queryFn: async () => {
      if (!conditionId) return null
      const res = await fetch(`${POLY_API}/markets/${conditionId}`, {
        headers: { 'Accept': 'application/json' }
      })
      if (!res.ok) return null
      const m = await res.json() as Record<string, unknown>
      return normalizeRow({ condition_id: conditionId, ...m })
    },
    staleTime:    30_000,
    enabled:      !!conditionId,
    throwOnError: false,
  })
}

// ─── Market-wide stats ─────────────────────────────────────────────────────────

export function usePolyStats() {
  const { data: markets = [] } = usePolyMarkets(20)
  return {
    totalVolume:   markets.reduce((s, m) => s + m.volume,    0),
    totalLiquidity:markets.reduce((s, m) => s + m.liquidity, 0),
    activeMarkets: markets.filter(m => m.active && !m.closed).length,
    topMarket:     markets[0] ?? null,
  }
}

// ─── BNB/Crypto prices from CoinGecko (public) ────────────────────────────────

export interface CryptoPrices {
  bnb:      number
  eth:      number
  matic:    number
  btc:      number
  updatedAt: Date
}

export function useCryptoPrices() {
  return useQuery<CryptoPrices>({
    queryKey: ['crypto_prices'],
    queryFn: async () => {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=binancecoin,ethereum,matic-network,bitcoin&vs_currencies=usd',
        { headers: { 'Accept': 'application/json' } }
      )
      if (!res.ok) throw new Error('CoinGecko unavailable')
      const d = await res.json() as {
        binancecoin?:     { usd: number }
        ethereum?:        { usd: number }
        'matic-network'?: { usd: number }
        bitcoin?:         { usd: number }
      }
      return {
        bnb:       d.binancecoin?.usd     ?? 600,
        eth:       d.ethereum?.usd        ?? 3200,
        matic:     d['matic-network']?.usd ?? 0.7,
        btc:       d.bitcoin?.usd         ?? 65000,
        updatedAt: new Date(),
      }
    },
    staleTime:    120_000,  // 2 min cache — CoinGecko rate limits on free tier
    retry:        2,
    throwOnError: false,
  })
}
