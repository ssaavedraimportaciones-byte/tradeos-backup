import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Package, LayoutGrid, Table, Download, Upload, X, FileSpreadsheet } from 'lucide-react'
import * as XLSX from 'xlsx'
import { useShipments } from '../hooks/useShipments'
import ShipmentCard from '../components/shipments/ShipmentCard'
import ShipmentForm from '../components/shipments/ShipmentForm'
import StatusBadge from '../components/shipments/StatusBadge'
import Modal from '../components/ui/Modal'
import Button from '../components/ui/Button'
import Spinner from '../components/ui/Spinner'
import {
  STATUS_LABELS, TYPE_LABELS, TRANSPORT_MODE_LABELS, TRANSPORT_MODE_ICONS,
  formatDate,
} from '../lib/utils'

/* ── Constantes de filtros ──────────────────────────────── */
const STATUS_FILTERS = [
  { value: 'all',        label: 'Todos' },
  { value: 'created',    label: 'Creados' },
  { value: 'in_transit', label: 'En tránsito' },
  { value: 'customs',    label: 'En aduana' },
  { value: 'delivered',  label: 'Entregados' },
]

/* ── Parseo de valores del Excel ────────────────────────── */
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

/* ── Normaliza fila del Excel a payload de shipment ─────── */
function normalizeRow(row) {
  const get = (keys) => {
    for (const k of Object.keys(row)) {
      const kl = k.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      for (const key of keys) {
        if (kl.includes(key)) return row[k]
      }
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
  }
}

/* ── Descarga plantilla Excel ───────────────────────────── */
function downloadTemplate() {
  const headers = ['Cliente','Origen','Destino','Operacion','Modalidad','ETA','Estado']
  const examples = [
    ['Importaciones del Sur','Shanghai, China','Santiago, Chile','Importacion','Maritimo','2025-08-15','En Tránsito'],
    ['Textiles Andinos','Miami, EE.UU.','Buenos Aires, Argentina','Importacion','Aereo','2025-08-10','En Aduana'],
    ['Agro Export SA','Rosario, Argentina','Rotterdam, Países Bajos','Exportacion','Maritimo','2025-08-20','Creado'],
  ]
  const ws = XLSX.utils.aoa_to_sheet([headers, ...examples])
  ws['!cols'] = headers.map(() => ({ wch: 24 }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Embarques')
  XLSX.writeFile(wb, 'plantilla-embarques.xlsx')
}

/* ── Exporta datos actuales a Excel ─────────────────────── */
function exportToExcel(shipments) {
  const headers = ['Cliente','Origen','Destino','Operación','Modalidad','Estado','ETA','Fecha Creación']
  const rows = shipments.map(s => [
    s.client_name, s.origin, s.destination,
    TYPE_LABELS[s.type]               || s.type,
    TRANSPORT_MODE_LABELS[s.transport_mode] || 'Marítimo',
    STATUS_LABELS[s.status]           || s.status,
    s.estimated_date                  || '',
    formatDate(s.created_at),
  ])
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  ws['!cols'] = headers.map(() => ({ wch: 24 }))
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Embarques')
  XLSX.writeFile(wb, `embarques-${new Date().toISOString().split('T')[0]}.xlsx`)
}

/* ═══════════════════════════════════════════════════════════
   Componente principal
══════════════════════════════════════════════════════════ */
export default function Shipments() {
  const navigate = useNavigate()
  const { shipments, loading, createShipment, bulkCreateShipments } = useShipments()

  const [showForm, setShowForm]         = useState(false)
  const [creating, setCreating]         = useState(false)
  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter]     = useState('all')
  const [modeFilter, setModeFilter]     = useState('all')
  const [view, setView]                 = useState('cards')

  const fileRef = useRef(null)
  const [importPreview, setImportPreview] = useState(null)
  const [importErrors, setImportErrors]   = useState([])
  const [importing, setImporting]         = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)

  /* Filtrado */
  const filtered = shipments.filter(s => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false
    if (typeFilter   !== 'all' && s.type   !== typeFilter)   return false
    if (modeFilter   !== 'all' && (s.transport_mode || 'sea') !== modeFilter) return false
    const q = search.toLowerCase()
    if (!q) return true
    return (
      s.client_name.toLowerCase().includes(q) ||
      s.origin.toLowerCase().includes(q) ||
      s.destination.toLowerCase().includes(q)
    )
  })

  const handleCreate = async (data) => {
    setCreating(true)
    const { error } = await createShipment(data)
    setCreating(false)
    if (!error) setShowForm(false)
    else alert('Error al crear: ' + error.message)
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
        const errors = rows
          .map((r, i) => (!r.origin || !r.destination) ? `Fila ${i + 2}: falta Origen o Destino` : null)
          .filter(Boolean)
        setImportErrors(errors)
        setImportPreview(rows)
        setShowImportModal(true)
      } catch {
        alert('No se pudo leer el archivo. Asegúrate de que sea .xlsx, .xls o .csv')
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
    if (errors.length > 0) alert(`✅ ${results.length} importados. ⚠️ ${errors.length} con error.`)
  }

  const closeImport = () => { setShowImportModal(false); setImportPreview(null); setImportErrors([]) }

  return (
    <div className="p-4 lg:p-6 max-w-6xl mx-auto space-y-4">

      {/* ── Encabezado ── */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-lg font-bold text-slate-900">
          Embarques
          <span className="ml-2 text-sm font-normal text-slate-400">({shipments.length})</span>
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Vista */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView('cards')}
              className={`px-2.5 py-1.5 ${view === 'cards' ? 'bg-slate-100' : 'hover:bg-slate-50'}`}
              title="Vista tarjetas"
            >
              <LayoutGrid size={15} className="text-slate-600" />
            </button>
            <button
              onClick={() => setView('table')}
              className={`px-2.5 py-1.5 ${view === 'table' ? 'bg-slate-100' : 'hover:bg-slate-50'}`}
              title="Vista tabla"
            >
              <Table size={15} className="text-slate-600" />
            </button>
          </div>

          <Button variant="secondary" size="sm" onClick={() => exportToExcel(filtered)}>
            <Download size={15} /> Exportar Excel
          </Button>

          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Importar Excel
          </Button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileChange} />

          <Button onClick={() => setShowForm(true)} size="sm">
            <Plus size={16} /> Nuevo
          </Button>
        </div>
      </div>

      {/* ── Filtros ── */}
      <div className="space-y-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar cliente, origen o destino..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 flex-wrap">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === f.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300'
              }`}
            >
              {f.label}
              <span className="ml-1 opacity-70">
                {f.value === 'all' ? shipments.length : shipments.filter(s => s.status === f.value).length}
              </span>
            </button>
          ))}

          <span className="text-slate-300 text-xs self-center px-1">|</span>

          {[['all','Imp+Exp'],['import','Importación'],['export','Exportación']].map(([v, lbl]) => (
            <button
              key={v}
              onClick={() => setTypeFilter(v)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                typeFilter === v
                  ? 'bg-slate-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-400'
              }`}
            >
              {lbl}
            </button>
          ))}

          <span className="text-slate-300 text-xs self-center px-1">|</span>

          {[['all','Todo'],['sea','🚢 Mar'],['air','✈️ Aéreo'],['land','🚛 Terrestre']].map(([v, lbl]) => (
            <button
              key={v}
              onClick={() => setModeFilter(v)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                modeFilter === v
                  ? 'bg-slate-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-400'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* ── Contenido ── */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Package size={36} className="text-slate-300 mb-3" />
          <p className="text-sm font-medium text-slate-700">
            {shipments.length === 0 ? 'Sin embarques' : 'Sin resultados'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {shipments.length === 0
              ? 'Crea un embarque o importa desde Excel'
              : 'Intenta con otro filtro o búsqueda'}
          </p>
        </div>
      ) : view === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(s => <ShipmentCard key={s.id} shipment={s} />)}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Cliente','Ruta','Operación','Modalidad','ETA','Estado'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(s => (
                  <tr
                    key={s.id}
                    onClick={() => navigate(`/shipments/${s.id}`)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">{s.client_name}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                      {s.origin} → {s.destination}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {TYPE_LABELS[s.type] || s.type}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {TRANSPORT_MODE_ICONS[s.transport_mode] || '🚢'} {TRANSPORT_MODE_LABELS[s.transport_mode] || 'Marítimo'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                      {s.estimated_date ? formatDate(s.estimated_date) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal crear ── */}
      <Modal open={showForm} onClose={() => setShowForm(false)} title="Nuevo Embarque">
        <ShipmentForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          loading={creating}
        />
      </Modal>

      {/* ── Modal importar Excel ── */}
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

            <div className="border border-slate-200 rounded-lg overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    {['Cliente','Origen','Destino','Op.','Modo','ETA'].map(h => (
                      <th key={h} className="text-left px-3 py-2 text-slate-500 font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importPreview.map((r, i) => (
                    <tr key={i} className={!r.origin || !r.destination ? 'bg-red-50' : ''}>
                      <td className="px-3 py-2 font-medium text-slate-800">{r.client_name || '—'}</td>
                      <td className="px-3 py-2 text-slate-500">{r.origin || <span className="text-red-500">falta</span>}</td>
                      <td className="px-3 py-2 text-slate-500">{r.destination || <span className="text-red-500">falta</span>}</td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{TYPE_LABELS[r.type]}</td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{TRANSPORT_MODE_ICONS[r.transport_mode]} {TRANSPORT_MODE_LABELS[r.transport_mode]}</td>
                      <td className="px-3 py-2 text-slate-500">{r.estimated_date || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-slate-400">
              Las columnas se reconocen automáticamente: Cliente, Origen, Destino, ETA, Modalidad (Marítimo / Aéreo / Terrestre), Estado, Operacion.
            </p>

            <div className="flex gap-2">
              <Button
                onClick={handleBulkImport}
                loading={importing}
                className="flex-1"
                disabled={importPreview.filter(r => r.client_name && r.origin && r.destination).length === 0}
              >
                Importar {importPreview.filter(r => r.client_name && r.origin && r.destination).length} embarques
              </Button>
              <Button variant="secondary" onClick={closeImport}>
                <X size={15} /> Cancelar
              </Button>
            </div>

            <button
              onClick={downloadTemplate}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              <Download size={12} /> Descargar plantilla de ejemplo
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
