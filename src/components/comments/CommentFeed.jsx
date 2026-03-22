import {
  MessageSquare, RefreshCw, FileText, AlertTriangle, Info
} from 'lucide-react'
import { formatDateRelative } from '../../lib/utils'
import { cn } from '../../lib/utils'
import Spinner from '../ui/Spinner'

const EVENT_CONFIG = {
  comment:         { icon: MessageSquare, color: 'text-slate-600', bg: 'bg-slate-100' },
  status_change:   { icon: RefreshCw,     color: 'text-blue-600',  bg: 'bg-blue-100'  },
  document_upload: { icon: FileText,      color: 'text-teal-600',  bg: 'bg-teal-100'  },
  alert:           { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-100' },
  system:          { icon: Info,          color: 'text-slate-400', bg: 'bg-slate-100' },
}

export default function CommentFeed({ comments, loading }) {
  if (loading) return <div className="flex justify-center py-8"><Spinner /></div>

  if (comments.length === 0) return (
    <div className="flex flex-col items-center py-10 text-center">
      <MessageSquare size={28} className="text-slate-300 mb-2" />
      <p className="text-sm text-slate-500">Sin actividad aún</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {comments.map((c, i) => {
        const cfg = EVENT_CONFIG[c.event_type] || EVENT_CONFIG.comment
        const Icon = cfg.icon
        const isLast = i === comments.length - 1

        return (
          <div key={c.id} className="flex gap-3">
            {/* Icono + línea */}
            <div className="flex flex-col items-center">
              <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', cfg.bg)}>
                <Icon size={15} className={cfg.color} />
              </div>
              {!isLast && <div className="w-px flex-1 bg-slate-100 mt-1" />}
            </div>

            {/* Contenido */}
            <div className={cn('pb-3', isLast ? '' : '')}>
              <p className="text-sm text-slate-700 leading-snug">{c.content}</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {c.author_name && (
                  <span className="text-slate-500 font-medium mr-1">
                    {c.author_name.split('@')[0]}
                  </span>
                )}
                {formatDateRelative(c.created_at)}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
