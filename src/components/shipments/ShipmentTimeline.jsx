import { Check, Circle, Clock, Package, Ship, Anchor, Truck } from 'lucide-react'
import { cn, STATUS_LABELS, STATUS_ORDER } from '../../lib/utils'

const STEP_ICONS = {
  created:    Package,
  in_transit: Ship,
  customs:    Anchor,
  delivered:  Truck,
}

const STEP_COLORS = {
  done:    'bg-blue-600 text-white border-blue-600',
  current: 'bg-blue-600 text-white border-blue-600 ring-4 ring-blue-100',
  pending: 'bg-white text-slate-400 border-slate-200',
}

export default function ShipmentTimeline({ status }) {
  const currentIndex = STATUS_ORDER.indexOf(status)

  return (
    <div className="flex items-center gap-0">
      {STATUS_ORDER.map((step, i) => {
        const isDone = i < currentIndex
        const isCurrent = i === currentIndex
        const isPending = i > currentIndex
        const Icon = STEP_ICONS[step]
        const isLast = i === STATUS_ORDER.length - 1

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            {/* Nodo */}
            <div className="flex flex-col items-center gap-1.5">
              <div className={cn(
                'w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all',
                isDone ? STEP_COLORS.done : isCurrent ? STEP_COLORS.current : STEP_COLORS.pending
              )}>
                {isDone
                  ? <Check size={16} strokeWidth={2.5} />
                  : isCurrent
                    ? <Icon size={16} />
                    : <Icon size={16} />
                }
              </div>
              <span className={cn(
                'text-xs font-medium text-center whitespace-nowrap',
                isCurrent ? 'text-blue-700' : isDone ? 'text-slate-700' : 'text-slate-400'
              )}>
                {STATUS_LABELS[step]}
              </span>
            </div>

            {/* Línea conectora */}
            {!isLast && (
              <div className={cn(
                'flex-1 h-0.5 mb-5 mx-1',
                i < currentIndex ? 'bg-blue-600' : 'bg-slate-200'
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}
