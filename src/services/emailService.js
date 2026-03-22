/**
 * Servicio de email — Plantillas listas para conectar a Resend / SendGrid.
 *
 * Para activar emails reales:
 *   1. Crear una Supabase Edge Function
 *   2. Usar Resend (https://resend.com) o SendGrid
 *   3. Invocar desde el hook de Supabase `on_shipment_status_change`
 *
 * Por ahora, las funciones logean la plantilla en consola.
 */

export function emailStatusChange(to, shipment, newStatus) {
  const template = {
    to,
    subject: `[TradeOS] Actualización de embarque — ${shipment.client_name}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1e293b;">Actualización de Embarque</h2>
        <p>El embarque de <strong>${shipment.client_name}</strong> ha cambiado de estado.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 8px; color: #64748b;">Origen</td><td>${shipment.origin}</td></tr>
          <tr><td style="padding: 8px; color: #64748b;">Destino</td><td>${shipment.destination}</td></tr>
          <tr><td style="padding: 8px; color: #64748b;">Nuevo Estado</td>
              <td><strong>${newStatus}</strong></td></tr>
        </table>
        <p style="color: #64748b; font-size: 14px;">TradeOS — Sistema de gestión de embarques</p>
      </div>
    `,
  }
  console.log('[emailService] emailStatusChange:', template)
  return template
}

export function emailDocumentUploaded(to, shipment, docName) {
  const template = {
    to,
    subject: `[TradeOS] Nuevo documento — ${shipment.client_name}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1e293b;">Nuevo Documento Disponible</h2>
        <p>Se ha subido un nuevo documento al embarque de <strong>${shipment.client_name}</strong>.</p>
        <p><strong>Documento:</strong> ${docName}</p>
        <p style="color: #64748b; font-size: 14px;">TradeOS — Sistema de gestión de embarques</p>
      </div>
    `,
  }
  console.log('[emailService] emailDocumentUploaded:', template)
  return template
}
