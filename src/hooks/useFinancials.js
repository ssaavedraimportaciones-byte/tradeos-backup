import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useFinancials(shipmentId) {
  const [financials, setFinancials] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!shipmentId) return
    const { data } = await supabase
      .from('financials').select('*')
      .eq('shipment_id', shipmentId).maybeSingle()
    setFinancials(data)
    setLoading(false)
  }, [shipmentId])

  useEffect(() => { fetch() }, [fetch])

  const upsert = async (values) => {
    const { data, error } = await supabase.from('financials')
      .upsert({ shipment_id: shipmentId, ...values, updated_at: new Date().toISOString() },
        { onConflict: 'shipment_id' })
      .select().single()
    if (!error && data) setFinancials(data)
    return { data, error }
  }

  return { financials, loading, upsert, refetch: fetch }
}
