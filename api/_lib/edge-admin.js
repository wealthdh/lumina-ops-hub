/**
 * Admin check for Edge-runtime routes (no Node built-ins). Verifies the caller's Supabase
 * access token with the Supabase Auth API, then requires the user id to be listed in
 * ADMIN_USER_IDS (or the email in ADMIN_EMAILS). Fails closed when neither is configured.
 */
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

export async function requireAdminEdge(req, env = process.env, fetchImpl = fetch) {
  const ids = list(env.ADMIN_USER_IDS);
  const emails = list(env.ADMIN_EMAILS).map((e) => e.toLowerCase());
  if (!ids.length && !emails.length) return { ok: false, status: 403, error: 'Admin access is not configured' };

  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') || '');
  if (!m) return { ok: false, status: 401, error: 'Sign-in required' };

  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const apikey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_KEY;
  if (!url || !apikey) return { ok: false, status: 503, error: 'Auth is not configured' };

  let user = null;
  try {
    const r = await fetchImpl(`${url}/auth/v1/user`, { headers: { apikey, Authorization: `Bearer ${m[1].trim()}` } });
    if (r.ok) user = await r.json();
  } catch { /* treated as invalid below */ }
  if (!user?.id) return { ok: false, status: 401, error: 'Invalid or expired session' };

  const ok = ids.includes(user.id) || (user.email && emails.includes(String(user.email).toLowerCase()));
  return ok ? { ok: true, userId: user.id } : { ok: false, status: 403, error: 'Administrator access required' };
}
