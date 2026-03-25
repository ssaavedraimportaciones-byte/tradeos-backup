import { useState, useRef } from 'react'
import { Plus, Trash2, Upload, FileText, Download, Pencil, Check, X } from 'lucide-react'
import { useDocuments } from '../../hooks/useDocuments'

const STATUS_STYLES = {
  yes: 'bg-green-100 text-green-700 border-green-300',
  no: 'bg-red-100 text-red-700 border-red-300',
  pending: 'bg-yellow-100 text-yellow-700 border-yellow-300',
}
const STATUS_LABELS = { yes: 'SÍ', no: 'NO', pending: 'PEND.' }
const NEXT_STATUS = { no: 'pending', pending: 'yes', yes: 'no' }

export default function DocumentsSection({ shipmentId, onDocsChange }) {
  const { documents, loading, addDocument, updateDocument, deleteDocument, uploadFile, getSignedUrl } = useDocuments(shipmentId)
  const [addingName, setAddingName] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const fileRefs = useRef({})

  // Filter out customs docs (shown in CustomsSection)
  const regularDocs = documents.filter(d => d.doc_type !== 'customs')

  const handleStatusToggle = async (doc) => {
    const next = NEXT_STATUS[doc.status]
    await updateDocument(doc.id, { status: next })
    onDocsChange?.()
  }

  const handleAdd = async () => {
    if (!addingName.trim()) return
    await addDocument(addingName.trim())
    setAddingName('')
    setShowAdd(false)
    onDocsChange?.()
  }

  const handleRename = async (id) => {
    if (!editName.trim()) return
    await updateDocument(id, { name: editName.trim() })
    setEditingId(null)
  }

  const handleDelete = async (id) => {
    await deleteDocument(id)
    onDocsChange?.()
  }

  const handleUpload = async (doc, file) => {
    await uploadFile(doc.id, file)
    onDocsChange?.()
  }

  const handleDownload = async (doc) => {
    if (!doc.file_url) return
    const { url } = await getSignedUrl(doc.file_url)
    if (url) window.open(url, '_blank')
  }

  if (loading) return <div className="animate-pulse h-20 bg-slate-100 rounded-lg" />

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Documentos</h3>
        <button onClick={() => setShowAdd(true)} className="text-blue-600 hover:text-blue-700 p-1">
          <Plus size={16} />
        </button>
      </div>

      <div className="space-y-1.5">
        {regularDocs.map(doc => (
          <div key={doc.id} className="flex items-center gap-2 group">
            {/* Status toggle */}
            <button
              onClick={() => handleStatusToggle(doc)}
              className={`px-2 py-0.5 text-[10px] font-bold rounded border cursor-pointer select-none min-w-[42px] text-center ${STATUS_STYLES[doc.status]}`}
            >
              {STATUS_LABELS[doc.status]}
            </button>

            {/* Name */}
            {editingId === doc.id ? (
              <div className="flex items-center gap-1 flex-1">
                <input
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleRename(doc.id)}
                  className="flex-1 text-sm px-2 py-1 border rounded"
                  autoFocus
                />
                <button onClick={() => handleRename(doc.id)} className="text-green-600 p-0.5"><Check size={14} /></button>
                <button onClick={() => setEditingId(null)} className="text-slate-400 p-0.5"><X size={14} /></button>
              </div>
            ) : (
              <span
                className="flex-1 text-sm text-slate-700 truncate cursor-pointer hover:text-slate-900"
                onClick={() => { setEditingId(doc.id); setEditName(doc.name) }}
              >
                {doc.name}
              </span>
            )}

            {/* Upload / Download */}
            {doc.status === 'yes' && !doc.file_url && (
              <>
                <input
                  ref={el => fileRefs.current[doc.id] = el}
                  type="file"
                  accept=".pdf,.jpg,.png,.doc,.docx"
                  className="hidden"
                  onChange={e => e.target.files[0] && handleUpload(doc, e.target.files[0])}
                />
                <button
                  onClick={() => fileRefs.current[doc.id]?.click()}
                  className="text-blue-500 hover:text-blue-700 p-0.5 opacity-0 group-hover:opacity-100"
                  title="Subir archivo"
                >
                  <Upload size={14} />
                </button>
              </>
            )}
            {doc.file_url && (
              <button
                onClick={() => handleDownload(doc)}
                className="text-green-600 hover:text-green-700 p-0.5"
                title="Descargar"
              >
                <Download size={14} />
              </button>
            )}

            {/* Delete */}
            <button
              onClick={() => handleDelete(doc.id)}
              className="text-slate-300 hover:text-red-500 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* Add new */}
      {showAdd && (
        <div className="flex items-center gap-2 mt-2">
          <input
            value={addingName}
            onChange={e => setAddingName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="Nombre del documento..."
            className="flex-1 text-sm px-2 py-1.5 border rounded-lg"
            autoFocus
          />
          <button onClick={handleAdd} className="text-sm text-blue-600 font-medium px-2 py-1">Agregar</button>
          <button onClick={() => { setShowAdd(false); setAddingName('') }} className="text-slate-400 p-1"><X size={14} /></button>
        </div>
      )}
    </div>
  )
}
