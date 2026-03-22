import { useState } from 'react'
import { User, Lock, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { formatDate } from '../lib/utils'

export default function Settings() {
  const { user } = useAuth()

  const [password, setPassword]       = useState('')
  const [password2, setPassword2]     = useState('')
  const [pwLoading, setPwLoading]     = useState(false)
  const [pwSuccess, setPwSuccess]     = useState(false)
  const [pwError, setPwError]         = useState('')

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPwError('')
    setPwSuccess(false)
    if (password.length < 6) { setPwError('Mínimo 6 caracteres'); return }
    if (password !== password2) { setPwError('Las contraseñas no coinciden'); return }
    setPwLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    setPwLoading(false)
    if (error) setPwError(error.message)
    else {
      setPwSuccess(true)
      setPassword('')
      setPassword2('')
      setTimeout(() => setPwSuccess(false), 4000)
    }
  }

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-lg font-bold text-slate-900">Configuración</h1>

      {/* ── Mi cuenta ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex items-center gap-2 mb-1">
          <User size={16} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700">Mi cuenta</h2>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-slate-100">
            <span className="text-sm text-slate-500">Email</span>
            <span className="text-sm font-medium text-slate-900">{user?.email}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-100">
            <span className="text-sm text-slate-500">Usuario ID</span>
            <span className="text-xs font-mono text-slate-400">{user?.id?.slice(0,16)}…</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-sm text-slate-500">Miembro desde</span>
            <span className="text-sm text-slate-700">{formatDate(user?.created_at)}</span>
          </div>
        </div>
      </div>

      {/* ── Cambiar contraseña ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Lock size={16} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700">Cambiar contraseña</h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-3">
          <Input
            label="Nueva contraseña"
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          <Input
            label="Confirmar contraseña"
            type="password"
            placeholder="Repite la contraseña"
            value={password2}
            onChange={e => setPassword2(e.target.value)}
          />

          {pwError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <AlertCircle size={15} className="flex-shrink-0" />
              {pwError}
            </div>
          )}

          {pwSuccess && (
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
              <CheckCircle2 size={15} className="flex-shrink-0" />
              ¡Contraseña actualizada correctamente!
            </div>
          )}

          <Button type="submit" loading={pwLoading}>
            Actualizar contraseña
          </Button>
        </form>
      </div>

      {/* ── Equipo ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Info size={16} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700">Usuarios del sistema</h2>
        </div>
        <div className="space-y-2 text-sm text-slate-500">
          <p>Los usuarios del equipo son creados directamente en Supabase.</p>
          <p>
            Para agregar un nuevo operador, ve a{' '}
            <a
              href="https://supabase.com/dashboard/project/reglrxhbexwiksbqtirb/auth/users"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline"
            >
              Supabase → Authentication → Users
            </a>{' '}
            y crea el usuario con su email y contraseña.
          </p>
          <div className="mt-3 p-3 bg-slate-50 rounded-lg space-y-1 text-xs font-mono">
            <p className="font-sans font-semibold text-slate-600 text-xs mb-2">Usuarios actuales:</p>
            <p>admin@tradeos.com</p>
            <p>sebastian@tradeos.com</p>
            <p>operador1@tradeos.com</p>
            <p>operador2@tradeos.com</p>
            <p>gerente@tradeos.com</p>
            <p className="font-sans text-slate-400 mt-1">Contraseña de todos: TradeOS123!</p>
          </div>
        </div>
      </div>

      {/* ── Info app ── */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-3">Sistema</h2>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Aplicación</span>
            <span className="text-slate-700 font-medium">TradeOS v1.0</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Backend</span>
            <span className="text-slate-700">Supabase · reglrxhbexwiksbqtirb</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Modalidades</span>
            <span className="text-slate-700">🚢 Marítimo · ✈️ Aéreo · 🚛 Terrestre</span>
          </div>
        </div>
      </div>
    </div>
  )
}
