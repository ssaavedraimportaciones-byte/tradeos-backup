import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Ship, MapPin, Calendar, FileText, CheckCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import ShipmentTimeline from '../components/shipments/ShipmentTimeline'
import StatusBadge from '../components/shipments/StatusBadge'
import Spinner from '../components/ui/Spinner'
import {
  formatDate, DOC_TYPE_LABELS, DOC_TYPE_COLORS,
  TYPE_LABELS, TRANSPORT_MODE_ICONS, TRANSPORT_MODE_LABELS, cn,
} from '../lib/utils'

export default function ClientPortal() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const { data: result, error } = await supabase.rpc('get_shipment_by_token', {
        token,
      })
      if (error || !result) {
        setError('Embarque no encontrado o link inválido.')
      } else {
        setData(result)
      }
      setLoading(false)
    }
    load()
  }, [token])

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 p-4">
      <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center">
        <Ship size={24} className="text-red-500" />
      </div>
      <p className="text-sm font-medium text-slate-700">{error}</p>
    </div>
  )

  const { shipment, documents, comments } = data

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-2.5">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <Ship size={14} className="text-white" />
          </div>
          <span className="text-sm font-bold text-slate-900">TradeOS</span>
          <span className="text-slate-300 mx-1">|</span>
          <span className="text-sm text-slate-500">Seguimiento de embarque</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Info del embarque */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-slate-900">{shipment.client_name}</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {TYPE_LABELS[shipment.type] || shipment.type}
                <span className="mx-1.5">·</span>
                <span>{TRANSPORT_MODE_ICONS[shipment.transport_mode] || '🚢'} {TRANSPORT_MODE_LABELS[shipment.transport_mode] || 'Marítimo'}</span>
              </p>
            </div>
            <StatusBadge status={shipment.status} />
          </div>

          <div className="flex flex-wrap gap-3 text-sm text-slate-600">
            <div className="flex items-center gap-1.5">
              <MapPin size={14} className="text-slate-400" />
              <span>{shipment.origin} → {shipment.destination}</span>
            </div>
            {shipment.estimated_date && (
              <div className="flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-400" />
                <span>ETA: {formatDate(shipment.estimated_date)}</span>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="pt-2 overflow-x-auto">
            <ShipmentTimeline status={shipment.status} />
          </div>
        </div>

        {/* Documentos */}
        {documents?.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Documentos disponibles</h2>
            <div className="space-y-2">
              {documents.map(doc => (
                <div
                  key={doc.id}
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl"
                >
                  <div className="w-8 h-8 bg-white border border-slate-200 rounded-lg flex items-center justify-center">
                    <FileText size={15} className="text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 font-medium truncate">{doc.name}</p>
                    <span className={cn(
                      'inline-block mt-0.5 text-xs px-2 py-0.5 rounded-full font-medium',
                      DOC_TYPE_COLORS[doc.type] || 'bg-slate-100 text-slate-600'
                    )}>
                      {DOC_TYPE_LABELS[doc.type] || doc.type}
                    </span>
                  </div>
                  <CheckCircle size={16} className="text-green-500 flex-shrink-0" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historial de eventos */}
        {comments?.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Historial</h2>
            <div className="space-y-3">
              {comments.map(c => (
                <div key={c.id} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-700">{c.content}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(c.created_at).toLocaleDateString('es', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 pb-4">
          Powered by <span className="font-medium text-slate-500">TradeOS</span>
        </p>
      </div>
    </div>
  )
}
