/**
 * Shared-secret check for scheduled-job routes (/api/mt5-sync, /api/process-queue,
 * /api/revenue-sync).
 *
 * Callers must send `Authorization: Bearer <CRON_SECRET>`. Vercel Cron sends exactly this
 * header automatically when the CRON_SECRET env var is set, and the GitHub Actions
 * scheduler in .github/workflows/scheduled-jobs.yml sends it from a repository secret.
 *
 * Fails closed: if CRON_SECRET is not set, every request is refused.
 */
import { timingSafeEqual } from 'node:crypto';

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/** @returns {{ok: true} | {ok: false, status: number, error: string}} */
export function checkCronAuth(req, env = process.env) {
  const secret = env.CRON_SECRET || '';
  if (!secret) return { ok: false, status: 503, error: 'Scheduled jobs are not configured' };
  const h = req.headers || {};
  const raw = h.authorization ?? h.Authorization;
  const auth = Array.isArray(raw) ? raw[0] : raw || '';
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  if (!match || !safeEqual(match[1].trim(), secret)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }
  return { ok: true };
}
