import { useState, useEffect } from 'react'
import { DollarSign } from 'lucide-react'
import { useFinancials } from '../../hooks/useFinancials'

export default function FinancialsSection({ shipmentId }) {
  const { financials, loading, upsert } = useFinancials(shipmentId)
  const [cost, setCost] = useState('')
  const [sale, setSale] = useState('')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (financials) {
      setCost(financials.cost?.toString() || '0')
      setSale(financials.sale?.toString() || '0')
      setDirty(false)
    }
  }, [financials])

  const margin = (parseFloat(sale) || 0) - (parseFloat(cost) || 0)
  const marginPct = (parseFloat(sale) || 0) > 0
    ? ((margin / parseFloat(sale)) * 100).toFixed(1)
    : '0.0'

  const save = async () => {
    await upsert({ cost: parseFloat(cost) || 0, sale: parseFloat(sale) || 0 })
    setDirty(false)
  }

  if (loading) return <div className="animate-pulse h-16 bg-slate-100 rounded-lg" />

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Financiero</h3>
      <div className="grid grid-cols-3 gap-2">
        {/* Cost */}
        <div>
          <label className="text-[11px] text-slate-400 font-medium">Costo USD</label>
          <div className="relative mt-0.5">
            <DollarSign size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="number" value={cost}
              onChange={e => { setCost(e.target.value); setDirty(true) }}
              onBlur={() => dirty && save()}
              className="w-full text-sm pl-6 pr-2 py-1.5 border rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Sale */}
        <div>
          <label className="text-[11px] text-slate-400 font-medium">Venta USD</label>
          <div className="relative mt-0.5">
            <DollarSign size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="number" value={sale}
              onChange={e => { setSale(e.target.value); setDirty(true) }}
              onBlur={() => dirty && save()}
              className="w-full text-sm pl-6 pr-2 py-1.5 border rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Margin */}
        <div>
          <label className="text-[11px] text-slate-400 font-medium">Margen</label>
          <div className={`mt-0.5 text-sm font-semibold px-3 py-1.5 rounded-lg text-center
            ${margin > 0 ? 'bg-green-50 text-green-700' : margin < 0 ? 'bg-red-50 text-red-700' : 'bg-slate-50 text-slate-500'}`}>
            ${margin.toLocaleString('en-US', { minimumFractionDigits: 0 })}
            <span className="text-[10px] font-normal ml-1">({marginPct}%)</span>
          </div>
        </div>
      </div>
    </div>
  )
}
