import { NavLink } from 'react-router-dom'
import { BarChart3, CreditCard, Gamepad2, LayoutDashboard, Receipt, Users, UserCog, Wrench, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const ITEMS = [
  { to: '/', label: 'Control Center', icon: LayoutDashboard },
  { to: '/rentals', label: 'Transaksi Rental', icon: Receipt },
  { to: '/playstations', label: 'Unit PlayStation', icon: Gamepad2 },
  { to: '/customers', label: 'Pelanggan', icon: Users },
  { to: '/payments', label: 'Pembayaran', icon: CreditCard },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench, admin: true },
  { to: '/reports', label: 'Laporan', icon: BarChart3, admin: true },
  { to: '/users', label: 'Akun Petugas', icon: UserCog, admin: true },
]

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth()
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={onClose} />}
      <aside className={`fixed z-40 inset-y-0 left-0 w-64 bg-bg2/95 backdrop-blur border-r border-neon/20 flex flex-col transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-6 pt-6 pb-8 flex items-start justify-between">
          <div>
            <div className="display text-2xl font-bold tracking-[.12em] glow-text">FILLO</div>
            <div className="display text-[.7rem] tracking-[.5em] text-mute -mt-0.5">PLAYSTATION</div>
          </div>
          <button className="lg:hidden text-mute" onClick={onClose}><X size={20} /></button>
        </div>
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {ITEMS.filter((i) => !i.admin || isAdmin).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to} end={to === '/'} onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 text-sm display font-semibold tracking-wide border-l-2 transition-all ${
                  isActive ? 'border-cyan text-ink bg-gradient-to-r from-neon/25 to-transparent' : 'border-transparent text-mute hover:text-ink hover:bg-white/5'
                }`}
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-5 text-[.7rem] text-mute display tracking-widest">LEVEL UP YOUR GAMING EXPERIENCE</div>
      </aside>
    </>
  )
}
