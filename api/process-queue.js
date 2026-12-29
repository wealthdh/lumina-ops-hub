/**
 * /api/process-queue
 *
 * Server-side queue processor — runs as a Vercel cron every 15 minutes.
 * Picks the next `queued` ugc_creative and generates the video via Kling (paid). With no real
 * video it posts nothing.
 *
 * Posting is OFF unless the server env var AUTO_POST_ENABLED is exactly "true": by default the
 * finished creative is set to 'ready_to_post' and waits for a person to press "Post to X" in
 * the dashboard. A creative is marked 'posted' only if at least one platform accepted it.
 * The job also stops unless the auto_runner_config row exists and its kill switch is off.
 *
 * This makes the pipeline entirely server-driven — no browser tab required.
 *
 * Cron schedule (vercel.json): * /15 * * * *   (every 15 min)
 * Manual trigger: GET /api/process-queue
 */

import { createClient } from '@supabase/supabase-js'
import { checkCronAuth } from './_lib/cron-auth.js'

const log = (level, msg, data) => {
  const ts = new Date().toISOString()
  console[level](`[QUEUE][${ts}] ${msg}`, data ? JSON.stringify(data) : '')
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 30_000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    clearTimeout(timer)
    return res
  } catch (err) {
    clearTimeout(timer)
    throw err
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const cronAuth = checkCronAuth(req)
  if (!cronAuth.ok) return res.status(cronAuth.status).json({ error: cronAuth.error })

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY
  // Server-only key ("accessKey:secretKey"). VITE_* variables are built into the public browser
  // bundle, so a VITE_KLING_API_KEY must not hold a secret and is no longer read here.
  const klingApiKey = process.env.KLING_API_KEY
  const appUrl = process.env.VITE_APP_URL || process.env.APP_URL || 'https://lumina-ops-hub.vercel.app'

  if (!supabaseUrl || !supabaseKey) {
    log('error', 'Supabase env vars missing')
    return res.status(500).json({ error: 'Supabase not configured' })
  }

  const supabase = createClient(supabaseUrl, supabaseKey)

  // ── 1. Check kill switch ─────────────────────────────────────────────────
  const { data: config, error: configErr } = await supabase
    .from('auto_runner_config')
    .select('kill_switch_active, daily_generation_goal')
    .limit(1)
    .maybeSingle()

  // Fail closed: if the settings row cannot be read, do not spend money or post.
  if (configErr || !config) {
    log('warn', 'auto_runner_config unreadable or missing — skipping queue processing')
    return res.status(200).json({ skipped: true, reason: 'no_config' })
  }

  if (config?.kill_switch_active) {
    log('warn', 'Kill switch active — skipping queue processing')
    return res.status(200).json({ skipped: true, reason: 'kill_switch_active' })
  }

  const dailyGoal = config?.daily_generation_goal ?? 50

  // ── 2. Check daily posted count ──────────────────────────────────────────
  const todayStart = new Date()
  todayStart.setUTCHours(0, 0, 0, 0)

  const { count: todayPosted } = await supabase
    .from('ugc_creatives')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'posted')
    .gte('posted_at', todayStart.toISOString())

  if ((todayPosted ?? 0) >= dailyGoal) {
    log('info', `Daily goal reached (${todayPosted}/${dailyGoal}) — no work to do`)
    return res.status(200).json({ skipped: true, reason: 'daily_goal_reached', todayPosted, dailyGoal })
  }

  // ── 3. Grab next queued creative ─────────────────────────────────────────
  const { data: queued, error: fetchErr } = await supabase
    .from('ugc_creatives')
    .select('id, title, hooks, caption, monetization_url, hook_family')
    .eq('status', 'queued')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (fetchErr || !queued) {
    if (fetchErr) log('warn', `Queued fetch error: ${fetchErr.message}`, { code: fetchErr.code })
    else log('info', 'No queued creatives — nothing to do')
    return res.status(200).json({ skipped: true, reason: fetchErr ? 'fetch_error' : 'queue_empty', error: fetchErr?.message })
  }

  log('info', `Processing creative ${queued.id}`, { title: queued.title })

  // ── 4. Mark as processing (testing) ─────────────────────────────────────
  // Atomic claim: only the run whose update actually changes the row from 'queued' goes on.
  // A second run that picked the same creative gets no row back and stops, so a creative is
  // never generated or posted twice even if two scheduler runs overlap.
  const { data: claimed, error: claimErr } = await supabase
    .from('ugc_creatives')
    .update({ status: 'testing' })
    .eq('id', queued.id)
    .eq('status', 'queued')
    .select('id')
  if (claimErr || !claimed || claimed.length === 0) {
    log('info', `Creative ${queued.id} already claimed by another run — skipping`)
    return res.status(200).json({ skipped: true, reason: 'already_claimed' })
  }

  // ── 5. Generate video via Kling (no placeholder: without a real video nothing is posted) ──
  let videoUrl = null

  if (klingApiKey) {
    try {
      log('info', `Generating Kling video for ${queued.id}`)
      // Generate JWT for Kling
      const [akId, akSecret] = klingApiKey.split(':')
      if (akId && akSecret) {
        const { SignJWT } = await import('jose').catch(() => null) || {}
        if (SignJWT) {
          const secret = new TextEncoder().encode(akSecret)
          const token = await new SignJWT({ iss: akId, exp: Math.floor(Date.now() / 1000) + 1800 })
            .setProtectedHeader({ alg: 'HS256' })
            .sign(secret)

          const klingRes = await fetchWithTimeout('https://api.klingai.com/v1/videos/text2video', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model_name: 'kling-v1',
              prompt: `${queued.hooks || queued.title}. ${queued.caption || ''}`.slice(0, 500),
              duration: '5',
              aspect_ratio: '16:9',
              mode: 'std',
            }),
          }, 60_000)

          if (klingRes.ok) {
            const klingData = await klingRes.json()
            const taskId = klingData?.data?.task_id
            if (taskId) {
              // Poll for completion (up to 90s)
              for (let i = 0; i < 9; i++) {
                await new Promise(r => setTimeout(r, 10_000))
                const pollRes = await fetchWithTimeout(
                  `https://api.klingai.com/v1/videos/text2video/${taskId}`,
                  { headers: { 'Authorization': `Bearer ${token}` } },
                  30_000
                )
                if (pollRes.ok) {
                  const pollData = await pollRes.json()
                  const status = pollData?.data?.task_status
                  if (status === 'succeed') {
                    videoUrl = pollData?.data?.task_result?.videos?.[0]?.url
                    log('info', `Kling video ready: ${videoUrl}`)
                    break
                  } else if (status === 'failed') {
                    log('warn', `Kling task failed for ${queued.id}`)
                    break
                  }
                  log('info', `Kling poll ${i + 1}/9 — status: ${status}`)
                }
              }
            }
          } else {
            const errText = await klingRes.text().catch(() => klingRes.status)
            log('warn', `Kling API ${klingRes.status}: ${errText}`)
          }
        }
      }
    } catch (klingErr) {
      log('warn', `Kling generation error: ${klingErr.message}`)
    }
  }

  // No real video: hold the creative back instead of posting a placeholder. Nothing is posted
  // and nothing is paid for; the creative is marked 'failed' with the reason so it shows in the
  // dashboard and can be re-queued once video generation works.
  if (!videoUrl) {
    const reason = klingApiKey
      ? 'No video generated (Kling request failed or signing library missing); not posted'
      : 'Kling is not configured; not posted'
    await supabase
      .from('ugc_creatives')
      .update({ status: 'failed', error_reason: reason })
      .eq('id', queued.id)
    log('warn', `Creative ${queued.id} held back: ${reason}`)
    return res.status(200).json({ skipped: true, reason: 'no_video', creativeId: queued.id })
  }

  // ── 6. Mark ready with video URL ─────────────────────────────────────────
  await supabase
    .from('ugc_creatives')
    .update({ status: 'ready', video_url: videoUrl })
    .eq('id', queued.id)

  log('info', `Creative ${queued.id} → ready`)

  // ── 7. Posting is public: only when the owner turned it on for the server ──
  if (process.env.AUTO_POST_ENABLED !== 'true') {
    await supabase
      .from('ugc_creatives')
      .update({ status: 'ready_to_post' })
      .eq('id', queued.id)
    log('info', `Creative ${queued.id} → ready_to_post (AUTO_POST_ENABLED is not "true"; not posted)`)
    return res.status(200).json({ success: true, creative_id: queued.id, posted: false, reason: 'auto_post_disabled' })
  }

  // ── 7b. Attempt distribution ───────────────────────────────────────────────
  let distributionResult = null
  try {
    const distRes = await fetchWithTimeout(
      `${appUrl}/api/distribute`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.CRON_SECRET}` },
        body: JSON.stringify({ action: 'distribute', creative_id: queued.id }),
      },
      30_000
    )
    if (distRes.ok) {
      distributionResult = await distRes.json()
      log('info', `Distribution complete`, { successful: distributionResult.successful, total: distributionResult.total })
    } else {
      log('warn', `Distribution API ${distRes.status}`)
    }
  } catch (distErr) {
    log('warn', `Distribution error: ${distErr.message}`)
  }

  // Nothing was accepted by any platform: record it honestly instead of claiming 'posted'.
  if (!distributionResult || !(distributionResult.successful > 0)) {
    await supabase
      .from('ugc_creatives')
      .update({ status: 'failed_post', error_reason: 'No platform accepted the post' })
      .eq('id', queued.id)
    log('warn', `Creative ${queued.id} → failed_post (no platform accepted it)`)
    return res.status(200).json({ success: false, creative_id: queued.id, posted: false, distribution: distributionResult })
  }

  // ── 8. Mark posted (at least one platform accepted it) ─────────────────────
  const { error: postErr } = await supabase
    .from('ugc_creatives')
    .update({ status: 'posted', posted_at: new Date().toISOString() })
    .eq('id', queued.id)

  if (postErr) {
    log('error', `Failed to mark posted: ${postErr.message}`)
    return res.status(500).json({ error: 'Failed to update status', details: postErr.message })
  }

  log('info', `Creative ${queued.id} → posted ✓`)

  // ── 9. Update hook family stats (non-blocking) ───────────────────────────
  if (queued.hook_family) {
    // increment_hook_family_posts never existed in the database; recompute stats instead
    supabase.rpc('update_hook_family_stats')
      .then(() => {}).catch(() => {})
  }

  return res.status(200).json({
    success: true,
    creative_id: queued.id,
    title: queued.title,
    video_url: videoUrl,
    distribution: distributionResult,
    todayPosted: (todayPosted ?? 0) + 1,
    dailyGoal,
  })
}
