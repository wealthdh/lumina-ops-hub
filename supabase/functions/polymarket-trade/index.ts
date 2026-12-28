/**
 * polymarket-trade — Polymarket helper via Supabase Edge Function
 *
 * Actions: scan (read public markets), balance (hot-wallet USDC/MATIC), bet (places a REAL
 * order with the hot wallet), log_profit (records realised profit as income).
 *
 * SAFETY (fail closed):
 *   - Every action requires a signed-in user whose id is in ADMIN_USER_IDS. The anon key alone
 *     is not enough. If ADMIN_USER_IDS is unset, every action is refused.
 *   - `bet` is OFF unless POLYMARKET_TRADING_ENABLED=true is set as a function secret.
 *   - `bet` requires `confirm: { market, side, amount }` that repeats the order's question,
 *     side and size exactly (what the user saw and approved), and size <= POLYMARKET_MAX_BET_USDC
 *     (default 1). Nothing in this function places a bet on a schedule or in a loop.
 *   - NOTE: the order payload below is NOT a valid Polymarket CLOB order (the CLOB needs an
 *     EIP-712 signed order and an L1 EIP-712 auth signature; use @polymarket/clob-client).
 *     Expect Polymarket to reject it until that is implemented and reviewed.
 *
 * Secrets:
 *   ADMIN_USER_IDS — comma-separated Supabase user ids allowed to call this function
 *   HOT_WALLET_PRIVATE_KEY — same key used for crypto cashouts (must have USDC on Polygon)
 *   POLYMARKET_TRADING_ENABLED — must be exactly "true" for `bet` to run (default off)
 *   POLYMARKET_MAX_BET_USDC — per-order cap in USDC (default 1)
 *   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY — auto-injected
 */
import { serve }        from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ethers }       from 'https://esm.sh/ethers@6.11.1'

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const POLYMARKET_CLOB = 'https://clob.polymarket.com'
const POLYGON_RPC     = 'https://polygon-rpc.com/'
const CHAIN_ID        = 137

// USDC on Polygon (6 decimals)
const USDC_POLYGON = '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174'

const JOB_ID  = '47e07a86-e062-4c9b-bccb-23e2d2662297' // Polymarket Edge Trader

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const url  = Deno.env.get('SUPABASE_URL')!
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const svc  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const pk   = Deno.env.get('HOT_WALLET_PRIVATE_KEY') ?? ''
  const admin = createClient(url, svc)

  // ── Auth: signed-in admin only (fail closed) ──────────────────────────────
  const adminIds = (Deno.env.get('ADMIN_USER_IDS') ?? '').split(',').map((v) => v.trim()).filter(Boolean)
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token || token === anon) return json({ error: 'Unauthorized' }, 401)
  const { data: { user }, error: authErr } = await admin.auth.getUser(token)
  if (authErr || !user) return json({ error: 'Unauthorized' }, 401)
  if (adminIds.length === 0 || !adminIds.includes(user.id)) return json({ error: 'Forbidden' }, 403)
  const USER_ID = user.id

  try {
    const body = await req.json() as Record<string, unknown>
    const action = (body.action as string) ?? 'scan'

    // ─── SCAN: Find high-confidence markets ────────────────────────────
    if (action === 'scan') {
      const marketsRes = await fetch(`${POLYMARKET_CLOB}/markets?active=true&closed=false&limit=50`)
      const markets = await marketsRes.json()

      // Filter for markets with good edge: price < 0.15 or > 0.85
      // These are high-confidence bets where one side is heavily favored
      const opportunities = []
      for (const m of (Array.isArray(markets) ? markets : markets.data ?? [])) {
        if (!m.active || m.closed) continue
        for (const token of (m.tokens ?? [])) {
          const price = parseFloat(token.price ?? '0.5')
          if (price <= 0.12 && price > 0.01) {
            opportunities.push({
              question: m.question,
              outcome: token.outcome,
              price,
              token_id: token.token_id,
              side: 'YES',   // Buy cheap YES shares hoping they resolve to $1
              edge: (1 - price) / price, // e.g. 0.10 → 9x potential
              condition_id: m.condition_id,
            })
          }
          if (price >= 0.88 && price < 0.99) {
            opportunities.push({
              question: m.question,
              outcome: token.outcome,
              price,
              token_id: token.token_id,
              side: 'YES',   // Buy likely-YES at 88-99 cents, profit the spread
              edge: (1 - price),
              condition_id: m.condition_id,
            })
          }
        }
      }

      // Sort by edge
      opportunities.sort((a, b) => b.edge - a.edge)

      return new Response(JSON.stringify({
        scanned: Array.isArray(markets) ? markets.length : (markets.data?.length ?? 0),
        opportunities: opportunities.slice(0, 20),
      }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
    }

    // ─── BALANCE: Check USDC on Polygon ────────────────────────────────
    if (action === 'balance') {
      if (!pk || pk.length < 60) {
        return new Response(JSON.stringify({ error: 'HOT_WALLET_PRIVATE_KEY not configured' }),
          { status: 400, headers: { ...CORS, 'Content-Type': 'application/json' } })
      }

      const provider = new ethers.JsonRpcProvider(POLYGON_RPC)
      const wallet   = new ethers.Wallet(pk, provider)
      const usdc     = new ethers.Contract(USDC_POLYGON, [
        'function balanceOf(address) view returns (uint256)',
        'function decimals() view returns (uint8)',
      ], wallet)

      const [bal, dec, maticBal] = await Promise.all([
        usdc.balanceOf(wallet.address),
        usdc.decimals(),
        provider.getBalance(wallet.address),
      ])

      return new Response(JSON.stringify({
        address: wallet.address,
        usdc: Number(ethers.formatUnits(bal, dec)),
        matic: Number(ethers.formatEther(maticBal)),
      }), { headers: { ...CORS, 'Content-Type': 'application/json' } })
    }

    // ─── BET: Place a bet on a specific market ─────────────────────────
    if (action === 'bet') {
      const { token_id, price, size, side, question } = body as {
        token_id: string; price: number; size: number; side: string; question: string
      }

      // Kill switch: real-money orders are off unless explicitly enabled.
      if (Deno.env.get('POLYMARKET_TRADING_ENABLED') !== 'true') {
        return json({ error: 'Trading is disabled (POLYMARKET_TRADING_ENABLED is not "true"). No order was placed.' }, 403)
      }
      if (!pk || pk.length < 60) return json({ error: 'HOT_WALLET_PRIVATE_KEY not configured' }, 400)

      if (!token_id || typeof price !== 'number' || typeof size !== 'number' || !question
          || (side !== 'YES' && side !== 'NO')) {
        return json({ error: 'Missing or invalid token_id, price, size, side (YES|NO) or question' }, 400)
      }
      if (!(price > 0 && price < 1)) return json({ error: 'price must be between 0 and 1' }, 400)
      const maxBet = Number(Deno.env.get('POLYMARKET_MAX_BET_USDC') ?? '1')
      if (!(size > 0) || !(size <= (Number.isFinite(maxBet) ? maxBet : 1))) {
        return json({ error: `size must be > 0 and <= ${maxBet} USDC` }, 400)
      }
      // Explicit confirmation naming market, side and amount — must match the order exactly.
      const confirm = body.confirm as { market?: unknown; side?: unknown; amount?: unknown } | undefined
      if (!confirm || confirm.market !== question || confirm.side !== side || Number(confirm.amount) !== size) {
        return json({ error: 'Confirmation required: confirm.market, confirm.side and confirm.amount must match the order. No order was placed.' }, 400)
      }

      // Derive API credentials from wallet
      const provider = new ethers.JsonRpcProvider(POLYGON_RPC)
      const wallet   = new ethers.Wallet(pk, provider)

      // Step 1: Derive API key from Polymarket
      const nonce = Date.now().toString()
      const msgToSign = `I want to derive my API key. Nonce: ${nonce}`
      const signature = await wallet.signMessage(msgToSign)

      const deriveRes = await fetch(`${POLYMARKET_CLOB}/auth/derive-api-key`, {
        method: 'GET',
        headers: {
          'POLY_ADDRESS': wallet.address,
          'POLY_SIGNATURE': signature,
          'POLY_TIMESTAMP': nonce,
          'POLY_NONCE': nonce,
        }
      })
      const apiCreds = await deriveRes.json()

      if (!apiCreds.apiKey) {
        return new Response(JSON.stringify({ error: 'Failed to derive API key', detail: apiCreds }),
          { status: 400, headers: { ...CORS, 'Content-Type': 'application/json' } })
      }

      // Step 2: Create and post order
      // For now, use the REST API directly
      const orderPayload = {
        tokenID: token_id,
        price: price.toString(),
        size: size.toString(),
        side: 'BUY', // token_id names the outcome (YES or NO token); both are buys
        type: 'GTC', // Good til cancelled
      }

      // HMAC sign the request
      const timestamp = Math.floor(Date.now() / 1000).toString()
      const encoder = new TextEncoder()
      const key = await crypto.subtle.importKey(
        'raw', encoder.encode(apiCreds.secret),
        { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
      )
      const message = timestamp + 'POST' + '/order' + JSON.stringify(orderPayload)
      const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message))
      const hmacSig = btoa(String.fromCharCode(...new Uint8Array(sig)))

      const orderRes = await fetch(`${POLYMARKET_CLOB}/order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'POLY_ADDRESS': wallet.address,
          'POLY_SIGNATURE': hmacSig,
          'POLY_TIMESTAMP': timestamp,
          'POLY_NONCE': nonce,
          'POLY_API_KEY': apiCreds.apiKey,
          'POLY_PASSPHRASE': apiCreds.passphrase,
        },
        body: JSON.stringify(orderPayload),
      })
      const orderResult = await orderRes.json()

      // A placed order is not income (and income_entries.amount must be > 0); record
      // realised profit later with action=log_profit.
      const placed = Boolean(orderRes.ok && (orderResult.orderID || orderResult.id))

      return json({
        success: placed,
        order: orderResult,
        bet: { question, price, size, side, token_id },
      }, placed ? 200 : 502)
    }

    // ─── LOG_PROFIT: Record resolved bet profit ────────────────────────
    if (action === 'log_profit') {
      const { amount, description, reference_id } = body as {
        amount: number; description: string; reference_id: string
      }
      if (typeof amount !== 'number' || !(amount > 0) || amount > 100000) {
        return json({ error: 'amount must be a positive number' }, 400)
      }

      const { data, error } = await admin.from('income_entries').insert({
        user_id: USER_ID,
        job_id: JOB_ID,
        amount,
        source: 'polymarket',
        description: description || 'Polymarket position resolved',
        reference_id: reference_id || `poly-profit-${Date.now()}`,
        entry_date: new Date().toISOString().slice(0, 10),
      }).select('id, amount').single()

      if (error) throw error

      return new Response(JSON.stringify({ success: true, entry: data }),
        { headers: { ...CORS, 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify({ error: 'Unknown action. Use: scan, balance, bet, log_profit' }),
      { status: 400, headers: { ...CORS, 'Content-Type': 'application/json' } })

  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Internal error' }, 500)
  }
})
