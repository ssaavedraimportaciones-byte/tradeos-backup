import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useShipments() {
  const { user } = useAuth()
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('shipments')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setShipments(data)
    setLoading(false)
  }, [user])

  useEffect(() => { fetch() }, [fetch])

  const createShipment = async (payload) => {
    const { data, error } = await supabase
      .from('shipments')
      .insert({ ...payload, created_by: user.id })
      .select()
      .single()
    if (!error) {
      setShipments(prev => [data, ...prev])
      await supabase.from('comments').insert({
        shipment_id: data.id,
        user_id: user.id,
        author_name: user.email,
        content: 'Embarque creado.',
        event_type: 'system',
      })
    }
    return { data, error }
  }

  const bulkCreateShipments = async (rows) => {
    const results = []
    const errors = []
    for (const row of rows) {
      const { data, error } = await supabase
        .from('shipments')
        .insert({ ...row, created_by: user.id })
        .select()
        .single()
      if (!error) {
        results.push(data)
        await supabase.from('comments').insert({
          shipment_id: data.id,
          user_id: user.id,
          author_name: user.email,
          content: 'Embarque importado desde Excel.',
          event_type: 'system',
        })
      } else {
        errors.push({ row, error })
      }
    }
    if (results.length > 0) {
      setShipments(prev => [...results, ...prev])
    }
    return { results, errors }
  }

  const updateShipment = async (shipmentId, payload) => {
    const { data, error } = await supabase
      .from('shipments').update(payload).eq('id', shipmentId).select().single()
    if (!error) {
      setShipments(prev => prev.map(s => s.id === shipmentId ? data : s))
      await supabase.from('comments').insert({
        shipment_id: shipmentId, user_id: user.id, author_name: user.email,
        content: 'Datos del embarque actualizados.', event_type: 'system',
      })
    }
    return { data, error }
  }

  const updateStatus = async (shipmentId, newStatus) => {
    const { data, error } = await supabase
      .from('shipments')
      .update({ status: newStatus, status_updated_at: new Date().toISOString() })
      .eq('id', shipmentId).select().single()
    if (!error) {
      setShipments(prev => prev.map(s => s.id === shipmentId ? data : s))
      await supabase.from('comments').insert({
        shipment_id: shipmentId, user_id: user.id, author_name: user.email,
        content: `Estado actualizado a: ${newStatus}`, event_type: 'status_change',
      })
      await supabase.from('notifications').insert({
        user_id: user.id, shipment_id: shipmentId, type: 'status_change',
        message: `Estado del embarque actualizado a: ${newStatus}`,
      })
    }
    return { data, error }
  }

  const deleteShipment = async (shipmentId) => {
    const { error } = await supabase.from('shipments').delete().eq('id', shipmentId)
    if (!error) setShipments(prev => prev.filter(s => s.id !== shipmentId))
    return { error }
  }

  return {
    shipments, loading, error, refetch: fetch,
    createShipment, bulkCreateShipments, updateShipment, updateStatus, deleteShipment,
  }
}

export function useShipment(id) {
  const { user } = useAuth()
  const [shipment, setShipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!user || !id) return
    setLoading(true)
    const { data, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', id)
      .single()
    if (error) setError(error.message)
    else setShipment(data)
    setLoading(false)
  }, [user, id])

  useEffect(() => { fetch() }, [fetch])

  const updateStatus = async (newStatus) => {
    const { data, error } = await supabase
      .from('shipments')
      .update({ status: newStatus, status_updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (!error) {
      setShipment(data)
      await supabase.from('comments').insert({
        shipment_id: id, user_id: user.id, author_name: user.email,
        content: `Estado actualizado a: ${newStatus}`, event_type: 'status_change',
      })
      await supabase.from('notifications').insert({
        user_id: user.id, shipment_id: id, type: 'status_change',
        message: `Estado del embarque actualizado a: ${newStatus}`,
      })
    }
    return { data, error }
  }

  const updateShipment = async (payload) => {
    const { data, error } = await supabase
      .from('shipments').update(payload).eq('id', id).select().single()
    if (!error) {
      setShipment(data)
      await supabase.from('comments').insert({
        shipment_id: id, user_id: user.id, author_name: user.email,
        content: 'Datos del embarque actualizados.', event_type: 'system',
      })
    }
    return { data, error }
  }

  const deleteShipment = async () => {
    const { error } = await supabase.from('shipments').delete().eq('id', id)
    return { error }
  }

  return { shipment, loading, error, refetch: fetch, updateStatus, updateShipment, deleteShipment, setShipment }
}
