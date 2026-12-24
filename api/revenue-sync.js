/**
 * Revenue Sync — pulls recent Stripe charges into income_entries
 * Runs every 15 minutes from GitHub Actions (daily Vercel cron as fallback). Idempotent.
 */
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { checkCronAuth } from './_lib/cron-auth.js';

const log = (level, msg, data) => {
  const ts = new Date().toISOString();
  console[level](`[STRIPE][${ts}] ${msg}`, data ? JSON.stringify(data) : '');
};

export default async function handler(req, res) {

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const cronAuth = checkCronAuth(req);
  if (!cronAuth.ok) return res.status(cronAuth.status).json({ error: cronAuth.error });

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

  if (!stripeKey || stripeKey.startsWith('sk_live_...') || stripeKey.startsWith('sk_test_...')) {
    log('error', 'STRIPE_SECRET_KEY not configured');
    return res.status(500).json({ error: 'Stripe not configured' });
  }
  if (!supabaseUrl || !supabaseKey) {
    log('error', 'Supabase env vars missing');
    return res.status(500).json({ error: 'Supabase not configured' });
  }

  const stripe = new Stripe(stripeKey);
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const twentyFourHoursAgo = Math.floor(Date.now() / 1000) - 24 * 60 * 60;
    log('info', 'Starting revenue sync', { since: new Date(twentyFourHoursAgo * 1000).toISOString() });

    // Auto-paginate so a busy day (>100 charges) is never cut off. The 24-hour window plus
    // reference_id dedup makes the job safe to run at any time and any number of times,
    // so late or skipped scheduler runs cannot lose a charge.
    const charges = { data: [] };
    for await (const charge of stripe.charges.list({ created: { gte: twentyFourHoursAgo }, limit: 100 })) {
      charges.data.push(charge);
      if (charges.data.length >= 5000) break;
    }

    log('info', `Found ${charges.data.length} charges in Stripe`);

    const { data: job } = await supabase
      .from('ops_jobs')
      .select('id')
      .or('name.ilike.AI UGC%,name.ilike.%UGC Factory%,name.ilike.%Digital%')
      .limit(1)
      .maybeSingle();

    const jobId = job ? job.id : null;
    let syncedCount = 0;
    const results = [];

    for (const charge of charges.data) {
      // Dedup via reference_id (same approach as stripe-webhook — unique index enforces this)
      const { data: existing } = await supabase
        .from('income_entries')
        .select('id')
        .eq('reference_id', charge.id)
        .maybeSingle();

      if (existing) {
        results.push({ charge_id: charge.id, status: 'already_synced' });
        continue;
      }

      // income_entries schema: id, user_id, job_id, source, amount, description,
      // reference_id, entry_date, created_at, creative_id, is_placeholder
      // (no currency or metadata columns)
      const { error: insertError } = await supabase.from('income_entries').insert({
        job_id: jobId,
        source: 'stripe',
        amount: charge.amount / 100,
        description: `Stripe charge: ${charge.description || 'Digital product sale'} [${charge.id}] (${charge.currency.toUpperCase()})`,
        reference_id: charge.id,
        entry_date: new Date(charge.created * 1000).toISOString().split('T')[0],
      });

      if (insertError) {
        log('error', `Failed to insert charge ${charge.id}`, { error: insertError.message });
        results.push({ charge_id: charge.id, status: 'failed', error: insertError.message });
        continue;
      }

      syncedCount++;
      log('info', `Synced charge ${charge.id}: $${(charge.amount / 100).toFixed(2)}`);
      results.push({ charge_id: charge.id, amount: charge.amount / 100, status: 'synced' });
    }

    log('info', 'Revenue sync complete', { synced: syncedCount, total: charges.data.length });

    return res.status(200).json({
      success: true,
      message: `Revenue sync complete: ${syncedCount} new charges synced`,
      syncedCount,
      totalChecked: charges.data.length,
      details: results,
    });
  } catch (error) {
    log('error', 'Revenue sync failed', { error: error.message, stack: error.stack });
    return res.status(500).json({ error: 'Revenue sync failed', details: error.message });
  }
}
