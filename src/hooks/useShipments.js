import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const DEFAULT_DOCS = [
  { name: 'B/L',                  doc_type: 'bl',                 position: 0 },
  { name: 'Factura Comercial',    doc_type: 'invoice',            position: 1 },
  { name: 'Packing List',         doc_type: 'packing_list',       position: 2 },
  { name: 'Seguro',               doc_type: 'insurance',          position: 3 },
  { name: 'Certificado de Origen',doc_type: 'certificate_origin', position: 4 },
]

/* ─────────────────────────────────────────────────────────
   Hook principal: lista de todos los embarques
───────────────────────────────────────────────────────── */
export function useShipments() {
  const { user } = useAuth()
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('shipments').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setShipments(data)
    setLoading(false)
  }, [user])

  useEffect(() => { fetch() }, [fetch])

  /* Crea embarque + docs por defecto + financials */
  const createShipment = async (payload) => {
    const { data, error } = await supabase
      .from('shipments')
      .insert({ ...payload, created_by: user.id })
      .select().single()
    if (error) return { data: null, error }

    setShipments(prev => [data, ...prev])

    const customsName = data.transport_mode === 'air' ? 'ISIDORA' : 'SIDEMAR'
    await supabase.from('documents').insert([
      ...DEFAULT_DOCS.map(d => ({ ...d, shipment_id: data.id, status: 'no' })),
      { shipment_id: data.id, name: customsName, doc_type: 'customs', status: 'no', position: 5 },
    ])
    await supabase.from('financials').insert({ shipment_id: data.id, cost: 0, sale: 0 })
    await supabase.from('comments').insert({
      shipment_id: data.id, user_id: user.id,
      author_name: user.email, content: 'Embarque creado.', event_type: 'system',
    })
    return { data, error: null }
  }

  /* Importación masiva desde Excel */
  const bulkCreateShipments = async (rows) => {
    const results = []
    const errors  = []
    for (const row of rows) {
      const { data, error } = await supabase
        .from('shipments')
        .insert({ ...row, created_by: user.id })
        .select().single()
      if (!error) {
        results.push(data)
        const customsName = data.transport_mode === 'air' ? 'ISIDORA' : 'SIDEMAR'
        await supabase.from('documents').insert([
          ...DEFAULT_DOCS.map(d => ({ ...d, shipment_id: data.id, status: 'no' })),
          { shipment_id: data.id, name: customsName, doc_type: 'customs', status: 'no', position: 5 },
        ])
        await supabase.from('financials').insert({ shipment_id: data.id, cost: 0, sale: 0 })
        await supabase.from('comments').insert({
          shipment_id: data.id, user_id: user.id,
          author_name: user.email, content: 'Importado desde Excel.', event_type: 'system',
        })
      } else {
        errors.push({ row, error })
      }
    }
    if (results.length > 0) setShipments(prev => [...results, ...prev])
    return { results, errors }
  }

  const updateShipment = async (shipmentId, payload) => {
    const { data, error } = await supabase
      .from('shipments').update(payload).eq('id', shipmentId).select().single()
    if (!error) setShipments(prev => prev.map(s => s.id === shipmentId ? data : s))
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
        content: `Estado → ${newStatus}`, event_type: 'status_change',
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
    createShipment, bulkCreateShipments,
    updateShipment, updateStatus, deleteShipment,
  }
}

/* ─────────────────────────────────────────────────────────
   Hook secundario: un embarque por ID (para ShipmentDetail)
───────────────────────────────────────────────────────── */
export function useShipment(id) {
  const { user } = useAuth()
  const [shipment, setShipment] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!user || !id) return
    setLoading(true)
    const { data, error } = await supabase
      .from('shipments').select('*').eq('id', id).single()
    if (error) setError(error.message)
    else setShipment(data)
    setLoading(false)
  }, [user, id])

  useEffect(() => { fetch() }, [fetch])

  const updateStatus = async (newStatus) => {
    const { data, error } = await supabase
      .from('shipments')
      .update({ status: newStatus, status_updated_at: new Date().toISOString() })
      .eq('id', id).select().single()
    if (!error) {
      setShipment(data)
      await supabase.from('comments').insert({
        shipment_id: id, user_id: user.id, author_name: user.email,
        content: `Estado → ${newStatus}`, event_type: 'status_change',
      })
    }
    return { data, error }
  }

  const updateShipment = async (payload) => {
    const { data, error } = await supabase
      .from('shipments').update(payload).eq('id', id).select().single()
    if (!error) setShipment(data)
    return { data, error }
  }

  const deleteShipment = async () => {
    const { error } = await supabase.from('shipments').delete().eq('id', id)
    return { error }
  }

  return { shipment, loading, error, refetch: fetch, updateStatus, updateShipment, deleteShipment, setShipment }
}
