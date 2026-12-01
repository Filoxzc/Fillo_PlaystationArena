import { LogOut, Menu } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { useNow } from '../hooks/useFetch'

export default function Navbar({ onMenu }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const now = useNow(30000)

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-4 md:px-8 h-16 bg-bg/80 backdrop-blur border-b border-white/5">
      <button className="lg:hidden text-ink" onClick={onMenu} aria-label="Menu"><Menu size={22} /></button>
      <div className="hidden lg:block text-sm text-mute">
        {new Date(now).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right leading-tight">
          <div className="text-sm font-semibold">{user?.name}</div>
          <span className={`badge ${user?.role === 'admin' ? 'badge-neon' : 'badge-cyan'}`}>{user?.role}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={async () => { await logout(); nav('/login') }}>
          <LogOut size={15} /> Keluar
        </button>
      </div>
    </header>
  )
}
