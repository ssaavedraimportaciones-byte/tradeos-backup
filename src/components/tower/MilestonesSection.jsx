import { useState } from 'react'
import { Plus, Trash2, Check, Circle, X } from 'lucide-react'
import { useMilestones } from '../../hooks/useMilestones'

export default function MilestonesSection({ shipmentId }) {
  const { milestones, loading, addMilestone, updateMilestone, deleteMilestone } = useMilestones(shipmentId)
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editValues, setEditValues] = useState({})

  const handleAdd = async () => {
    if (!newName.trim()) return
    await addMilestone(newName.trim())
    setNewName('')
    setShowAdd(false)
  }

  const handleToggle = async (m) => {
    await updateMilestone(m.id, { status: m.status === 'done' ? 'pending' : 'done' })
  }

  const startEdit = (m) => {
    setEditingId(m.id)
    setEditValues({ name: m.name, due_date: m.due_date || '', notes: m.notes || '' })
  }

  const saveEdit = async () => {
    await updateMilestone(editingId, editValues)
    setEditingId(null)
  }

  if (loading) return <div className="animate-pulse h-16 bg-slate-100 rounded-lg" />

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Hitos</h3>
        <button onClick={() => setShowAdd(true)} className="text-blue-600 hover:text-blue-700 p-1">
          <Plus size={16} />
        </button>
      </div>

      <div className="space-y-1.5">
        {milestones.map(m => (
          <div key={m.id} className="group">
            {editingId === m.id ? (
              <div className="p-2 bg-slate-50 rounded-lg border space-y-2">
                <input value={editValues.name} onChange={e => setEditValues(v => ({ ...v, name: e.target.value }))}
                  className="w-full text-sm px-2 py-1 border rounded" placeholder="Nombre" />
                <div className="flex gap-2">
                  <input type="date" value={editValues.due_date} onChange={e => setEditValues(v => ({ ...v, due_date: e.target.value }))}
                    className="flex-1 text-sm px-2 py-1 border rounded" />
                  <input value={editValues.notes} onChange={e => setEditValues(v => ({ ...v, notes: e.target.value }))}
                    className="flex-1 text-sm px-2 py-1 border rounded" placeholder="Notas" />
                </div>
                <div className="flex gap-1">
                  <button onClick={saveEdit} className="text-xs text-blue-600 font-medium px-2 py-1">Guardar</button>
                  <button onClick={() => setEditingId(null)} className="text-xs text-slate-400 px-2 py-1">Cancelar</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button onClick={() => handleToggle(m)}
                  className={`flex-shrink-0 ${m.status === 'done' ? 'text-green-500' : 'text-slate-300 hover:text-slate-400'}`}>
                  {m.status === 'done' ? <Check size={16} /> : <Circle size={16} />}
                </button>
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => startEdit(m)}>
                  <span className={`text-sm ${m.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                    {m.name}
                  </span>
                  {m.due_date && (
                    <span className={`text-[11px] ml-2 ${new Date(m.due_date) < new Date() && m.status === 'pending' ? 'text-red-500 font-medium' : 'text-slate-400'}`}>
                      {new Date(m.due_date + 'T00:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
                    </span>
                  )}
                  {m.notes && <span className="text-[11px] text-slate-400 ml-1">· {m.notes}</span>}
                </div>
                <button onClick={() => deleteMilestone(m.id)}
                  className="text-slate-300 hover:text-red-500 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="flex items-center gap-2 mt-2">
          <input value={newName} onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="Nuevo hito..." className="flex-1 text-sm px-2 py-1.5 border rounded-lg" autoFocus />
          <button onClick={handleAdd} className="text-sm text-blue-600 font-medium px-2 py-1">Agregar</button>
          <button onClick={() => { setShowAdd(false); setNewName('') }} className="text-slate-400 p-1"><X size={14} /></button>
        </div>
      )}

      {milestones.length === 0 && !showAdd && (
        <p className="text-xs text-slate-400 text-center py-2">Sin hitos</p>
      )}
    </div>
  )
}
