import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import api, { errMsg } from '../services/api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import DataTable from '../components/DataTable'
import Modal from '../components/Modal'
import { Confirm, ErrorBox, Field, PageHeader, Spinner, SubmitButton } from '../components/ui'

const EMPTY = { name: '', email: '', password: '', role: 'petugas' }

export default function Users() {
  const { user: me } = useAuth()
  const { data, loading, error, reload } = useFetch('/users')
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [del, setDel] = useState(null)

  const save = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      if (form.id) await api.put(`/users/${form.id}`, form)
      else await api.post('/users', form)
      toast.success(form.id ? 'Akun diperbarui.' : 'Akun dibuat.')
      setForm(null); reload()
    } catch (err) { toast.error(errMsg(err)) } finally { setBusy(false) }
  }

  const remove = async () => {
    setBusy(true)
    try { await api.delete(`/users/${del.id}`); toast.success('Akun dihapus.'); setDel(null); reload() }
    catch (err) { toast.error(errMsg(err)); setDel(null) } finally { setBusy(false) }
  }

  if (loading && !data) return <Spinner />
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />

  const columns = [
    { key: 'name', label: 'NAMA', render: (r) => <span className="font-semibold">{r.name}{r.id === me.id && <span className="text-mute font-normal"> (Anda)</span>}</span> },
    { key: 'email', label: 'EMAIL' },
    { key: 'role', label: 'ROLE', render: (r) => <span className={`badge ${r.role === 'admin' ? 'badge-neon' : 'badge-cyan'}`}>{r.role}</span> },
    {
      key: 'act', label: 'AKSI', render: (r) => (
        <div className="flex gap-1.5">
          <button className="btn btn-ghost btn-sm" onClick={() => setForm({ ...r, password: '' })}><Pencil size={14} /></button>
          {r.id !== me.id && <button className="btn btn-danger btn-sm" onClick={() => setDel(r)}><Trash2 size={14} /></button>}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Akun Petugas" subtitle="Kelola akun admin dan petugas.">
        <button className="btn btn-primary" onClick={() => setForm(EMPTY)}><Plus size={16} /> Tambah Akun</button>
      </PageHeader>
      <DataTable columns={columns} rows={data} searchKeys={['name', 'email']} searchPlaceholder="Cari nama atau email…" />

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Edit Akun' : 'Tambah Akun'}>
        {form && (
          <form onSubmit={save} className="space-y-4">
            <Field label="NAMA"><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="EMAIL"><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="PASSWORD" hint={form.id ? 'Kosongkan jika tidak ingin mengganti password.' : 'Minimal 6 karakter.'}>
              <input className="input" type="password" minLength={6} required={!form.id} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Field label="ROLE">
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="petugas">Petugas</option><option value="admin">Admin</option></select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Batal</button>
              <SubmitButton busy={busy}>Simpan</SubmitButton>
            </div>
          </form>
        )}
      </Modal>

      <Confirm open={!!del} danger busy={busy} title="Hapus akun?" confirmText="Hapus"
        message={`Akun "${del?.name}" akan dihapus.`} onConfirm={remove} onClose={() => setDel(null)} />
    </>
  )
}
