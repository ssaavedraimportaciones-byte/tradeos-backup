import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, MapPin, Calendar, Copy, ExternalLink,
  AlertTriangle, ChevronDown, Pencil, Trash2,
} from 'lucide-react'
import { useShipment } from '../hooks/useShipments'
import { useDocuments } from '../hooks/useDocuments'
import { useComments } from '../hooks/useComments'
import { detectShipmentAlerts } from '../services/alertService'
import ShipmentTimeline from '../components/shipments/ShipmentTimeline'
import ShipmentForm from '../components/shipments/ShipmentForm'
import StatusBadge from '../components/shipments/StatusBadge'
import DocumentsSection from '../components/tower/DocumentsSection'
import CommentFeed from '../components/comments/CommentFeed'
import CommentForm from '../components/comments/CommentForm'
import Modal from '../components/ui/Modal'
import Button from '../components/ui/Button'
import Spinner from '../components/ui/Spinner'
import {
  formatDate, getPortalUrl, STATUS_LABELS, STATUS_ORDER,
  TYPE_LABELS, TRANSPORT_MODE_ICONS, TRANSPORT_MODE_LABELS, cn,
} from '../lib/utils'

export default function ShipmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { shipment, loading, updateStatus, updateShipment, deleteShipment } = useShipment(id)
  const { documents } = useDocuments(id)
  const { comments, loading: commentsLoading, addComment } = useComments(id)

  const [showEdit, setShowEdit] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [showStatusDropdown, setShowStatusDropdown] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const alerts = detectShipmentAlerts(shipment, documents)

  const handleStatusChange = async (newStatus) => {
    setShowStatusDropdown(false)
    setUpdatingStatus(true)
    await updateStatus(newStatus)
    setUpdatingStatus(false)
  }

  const handleEdit = async (formData) => {
    setSaving(true)
    const { error } = await updateShipment(formData)
    setSaving(false)
    if (error) alert('Error al guardar: ' + error.message)
    else setShowEdit(false)
  }

  const handleDelete = async () => {
    setDeleting(true)
    const { error } = await deleteShipment()
    setDeleting(false)
    if (error) alert('Error al eliminar: ' + error.message)
    else navigate('/shipments')
  }

  const copyPortalLink = () => {
    navigator.clipboard.writeText(getPortalUrl(shipment.client_token))
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>
  )

  if (!shipment) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <p className="text-slate-600">Embarque no encontrado</p>
      <Button variant="secondary" onClick={() => navigate('/shipments')}>
        <ArrowLeft size={16} /> Volver
      </Button>
    </div>
  )

  const nextStatuses = STATUS_ORDER.filter(s => s !== shipment.status)
  const modeIcon  = TRANSPORT_MODE_ICONS[shipment.transport_mode]  || '🚢'
  const modeLabel = TRANSPORT_MODE_LABELS[shipment.transport_mode] || 'Marítimo'

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-6">
      {/* Back + acciones */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          onClick={() => navigate('/shipments')}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft size={16} /> Embarques
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Editar */}
          <Button variant="secondary" size="sm" onClick={() => setShowEdit(true)}>
            <Pencil size={14} /> Editar
          </Button>

          {/* Eliminar */}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <Trash2 size={14} /> Eliminar
          </Button>

          {/* Portal link */}
          <Button variant="secondary" size="sm" onClick={copyPortalLink}>
            {copiedLink ? (
              <><Copy size={14} /> ¡Copiado!</>
            ) : (
              <><ExternalLink size={14} /> Link cliente</>
            )}
          </Button>

          {/* Cambiar estado */}
          <div className="relative">
            <Button
              size="sm"
              loading={updatingStatus}
              onClick={() => setShowStatusDropdown(s => !s)}
            >
              Cambiar estado <ChevronDown size={14} />
            </Button>
            {showStatusDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowStatusDropdown(false)} />
                <div className="absolute right-0 top-full mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg z-20 py-1">
                  {nextStatuses.map(s => (
                    <button
                      key={s}
                      onClick={() => handleStatusChange(s)}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Header del embarque */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{shipment.client_name}</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {TYPE_LABELS[shipment.type] || shipment.type}
              <span className="mx-1.5">·</span>
              <span>{modeIcon} {modeLabel}</span>
            </p>
          </div>
          <StatusBadge status={shipment.status} />
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-slate-600">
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

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div
              key={i}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl border text-sm',
                a.severity === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-amber-50 border-amber-200 text-amber-700'
              )}
            >
              <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
              {a.message}
            </div>
          ))}
        </div>
      )}

      {/* Grid: Documentos + Actividad */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Documentos */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <DocumentsSection shipmentId={id} />
        </div>

        {/* Actividad */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Actividad</h2>
          <CommentFeed comments={comments} loading={commentsLoading} />
          <CommentForm onSubmit={addComment} />
        </div>
      </div>

      {/* Modal: Editar embarque */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title="Editar Embarque">
        <ShipmentForm
          initial={shipment}
          onSubmit={handleEdit}
          onCancel={() => setShowEdit(false)}
          loading={saving}
        />
      </Modal>

      {/* Modal: Confirmar eliminación */}
      <Modal open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)} title="Eliminar Embarque">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            ¿Estás seguro de que deseas eliminar el embarque de{' '}
            <strong className="text-slate-900">{shipment.client_name}</strong>?
            Esta acción no se puede deshacer y se eliminarán todos sus documentos y actividad.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handleDelete}
              loading={deleting}
              className="flex-1 bg-red-600 hover:bg-red-700"
            >
              Sí, eliminar
            </Button>
            <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)} className="flex-1">
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>

    </div>
  )
}
