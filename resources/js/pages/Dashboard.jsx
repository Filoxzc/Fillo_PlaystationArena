import { Activity, Banknote, CalendarDays, Gamepad2, Play, Users, Wrench, CheckCircle2, Timer } from 'lucide-react'
import useFetch, { useNow } from '../hooks/useFetch'
import StatCard from '../components/StatCard'
import { Badge, ErrorBox, PageHeader, Spinner, Empty } from '../components/ui'
import { STATUS, dateTime, remainingText, rupiah } from '../utils/format'

function RevenueChart({ data }) {
  const max = Math.max(...data.map((d) => d.total), 1)
  return (
    <div className="flex items-end gap-3 h-52 pt-4">
      {data.map((d) => (
        <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full group">
          <div className="text-[.65rem] text-cyan opacity-0 group-hover:opacity-100 transition mb-1 whitespace-nowrap">{rupiah(d.total)}</div>
          <div
            className="w-full rounded-t bg-gradient-to-t from-neon to-cyan shadow-[0_0_18px_-4px_rgba(34,211,238,.7)] transition-all"
            style={{ height: `${Math.max((d.total / max) * 100, d.total > 0 ? 4 : 1)}%`, opacity: d.total > 0 ? 1 : 0.25 }}
          />
          <div className="text-xs text-mute mt-2">{d.label}</div>
        </div>
      ))}
    </div>
  )
}

const ACT_ICON = { rental: Play, payment: Banknote, maintenance: Wrench }

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard')
  const now = useNow(1000)

  if (loading && !data) return <Spinner />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />
  const { stats: s, chart, recent, active, units, activities } = data

  return (
    <>
      <PageHeader title="Gaming Arena Control Center" subtitle="Ringkasan operasional FILLO PLAYSTATION secara langsung.">
        <button className="btn btn-ghost" onClick={reload}>Segarkan</button>
      </PageHeader>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="TOTAL UNIT PS" value={s.total_units} icon={Gamepad2} tone="neon" />
        <StatCard label="AVAILABLE" value={s.available_units} icon={CheckCircle2} tone="ok" />
        <StatCard label="SEDANG DISEWA" value={s.rented_units} icon={Play} tone="neon" />
        <StatCard label="MAINTENANCE" value={s.maintenance_units} icon={Wrench} tone="warn" />
        <StatCard label="TOTAL PELANGGAN" value={s.total_customers} icon={Users} tone="cyan" />
        <StatCard label="RENTAL AKTIF" value={s.active_rentals} icon={Timer} tone="volt" />
        <StatCard label="PENDAPATAN HARI INI" value={rupiah(s.today_revenue)} icon={Banknote} tone="ok" />
        <StatCard label="PENDAPATAN BULAN INI" value={rupiah(s.monthly_revenue)} icon={CalendarDays} tone="cyan" />
      </div>

      <div className="grid xl:grid-cols-3 gap-4 mt-4">
        <div className="panel p-5 xl:col-span-2">
          <h2 className="display font-bold tracking-wide">Pendapatan 7 Hari Terakhir</h2>
          <RevenueChart data={chart} />
        </div>

        <div className="panel p-5">
          <h2 className="display font-bold tracking-wide mb-4">Ketersediaan Unit</h2>
          <div className="grid grid-cols-2 gap-2">
            {units.map((u) => {
              const cls = { available: 'border-ok/50 text-ok', rented: 'border-neon text-[#c4b5fd]', maintenance: 'border-warn/60 text-warn' }[u.status]
              return (
                <div key={u.id} className={`border ${cls} bg-white/[.02] px-3 py-2 rounded`}>
                  <div className="display font-bold text-sm">{u.ps_code} <span className="text-mute font-medium">{u.type}</span></div>
                  <div className="text-[.7rem] uppercase tracking-wider">{u.status}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid xl:grid-cols-2 gap-4 mt-4">
        <div className="panel p-5">
          <h2 className="display font-bold tracking-wide mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-ok pulse-dot" /> Currently Playing
          </h2>
          {active.length === 0 ? <Empty text="Tidak ada rental aktif saat ini." /> : (
            <div className="space-y-3">
              {active.map((r) => {
                const t = remainingText(r.planned_end_time, now)
                return (
                  <div key={r.id} className="flex items-center justify-between gap-3 bg-white/[.03] border border-white/5 px-4 py-3 rounded">
                    <div>
                      <div className="font-semibold">{r.customer.name}</div>
                      <div className="text-xs text-mute">{r.details.map((d) => d.playstation.ps_code).join(', ')} · {r.rental_code}</div>
                    </div>
                    <div className={`display font-bold ${t.late ? 'text-bad' : 'text-cyan'}`}>{t.text}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="panel p-5">
          <h2 className="display font-bold tracking-wide mb-4 flex items-center gap-2"><Activity size={18} className="text-cyan" /> Recent Activities</h2>
          {activities.length === 0 ? <Empty /> : (
            <ul className="space-y-3">
              {activities.map((a, i) => {
                const Icon = ACT_ICON[a.type] || Activity
                return (
                  <li key={i} className="flex gap-3 text-sm">
                    <Icon size={16} className="text-neon mt-0.5 shrink-0" />
                    <div><div>{a.text}</div><div className="text-xs text-mute">{dateTime(a.at)}</div></div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="panel p-5 mt-4">
        <h2 className="display font-bold tracking-wide mb-4">Recent Transactions</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr>{['KODE', 'PELANGGAN', 'UNIT', 'TOTAL', 'STATUS', 'PEMBAYARAN'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="td display font-semibold">{r.rental_code}</td>
                  <td className="td">{r.customer.name}</td>
                  <td className="td">{r.details.map((d) => d.playstation.ps_code).join(', ')}</td>
                  <td className="td">{rupiah(r.total_price)}</td>
                  <td className="td"><Badge map={STATUS.rental} value={r.status} /></td>
                  <td className="td"><Badge map={STATUS.pay} value={r.payment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {recent.length === 0 && <Empty text="Belum ada transaksi." />}
        </div>
      </div>
    </>
  )
}
