/**
 * /api/track-click — Fixed: PostgrestFilterBuilder .catch() TypeError + Stripe attribution
 */
import { createClient } from '@supabase/supabase-js'

// Only redirect to payment pages and this app. Any other target would make this public route an
// open redirect that anyone could use to send people to a phishing page under the app's domain.
const ALLOWED_REDIRECT_HOSTS = ['buy.stripe.com', 'checkout.stripe.com']
function safeRedirectUrl(raw) {
  try {
    const u = new URL(String(raw))
    if (u.protocol !== 'https:') return null
    const appHost = (() => { try { return new URL(process.env.VITE_APP_URL || process.env.APP_URL || '').host } catch { return '' } })()
    if (ALLOWED_REDIRECT_HOSTS.includes(u.host) || (appHost && u.host === appHost)) return u
    return null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.status(200).end()

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseKey) {
    console.error('[track-click] missing env vars')
    return res.status(500).json({ error: 'Supabase not configured' })
  }
  const supabase = createClient(supabaseUrl, supabaseKey)

  try {
    const params = req.method === 'GET'
      ? req.query
      : (typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {})
    const { creative_id, platform, redirect_url } = params

    if (!creative_id) return res.status(400).json({ error: 'creative_id required' })

    const { data, error } = await supabase.rpc('increment_creative_clicks', {
      p_creative_id: creative_id,
      p_platform: platform ?? 'unknown',
    })
    if (error) {
      const { data: current } = await supabase.from('ugc_creatives').select('clicks').eq('id', creative_id).single()
      await supabase.from('ugc_creatives').update({ clicks: (current?.clicks ?? 0) + 1 }).eq('id', creative_id)
    }

    // FIX: PostgrestFilterBuilder has .then() but NOT .catch() — await directly, destructure error
    const { error: insertError } = await supabase.from('click_events').insert({
      creative_id,
      platform: platform ?? 'unknown',
      clicked_at: new Date().toISOString(),
      user_agent: req.headers['user-agent'] ?? null,
      ip_hash: null,
    })
    if (insertError) console.warn('[track-click] click_events insert failed:', insertError.message)

    if (req.method === 'GET' && redirect_url) {
      // req.query is already decoded; decoding again broke URLs containing '%'.
      const u = safeRedirectUrl(redirect_url)
      if (!u) return res.status(400).json({ error: 'redirect_url not allowed' })
      if (creative_id && u.host === 'buy.stripe.com') u.searchParams.set('client_reference_id', creative_id)
      return res.redirect(302, u.toString())
    }

    return res.status(200).json({ ok: true, clicks: (data ?? 0) })
  } catch (err) {
    console.error('[track-click] error:', err?.message || err, err?.stack || '')
    return res.status(500).json({ error: 'Internal server error' })
  }
             }
