import { useState } from 'react'
import { Printer } from 'lucide-react'
import useFetch from '../hooks/useFetch'
import StatCard from '../components/StatCard'
import { Badge, Empty, ErrorBox, Field, PageHeader, Spinner } from '../components/ui'
import { STATUS, dateOnly, dateTime, rupiah } from '../utils/format'

function today() { return new Date().toLocaleDateString('sv-SE') }
function monthStart() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('sv-SE') }

function MiniTable({ title, head, rows }) {
  return (
    <div className="panel p-5">
      <h2 className="display font-bold tracking-wide mb-3">{title}</h2>
      <div className="overflow-x-auto max-h-72 overflow-y-auto">
        <table className="w-full">
          <thead><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="td">{c}</td>)}</tr>)}</tbody>
        </table>
        {rows.length === 0 && <Empty text="Tidak ada data pada rentang ini." />}
      </div>
    </div>
  )
}

export default function Reports() {
  const [range, setRange] = useState({ from: monthStart(), to: today() })
  const { data, loading, error, reload } = useFetch('/reports', range)

  return (
    <>
      <PageHeader title="Laporan" subtitle="Pendapatan dihitung dari pembayaran yang diterima pada rentang tanggal.">
        <button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} /> Cetak Laporan</button>
      </PageHeader>

      <div className="panel p-4 mb-5 flex flex-wrap items-end gap-4 no-print">
        <Field label="DARI"><input className="input" type="date" value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
        <Field label="SAMPAI"><input className="input" type="date" value={range.to} min={range.from} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
        <button className="btn btn-ghost" onClick={() => setRange({ from: today(), to: today() })}>Hari ini</button>
        <button className="btn btn-ghost" onClick={() => setRange({ from: monthStart(), to: today() })}>Bulan ini</button>
      </div>

      {loading && !data ? <Spinner /> : error && !data ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          <div className="print-only text-lg font-bold">FILLO PLAYSTATION — Laporan {dateOnly(data.range.from)} s/d {dateOnly(data.range.to)}</div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="TOTAL PENDAPATAN" value={rupiah(data.summary.total_revenue)} tone="ok" />
            <StatCard label="TOTAL TRANSAKSI" value={data.summary.total_transactions} tone="cyan" />
            <StatCard label="TRANSAKSI BATAL" value={data.summary.cancelled_transactions} tone="warn" />
            <StatCard label="PIUTANG / SISA TAGIHAN" value={rupiah(data.summary.outstanding)} tone="neon" />
          </div>

          <div className="grid xl:grid-cols-3 gap-4">
            <MiniTable title="Pendapatan Harian" head={['TANGGAL', 'PEMBAYARAN', 'TOTAL']} rows={data.daily.map((d) => [dateOnly(d.period), d.count, rupiah(d.total)])} />
            <MiniTable title="Pendapatan Mingguan" head={['MINGGU (MULAI)', 'PEMBAYARAN', 'TOTAL']} rows={data.weekly.map((d) => [dateOnly(d.start_date), d.count, rupiah(d.total)])} />
            <MiniTable title="Pendapatan Bulanan" head={['BULAN', 'PEMBAYARAN', 'TOTAL']} rows={data.monthly.map((d) => [d.period, d.count, rupiah(d.total)])} />
          </div>

          <div className="grid xl:grid-cols-2 gap-4">
            <MiniTable title="Unit Paling Sering Disewa" head={['UNIT', 'KALI', 'JAM', 'PENDAPATAN']} rows={data.top_units.map((u) => [`${u.ps_code} · ${u.name}`, u.rentals_count, u.hours, rupiah(u.revenue)])} />
            <MiniTable title="Pelanggan Paling Aktif" head={['PELANGGAN', 'KALI', 'TOTAL BELANJA']} rows={data.top_customers.map((c) => [`${c.name} (${c.customer_code})`, c.rentals_count, rupiah(c.spent)])} />
          </div>

          <div className="panel p-5">
            <h2 className="display font-bold tracking-wide mb-3">Riwayat Transaksi ({data.transactions.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead><tr>{['KODE', 'MULAI', 'PELANGGAN', 'UNIT', 'TOTAL', 'TERBAYAR', 'STATUS', 'BAYAR'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody>
                  {data.transactions.map((r) => (
                    <tr key={r.id}>
                      <td className="td display font-semibold">{r.rental_code}</td>
                      <td className="td">{dateTime(r.start_time)}</td>
                      <td className="td">{r.customer?.name}</td>
                      <td className="td">{r.details.map((d) => d.playstation.ps_code).join(', ')}</td>
                      <td className="td">{rupiah(r.total_price)}</td>
                      <td className="td">{rupiah(r.paid_total)}</td>
                      <td className="td"><Badge map={STATUS.rental} value={r.status} /></td>
                      <td className="td"><Badge map={STATUS.pay} value={r.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.transactions.length === 0 && <Empty text="Tidak ada transaksi pada rentang ini." />}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
