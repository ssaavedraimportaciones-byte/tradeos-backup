import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useComments(shipmentId) {
  const { user } = useAuth()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!shipmentId) return
    setLoading(true)
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('shipment_id', shipmentId)
      .order('created_at', { ascending: true })
    setComments(data || [])
    setLoading(false)
  }, [shipmentId])

  useEffect(() => { fetch() }, [fetch])

  // Suscripción en tiempo real
  useEffect(() => {
    if (!shipmentId) return
    const channel = supabase
      .channel(`comments:${shipmentId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'comments',
        filter: `shipment_id=eq.${shipmentId}`,
      }, (payload) => {
        setComments(prev => [...prev, payload.new])
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [shipmentId])

  const addComment = async (content) => {
    const { data, error } = await supabase
      .from('comments')
      .insert({
        shipment_id: shipmentId,
        user_id: user.id,
        author_name: user.email,
        content,
        event_type: 'comment',
      })
      .select()
      .single()
    if (!error) setComments(prev => [...prev, data])
    return { data, error }
  }

  return { comments, loading, addComment }
}
