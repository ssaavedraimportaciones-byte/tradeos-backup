import Badge from '../ui/Badge'
import { STATUS_LABELS, STATUS_COLORS } from '../../lib/utils'

export default function StatusBadge({ status }) {
  return (
    <Badge className={STATUS_COLORS[status] || 'bg-slate-100 text-slate-600 border-slate-200'}>
      {STATUS_LABELS[status] || status}
    </Badge>
  )
}
