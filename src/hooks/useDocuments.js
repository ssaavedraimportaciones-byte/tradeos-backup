import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useDocuments(shipmentId) {
  const { user } = useAuth()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  const fetch = useCallback(async () => {
    if (!shipmentId) return
    setLoading(true)
    const { data } = await supabase
      .from('documents')
      .select('*')
      .eq('shipment_id', shipmentId)
      .order('created_at', { ascending: false })
    setDocuments(data || [])
    setLoading(false)
  }, [shipmentId])

  useEffect(() => { fetch() }, [fetch])

  const uploadDocument = async (file, docType) => {
    setUploading(true)
    const ext = file.name.split('.').pop()
    const filePath = `${shipmentId}/${docType}_${Date.now()}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file)

    if (uploadError) {
      setUploading(false)
      return { error: uploadError }
    }

    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath)

    const { data, error } = await supabase
      .from('documents')
      .insert({
        shipment_id: shipmentId,
        uploaded_by: user.id,
        name: file.name,
        type: docType,
        file_path: filePath,
        file_url: urlData?.publicUrl || filePath,
        size_bytes: file.size,
      })
      .select()
      .single()

    if (!error) {
      setDocuments(prev => [data, ...prev])
      await supabase.from('comments').insert({
        shipment_id: shipmentId,
        user_id: user.id,
        author_name: user.email,
        content: `Documento subido: ${file.name}`,
        event_type: 'document_upload',
      })
      await supabase.from('notifications').insert({
        user_id: user.id,
        shipment_id: shipmentId,
        type: 'document_uploaded',
        message: `Nuevo documento: ${file.name}`,
      })
    }

    setUploading(false)
    return { data, error }
  }

  const deleteDocument = async (doc) => {
    if (doc.file_path) {
      await supabase.storage.from('documents').remove([doc.file_path])
    }
    const { error } = await supabase.from('documents').delete().eq('id', doc.id)
    if (!error) setDocuments(prev => prev.filter(d => d.id !== doc.id))
    return { error }
  }

  const getSignedUrl = async (filePath) => {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrl(filePath, 3600) // 1 hora
    return { url: data?.signedUrl, error }
  }

  return { documents, loading, uploading, uploadDocument, deleteDocument, getSignedUrl, refetch: fetch }
}
