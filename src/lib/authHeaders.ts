import { supabase } from './supabase'

/** Authorization header with the signed-in user's Supabase access token (empty if signed out). */
export async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}
