import { useEffect, useState } from 'react'
import api, { errMsg, toFormData } from '../services/api'
import { useToast } from '../context/ToastContext'
import Modal from './Modal'
import { Field, SubmitButton } from './ui'
import { rupiah, toLocalInput } from '../utils/format'

/**
 * rentals: daftar transaksi yang bisa dibayar (punya sisa tagihan).
 * payment: jika diisi => mode edit. initialRentalId: pilihan awal saat tambah.
 */
export default function PaymentFormModal({ open, onClose, onSaved, rentals = [], payment = null, initialRentalId = '' }) {
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    if (payment) {
      setForm({ rental_id: payment.rental_id, amount: payment.amount, payment_method: payment.payment_method, payment_date: toLocalInput(payment.payment_date ? new Date(payment.payment_date) : new Date()), proof: null })
    } else {
      const r = rentals.find((x) => x.id === Number(initialRentalId))
      setForm({ rental_id: initialRentalId || '', amount: r ? r.remaining : '', payment_method: 'cash', payment_date: toLocalInput(), proof: null })
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !form) return null
  const rental = rentals.find((r) => r.id === Number(form.rental_id))

  const pickRental = (id) => {
    const r = rentals.find((x) => x.id === Number(id))
    setForm({ ...form, rental_id: id, amount: r ? r.remaining : '' })
  }

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const payload = { amount: form.amount, payment_method: form.payment_method, payment_date: form.payment_date, proof: form.proof }
      if (payment) await api.post(`/payments/${payment.id}`, toFormData(payload, 'PUT'))
      else await api.post('/payments', toFormData({ ...payload, rental_id: form.rental_id }))
      toast.success(payment ? 'Pembayaran diperbarui.' : 'Pembayaran dicatat.')
      onSaved()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title={payment ? 'Edit Pembayaran' : 'Input Pembayaran'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="TRANSAKSI">
          {payment ? <input className="input" disabled value={payment.rental?.rental_code} /> : (
            <select className="input" required value={form.rental_id} onChange={(e) => pickRental(e.target.value)}>
              <option value="">Pilih transaksi…</option>
              {rentals.map((r) => <option key={r.id} value={r.id}>{r.rental_code} · {r.customer?.name} · sisa {rupiah(r.remaining)}</option>)}
            </select>
          )}
        </Field>
        {rental && (
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <div className="bg-white/[.04] rounded p-2"><div className="text-mute text-xs">Total</div><div className="display font-bold">{rupiah(rental.total_price)}</div></div>
            <div className="bg-white/[.04] rounded p-2"><div className="text-mute text-xs">Terbayar</div><div className="display font-bold text-ok">{rupiah(rental.paid_total)}</div></div>
            <div className="bg-white/[.04] rounded p-2"><div className="text-mute text-xs">Sisa</div><div className="display font-bold text-warn">{rupiah(rental.remaining)}</div></div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="JUMLAH (Rp)"><input className="input" type="number" min="1" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          <Field label="METODE">
            <select className="input" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })}>
              <option value="cash">Cash</option><option value="transfer">Transfer</option><option value="qris">QRIS</option>
            </select>
          </Field>
        </div>
        <Field label="TANGGAL & WAKTU"><input className="input" type="datetime-local" value={form.payment_date} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} /></Field>
        <Field label="BUKTI PEMBAYARAN (opsional)" hint={payment?.proof_url ? 'Bukti lama akan diganti jika Anda memilih file baru.' : undefined}>
          <input className="input" type="file" accept="image/*" onChange={(e) => setForm({ ...form, proof: e.target.files[0] || null })} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Batal</button>
          <SubmitButton busy={busy}>Simpan</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
