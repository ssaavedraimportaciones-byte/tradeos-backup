/**
 * Alert Engine — RED / YELLOW / GREEN status computation
 *
 * Rules:
 * 1. Missing critical docs (BL, Invoice, Packing List) → RED
 * 2. ETA ≤ 3 days AND missing docs → RED (risk of delay)
 * 3. Current date > ETA → RED (delayed)
 * 4. Payment not completed → YELLOW
 * 5. All good → GREEN
 */

const CRITICAL_DOC_TYPES = ['bl', 'invoice', 'packing_list']

const DOC_NAMES = {
  bl: 'B/L',
  invoice: 'Factura',
  packing_list: 'Packing List',
}

export function computeShipmentStatus(shipment, documents = []) {
  const alerts = []
  let color = 'green'

  if (shipment.status === 'delivered') {
    return { color: 'green', alerts: ['Entregado'], summary: 'Entregado' }
  }

  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const eta = shipment.estimated_date ? new Date(shipment.estimated_date + 'T00:00:00') : null
  const daysToETA = eta ? Math.ceil((eta - now) / (1000 * 60 * 60 * 24)) : null

  // Find missing critical docs
  const missing = CRITICAL_DOC_TYPES.filter(type => {
    const doc = documents.find(d => d.doc_type === type)
    return !doc || doc.status !== 'yes'
  })
  const hasMissing = missing.length > 0
  const missingNames = missing.map(t => DOC_NAMES[t]).join(', ')

  // Rule 3: Delayed
  if (eta && daysToETA < 0) {
    color = 'red'
    alerts.push('Embarque retrasado')
  }

  // Rule 2: ETA ≤ 3 days + missing docs
  if (daysToETA !== null && daysToETA >= 0 && daysToETA <= 3 && hasMissing) {
    color = 'red'
    alerts.push(`Faltan ${missingNames} – riesgo de retraso`)
  }

  // Rule 1: Missing critical docs (only if not already flagged above)
  if (hasMissing && color !== 'red') {
    color = 'red'
    alerts.push(`Faltan: ${missingNames}`)
  }

  // Rule 4: Payment
  if (shipment.payment_status !== 'completed') {
    if (color === 'green') color = 'yellow'
    const payLabel = shipment.payment_status === 'partial' ? 'Pago parcial' : 'Pago pendiente'
    alerts.push(payLabel)
  }

  // Rule 5: All good
  if (alerts.length === 0) {
    return { color: 'green', alerts: ['Todo en orden'], summary: 'Todo en orden ✓' }
  }

  return {
    color,
    alerts,
    summary: alerts[0],
  }
}

/**
 * Generate AI-like suggestions based on shipment state
 */
export function generateSuggestions(shipment, documents = [], milestones = [], financials = null) {
  const suggestions = []
  const { color, alerts } = computeShipmentStatus(shipment, documents)

  const now = new Date()
  const eta = shipment.estimated_date ? new Date(shipment.estimated_date + 'T00:00:00') : null
  const daysToETA = eta ? Math.ceil((eta - now) / (1000 * 60 * 60 * 24)) : null

  // Critical document alerts
  const missingCritical = CRITICAL_DOC_TYPES.filter(type => {
    const doc = documents.find(d => d.doc_type === type)
    return !doc || doc.status !== 'yes'
  })

  if (missingCritical.length > 0 && daysToETA !== null && daysToETA <= 3) {
    suggestions.push({
      type: 'critical',
      text: `⚠️ ETA en ${daysToETA} día${daysToETA !== 1 ? 's' : ''} y faltan documentos críticos. Prioridad máxima.`,
    })
  } else if (missingCritical.length > 0) {
    suggestions.push({
      type: 'warning',
      text: `📋 Gestionar: ${missingCritical.map(t => DOC_NAMES[t]).join(', ')}`,
    })
  }

  // Customs check
  const customsDoc = documents.find(d => d.doc_type === 'customs')
  if (customsDoc && customsDoc.status !== 'yes' && shipment.status === 'customs') {
    const name = shipment.transport_mode === 'air' ? 'ISIDORA' : 'SIDEMAR'
    suggestions.push({ type: 'warning', text: `🛃 ${name} pendiente — embarque en aduana` })
  }

  // Payment
  if (shipment.payment_status === 'pending') {
    suggestions.push({ type: 'info', text: '💰 Pago pendiente — coordinar con cliente' })
  } else if (shipment.payment_status === 'partial') {
    suggestions.push({ type: 'info', text: '💰 Pago parcial — saldo pendiente' })
  }

  // Pending milestones
  const pendingMs = milestones.filter(m => m.status === 'pending')
  if (pendingMs.length > 0) {
    const overdue = pendingMs.filter(m => m.due_date && new Date(m.due_date) < now)
    if (overdue.length > 0) {
      suggestions.push({ type: 'critical', text: `📅 ${overdue.length} hito${overdue.length > 1 ? 's' : ''} vencido${overdue.length > 1 ? 's' : ''}: ${overdue.map(m => m.name).join(', ')}` })
    }
  }

  // Financials
  if (financials && financials.sale === 0 && financials.cost > 0) {
    suggestions.push({ type: 'info', text: '📊 Sin precio de venta definido' })
  }

  // Good state
  if (color === 'green' && suggestions.length === 0) {
    suggestions.push({ type: 'success', text: '✅ Embarque en buen estado. Sin acciones pendientes.' })
  }

  return suggestions
}
