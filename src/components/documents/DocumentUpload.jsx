import { useState, useRef } from 'react'
import { UploadCloud } from 'lucide-react'
import Button from '../ui/Button'
import Select from '../ui/Select'
import { cn } from '../../lib/utils'

const DOC_TYPE_OPTIONS = [
  { value: 'bl', label: 'B/L (Bill of Lading)' },
  { value: 'commercial_invoice', label: 'Factura Comercial' },
  { value: 'packing_list', label: 'Packing List' },
]

export default function DocumentUpload({ onUpload, uploading }) {
  const [docType, setDocType] = useState('bl')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  const handleFile = (file) => {
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.endsWith('.pdf')) {
      alert('Solo se permiten archivos PDF')
      return
    }
    onUpload(file, docType)
  }

  return (
    <div className="space-y-3">
      <Select
        label="Tipo de documento"
        value={docType}
        onChange={e => setDocType(e.target.value)}
        options={DOC_TYPE_OPTIONS}
      />

      <div
        className={cn(
          'border-2 border-dashed rounded-xl p-6 flex flex-col items-center gap-2 cursor-pointer transition-colors',
          dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
        )}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFile(e.dataTransfer.files[0])
        }}
      >
        <UploadCloud size={24} className="text-slate-400" />
        <div className="text-center">
          <p className="text-sm text-slate-600 font-medium">Arrastra tu PDF aquí</p>
          <p className="text-xs text-slate-400 mt-0.5">o haz clic para seleccionar</p>
        </div>
        {uploading && <p className="text-xs text-blue-600 font-medium">Subiendo...</p>}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={e => handleFile(e.target.files[0])}
      />
    </div>
  )
}
