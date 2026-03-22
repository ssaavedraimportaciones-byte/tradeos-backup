import { Bell, Menu } from 'lucide-react'
import { useNotifications } from '../../hooks/useNotifications'

export default function Header({ onMenuClick, title }) {
  const { unreadCount, markAllRead, notifications } = useNotifications()

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
      {/* Izquierda */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-600"
        >
          <Menu size={20} />
        </button>
        {title && <h1 className="text-base font-semibold text-slate-900 hidden sm:block">{title}</h1>}
      </div>

      {/* Notificaciones */}
      <div className="relative group">
        <button
          onClick={markAllRead}
          className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
          title="Notificaciones"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Dropdown de notificaciones */}
        <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl hidden group-focus-within:block z-50">
          <div className="p-3 border-b border-slate-100">
            <p className="text-sm font-semibold text-slate-900">Notificaciones</p>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500 p-4 text-center">Sin notificaciones</p>
            ) : (
              notifications.slice(0, 10).map(n => (
                <div
                  key={n.id}
                  className={`px-4 py-3 border-b border-slate-50 last:border-0 ${!n.read ? 'bg-blue-50/50' : ''}`}
                >
                  <p className="text-sm text-slate-700">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {new Date(n.created_at).toLocaleString('es')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
