import { useState } from 'react'
import { Plus, Building2, Mail, Pencil, Trash2, Search } from 'lucide-react'
import { useClients } from '../hooks/useClients'
import Modal from '../components/ui/Modal'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Spinner from '../components/ui/Spinner'
import { formatDate } from '../lib/utils'

export default function Clients() {
  const { clients, loading, createClient, updateClient, deleteClient } = useClients()

  const [search, setSearch]               = useState('')
  const [showForm, setShowForm]           = useState(false)
  const [editTarget, setEditTarget]       = useState(null)
  const [deleteTarget, setDeleteTarget]   = useState(null)
  const [form, setForm]                   = useState({ name: '', email: '' })
  const [errors, setErrors]               = useState({})
  const [saving, setSaving]               = useState(false)
  const [deleting, setDeleting]           = useState(false)

  const filtered = clients.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  )

  const openCreate = () => {
    setForm({ name: '', email: '' })
    setEditTarget(null)
    setErrors({})
    setShowForm(true)
  }

  const openEdit = (client) => {
    setForm({ name: client.name, email: client.email || '' })
    setEditTarget(client)
    setErrors({})
    setShowForm(true)
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'El nombre es requerido'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    const payload = { name: form.name.trim(), email: form.email.trim() || null }
    const { error } = editTarget
      ? await updateClient(editTarget.id, payload)
      : await createClient(payload)
    setSaving(false)
    if (error) alert('Error: ' + error.message)
    else setShowForm(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const { error } = await deleteClient(deleteTarget.id)
    setDeleting(false)
    if (error) alert('Error al eliminar: ' + error.message)
    else setDeleteTarget(null)
  }

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-5">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-slate-900">
          Clientes
          <span className="ml-2 text-sm font-normal text-slate-400">({clients.length})</span>
        </h1>
        <Button size="sm" onClick={openCreate}>
          <Plus size={16} /> Nuevo cliente
        </Button>
      </div>

      {/* Búsqueda */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por nombre o email..."
          className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        />
      </div>

      {/* Lista */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" /></div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Building2 size={36} className="text-slate-300 mb-3" />
          <p className="text-sm font-medium text-slate-700">
            {clients.length === 0 ? 'Sin clientes registrados' : 'Sin resultados'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {clients.length === 0
              ? 'Agrega tu primer cliente con el botón de arriba'
              : 'Intenta con otro nombre'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Empresa','Email','Desde','Acciones'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <Building2 size={14} className="text-blue-600" />
                      </div>
                      <span className="font-medium text-slate-900">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {c.email ? (
                      <div className="flex items-center gap-1.5">
                        <Mail size={13} className="text-slate-400" />
                        <a href={`mailto:${c.email}`} className="hover:text-blue-600 transition-colors">
                          {c.email}
                        </a>
                      </div>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">
                    {formatDate(c.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(c)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal crear/editar */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editTarget ? 'Editar cliente' : 'Nuevo cliente'}
      >
        <div className="space-y-4">
          <Input
            label="Nombre de la empresa"
            placeholder="Ej: Importaciones del Sur S.A."
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            error={errors.name}
          />
          <Input
            label="Email (opcional)"
            type="email"
            placeholder="contacto@empresa.com"
            value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
          />
          <div className="flex gap-2 pt-1">
            <Button onClick={handleSave} loading={saving} className="flex-1">
              {editTarget ? 'Guardar cambios' : 'Crear cliente'}
            </Button>
            <Button variant="secondary" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal confirmar eliminación */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar cliente"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            ¿Estás seguro de que deseas eliminar a{' '}
            <strong className="text-slate-900">{deleteTarget?.name}</strong>?
            Esta acción no se puede deshacer.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={handleDelete}
              loading={deleting}
              className="flex-1 bg-red-600 hover:bg-red-700"
            >
              Sí, eliminar
            </Button>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} className="flex-1">
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
