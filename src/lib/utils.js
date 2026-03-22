import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatDate(date) {
  if (!date) return '—'
  return format(new Date(date), 'dd MMM yyyy', { locale: es })
}

export function formatDateRelative(date) {
  if (!date) return '—'
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: es })
}

export function daysSince(date) {
  if (!date) return 0
  return differenceInDays(new Date(), new Date(date))
}

export const STATUS_LABELS = {
  created:    'Creado',
  in_transit: 'En Tránsito',
  customs:    'En Aduana',
  delivered:  'Entregado',
}

export const STATUS_ORDER = ['created', 'in_transit', 'customs', 'delivered']

export const STATUS_COLORS = {
  created:    'bg-blue-100 text-blue-700 border-blue-200',
  in_transit: 'bg-amber-100 text-amber-700 border-amber-200',
  customs:    'bg-orange-100 text-orange-700 border-orange-200',
  delivered:  'bg-green-100 text-green-700 border-green-200',
}

export const TYPE_LABELS = {
  import: 'Importación',
  export: 'Exportación',
}

export const TRANSPORT_MODE_LABELS = {
  sea:  'Marítimo',
  air:  'Aéreo',
  land: 'Terrestre',
}

export const TRANSPORT_MODE_ICONS = {
  sea:  '🚢',
  air:  '✈️',
  land: '🚛',
}

export const DOC_TYPE_LABELS = {
  bl:                 'B/L · AWB',
  commercial_invoice: 'Factura Comercial',
  packing_list:       'Packing List',
}

export const DOC_TYPE_COLORS = {
  bl:                 'bg-purple-100 text-purple-700',
  commercial_invoice: 'bg-blue-100 text-blue-700',
  packing_list:       'bg-teal-100 text-teal-700',
}

export const REQUIRED_DOCS = ['bl', 'commercial_invoice', 'packing_list']

export function getPortalUrl(token) {
  const base = import.meta.env.VITE_APP_URL || window.location.origin
  return `${base}/portal/${token}`
}
