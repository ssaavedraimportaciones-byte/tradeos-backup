import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useMilestones(shipmentId) {
  const [milestones, setMilestones] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!shipmentId) return
    const { data } = await supabase
      .from('milestones').select('*')
      .eq('shipment_id', shipmentId).order('position')
    setMilestones(data || [])
    setLoading(false)
  }, [shipmentId])

  useEffect(() => { fetch() }, [fetch])

  const addMilestone = async (name) => {
    const maxPos = milestones.reduce((max, m) => Math.max(max, m.position), -1)
    const { data, error } = await supabase.from('milestones')
      .insert({ shipment_id: shipmentId, name, position: maxPos + 1 })
      .select().single()
    if (!error && data) setMilestones(prev => [...prev, data])
    return { data, error }
  }

  const updateMilestone = async (id, updates) => {
    const { data, error } = await supabase.from('milestones')
      .update(updates).eq('id', id).select().single()
    if (!error && data) setMilestones(prev => prev.map(m => m.id === id ? data : m))
    return { data, error }
  }

  const deleteMilestone = async (id) => {
    const { error } = await supabase.from('milestones').delete().eq('id', id)
    if (!error) setMilestones(prev => prev.filter(m => m.id !== id))
    return { error }
  }

  return { milestones, loading, addMilestone, updateMilestone, deleteMilestone, refetch: fetch }
}
