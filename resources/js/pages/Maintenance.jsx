import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import api, { errMsg } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useToast } from '../context/ToastContext'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { Badge, Confirm, ErrorBox, Field, PageHeader, Spinner, SubmitButton } from '../components/ui'
import { STATUS, dateOnly, rupiah, todayStr } from '../utils/format'

export default function Maintenance() {
  const toast = useToast()
  const [status, setStatus] = useState('')
  const { data, loading, error, reload } = useFetch('/maintenance', { status })
  const units = useFetch('/playstations')
  const [form, setForm] = useState(null)
  const [del, setDel] = useState(null)
  const [busy, setBusy] = useState(false)

  const openNew = () => { units.reload(); setForm({ playstation_id: '', description: '', maintenance_date: todayStr(), cost: 0, status: 'in_progress' }) }

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const payload = { description: form.description, maintenance_date: form.maintenance_date, cost: form.cost || 0, status: form.status }
      if (form.id) await api.put(`/maintenance/${form.id}`, payload)
      else await api.post('/maintenance', { ...payload, playstation_id: form.playstation_id })
      toast.success('Data maintenance disimpan.')
      setForm(null); reload()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true)
    try { await api.delete(`/maintenance/${del.id}`); toast.success('Data maintenance dihapus.'); setDel(null); reload() }
    catch (err) { toast.error(errMsg(err)); setDel(null) } finally { setBusy(false) }
  }

  if (loading && !data) return <Spinner />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />

  const totalCost = data.reduce((s, m) => s + m.cost, 0)

  const columns = [
    { key: 'maintenance_date', label: 'TANGGAL', render: (m) => dateOnly(m.maintenance_date) },
    { key: 'unit', label: 'UNIT', render: (m) => <span><span className="display font-semibold text-cyan">{m.playstation?.ps_code}</span> {m.playstation?.name}</span> },
    { key: 'description', label: 'DESKRIPSI' },
    { key: 'cost', label: 'BIAYA', render: (m) => rupiah(m.cost) },
    { key: 'status', label: 'STATUS', render: (m) => <Badge map={STATUS.maint} value={m.status} /> },
    { key: 'completed_date', label: 'SELESAI', render: (m) => dateOnly(m.completed_date) },
    {
      key: 'act', label: 'AKSI', render: (m) => (
        <div className="flex gap-1.5">
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...m })}><Pencil size={14} /></button>
          <button className="btn btn-danger btn-sm" onClick={() => setDel(m)}><Trash2 size={14} /></button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Maintenance" subtitle="Riwayat perawatan unit. Unit yang sedang disewa tidak bisa dimasukkan ke maintenance.">
        <button className="btn btn-primary" onClick={openNew}><Plus size={16} /> Tambah Maintenance</button>
      </PageHeader>

      <DataTable columns={columns} rows={data} searchKeys={['description', (m) => m.playstation?.ps_code, (m) => m.playstation?.name]} searchPlaceholder="Cari unit atau deskripsi…" empty="Belum ada data maintenance."
        toolbar={
          <>
            <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Semua status</option><option value="scheduled">Terjadwal</option><option value="in_progress">Dikerjakan</option><option value="completed">Selesai</option>
            </select>
            <span className="text-sm text-mute ml-auto">Total biaya: <b className="text-warn">{rupiah(totalCost)}</b></span>
          </>
        } />

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit Maintenance' : 'Tambah Maintenance'}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="UNIT">
              {form.id ? <input className="input" disabled value={`${form.playstation?.ps_code} · ${form.playstation?.name}`} /> : (
                <select className="input" required value={form.playstation_id} onChange={(e) => setForm({ ...form, playstation_id: e.target.value })}>
                  <option value="">Pilih unit…</option>
                  {(units.data || []).map((u) => <option key={u.id} value={u.id} disabled={u.status === 'rented'}>{u.ps_code} · {u.name} ({u.status}){u.status === 'rented' ? ' – sedang disewa' : ''}</option>)}
                </select>
              )}
            </Field>
            <Field label="DESKRIPSI"><textarea className="input" rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="TANGGAL"><input className="input" type="date" required value={form.maintenance_date} onChange={(e) => setForm({ ...form, maintenance_date: e.target.value })} /></Field>
              <Field label="BIAYA (Rp)"><input className="input" type="number" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></Field>
            </div>
            <Field label="STATUS" hint="'Dikerjakan' mengubah status unit menjadi MAINTENANCE; 'Selesai' mengembalikannya ke AVAILABLE.">
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="scheduled">Terjadwal</option><option value="in_progress">Dikerjakan</option><option value="completed">Selesai</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button>
              <SubmitButton busy={busy}>Simpan</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <Confirm open={!!del} danger busy={busy} title="Hapus data maintenance?" confirmText="Hapus"
        message="Data ini akan dihapus. Jika unit sedang dalam maintenance karena data ini, unit akan kembali tersedia." onConfirm={remove} onClose={() => setDel(null)} />
    </>
  )
}
