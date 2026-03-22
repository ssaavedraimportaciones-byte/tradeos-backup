import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package, Clock, CheckCircle, AlertTriangle, TrendingUp, ArrowRight
} from 'lucide-react'
import { useShipments } from '../hooks/useShipments'
import { useAuth } from '../context/AuthContext'
import { detectAlerts } from '../services/alertService'
import { supabase } from '../lib/supabase'
import ShipmentCard from '../components/shipments/ShipmentCard'
import Spinner from '../components/ui/Spinner'
import { cn } from '../lib/utils'

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', color)}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-2xl font-bold text-slate-900">{value}</p>
          <p className="text-xs text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { shipments, loading } = useShipments()
  const [docsByShipment, setDocsByShipment] = useState({})

  // Cargar documentos de todos los embarques para detectar alertas
  useEffect(() => {
    if (shipments.length === 0) return
    supabase.from('documents').select('id, shipment_id, type').then(({ data }) => {
      if (!data) return
      const grouped = {}
      for (const doc of data) {
        if (!grouped[doc.shipment_id]) grouped[doc.shipment_id] = []
        grouped[doc.shipment_id].push(doc)
      }
      setDocsByShipment(grouped)
    })
  }, [shipments])

  const stats = useMemo(() => ({
    total:      shipments.length,
    active:     shipments.filter(s => s.status !== 'delivered').length,
    delivered:  shipments.filter(s => s.status === 'delivered').length,
    customs:    shipments.filter(s => s.status === 'customs').length,
  }), [shipments])

  const alerts = useMemo(() => detectAlerts(shipments, docsByShipment), [shipments, docsByShipment])

  const recent = shipments.slice(0, 5)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner size="lg" />
    </div>
  )

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 19) return 'Buenas tardes'
    return 'Buenas noches'
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Saludo */}
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          {greeting()}, {user?.email?.split('@')[0]} 👋
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">Resumen de tus operaciones</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Package}     label="Total embarques"  value={stats.total}     color="bg-blue-100 text-blue-600" />
        <StatCard icon={TrendingUp}  label="En operación"     value={stats.active}    color="bg-amber-100 text-amber-600" />
        <StatCard icon={CheckCircle} label="Entregados"        value={stats.delivered} color="bg-green-100 text-green-600" />
        <StatCard icon={Clock}       label="En aduana"         value={stats.customs}   color="bg-orange-100 text-orange-600" />
      </div>

      {/* Alertas */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" />
            Alertas detectadas
          </h2>
          {alerts.map((a, i) => (
            <Link
              key={i}
              to={`/shipments/${a.shipmentId}`}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl border text-sm transition-colors',
                a.severity === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                  : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
              )}
            >
              <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-medium">{a.shipmentClient}: </span>
                {a.message}
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Embarques recientes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Embarques recientes</h2>
          <Link to="/shipments" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
            Ver todos <ArrowRight size={14} />
          </Link>
        </div>

        {shipments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <Package size={32} className="text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">Sin embarques</p>
            <p className="text-sm text-slate-500 mt-1">Crea tu primer embarque para comenzar</p>
            <Link
              to="/shipments"
              className="inline-flex items-center gap-1 mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Ir a Embarques <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {recent.map(s => <ShipmentCard key={s.id} shipment={s} />)}
          </div>
        )}
      </div>
    </div>
  )
}
