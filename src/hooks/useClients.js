import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export function useClients() {
  const { user } = useAuth()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchClients = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('name')
    setLoading(false)
    if (error) setError(error.message)
    else setClients(data || [])
  }, [user])

  useEffect(() => { fetchClients() }, [fetchClients])

  const createClient = async (payload) => {
    const { data, error } = await supabase
      .from('companies')
      .insert(payload)
      .select()
      .single()
    if (!error) setClients(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
    return { data, error }
  }

  const updateClient = async (id, payload) => {
    const { data, error } = await supabase
      .from('companies')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (!error) setClients(prev => prev.map(c => c.id === id ? data : c))
    return { data, error }
  }

  const deleteClient = async (id) => {
    const { error } = await supabase.from('companies').delete().eq('id', id)
    if (!error) setClients(prev => prev.filter(c => c.id !== id))
    return { error }
  }

  return { clients, loading, error, refetch: fetchClients, createClient, updateClient, deleteClient }
}
