// Test-only loader: replaces 'stripe' and '@supabase/supabase-js' with in-memory stubs
// so the route can be exercised without network, keys or installed packages.
const STRIPE = `export default class Stripe {
  constructor() { globalThis.__stripeCalls = globalThis.__stripeCalls || []; }
  get products() { return { create: async (p) => { globalThis.__stripeCalls.push(['product', p.name]); return { id: 'prod_x' }; } }; }
  get prices() { return { create: async () => { globalThis.__stripeCalls.push(['price']); return { id: 'price_x' }; } }; }
  get paymentLinks() { return { create: async () => { globalThis.__stripeCalls.push(['link']); return { id: 'plink_x', url: 'https://example.test/pay' }; } }; }
}`;
const SUPA = `export function createClient() {
  const q = () => {
    const b = { select: () => b, eq: () => b, order: () => b, limit: () => Object.assign(Promise.resolve({ data: [{ id: 1 }], error: null }), { maybeSingle: async () => ({ data: null, error: null }), single: async () => ({ data: null, error: null }) }),
      single: async () => ({ data: null, error: null }), maybeSingle: async () => ({ data: null, error: null }), insert: async () => ({ error: null }), upsert: async () => ({ error: null }),
      update: () => b, then: undefined };
    return b;
  };
  return {
    from: () => q(),
    auth: { getUser: async (t) => (globalThis.__users || {})[t]
      ? { data: { user: globalThis.__users[t] }, error: null }
      : { data: { user: null }, error: { message: 'bad' } } },
  };
}`;
export async function resolve(spec, ctx, next) {
  if (spec === 'stripe') return { url: 'data:text/javascript,' + encodeURIComponent(STRIPE), shortCircuit: true };
  if (spec === '@supabase/supabase-js') return { url: 'data:text/javascript,' + encodeURIComponent(SUPA), shortCircuit: true };
  return next(spec, ctx);
}
