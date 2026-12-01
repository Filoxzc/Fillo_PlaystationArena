import { useState } from 'react'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import api, { errMsg } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useToast } from '../context/ToastContext'
import DataTable from '../components/DataTable'
import PaymentFormModal from '../components/PaymentFormModal'
import StatCard from '../components/StatCard'
import { Badge, Confirm, ErrorBox, PageHeader, Spinner } from '../components/ui'
import { STATUS, dateTime, rupiah } from '../utils/format'

export default function Payments() {
  const toast = useToast()
  const [method, setMethod] = useState('')
  const pays = useFetch('/payments', { method })
  const rentals = useFetch('/rentals')
  const [form, setForm] = useState(null) // { payment? }
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)

  const reloadAll = () => { pays.reload(); rentals.reload() }

  const remove = async () => {
    setBusy(true)
    try { await api.delete(`/payments/${del.id}`); toast.success('Pembayaran dihapus.'); setDel(null); reloadAll() }
    catch (err) { toast.error(errMsg(err)); setDel(null) } finally { setBusy(false) }
  }

  if ((pays.loading && !pays.data) || (rentals.loading && !rentals.data)) return <Spinner />
  if (pays.error && !pays.data) return <ErrorBox message={pays.error} onRetry={pays.reload} />

  const payable = (rentals.data || []).filter((r) => r.status !== 'cancelled' && r.remaining > 0)
  const totalPaid = pays.data.reduce((s, p) => s + p.amount, 0)
  const outstanding = (rentals.data || []).filter((r) => r.status !== 'cancelled').reduce((s, r) => s + r.remaining, 0)

  const columns = [
    { key: 'payment_date', label: 'TANGGAL', render: (p) => dateTime(p.payment_date) },
    { key: 'code', label: 'TRANSAKSI', render: (p) => <span className="display font-semibold text-cyan">{p.rental?.rental_code}</span> },
    { key: 'cust', label: 'PELANGGAN', render: (p) => p.rental?.customer?.name },
    { key: 'amount', label: 'JUMLAH', render: (p) => <span className="display font-bold">{rupiah(p.amount)}</span> },
    { key: 'method', label: 'METODE', render: (p) => STATUS.method[p.payment_method] },
    { key: 'status', label: 'STATUS', render: (p) => <Badge map={STATUS.pay} value={p.payment_status} /> },
    { key: 'proof', label: 'BUKTI', render: (p) => p.proof_url ? <a className="text-cyan inline-flex items-center gap-1" href={p.proof_url} target="_blank" rel="noreferrer">Lihat <ExternalLink size={12} /></a> : <span className="text-mute">-</span> },
    { key: 'by', label: 'PENERIMA', render: (p) => p.receiver?.name || '-' },
    {
      key: 'act', label: 'AKSI', render: (p) => (
        <div className="flex gap-1.5">
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ payment: p })}><Pencil size={14} /></button>
          <button className="btn btn-danger btn-sm" onClick={() => setDel(p)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Pembayaran" subtitle="Catat pembayaran cash, transfer, dan QRIS.">
        <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={16} /> Input Pembayaran</button>
      </PageHeader>

      <div className="grid sm:grid-cols-3 gap-4 mb-5">
        <StatCard label="TOTAL PEMBAYARAN" value={rupiah(totalPaid)} tone="ok" hint="Sesuai filter yang aktif" />
        <StatCard label="SISA TAGIHAN" value={rupiah(outstanding)} tone="warn" hint="Semua transaksi tidak batal" />
        <StatCard label="TRANSAKSI BELUM LUNAS" value={payable.length} tone="cyan" />
      </div>

      <DataTable columns={columns} rows={pays.data} searchKeys={[(p) => p.rental?.rental_code, (p) => p.rental?.customer?.name]} searchPlaceholder="Cari kode atau pelanggan…" empty="Belum ada pembayaran."
        toolbar={
          <select className="input !w-auto" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="">Semua metode</option><option value="cash">Cash</option><option value="transfer">Transfer</option><option value="qris">QRIS</option>
          </select>
        } />

      <PaymentFormModal open={!!form} payment={form?.payment || null} rentals={form?.payment ? (rentals.data || []) : payable}
        onClose={() => setForm(null)} onSaved={() => { setForm(null); reloadAll() }} />

      <Confirm open={!!del} danger busy={busy} title="Hapus pembayaran?" confirmText="Hapus"
        message={`Pembayaran ${del ? rupiah(del.amount) : ''} untuk ${del?.rental?.rental_code} akan dihapus.`} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  )
}
