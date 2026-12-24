/**
 * Admin check for server routes that act on the live Stripe account or read orders.
 *
 * A request is allowed when EITHER:
 *   1. It carries `Authorization: Bearer <Supabase access token>` for a signed-in user
 *      whose id is listed in ADMIN_USER_IDS (comma-separated), or whose email is listed
 *      in ADMIN_EMAILS (comma-separated, case-insensitive); OR
 *   2. It carries `x-admin-secret: <value>` equal to ADMIN_API_SECRET (for scripts).
 *
 * Fails closed: if none of ADMIN_USER_IDS, ADMIN_EMAILS or ADMIN_API_SECRET is set,
 * every request is refused.
 *
 * Files under api/_lib are not deployed as routes by Vercel (leading underscore).
 */
import { timingSafeEqual } from 'node:crypto';

const splitList = (value) =>
  (value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export function adminConfig(env = process.env) {
  return {
    userIds: splitList(env.ADMIN_USER_IDS),
    emails: splitList(env.ADMIN_EMAILS).map((e) => e.toLowerCase()),
    secret: env.ADMIN_API_SECRET || '',
  };
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function header(req, name) {
  const h = req.headers || {};
  const v = h[name] ?? h[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
}

/**
 * @param req     incoming request (needs .headers)
 * @param getUser async (token) => ({ data: { user }, error }), e.g. supabase.auth.getUser
 * @param env     environment (defaults to process.env)
 * @returns {Promise<{ok: true, via: string, userId?: string} | {ok: false, status: number, error: string}>}
 */
export async function requireAdmin(req, getUser, env = process.env) {
  const cfg = adminConfig(env);
  if (!cfg.userIds.length && !cfg.emails.length && !cfg.secret) {
    return { ok: false, status: 403, error: 'Admin access is not configured' };
  }

  const providedSecret = header(req, 'x-admin-secret');
  if (cfg.secret && providedSecret && safeEqual(providedSecret, cfg.secret)) {
    return { ok: true, via: 'secret' };
  }

  const auth = header(req, 'authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  if (!match) {
    return { ok: false, status: 401, error: 'Sign-in required' };
  }

  let user = null;
  try {
    const { data, error } = await getUser(match[1].trim());
    if (error) return { ok: false, status: 401, error: 'Invalid or expired session' };
    user = data?.user || null;
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired session' };
  }
  if (!user) return { ok: false, status: 401, error: 'Invalid or expired session' };

  const isAdmin =
    cfg.userIds.includes(user.id) ||
    (user.email && cfg.emails.includes(String(user.email).toLowerCase()));
  if (!isAdmin) return { ok: false, status: 403, error: 'Administrator access required' };

  return { ok: true, via: 'session', userId: user.id };
}
