import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { subscribeArbitrageSignals, subscribeTaxPot, subscribeLeads } from '../lib/supabase'

/**
 * Master realtime subscription hook — no demo mode, always live.
 * Call once at the app root (inside AuthGate so auth.uid() is available).
 */
export function useRealtimeSubscriptions() {
  const qc = useQueryClient()
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    const channels = [
      subscribeArbitrageSignals(() => {
        qc.invalidateQueries({ queryKey: ['arbitrage'] })
      }),

      subscribeTaxPot(() => {
        qc.invalidateQueries({ queryKey: ['tax-pot'] })
      }),

      subscribeLeads(() => {
        qc.invalidateQueries({ queryKey: ['leads'] })
      }),
    ].filter(Boolean)

    return () => {
      channels.forEach((ch) => { void ch?.unsubscribe() })
      initialized.current = false
    }
  }, [qc])
}
