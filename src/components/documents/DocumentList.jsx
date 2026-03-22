import { FileText, Trash2, Download, ExternalLink } from 'lucide-react'
import { DOC_TYPE_LABELS, DOC_TYPE_COLORS, formatDate } from '../../lib/utils'
import Badge from '../ui/Badge'
import Spinner from '../ui/Spinner'
import { cn } from '../../lib/utils'

export default function DocumentList({ documents, loading, onDelete, onDownload }) {
  if (loading) return (
    <div className="flex justify-center py-8"><Spinner /></div>
  )

  if (documents.length === 0) return (
    <div className="flex flex-col items-center py-10 text-center">
      <FileText size={32} className="text-slate-300 mb-2" />
      <p className="text-sm text-slate-500">Sin documentos aún</p>
    </div>
  )

  return (
    <div className="space-y-2">
      {documents.map(doc => (
        <div
          key={doc.id}
          className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors"
        >
          <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileText size={18} className="text-slate-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{doc.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge className={cn('text-xs', DOC_TYPE_COLORS[doc.type])}>
                {DOC_TYPE_LABELS[doc.type] || doc.type}
              </Badge>
              <span className="text-xs text-slate-400">{formatDate(doc.created_at)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {onDownload && (
              <button
                onClick={() => onDownload(doc)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                title="Descargar"
              >
                <Download size={16} />
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(doc)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                title="Eliminar"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
