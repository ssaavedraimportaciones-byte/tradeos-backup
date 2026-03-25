import { useState } from 'react'
import { X, ChevronDown, MapPin, Calendar, Pencil, Trash2, Ship, Plane } from 'lucide-react'
import DocumentsSection from './DocumentsSection'
import CustomsSection from './CustomsSection'
import MilestonesSection from './MilestonesSection'
import FinancialsSection from './FinancialsSection'
import AIAssistant from './AIAssistant'
import { formatDate, STATUS_LABELS, STATUS_ORDER, TYPE_LABELS } from '../../lib/utils'

const STATUS_COLORS_FULL = {
  created: 'bg-blue-500',
  in_transit: 'bg-amber-500',
  customs: 'bg-orange-500',
  delivered: 'bg-green-500',
}

export default function SidePanel({ shipment, onClose, onStatusChange, onUpdate, onDelete, onDocsChange }) {
  const [showStatus, setShowStatus] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})

  if (!shipment) return null

  const startEdit = () => {
    setForm({
      client_name: shipment.client_name,
      mbl: shipment.mbl || '',
      hbl: shipment.hbl || '',
      origin: shipment.origin,
      destination: shipment.destination,
      estimated_date: shipment.estimated_date || '',
      payment_status: shipment.payment_status || 'pending',
    })
    setEditing(true)
  }

  const saveEdit = () => {
    onUpdate(shipment.id, form)
    setEditing(false)
  }

  const handleDelete = () => {
    onDelete(shipment.id)
    setShowDeleteConfirm(false)
    onClose()
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/20 z-30" onClick={onClose} />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-full max-w-[520px] bg-white border-l border-slate-200 shadow-2xl z-40 flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 border-b border-slate-200 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {editing ? (
                <input value={form.client_name} onChange={e => setForm(f => ({ ...f, client_name: e.target.value }))}
                  className="text-lg font-bold text-slate-900 border-b-2 border-blue-400 outline-none w-full bg-transparent" />
              ) : (
                <h2 className="text-lg font-bold text-slate-900 truncate">{shipment.client_name}</h2>
              )}
              <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
                {shipment.transport_mode === 'air' ? <Plane size={14} /> : <Ship size={14} />}
                <span>{TYPE_LABELS[shipment.type]}</span>
                <span className="text-slate-300">·</span>
                <span className="font-mono text-xs">{shipment.hbl || '—'}</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={startEdit} className="p-1.5 text-slate-400 hover:text-blue-600 rounded"><Pencil size={15} /></button>
              <button onClick={() => setShowDeleteConfirm(true)} className="p-1.5 text-slate-400 hover:text-red-500 rounded"><Trash2 size={15} /></button>
              <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded"><X size={18} /></button>
            </div>
          </div>

          {/* Quick info row */}
          {editing ? (
            <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
              <input value={form.mbl} onChange={e => setForm(f => ({ ...f, mbl: e.target.value }))}
                placeholder="MBL" className="px-2 py-1 border rounded text-sm" />
              <input value={form.hbl} onChange={e => setForm(f => ({ ...f, hbl: e.target.value }))}
                placeholder="HBL" className="px-2 py-1 border rounded text-sm" />
              <input value={form.origin} onChange={e => setForm(f => ({ ...f, origin: e.target.value }))}
                placeholder="Origen" className="px-2 py-1 border rounded text-sm" />
              <input value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
                placeholder="Destino" className="px-2 py-1 border rounded text-sm" />
              <input type="date" value={form.estimated_date} onChange={e => setForm(f => ({ ...f, estimated_date: e.target.value }))}
                className="px-2 py-1 border rounded text-sm" />
              <select value={form.payment_status} onChange={e => setForm(f => ({ ...f, payment_status: e.target.value }))}
                className="px-2 py-1 border rounded text-sm">
                <option value="pending">Pago pendiente</option>
                <option value="partial">Pago parcial</option>
                <option value="completed">Pagado</option>
              </select>
              <button onClick={saveEdit} className="col-span-2 text-sm bg-blue-600 text-white py-1.5 rounded-lg font-medium hover:bg-blue-700">
                Guardar cambios
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><MapPin size={12} />{shipment.origin} → {shipment.destination}</span>
              {shipment.estimated_date && (
                <span className="flex items-center gap-1"><Calendar size={12} />ETA: {formatDate(shipment.estimated_date)}</span>
              )}
            </div>
          )}

          {/* Status changer */}
          {!editing && (
            <div className="relative mt-3">
              <button onClick={() => setShowStatus(s => !s)}
                className="flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900">
                <div className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS_FULL[shipment.status]}`} />
                {STATUS_LABELS[shipment.status]}
                <ChevronDown size={14} />
              </button>
              {showStatus && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowStatus(false)} />
                  <div className="absolute left-0 top-full mt-1 w-44 bg-white border rounded-xl shadow-lg z-20 py-1">
                    {STATUS_ORDER.filter(s => s !== shipment.status).map(s => (
                      <button key={s} onClick={() => { onStatusChange(shipment.id, s); setShowStatus(false) }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${STATUS_COLORS_FULL[s]}`} />
                        {STATUS_LABELS[s]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Scrollable sections */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 space-y-5">
            <DocumentsSection shipmentId={shipment.id} onDocsChange={onDocsChange} />
            <hr className="border-slate-100" />
            <CustomsSection shipmentId={shipment.id} transportMode={shipment.transport_mode} onDocsChange={onDocsChange} />
            <hr className="border-slate-100" />
            <MilestonesSection shipmentId={shipment.id} />
            <hr className="border-slate-100" />
            <FinancialsSection shipmentId={shipment.id} />
            <hr className="border-slate-100" />
            <AIAssistant shipment={shipment} />
          </div>
        </div>

        {/* Delete confirmation */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-white/95 z-50 flex items-center justify-center p-6">
            <div className="text-center space-y-4 max-w-xs">
              <p className="text-sm text-slate-700">¿Eliminar embarque de <strong>{shipment.client_name}</strong>?</p>
              <p className="text-xs text-slate-500">Se eliminarán documentos, hitos y datos financieros.</p>
              <div className="flex gap-2">
                <button onClick={handleDelete} className="flex-1 text-sm bg-red-600 text-white py-2 rounded-lg font-medium hover:bg-red-700">
                  Eliminar
                </button>
                <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 text-sm border py-2 rounded-lg text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
