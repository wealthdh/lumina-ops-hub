/**
 * Lets a route accept either the scheduler (Authorization: Bearer $CRON_SECRET, used by
 * server-to-server calls such as process-queue -> distribute) or a signed-in administrator
 * (see admin-auth.js). Fails closed when neither is configured.
 */
import { checkCronAuth } from './cron-auth.js';
import { requireAdmin } from './admin-auth.js';

export async function requireAdminOrCron(req, getUser, env = process.env) {
  if (env.CRON_SECRET && checkCronAuth(req, env).ok) return { ok: true, via: 'cron' };
  return requireAdmin(req, getUser, env);
}
