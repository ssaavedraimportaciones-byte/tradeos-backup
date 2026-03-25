import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

/**
 * Documents hook — per shipment (side panel)
 */
export function useDocuments(shipmentId) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!shipmentId) return
    const { data } = await supabase
      .from('documents').select('*')
      .eq('shipment_id', shipmentId).order('position')
    setDocuments(data || [])
    setLoading(false)
  }, [shipmentId])

  useEffect(() => { fetch() }, [fetch])

  const addDocument = async (name, docType = 'custom') => {
    const maxPos = documents.reduce((max, d) => Math.max(max, d.position), -1)
    const { data, error } = await supabase.from('documents')
      .insert({ shipment_id: shipmentId, name, doc_type: docType, position: maxPos + 1 })
      .select().single()
    if (!error && data) setDocuments(prev => [...prev, data])
    return { data, error }
  }

  const updateDocument = async (id, updates) => {
    const { data, error } = await supabase.from('documents')
      .update(updates).eq('id', id).select().single()
    if (!error && data) setDocuments(prev => prev.map(d => d.id === id ? data : d))
    return { data, error }
  }

  const deleteDocument = async (id) => {
    const { error } = await supabase.from('documents').delete().eq('id', id)
    if (!error) setDocuments(prev => prev.filter(d => d.id !== id))
    return { error }
  }

  const uploadFile = async (docId, file) => {
    const path = `${shipmentId}/${docId}-${Date.now()}-${file.name}`
    const { error: upErr } = await supabase.storage
      .from('documents').upload(path, file, { upsert: true })
    if (upErr) return { error: upErr }
    const { data, error } = await supabase.from('documents')
      .update({ file_url: path, status: 'yes' }).eq('id', docId).select().single()
    if (!error && data) setDocuments(prev => prev.map(d => d.id === docId ? data : d))
    return { data, error }
  }

  const getSignedUrl = async (filePath) => {
    const { data, error } = await supabase.storage
      .from('documents').createSignedUrl(filePath, 3600)
    return { url: data?.signedUrl, error }
  }

  return { documents, loading, addDocument, updateDocument, deleteDocument, uploadFile, getSignedUrl, refetch: fetch }
}

/**
 * All documents — for Control Tower alert computation
 */
export function useAllDocuments() {
  const [docsByShipment, setDocsByShipment] = useState({})
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data } = await supabase
      .from('documents').select('id, shipment_id, doc_type, status')
    const grouped = {}
    for (const doc of (data || [])) {
      if (!grouped[doc.shipment_id]) grouped[doc.shipment_id] = []
      grouped[doc.shipment_id].push(doc)
    }
    setDocsByShipment(grouped)
    setLoading(false)
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { docsByShipment, loading, refetch: fetch }
}
