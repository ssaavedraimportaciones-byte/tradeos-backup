import { useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Plus, Ship, Plane, LogOut, X,
  Download, Upload, FileSpreadsheet, LayoutDashboard,
} from 'lucide-react'
import * as XLSX from 'xlsx'
import { useShipments } from '../hooks/useShipments'
import { useAllDocuments } from '../hooks/useDocuments'
import { useAuth } from '../context/AuthContext'
import { computeShipmentStatus } from '../services/alertEngine'
import { formatDate, STATUS_LABELS, TYPE_LABELS, TRANSPORT_MODE_LABELS, TRANSPORT_MODE_ICONS } from '../lib/utils'
import SidePanel from '../components/tower/SidePanel'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'

/* ── Parseo de valores del Excel ─────────────────────── */
const parseType = (v = '') => {
  const s = String(v).toLowerCase().trim()
  if (s.includes('export')) return 'export'
  return 'import'
}
const parseMode = (v = '') => {
  const s = String(v).toLowerCase().trim()
  if (s.includes('aer') || s.includes('air')) return 'air'
  if (s.includes('terr') || s.includes('land') || s.includes('road')) return 'land'
  return 'sea'
}
const parseStatus = (v = '') => {
  const s = String(v).toLowerCase().trim()
  if (s.includes('tr\u00e1nsito') || s.includes('transit')) return 'in_transit'
  if (s.includes('aduana') || s.includes('custom')) return 'customs'
  if (s.includes('entregado') || s.includes('delivered')) return 'delivered'
  return 'created'
}
const parseDate = (v) => {
  if (!v) return ''
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v)
    return `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`
  }
  const s = String(v).trim()
  if (!s) return ''
  const dm = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/)
  if (dm) return `${dm[3]}-${dm[2].padStart(2,'0')}-${dm[1].padStart(2,'0')}`
  const ym = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/)
  if (ym) return `${ym[1]}-${ym[2].padStart(2,'0')}-${ym[3].padStart(2,'0')}`
  return ''
}
function normalizeRow(row) {
  const get = (keys) => {
    for (const k of Object.keys(row)) {
      const kl = k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      for (const key of keys) { if (kl.includes(key)) return row[k] }
    }
    return ''
  }
  return {
    client_name:    String(get(['cliente','client','empresa','company','razon']) || '').trim(),
    origin:         String(get(['origen','origin','procedencia','from']) || '').trim(),
    destination:    String(get(['destino','destination','to','para']) || '').trim(),
    type:           parseType(get(['operacion','operation','tipo'])),
    transport_mode: parseMode(get(['modalidad','modal','modo','via','mode'])),
    estimated_date: parseDate(get(['eta','fecha estimada','estimated','llegada','arrival','fecha'])),
    status:         parseStatus(get(['estado','status'])),
    mbl:            String(get(['mbl','master']) || '').trim(),
    hbl:            String(get(['hbl','house','awb']) || '').trim(),
  }
}
function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['Cliente','Origen','Destino','Operacion','Modalidad','ETA','Estado','MBL','HBL'],
    ['Importaciones del Sur','Shanghai','Santiago','Importacion','Maritimo','2025-08-15','En Tránsito','MAEU123456','HBL001'],
  ])
  ws['!cols'] = Array(9).fill({ wch: 22 })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Embarques')
  XLSX.writeFile(wb, 'plantilla-embarques.xlsx')
}
function exportToExcel(shipments) {
  const headers = ['Cliente','Origen','Destino','Operación','Modalidad','Estado','ETA','MBL','HBL']
  const rows = shipments.map(s => [
    s.client_name, s.origin, s.destination,
    TYPE_LABELS[s.type] || s.type,
    TRANSPORT_MODE_LABELS[s.transport_mode] || 'Marítimo',
    STATUS_LABELS[s.status] || s.status,
    s.estimated_date || '', s.mbl || '', s.hbl || '',
  ])
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = Array(9).fill({ wch: 22 })
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Embarques')
  XLSX.writeFile(wb, `embarques-${new Date().toISOString().split('T')[0]}.xlsx`)
}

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
  const { shipments, loading, createShipment, bulkCreateShipments, updateShipment, updateStatus, deleteShipment, refetch } = useShipments()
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
  const [colorPickerId, setColorPickerId] = useState(null)

  // Excel import
  const fileRef = useRef(null)
  const [importPreview, setImportPreview] = useState(null)
  const [importErrors, setImportErrors] = useState([])
  const [importing, setImporting] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)

  // Compute statuses — manual_color overrides auto
  const shipmentsWithStatus = useMemo(() => {
    return shipments.map(s => {
      const auto = computeShipmentStatus(s, docsByShipment[s.id] || [])
      return {
        ...s,
        _status: s.manual_color
          ? { ...auto, color: s.manual_color, manual: true }
          : auto,
      }
    })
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

  const handleColorOverride = async (id, color) => {
    setColorPickerId(null)
    await updateShipment(id, { manual_color: color })
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const wb = XLSX.read(ev.target.result, { type: 'binary', cellDates: false })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const raw = XLSX.utils.sheet_to_json(ws, { defval: '' })
        const rows = raw.map(normalizeRow).filter(r => r.client_name)
        const errs = rows
          .map((r, i) => (!r.origin || !r.destination) ? `Fila ${i + 2}: falta Origen o Destino` : null)
          .filter(Boolean)
        setImportErrors(errs)
        setImportPreview(rows)
        setShowImportModal(true)
      } catch {
        alert('No se pudo leer el archivo. Usa .xlsx, .xls o .csv')
      }
    }
    reader.readAsBinaryString(file)
    e.target.value = ''
  }

  const handleBulkImport = async () => {
    if (!importPreview?.length) return
    setImporting(true)
    const valid = importPreview.filter(r => r.client_name && r.origin && r.destination)
    const { results, errors } = await bulkCreateShipments(valid)
    setImporting(false)
    setShowImportModal(false)
    setImportPreview(null)
    refetchDocs()
    if (errors.length > 0) alert(`✅ ${results.length} importados. ⚠️ ${errors.length} con error.`)
  }

  const closeImport = () => { setShowImportModal(false); setImportPreview(null); setImportErrors([]) }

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
          <Link to="/dashboard" className="ml-1 text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100" title="Volver al app">
            <LayoutDashboard size={14} />
          </Link>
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

        <button onClick={() => exportToExcel(filtered)}
          className="flex items-center gap-1.5 text-sm font-medium border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors hidden sm:flex">
          <Download size={15} /> Excel
        </button>
        <button onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1.5 text-sm font-medium border border-slate-200 bg-white text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors hidden sm:flex">
          <Upload size={15} /> Importar
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />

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
                  {/* Color dot — click to override */}
                  <td className="px-3 py-2.5">
                    <div className="relative">
                      <button
                        onClick={e => { e.stopPropagation(); setColorPickerId(p => p === s.id ? null : s.id) }}
                        title={s.manual_color ? 'Color manual (click para cambiar)' : 'Click para fijar color'}
                        className={`w-3 h-3 rounded-full ${COLOR_DOT[color]} hover:scale-125 transition-transform ${s.manual_color ? 'ring-2 ring-offset-1 ring-slate-500' : ''}`}
                      />
                      {colorPickerId === s.id && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setColorPickerId(null)} />
                          <div className="absolute left-0 top-full mt-1.5 z-30 bg-white border border-slate-200 rounded-xl shadow-lg p-2 flex items-center gap-1.5">
                            {[
                              { c: 'red',    cls: 'bg-red-500',   title: 'Rojo' },
                              { c: 'yellow', cls: 'bg-amber-400', title: 'Amarillo' },
                              { c: 'green',  cls: 'bg-green-500', title: 'Verde' },
                            ].map(({ c, cls, title }) => (
                              <button key={c} title={title}
                                onClick={e => { e.stopPropagation(); handleColorOverride(s.id, c) }}
                                className={`w-5 h-5 rounded-full ${cls} transition-transform hover:scale-110 ${color === c && s.manual_color === c ? 'ring-2 ring-offset-1 ring-slate-700' : ''}`}
                              />
                            ))}
                            <div className="w-px h-4 bg-slate-200 mx-0.5" />
                            <button title="Automático"
                              onClick={e => { e.stopPropagation(); handleColorOverride(s.id, null) }}
                              className={`w-5 h-5 rounded-full border-2 text-[9px] font-bold flex items-center justify-center transition-transform hover:scale-110 ${!s.manual_color ? 'border-slate-500 text-slate-600 bg-slate-100' : 'border-slate-300 text-slate-400'}`}>
                              A
                            </button>
                          </div>
                        </>
                      )}
                    </div>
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

      {/* Import Excel Modal */}
      <Modal open={showImportModal} onClose={closeImport} title="Importar desde Excel">
        {importPreview && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <FileSpreadsheet size={18} className="text-green-600" />
              <span className="font-medium text-slate-700">
                {importPreview.length} embarque{importPreview.length !== 1 ? 's' : ''} detectado{importPreview.length !== 1 ? 's' : ''}
              </span>
            </div>

            {importErrors.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
                {importErrors.map((e, i) => (
                  <p key={i} className="text-xs text-amber-700">{e}</p>
                ))}
              </div>
            )}

            <div className="border border-slate-200 rounded-lg overflow-hidden max-h-56 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    {['Cliente','Origen','Destino','Modo','ETA','MBL'].map(h => (
                      <th key={h} className="text-left px-3 py-2 text-slate-500 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importPreview.map((r, i) => (
                    <tr key={i} className={!r.origin || !r.destination ? 'bg-red-50' : ''}>
                      <td className="px-3 py-1.5 font-medium text-slate-800">{r.client_name || '—'}</td>
                      <td className="px-3 py-1.5 text-slate-500">{r.origin || <span className="text-red-500">falta</span>}</td>
                      <td className="px-3 py-1.5 text-slate-500">{r.destination || <span className="text-red-500">falta</span>}</td>
                      <td className="px-3 py-1.5 text-slate-500">
                        {r.transport_mode === 'air' ? '✈️' : '🚢'} {TRANSPORT_MODE_LABELS[r.transport_mode]}
                      </td>
                      <td className="px-3 py-1.5 text-slate-500">{r.estimated_date || '—'}</td>
                      <td className="px-3 py-1.5 text-slate-400 font-mono">{r.mbl || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-slate-400">
              Columnas reconocidas: Cliente, Origen, Destino, ETA, Modalidad, Estado, MBL, HBL.
            </p>

            <div className="flex gap-2">
              <button
                onClick={handleBulkImport}
                disabled={importing || importPreview.filter(r => r.client_name && r.origin && r.destination).length === 0}
                className="flex-1 text-sm bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {importing ? 'Importando...' : `Importar ${importPreview.filter(r => r.client_name && r.origin && r.destination).length} embarques`}
              </button>
              <button onClick={closeImport}
                className="text-sm border border-slate-200 text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors">
                Cancelar
              </button>
            </div>

            <button onClick={downloadTemplate}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1">
              <Download size={12} /> Descargar plantilla de ejemplo
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
