import { useState } from 'react'
import Button from '../ui/Button'
import Input from '../ui/Input'
import Select from '../ui/Select'

const EMPTY = {
  client_name:    '',
  origin:         '',
  destination:    '',
  type:           'import',
  transport_mode: 'sea',
  estimated_date: '',
}

export default function ShipmentForm({ onSubmit, onCancel, loading, initial }) {
  const isEdit = !!initial

  const [form, setForm] = useState(initial ? {
    client_name:    initial.client_name    || '',
    origin:         initial.origin         || '',
    destination:    initial.destination    || '',
    type:           initial.type           || 'import',
    transport_mode: initial.transport_mode || 'sea',
    estimated_date: initial.estimated_date || '',
  } : EMPTY)

  const [errors, setErrors] = useState({})

  const set = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.client_name.trim())  e.client_name  = 'Requerido'
    if (!form.origin.trim())       e.origin       = 'Requerido'
    if (!form.destination.trim())  e.destination  = 'Requerido'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Cliente / Empresa"
        placeholder="Nombre del cliente o empresa"
        value={form.client_name}
        onChange={set('client_name')}
        error={errors.client_name}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Origen"
          placeholder="Ciudad, País"
          value={form.origin}
          onChange={set('origin')}
          error={errors.origin}
        />
        <Input
          label="Destino"
          placeholder="Ciudad, País"
          value={form.destination}
          onChange={set('destination')}
          error={errors.destination}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Operación"
          value={form.type}
          onChange={set('type')}
          options={[
            { value: 'import', label: 'Importación' },
            { value: 'export', label: 'Exportación' },
          ]}
        />
        <Select
          label="Modalidad"
          value={form.transport_mode}
          onChange={set('transport_mode')}
          options={[
            { value: 'sea',  label: '🚢 Marítimo' },
            { value: 'air',  label: '✈️ Aéreo' },
            { value: 'land', label: '🚛 Terrestre' },
          ]}
        />
      </div>

      <Input
        label="Fecha estimada de llegada (ETA)"
        type="date"
        value={form.estimated_date}
        onChange={set('estimated_date')}
      />

      <div className="flex gap-2 pt-2">
        <Button type="submit" loading={loading} className="flex-1">
          {isEdit ? 'Guardar cambios' : 'Crear Embarque'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
