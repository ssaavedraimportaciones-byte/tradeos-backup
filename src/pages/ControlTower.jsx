import { useState, useMemo } from 'react'
import {
  Search, Plus, Ship, Plane, LogOut, X, ChevronDown,
  AlertTriangle, CheckCircle, Clock,
} from 'lucide-react'
import { useShipments } from '../hooks/useShipments'
import { useAllDocuments } from '../hooks/useDocuments'
import { useAuth } from '../context/AuthContext'
import { computeShipmentStatus } from '../services/alertEngine'
import { formatDate, STATUS_LABELS, TRANSPORT_MODE_LABELS } from '../lib/utils'
import SidePanel from '../components/tower/SidePanel'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'

const COLOR_DOT = {
  red: 'bg-red-500',
  yellow: 'bg-amber-400',
  green: 'bg-green-500',
}

const COLOR_ROW = {
  red: 'bg-red-50/60 hover:bg-red-50',
  yellow: 'bg-amber-50/50 hover:bg-amber-50',
  green: 'hover:bg-slate-50',
}

export default function ControlTower() {
  const { user, signOut } = useAuth()
  const { shipments, loading, createShipment, updateShipment, updateStatus, deleteShipment, refetch } = useShipments()
  const { docsByShipment, refetch: refetchDocs } = useAllDocuments()

  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [colorFilter, setColorFilter] = useState('all')
  const [showNew, setShowNew] = useState(false)
  const [newForm, setNewForm] = useState({
    client_name: '', origin: '', destination: '', type: 'import',
    transport_mode: 'sea', mbl: '', hbl: '', estimated_date: '', payment_status: 'pending',
  })
  const [creating, setCreating] = useState(false)

  // Compute statuses
  const shipmentsWithStatus = useMemo(() => {
    return shipments.map(s => ({
      ...s,
      _status: computeShipmentStatus(s, docsByShipment[s.id] || []),
    }))
  }, [shipments, docsByShipment])

  // Filter
  const filtered = useMemo(() => {
    let list = shipmentsWithStatus
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(s =>
        s.client_name.toLowerCase().includes(q) ||
        (s.mbl || '').toLowerCase().includes(q) ||
        (s.hbl || '').toLowerCase().includes(q) ||
        s.origin.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q)
      )
    }
    if (colorFilter !== 'all') {
      list = list.filter(s => s._status.color === colorFilter)
    }
    return list
  }, [shipmentsWithStatus, search, colorFilter])

  // Stats
  const stats = useMemo(() => {
    const counts = { red: 0, yellow: 0, green: 0 }
    shipmentsWithStatus.forEach(s => counts[s._status.color]++)
    return counts
  }, [shipmentsWithStatus])

  const selectedShipment = selectedId ? shipments.find(s => s.id === selectedId) : null

  const handleCreate = async () => {
    if (!newForm.client_name || !newForm.origin || !newForm.destination || !newForm.estimated_date) return
    setCreating(true)
    await createShipment(newForm)
    setCreating(false)
    setShowNew(false)
    setNewForm({ client_name: '', origin: '', destination: '', type: 'import', transport_mode: 'sea', mbl: '', hbl: '', estimated_date: '', payment_status: 'pending' })
    refetchDocs()
  }

  const handleUpdate = async (id, payload) => {
    await updateShipment(id, payload)
  }

  const handleStatusChange = async (id, newStatus) => {
    await updateStatus(id, newStatus)
  }

  const handleDelete = async (id) => {
    await deleteShipment(id)
    setSelectedId(null)
    refetchDocs()
  }

  const handleDocsChange = () => {
    refetchDocs()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center gap-4 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <Ship size={14} className="text-white" />
          </div>
          <span className="text-sm font-bold text-slate-900">TradeOS</span>
          <span className="text-xs text-slate-400 hidden sm:inline">Control Tower</span>
        </div>

        {/* Stats pills */}
        <div className="flex items-center gap-1.5 ml-4">
          <button onClick={() => setColorFilter(f => f === 'red' ? 'all' : 'red')}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors
              ${colorFilter === 'red' ? 'bg-red-100 text-red-700 ring-1 ring-red-300' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> {stats.red}
          </button>
          <button onClick={() => setColorFilter(f => f === 'yellow' ? 'all' : 'yellow')}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors
              ${colorFilter === 'yellow' ? 'bg-amber-100 text-amber-700 ring-1 ring-amber-300' : 'bg-amber-50 text-amber-600 hover:bg-amber-100'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> {stats.yellow}
          </button>
          <button onClick={() => setColorFilter(f => f === 'green' ? 'all' : 'green')}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium transition-colors
              ${colorFilter === 'green' ? 'bg-green-100 text-green-700 ring-1 ring-green-300' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> {stats.green}
          </button>
          {colorFilter !== 'all' && (
            <button onClick={() => setColorFilter('all')} className="text-slate-400 hover:text-slate-600 p-0.5">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex-1" />

        {/* Search */}
        <div className="relative max-w-xs flex-1 hidden sm:block">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Buscar cliente, MBL, ruta..."
            className="w-full text-sm pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-300 outline-none"
          />
        </div>

        <button onClick={() => setShowNew(true)}
          className="flex items-center gap-1.5 text-sm font-medium bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
          <Plus size={15} /> Nuevo
        </button>

        <div className="flex items-center gap-2 ml-2">
          <span className="text-xs text-slate-400 hidden md:inline">{user?.email?.split('@')[0]}</span>
          <button onClick={signOut} className="text-slate-400 hover:text-slate-600 p-1" title="Cerrar sesión">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-100/80 sticky top-0 z-10">
            <tr className="text-left text-xs text-slate-500 font-medium uppercase tracking-wider">
              <th className="w-8 px-3 py-2.5" />
              <th className="px-3 py-2.5">Cliente</th>
              <th className="px-3 py-2.5 hidden lg:table-cell">MBL / HBL</th>
              <th className="px-3 py-2.5 hidden md:table-cell">Ruta</th>
              <th className="px-3 py-2.5 w-12 text-center">Tipo</th>
              <th className="px-3 py-2.5 hidden sm:table-cell">Estado</th>
              <th className="px-3 py-2.5">ETA</th>
              <th className="px-3 py-2.5">Alerta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(s => {
              const { color, summary } = s._status
              return (
                <tr key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`cursor-pointer transition-colors ${COLOR_ROW[color]} ${selectedId === s.id ? 'ring-1 ring-inset ring-blue-300 bg-blue-50/50' : ''}`}>
                  {/* Color dot */}
                  <td className="px-3 py-2.5">
                    <div className={`w-2.5 h-2.5 rounded-full ${COLOR_DOT[color]}`} />
                  </td>
                  {/* Client */}
                  <td className="px-3 py-2.5">
                    <span className="font-medium text-slate-900">{s.client_name}</span>
                  </td>
                  {/* MBL/HBL */}
                  <td className="px-3 py-2.5 hidden lg:table-cell">
                    <div className="font-mono text-xs text-slate-500">
                      {s.mbl && <div>{s.mbl}</div>}
                      {s.hbl && <div className="text-slate-400">{s.hbl}</div>}
                      {!s.mbl && !s.hbl && <span className="text-slate-300">—</span>}
                    </div>
                  </td>
                  {/* Route */}
                  <td className="px-3 py-2.5 hidden md:table-cell text-slate-600">
                    {s.origin} → {s.destination}
                  </td>
                  {/* Transport icon */}
                  <td className="px-3 py-2.5 text-center">
                    {s.transport_mode === 'air'
                      ? <Plane size={15} className="text-sky-500 inline" />
                      : <Ship size={15} className="text-blue-500 inline" />}
                  </td>
                  {/* Status */}
                  <td className="px-3 py-2.5 hidden sm:table-cell">
                    <span className="text-xs text-slate-500">{STATUS_LABELS[s.status]}</span>
                  </td>
                  {/* ETA */}
                  <td className="px-3 py-2.5">
                    <span className={`text-xs ${
                      s.estimated_date && new Date(s.estimated_date + 'T00:00:00') < new Date() && s.status !== 'delivered'
                        ? 'text-red-600 font-medium' : 'text-slate-500'
                    }`}>
                      {s.estimated_date ? formatDate(s.estimated_date) : '—'}
                    </span>
                  </td>
                  {/* Alert */}
                  <td className="px-3 py-2.5 max-w-[220px]">
                    <span className={`text-xs ${
                      color === 'red' ? 'text-red-600 font-medium'
                        : color === 'yellow' ? 'text-amber-600' : 'text-green-600'
                    }`}>
                      {summary}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Ship size={32} className="text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500">
              {search || colorFilter !== 'all' ? 'Sin resultados para este filtro' : 'Sin embarques — crea el primero'}
            </p>
          </div>
        )}
      </div>

      {/* Side Panel */}
      {selectedShipment && (
        <SidePanel
          shipment={selectedShipment}
          onClose={() => setSelectedId(null)}
          onStatusChange={handleStatusChange}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onDocsChange={handleDocsChange}
        />
      )}

      {/* New Shipment Modal */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="Nuevo Embarque">
        <div className="space-y-3">
          <input value={newForm.client_name} onChange={e => setNewForm(f => ({ ...f, client_name: e.target.value }))}
            placeholder="Nombre del cliente *" className="w-full text-sm px-3 py-2 border rounded-lg" autoFocus />

          <div className="grid grid-cols-2 gap-2">
            <input value={newForm.origin} onChange={e => setNewForm(f => ({ ...f, origin: e.target.value }))}
              placeholder="Origen *" className="text-sm px-3 py-2 border rounded-lg" />
            <input value={newForm.destination} onChange={e => setNewForm(f => ({ ...f, destination: e.target.value }))}
              placeholder="Destino *" className="text-sm px-3 py-2 border rounded-lg" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select value={newForm.type} onChange={e => setNewForm(f => ({ ...f, type: e.target.value }))}
              className="text-sm px-3 py-2 border rounded-lg">
              <option value="import">Importación</option>
              <option value="export">Exportación</option>
            </select>
            <select value={newForm.transport_mode} onChange={e => setNewForm(f => ({ ...f, transport_mode: e.target.value }))}
              className="text-sm px-3 py-2 border rounded-lg">
              <option value="sea">🚢 Marítimo</option>
              <option value="air">✈️ Aéreo</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input value={newForm.mbl} onChange={e => setNewForm(f => ({ ...f, mbl: e.target.value }))}
              placeholder="MBL" className="text-sm px-3 py-2 border rounded-lg" />
            <input value={newForm.hbl} onChange={e => setNewForm(f => ({ ...f, hbl: e.target.value }))}
              placeholder="HBL / AWB" className="text-sm px-3 py-2 border rounded-lg" />
          </div>

          <input type="date" value={newForm.estimated_date} onChange={e => setNewForm(f => ({ ...f, estimated_date: e.target.value }))}
            className="w-full text-sm px-3 py-2 border rounded-lg" />

          <button onClick={handleCreate} disabled={creating || !newForm.client_name || !newForm.origin || !newForm.destination || !newForm.estimated_date}
            className="w-full text-sm bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {creating ? 'Creando...' : 'Crear Embarque'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
