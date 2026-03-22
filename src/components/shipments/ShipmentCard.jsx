import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Calendar } from 'lucide-react'
import StatusBadge from './StatusBadge'
import { formatDate, TYPE_LABELS, TRANSPORT_MODE_ICONS, TRANSPORT_MODE_LABELS } from '../../lib/utils'

export default function ShipmentCard({ shipment }) {
  const modeIcon  = TRANSPORT_MODE_ICONS[shipment.transport_mode]  || '🚢'
  const modeLabel = TRANSPORT_MODE_LABELS[shipment.transport_mode] || 'Marítimo'

  return (
    <Link
      to={`/shipments/${shipment.id}`}
      className="block bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-sm transition-all group"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{shipment.client_name}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {TYPE_LABELS[shipment.type] || shipment.type}
            <span className="mx-1">·</span>
            <span>{modeIcon} {modeLabel}</span>
          </p>
        </div>
        <StatusBadge status={shipment.status} />
      </div>

      <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
        <MapPin size={12} className="flex-shrink-0" />
        <span className="truncate">{shipment.origin}</span>
        <ArrowRight size={12} className="flex-shrink-0" />
        <span className="truncate">{shipment.destination}</span>
      </div>

      {shipment.estimated_date && (
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Calendar size={12} />
          <span>ETA: {formatDate(shipment.estimated_date)}</span>
        </div>
      )}
    </Link>
  )
}
