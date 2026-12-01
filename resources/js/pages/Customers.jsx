import { useState } from 'react'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import api, { errMsg } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useToast } from '../context/ToastContext'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { Badge, Confirm, ErrorBox, Field, PageHeader, Spinner, SubmitButton } from '../components/ui'
import { STATUS, dateTime, rupiah } from '../utils/format'

const EMPTY = { name: '', phone: '', address: '' }

export default function Customers() {
  const { data, loading, error, reload } = useFetch('/customers')
  const toast = useToast()
  const [form, setForm] = useState(null) // null = tertutup
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)
  const [detail, setDetail] = useState(null)

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      if (form.id) await api.put(`/customers/${form.id}`, form)
      else await api.post('/customers', form)
      toast.success(form.id ? 'Pelanggan diperbarui.' : 'Pelanggan ditambahkan.')
      setForm(null); reload()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true)
    try { await api.delete(`/customers/${del.id}`); toast.success('Pelanggan dihapus.'); setDel(null); reload() }
    catch (err) { toast.error(errMsg(err)); setDel(null) } finally { setBusy(false) }
  }

  const openDetail = async (c) => {
    try { const { data } = await api.get(`/customers/${c.id}`); setDetail(data) } catch (err) { toast.error(errMsg(err)) }
  }

  if (loading && !data) return <Spinner />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />

  const columns = [
    { key: 'customer_code', label: 'KODE', render: (r) => <span className="display font-semibold text-cyan">{r.customer_code}</span> },
    { key: 'name', label: 'NAMA', render: (r) => <span className="font-semibold">{r.name}</span> },
    { key: 'phone', label: 'TELEPON' },
    { key: 'address', label: 'ALAMAT', render: (r) => r.address || '-' },
    { key: 'rentals_count', label: 'RENTAL' },
    {
      key: 'act', label: 'AKSI', render: (r) => (
        <div className="flex gap-1.5">
          <button className="btn btn-ghost btn-sm" title="Riwayat" onClick={() => openDetail(r)}><Eye size={14} /></button>
          <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => setForm(r)}><Pencil size={14} /></button>
          <button className="btn btn-danger btn-sm" title="Hapus" onClick={() => setDel(r)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Pelanggan" subtitle="Kelola data pelanggan dan lihat riwayat rental.">
        <button className="btn btn-primary" onClick={() => setForm(EMPTY)}><Plus size={16} /> Tambah Pelanggan</button>
      </PageHeader>

      <DataTable columns={columns} rows={data} searchKeys={['name', 'phone', 'customer_code']} searchPlaceholder="Cari nama, telepon, kode…" empty="Belum ada pelanggan." />

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit Pelanggan' : 'Tambah Pelanggan'}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="NAMA LENGKAP"><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="NOMOR TELEPON"><input className="input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="ALAMAT"><textarea className="input" rows={3} value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button>
              <SubmitButton busy={busy}>Simpan</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail ? `${detail.name} · ${detail.customer_code}` : ''} size="lg">
        {detail && (
          <>
            <p className="text-sm text-mute mb-4">{detail.phone} · {detail.address || 'Alamat belum diisi'}</p>
            <h3 className="display font-bold mb-2">Riwayat Rental ({detail.rentals.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead><tr>{['KODE', 'MULAI', 'UNIT', 'TOTAL', 'STATUS'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody>
                  {detail.rentals.map((r) => (
                    <tr key={r.id}>
                      <td className="td display font-semibold">{r.rental_code}</td>
                      <td className="td">{dateTime(r.start_time)}</td>
                      <td className="td">{r.details.map((d) => d.playstation.ps_code).join(', ')}</td>
                      <td className="td">{rupiah(r.total_price)}</td>
                      <td className="td"><Badge map={STATUS.rental} value={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {detail.rentals.length === 0 && <div className="text-center text-mute py-6 text-sm">Belum pernah menyewa.</div>}
            </div>
          </>
        )}
      </Modal>

      <Confirm open={!!del} danger busy={busy} title="Hapus pelanggan?" confirmText="Hapus"
        message={`Pelanggan "${del?.name}" akan dihapus permanen.`} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  )
}
