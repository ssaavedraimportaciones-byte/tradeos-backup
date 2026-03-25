import { daysSince, REQUIRED_DOCS } from '../lib/utils'

/**
 * Motor básico de detección de alertas.
 * No requiere IA — son reglas simples sobre los datos.
 */

// Días sin cambio de estado para considerar un embarque estancado
const STALE_DAYS_THRESHOLD = 5

export function detectAlerts(shipments, documentsByShipment) {
  const alerts = []

  for (const ship of shipments) {
    if (ship.status === 'delivered') continue

    // --- ALERTA 1: Estado estancado ---
    const days = daysSince(ship.status_updated_at || ship.created_at)
    if (days >= STALE_DAYS_THRESHOLD) {
      alerts.push({
        type: 'stale',
        severity: 'warning',
        shipmentId: ship.id,
        shipmentClient: ship.client_name,
        message: `Sin actualización hace ${days} días (${ship.origin} → ${ship.destination})`,
      })
    }

    // --- ALERTA 2: Documentos obligatorios faltantes ---
    const docs = documentsByShipment[ship.id] || []
    const CRITICAL = ['bl', 'invoice', 'packing_list']
    const presentTypes = docs
      .filter(d => d.status === 'yes')
      .map(d => d.doc_type || d.type)
    const missingDocs = CRITICAL.filter(req => !presentTypes.includes(req))

    if (missingDocs.length > 0) {
      const labels = {
        bl: 'B/L',
        invoice: 'Factura',
        packing_list: 'Packing List',
      }
      alerts.push({
        type: 'missing_doc',
        severity: 'error',
        shipmentId: ship.id,
        shipmentClient: ship.client_name,
        message: `Faltan documentos: ${missingDocs.map(d => labels[d]).join(', ')}`,
      })
    }
  }

  return alerts
}

export function detectShipmentAlerts(shipment, documents) {
  if (!shipment) return []
  return detectAlerts([shipment], { [shipment.id]: documents })
}
