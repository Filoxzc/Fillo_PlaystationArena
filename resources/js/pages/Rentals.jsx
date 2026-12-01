import { useEffect, useMemo, useState } from 'react'
import { Ban, CornerDownLeft, Eye, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import api, { errMsg } from '../services/api'
import useFetch, { useNow } from '../hooks/useFetch'
import { useToast } from '../context/ToastContext'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import PaymentFormModal from '../components/PaymentFormModal'
import { Badge, Confirm, ErrorBox, Field, PageHeader, Spinner, SubmitButton } from '../components/ui'
import { STATUS, dateTime, remainingText, rupiah, toLocalInput } from '../utils/format'

const GRACE = 5 // harus sama dengan RentalController::GRACE_MINUTES

function estimateHours(start, end) {
  const minutes = Math.floor((new Date(end) - new Date(start)) / 60000)
  return Math.max(1, Math.ceil(Math.max(0, minutes - GRACE) / 60))
}

export default function Rentals() {
  const toast = useToast()
  const now = useNow(1000)
  const [status, setStatus] = useState('')
  const { data, loading, error, reload } = useFetch('/rentals', { status })

  const [formModal, setFormModal] = useState(null) // null | { rental? }
  const [detail, setDetail] = useState(null)
  const [returning, setReturning] = useState(null)
  const [cancelling, setCancelling] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [paying, setPaying] = useState(null)
  const [busy, setBusy] = useState(false)

  const doReturn = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await api.put(`/rentals/${returning.rental.id}/return`, { actual_end_time: returning.end })
      toast.success('Pengembalian berhasil. Unit kembali tersedia.')
      setReturning(null); reload()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  const doCancel = async () => {
    setBusy(true)
    try { await api.put(`/rentals/${cancelling.id}/cancel`); toast.success('Transaksi dibatalkan.'); setCancelling(null); reload() }
    catch (err) { toast.error(errMsg(err)); setCancelling(null) } finally { setBusy(false) }
  }

  const doDelete = async () => {
    setBusy(true)
    try { await api.delete(`/rentals/${deleting.id}`); toast.success('Transaksi dihapus.'); setDeleting(null); reload() }
    catch (err) { toast.error(errMsg(err)); setDeleting(null) } finally { setBusy(false) }
  }

  if (loading && !data) return <Spinner />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />

  const isActive = (r) => r.status === 'ongoing' || r.status === 'late'

  const columns = [
    { key: 'rental_code', label: 'KODE', render: (r) => <span className="display font-semibold text-cyan">{r.rental_code}</span> },
    { key: 'customer', label: 'PELANGGAN', render: (r) => r.customer?.name },
    { key: 'units', label: 'UNIT', render: (r) => r.details.map((d) => d.playstation.ps_code).join(', ') },
    { key: 'start_time', label: 'MULAI', render: (r) => dateTime(r.start_time) },
    {
      key: 'time', label: 'SISA WAKTU', render: (r) => {
        if (!isActive(r)) return <span className="text-mute">{r.actual_end_time ? `Selesai ${dateTime(r.actual_end_time)}` : '-'}</span>
        const t = remainingText(r.planned_end_time, now)
        return <span className={`display font-bold ${t.late ? 'text-bad' : 'text-cyan'}`}>{t.text}</span>
      },
    },
    { key: 'total_price', label: 'TOTAL', render: (r) => rupiah(r.total_price) },
    { key: 'status', label: 'STATUS', render: (r) => <Badge map={STATUS.rental} value={r.status} /> },
    { key: 'pay', label: 'BAYAR', render: (r) => <Badge map={STATUS.pay} value={r.payment_status} /> },
    {
      key: 'act', label: 'AKSI', render: (r) => (
        <div className="flex gap-1.5">
          <button className="btn btn-ghost btn-sm" title="Detail" onClick={() => setDetail(r)}><Eye size={14} /></button>
          {isActive(r) && <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => setFormModal({ rental: r })}><Pencil size={14} /></button>}
          {isActive(r) && <button className="btn btn-ok btn-sm" title="Pengembalian" onClick={() => setReturning({ rental: r, end: toLocalInput() })}><CornerDownLeft size={14} /> Kembali</button>}
          {r.status !== 'cancelled' && r.remaining > 0 && <button className="btn btn-ghost btn-sm" title="Bayar" onClick={() => setPaying(r)}><Wallet size={14} /></button>}
          {isActive(r) && r.payments.length === 0 && <button className="btn btn-danger btn-sm" title="Batalkan" onClick={() => setCancelling(r)}><Ban size={14} /></button>}
          {r.status === 'cancelled' && r.payments.length === 0 && <button className="btn btn-danger btn-sm" title="Hapus" onClick={() => setDeleting(r)}><Trash2 size={14} /></button>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Transaksi Rental" subtitle="Buat transaksi baru, proses pengembalian, dan pantau sisa waktu.">
        <button className="btn btn-primary" onClick={() => setFormModal({})}><Plus size={16} /> Rental Baru</button>
      </PageHeader>

      <DataTable columns={columns} rows={data} searchKeys={['rental_code', (r) => r.customer?.name]} searchPlaceholder="Cari kode atau pelanggan…" empty="Belum ada transaksi."
        toolbar={
          <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Semua status</option><option value="ongoing">Berjalan</option><option value="late">Terlambat</option><option value="completed">Selesai</option><option value="cancelled">Batal</option>
          </select>
        } />

      <RentalFormModal open={!!formModal} rental={formModal?.rental || null} onClose={() => setFormModal(null)} onDone={() => { setFormModal(null); reload() }} />

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.rental_code || ''} size="lg">
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid sm:grid-cols-2 gap-3">
              <div><span className="text-mute">Pelanggan: </span>{detail.customer?.name}</div>
              <div><span className="text-mute">Petugas: </span>{detail.user?.name}</div>
              <div><span className="text-mute">Mulai: </span>{dateTime(detail.start_time)}</div>
              <div><span className="text-mute">Rencana selesai: </span>{dateTime(detail.planned_end_time)}</div>
              <div><span className="text-mute">Selesai aktual: </span>{dateTime(detail.actual_end_time)}</div>
              <div><Badge map={STATUS.rental} value={detail.status} /> <Badge map={STATUS.pay} value={detail.payment_status} /></div>
            </div>
            <table className="w-full">
              <thead><tr>{['UNIT', 'HARGA/JAM', 'DURASI', 'SUBTOTAL'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>
                {detail.details.map((d) => (
                  <tr key={d.id}><td className="td">{d.playstation.ps_code} · {d.playstation.name}</td><td className="td">{rupiah(d.price_per_hour)}</td><td className="td">{d.duration} jam</td><td className="td">{rupiah(d.subtotal)}</td></tr>
                ))}
                <tr><td className="td display font-bold" colSpan={3}>TOTAL</td><td className="td display font-bold text-cyan">{rupiah(detail.total_price)}</td></tr>
              </tbody>
            </table>
            <div>
              <h3 className="display font-bold mb-2">Pembayaran · terbayar {rupiah(detail.paid_total)} · sisa {rupiah(detail.remaining)}</h3>
              {detail.payments.length === 0 ? <p className="text-mute">Belum ada pembayaran.</p> : (
                <ul className="space-y-1">
                  {detail.payments.map((p) => <li key={p.id} className="flex justify-between bg-white/[.03] px-3 py-2 rounded"><span>{dateTime(p.payment_date)} · {STATUS.method[p.payment_method]}</span><span className="display font-bold">{rupiah(p.amount)}</span></li>)}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!returning} onClose={() => setReturning(null)} title="Proses Pengembalian">
        {returning && (
          <form onSubmit={doReturn} className="space-y-4">
            <p className="text-sm text-mute">{returning.rental.rental_code} · {returning.rental.customer?.name} · {returning.rental.details.map((d) => d.playstation.ps_code).join(', ')}</p>
            <Field label="WAKTU PENGEMBALIAN AKTUAL" hint={`Toleransi keterlambatan ${GRACE} menit. Selebihnya dibulatkan ke atas per jam.`}>
              <input className="input" type="datetime-local" required value={returning.end} onChange={(e) => setReturning({ ...returning, end: e.target.value })} />
            </Field>
            {(() => {
              const h = estimateHours(returning.rental.start_time, returning.end)
              const total = returning.rental.details.reduce((s, d) => s + d.price_per_hour * h, 0)
              return (
                <div className="bg-white/[.04] rounded p-3 text-sm flex justify-between">
                  <span>Durasi tagihan: <b>{h} jam</b></span><span className="display font-bold text-cyan">Total akhir {rupiah(total)}</span>
                </div>
              )
            })()}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => setReturning(null)}>Batal</button>
              <SubmitButton busy={busy}>Selesaikan Rental</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <Confirm open={!!cancelling} danger busy={busy} title="Batalkan transaksi?" confirmText="Batalkan"
        message={`Transaksi ${cancelling?.rental_code} akan dibatalkan dan unit dikembalikan ke status tersedia.`} onConfirm={doCancel} onClose={() => setCancelling(null)} />

      <Confirm open={!!deleting} danger busy={busy} title="Hapus transaksi?" confirmText="Hapus"
        message={`Transaksi batal ${deleting?.rental_code} akan dihapus permanen.`} onConfirm={doDelete} onClose={() => setDeleting(null)} />

      <PaymentFormModal open={!!paying} rentals={paying ? [paying] : []} initialRentalId={paying?.id || ''}
        onClose={() => setPaying(null)} onSaved={() => { setPaying(null); reload() }} />
    </>
  )
}

function RentalFormModal({ open, rental = null, onClose, onDone }) {
  const toast = useToast()
  const customers = useFetch('/customers')
  const units = useFetch('/playstations')
  const [customerId, setCustomerId] = useState('')
  const [startTime, setStartTime] = useState(toLocalInput())
  const [picked, setPicked] = useState({}) // { [psId]: duration }
  const [busy, setBusy] = useState(false)

  const currentMap = useMemo(() => {
    const map = {}
    ;(rental?.details || []).forEach((d) => { map[d.playstation_id] = d })
    return map
  }, [rental])

  const selectableUnits = useMemo(
    () => (units.data || []).filter((u) => u.status === 'available' || !!currentMap[u.id]),
    [units.data, currentMap]
  )

  const priceOf = (u) => currentMap[u.id]?.price_per_hour ?? u.price_per_hour
  const total = useMemo(
    () => selectableUnits.reduce((s, u) => s + (picked[u.id] ? priceOf(u) * picked[u.id] : 0), 0),
    [picked, selectableUnits, currentMap] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const count = Object.keys(picked).length

  const toggle = (id) => {
    const next = { ...picked }
    if (next[id]) delete next[id]; else next[id] = 1
    setPicked(next)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!count) return toast.error('Pilih minimal satu unit.')
    setBusy(true)
    const payload = {
      customer_id: customerId,
      start_time: startTime,
      items: Object.entries(picked).map(([id, duration]) => ({ playstation_id: Number(id), duration: Number(duration) })),
    }
    try {
      if (rental) {
        await api.put(`/rentals/${rental.id}`, payload)
        toast.success('Transaksi rental diperbarui.')
      } else {
        await api.post('/rentals', payload)
        toast.success('Transaksi rental dibuat.')
      }
      onDone()
    } catch (err) { toast.error(errMsg(err)); units.reload() } finally { setBusy(false) }
  }

  // Muat ulang daftar unit & pelanggan setiap modal dibuka dan isi form sesuai mode tambah/edit
  useEffect(() => {
    if (!open) return
    units.reload(); customers.reload()
    if (rental) {
      setCustomerId(String(rental.customer_id))
      setStartTime(toLocalInput(new Date(rental.start_time)))
      const initial = {}
      ;(rental.details || []).forEach((d) => { initial[d.playstation_id] = d.duration })
      setPicked(initial)
    } else {
      setCustomerId('')
      setStartTime(toLocalInput())
      setPicked({})
    }
  }, [open, rental]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onClose={onClose} title={rental ? `Edit ${rental.rental_code}` : 'Rental Baru'} size="lg">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="PELANGGAN">
            <select className="input" required value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Pilih pelanggan…</option>
              {(customers.data || []).map((c) => <option key={c.id} value={c.id}>{c.customer_code} · {c.name}</option>)}
            </select>
          </Field>
          <Field label="WAKTU MULAI">
            <input className="input" type="datetime-local" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </Field>
        </div>
        <div>
          <span className="display text-[.72rem] tracking-wider text-mute font-semibold mb-2 block">UNIT TERSEDIA</span>
          {units.loading ? <Spinner label="Memuat unit…" /> : selectableUnits.length === 0 ? <p className="text-warn text-sm">Tidak ada unit yang tersedia saat ini.</p> : (
            <div className="grid sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {selectableUnits.map((u) => {
                const on = !!picked[u.id]
                const rate = priceOf(u)
                return (
                  <div key={u.id} className={`border rounded p-3 cursor-pointer transition ${on ? 'border-cyan bg-cyan/10' : 'border-white/10 hover:border-neon'}`} onClick={() => toggle(u.id)}>
                    <div className="flex justify-between"><span className="display font-bold">{u.ps_code} · {u.type}</span><span className="text-cyan text-sm">{rupiah(rate)}/jam</span></div>
                    <div className="text-xs text-mute">{u.name}</div>
                    {on && (
                      <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <span className="text-xs text-mute">Durasi</span>
                        <input type="number" min="1" max="24" className="input !w-20 !py-1" value={picked[u.id]} onChange={(e) => setPicked({ ...picked, [u.id]: Math.max(1, Math.min(24, Number(e.target.value) || 1)) })} />
                        <span className="text-xs text-mute">jam · {rupiah(rate * picked[u.id])}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between bg-white/[.04] rounded p-4">
          <span className="text-mute">{count} unit dipilih</span>
          <span className="display text-xl font-bold text-cyan">{rupiah(total)}</span>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <SubmitButton busy={busy}>{rental ? 'Simpan Perubahan' : 'Mulai Rental'}</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
