import { useEffect, useState } from 'react'
import { Bot } from 'lucide-react'
import { useDocuments } from '../../hooks/useDocuments'
import { useMilestones } from '../../hooks/useMilestones'
import { useFinancials } from '../../hooks/useFinancials'
import { generateSuggestions } from '../../services/alertEngine'

const TYPE_STYLES = {
  critical: 'bg-red-50 border-red-200 text-red-700',
  warning: 'bg-amber-50 border-amber-200 text-amber-700',
  info: 'bg-blue-50 border-blue-200 text-blue-700',
  success: 'bg-green-50 border-green-200 text-green-700',
}

export default function AIAssistant({ shipment }) {
  const { documents } = useDocuments(shipment.id)
  const { milestones } = useMilestones(shipment.id)
  const { financials } = useFinancials(shipment.id)
  const [suggestions, setSuggestions] = useState([])

  useEffect(() => {
    if (documents.length > 0 || shipment) {
      setSuggestions(generateSuggestions(shipment, documents, milestones, financials))
    }
  }, [shipment, documents, milestones, financials])

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Bot size={14} className="text-indigo-500" />
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Asistente</h3>
      </div>
      <div className="space-y-1.5">
        {suggestions.map((s, i) => (
          <div key={i} className={`text-xs px-3 py-2 rounded-lg border ${TYPE_STYLES[s.type] || TYPE_STYLES.info}`}>
            {s.text}
          </div>
        ))}
        {suggestions.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-2">Analizando...</p>
        )}
      </div>
    </div>
  )
}
