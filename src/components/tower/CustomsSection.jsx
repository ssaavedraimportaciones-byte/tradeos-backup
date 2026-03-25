import { useRef } from 'react'
import { Upload, Download } from 'lucide-react'
import { useDocuments } from '../../hooks/useDocuments'

const STATUS_STYLES = {
  yes: 'bg-green-100 text-green-700 border-green-300',
  no: 'bg-red-100 text-red-700 border-red-300',
  pending: 'bg-yellow-100 text-yellow-700 border-yellow-300',
}
const STATUS_LABELS = { yes: 'SÍ', no: 'NO', pending: 'PEND.' }
const NEXT_STATUS = { no: 'pending', pending: 'yes', yes: 'no' }

export default function CustomsSection({ shipmentId, transportMode, onDocsChange }) {
  const { documents, updateDocument, uploadFile, getSignedUrl } = useDocuments(shipmentId)
  const fileRef = useRef(null)
  const customsDoc = documents.find(d => d.doc_type === 'customs')
  const label = transportMode === 'air' ? 'ISIDORA' : 'SIDEMAR'

  if (!customsDoc) return null

  const handleToggle = async () => {
    await updateDocument(customsDoc.id, { status: NEXT_STATUS[customsDoc.status] })
    onDocsChange?.()
  }

  const handleUpload = async (file) => {
    await uploadFile(customsDoc.id, file)
    onDocsChange?.()
  }

  const handleDownload = async () => {
    if (!customsDoc.file_url) return
    const { url } = await getSignedUrl(customsDoc.file_url)
    if (url) window.open(url, '_blank')
  }

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Aduana</h3>
      <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
        <button
          onClick={handleToggle}
          className={`px-2.5 py-1 text-[11px] font-bold rounded border cursor-pointer ${STATUS_STYLES[customsDoc.status]}`}
        >
          {STATUS_LABELS[customsDoc.status]}
        </button>
        <span className="text-sm font-medium text-slate-700 flex-1">{label}</span>
        {customsDoc.status === 'yes' && !customsDoc.file_url && (
          <>
            <input ref={fileRef} type="file" accept=".pdf" className="hidden"
              onChange={e => e.target.files[0] && handleUpload(e.target.files[0])} />
            <button onClick={() => fileRef.current?.click()} className="text-blue-500 hover:text-blue-700">
              <Upload size={15} />
            </button>
          </>
        )}
        {customsDoc.file_url && (
          <button onClick={handleDownload} className="text-green-600 hover:text-green-700">
            <Download size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
